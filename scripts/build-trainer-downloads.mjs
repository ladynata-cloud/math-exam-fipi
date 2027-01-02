import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { restoreBookSchool } from "../tools/oge-school-preservation.cjs";
import navigatorPreservation from "../tools/public-navigator-preservation.cjs";
import { standaloneLinks, geometryCatalog } from "./trainer-download-links.mjs";
import { exportStandalone } from "./trainer-download-offline.mjs";
import { legacySingle } from "./legacy-trainer-download.mjs";
import { packageConstructions } from "./azbuka-download-offline.mjs";
import { prepareGeometryFolder } from "./geometry-download-offline.mjs";
import { adaptationIncludes, adaptationPanel, adaptationPrompt, downloadPaths, guideUrl, writeAdaptationFiles } from "./trainer-download-adaptation.mjs";

const root = process.cwd();
// Some integrity checks use a temporary content root, with only one trainer.
// Resolve the export rules alongside this exporter, just like its imports.
const registry = JSON.parse(fs.readFileSync(new URL("./bridge-registry.json", import.meta.url), "utf8"));
const manifestPath = path.join(root, "downloads", "trainers-manifest.json");
const downloadsRoot = path.join(root, "downloads", "trainers");
const tmpRoot = path.join(root, ".tmp-trainer-packages");
const panelCssHref = "/assets/download-panel.css";
const panelCssHrefTag = `<link rel="stylesheet" href="${panelCssHref}">\n`;

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const warnings = [];
const built = [];
const args = process.argv.slice(2);
const onlyArgs = args.filter(arg => arg.startsWith("--only="));
const onlySlugs = new Set(onlyArgs.map(arg => arg.slice("--only=".length)));
const downloadsOnly = args.includes("--downloads-only");
const checkInline = args.includes("--check-inline");
if ((downloadsOnly && checkInline) || args.some(arg => !["--downloads-only", "--check-inline"].includes(arg) && !onlyArgs.includes(arg))) {
  throw new Error("Usage: node scripts/build-trainer-downloads.mjs [--only=slug ...] [--downloads-only | --check-inline]");
}
for (const slug of onlySlugs) {
  const entry = manifest.trainers.find(item => item.slug === slug && item.public);
  if (!entry) throw new Error(`Unknown public trainer: ${slug}`);
  if (checkInline && !entry.inlineAssets?.length) throw new Error(`No inline assets: ${slug}`);
}

function repoPath(sitePath) {
  const clean = sitePath.replace(/^[\\/]+/, "");
  return path.join(root, clean);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function removeDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

// Only exported copies lose the public shell. An unknown or changed pair must
// stop the build rather than be removed from a lesson or shipped offline.
function offlineHtml(file) {
  const name = path.relative(root, file).split(path.sep).join("/");
  const raw = fs.readFileSync(file);
  const clean = navigatorPreservation.restorePublicNavigator(name, raw);
  if (/navigator-(?:widget|data)\.js\b/i.test(clean.toString("utf8"))) {
    throw new Error(`Unbound public navigator dependency in offline source: ${name}`);
  }
  // The OGE practice reading notes are for the public site only. The live
  // navigator pair above and the full teaching source are independently pinned.
  if (name.startsWith("trainers/oge-1-5-trainers/practice-1-5-") && raw.includes('class="mx-oge-week"')) {
    const lesson = restoreBookSchool(name, raw.toString("utf8"));
    if (lesson.includes('class="mx-oge-week"') || lesson.split(navigatorPreservation.snippet).length !== 2) {
      throw new Error("Unreviewed OGE practice page: " + name);
    }
    return Buffer.from(lesson.replace(navigatorPreservation.snippet, ""));
  }
  return clean;
}

function copyDir(src, dest) {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile() && /\.html?$/i.test(entry.name)) fs.writeFileSync(to, offlineHtml(from));
    else if (entry.isFile()) copyFile(from, to);
  }
}

// Folder bundles may use a shared script from their parent directory (for
// example the roads trainer's Board Bridge). Keep it inside the archive and
// rewrite only the packaged HTML; URL cache versions remain unchanged.
function includeFolderParentScripts(sourceDir, pkgDir) {
  const visit = folder => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) { visit(file); continue; }
      if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
      const original = fs.readFileSync(file, 'utf8');
      const html = original.replace(/<script\b[^>]*\bsrc=(["'])(\.\.\/[^"']+)\1[^>]*>/gi, (tag, quote, ref) => {
        const [, pathname, suffix = ''] = ref.match(/^([^?#]+)([?#].*)?$/);
        const source = path.resolve(sourceDir, path.dirname(path.relative(pkgDir, file)), pathname);
        if (source.startsWith(sourceDir + path.sep)) return tag;
        if (!source.startsWith(root + path.sep) || !fs.existsSync(source) || !fs.statSync(source).isFile()) {
          throw new Error(`Missing shared folder script: ${ref} in ${file}`);
        }
        const target = path.join(pkgDir, '_shared', path.relative(root, source));
        copyFile(source, target);
        const localRef = path.relative(path.dirname(file), target).split(path.sep).join('/') + suffix;
        return tag.replace(ref, localRef);
      });
      let output=html;
      const name=path.basename(file);
      const practical=html.includes('practical-variant.js');
      if(practical||name==='practice-1-5-tires.html'){
        const engine='/trainers/oge-1-5-trainers/'+name;
        const assets=['mathexam-bridge.js',practical?'oge-study-return.js':'oge-row-return.js'];
        const scripts=assets.map(asset=>{
          const code=fs.readFileSync(path.join(root,'assets',asset),'utf8');
          if(code.includes('</script'))throw Error('Unsafe folder asset '+asset);
          return '<script data-engine="'+engine+'" data-number="0">\n'+code+'</script>\n';
        }).join('');
        const at=html.lastIndexOf('</body>');
        if(at<0)throw Error('Missing worksheet body '+name);
        output=html.slice(0,at)+scripts+html.slice(at);
      }
      if (output !== original) fs.writeFileSync(file, output, 'utf8');
    }
  };
  visit(pkgDir);
}

function stripDownloadPanel(html) {
  return html
    .replace(/\n?<!-- download-panel:start:[\s\S]*?<!-- download-panel:end:[\s\S]*?-->\n?/g, "\n")
    .replace(/\n?<link rel="stylesheet" href="\/assets\/(?:download-panel|download-adaptation)\.css">\n?/g, "\n")
    .replace(/\n?<script defer src="\/assets\/download-adaptation\.js"><\/script>\n?/g, "\n");
}

// Remove only the injected lines when the entry preserves source spacing.
function stripInjectedAdaptation(html, entry) {
  const panel = new RegExp(`<!-- download-panel:start:${entry.slug} -->\\n[\\s\\S]*?<!-- download-panel:end:${entry.slug} -->\\n`, 'g');
  return html.replace(panelCssHrefTag + adaptationIncludes, '').replace(panel, '');
}

function fixLocalAssetLinks(html) {
  return html
    .replace(/href="\/assets\/site\.css"/g, 'href="assets/site.css"')
    .replace(/href="\/assets\/download-panel\.css"/g, 'href="assets/download-panel.css"');
}

// The legacy single-file exports have no copy of the site navigation.
// Strip just its known includes and static menu, leaving lesson assets alone.
function stripOgeMenu(html) {
  const fragments = [
    '<link rel="stylesheet" href="/assets/oge-wayfinding.css?v=20261104">\n',
    '<script defer src="/assets/oge-wayfinding.js"></script>\n',
    /<nav class="oge-wayfinding" [^\n]*?<\/nav>\n\n/
  ];
  for (const fragment of fragments) {
    const clean = html.replace(fragment, "");
    if (clean === html) throw new Error("Unexpected OGE navigation in legacy download");
    html = clean;
  }
  return html;
}

// Rounding is a single file. The public catalogue and OGE menu require the
// website, and ../index.html would resolve to an unrelated file after download.
// offlineHtml has already verified this source against the navigator manifest.
function standaloneRounding(html) {
  html = stripOgeMenu(html);
  const online = [
    '<script src="/books/ege/shared-catalog.js" defer></script>\n',
    /<style>\.reader-map\{[^<]*<\/style>\n/,
    /<details class="reader-routes" hidden [^>]*>\n<summary [^\n]*<\/summary>\n<div [^\n]*<\/div>\n<\/details>\n/
  ];
  for (const fragment of online) {
    const clean = html.replace(fragment, "");
    if (clean === html) throw new Error("Unexpected online navigation in the rounding trainer");
    html = clean;
  }
  const home = '<a class="back" href="../index.html">';
  if (html.split(home).length !== 2 || /<script\b[^>]*\bsrc=|<link rel="stylesheet"/i.test(html)) {
    throw new Error("Check the rounding home link and standalone dependencies");
  }
  return html.replace(home, '<a class="back" href="https://mathexam.space/">');
}

// Opt-in bundles keep the downloadable HTML usable by itself, including file://.
// Scripts are appended in manifest order after the DOM, preserving deferred startup.
function inlineTrainerAssets(html, entry) {
  if (entry.slug === "rounding-stepwise") return standaloneRounding(html);
  if (["decimal-cash-trainer", "linear-systems-trainer"].includes(entry.slug)) {
    return stripOgeMenu(html);
  }
  html = legacySingle(root, html, entry);
  if (!Array.isArray(entry.inlineAssets) || !entry.inlineAssets.length) return html;
  const sources = new Map(entry.inlineAssets.map(sitePath => [sitePath, fs.readFileSync(repoPath(sitePath), "utf8")]));
  // Explicit online-only enhancements must not leave broken file:// requests.
  const omitted = new Set(entry.offlineOmitAssets || []);
  // Optional reference screenshots stay available in the standalone HTML offline.
  for (const imagePath of entry.inlineImageAssets || []) {
    if (!imagePath.endsWith('.png')) throw new Error(`Unsupported inline image: ${imagePath}`);
    const embedded = 'data:image/png;base64,' + fs.readFileSync(repoPath(imagePath)).toString('base64');
    let found = false;
    for (const [key, value] of sources) {
      if (value.includes(JSON.stringify(imagePath))) {
        sources.set(key, value.replaceAll(JSON.stringify(imagePath), JSON.stringify(embedded)));
        found = true;
      }
    }
    if (!found) throw new Error(`Inline image not referenced: ${imagePath}`);
  }
  const used = new Set();
  const siteRef = ref => path.posix.resolve(path.posix.dirname(entry.sourceHtml), ref.split(/[?#]/)[0]);
  html = html.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/gi, (tag, ref) => {
    const key = siteRef(ref);
    if (omitted.has(key)) return "";
    // Standalone downloads have no authenticated parent or server-side attempt.
    // Omit these managed-only integrations so file:// never requests website assets.
    if (key === "/trainers/learning-bridge.js" || key === "/trainers/oge-learning.js") return "";
    if (!sources.has(key)) return tag;
    used.add(key);
    // Some classic scripts must run before an inline register() call.
    if (entry.inlineInPlace) {
      if (/\s(?:async|defer|type|integrity)\b/i.test(tag)) throw new Error(`Expected a blocking classic script: ${tag}`);
      return `<script data-inline-source="${key}">\n${sources.get(key).replace(/<\/script/gi, "<\\/script")}\n</script>`;
    }
    return "";
  });
  // Removed indented tags must not leave whitespace-only lines in generated HTML.
  html = html.replace(/^[\t ]+$/gm, "");
  html = html.replace(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gi, (tag, ref) => {
    const key = siteRef(ref);
    if (omitted.has(key)) return "";
    if (!sources.has(key)) return tag;
    used.add(key);
    return `<style data-inline-source="${key}">\n${sources.get(key).replace(/<\/style/gi, "<\\/style")}\n</style>`;
  });
  for (const key of sources.keys()) {
    if (!used.has(key)) throw new Error(`Inline asset is not referenced by ${entry.sourceHtml}: ${key}`);
  }
  const scripts = entry.inlineAssets.filter(key => !entry.inlineInPlace && key.endsWith(".js")).map(key =>
    `<script data-inline-source="${key}">\n${sources.get(key).replace(/<\/script/gi, "<\\/script")}\n</script>`
  ).join("\n");
  html = html.replace(/<\/body>/i, () => `${scripts}\n</body>`);
  // Archive/navigation links remain useful when this single file is downloaded.
  html = html.replace(/(<a\b[^>]*\bhref=")([^"#][^"]*)(")/gi, (tag, before, ref, after) => {
    if (/^(?:[a-z]+:|\/\/)/i.test(ref)) return tag;
    return `${before}${new URL(ref, `https://mathexam.space${entry.sourceHtml}`).href}${after}`;
  });
  return html;
}

function ensurePanelCss(html) {
  if (html.includes(panelCssHref)) return html;
  const link = panelCssHrefTag;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, (tag, offset) => `${html[offset - 1] === '\n' ? '' : '\n'}${link}${tag}`);
  return link + html;
}

function panelFor(entry) {
  const base = `/downloads/trainers/${entry.slug}`;
  return `<!-- download-panel:start:${entry.slug} -->
<section class="download-panel" id="download">
  <h2>Скачать и адаптировать</h2>
  <p>Этот тренажёр можно скачать как HTML-файл, открыть у себя на компьютере или использовать как основу для создания похожего тренажёра. Промпт для DeepSeek поможет адаптировать идею под другую тему, класс или тип ошибки.</p>
  <div class="download-actions">
    <a class="btn" href="${base}/${entry.slug}.html" download>Скачать тренажёр HTML</a>
    <a class="btn secondary btn-secondary" href="${base}/${entry.slug}-deepseek-prompt.md" download>Скачать промпт для DeepSeek</a>
    <a class="btn secondary btn-secondary" href="${base}/${entry.slug}-package.zip" download>Скачать HTML + промпт архивом</a>
  </div>
  <p class="download-note">Если в тренажёре есть дополнительные файлы, удобнее скачать архив. <a href="/pedagogam/kak-skachat-i-adaptirovat-trenazher/">Как скачать и адаптировать тренажёр</a>.</p>
</section>
<!-- download-panel:end:${entry.slug} -->`;
}

function injectPanel(sourceFile, entry) {
  let html = fs.readFileSync(sourceFile, "utf8");
  const panel = entry.adaptation ? adaptationPanel(entry, downloadPaths(entry.slug)) : panelFor(entry);
  if (entry.adaptation) {
    const markers = new RegExp(`<!-- download-panel:start:${entry.slug} -->[\\s\\S]*?<!-- download-panel:end:${entry.slug} -->`, 'g');
    const existing = [...html.matchAll(markers)];
    if (existing.length > 1) throw new Error(`Multiple download panels: ${entry.sourceHtml}`);
    if (existing.length === 1) {
      const block = `<!-- download-panel:start:${entry.slug} -->\n${panel}\n<!-- download-panel:end:${entry.slug} -->`;
      fs.writeFileSync(sourceFile, html.replace(markers, () => block), 'utf8');
      return;
    }
  }
  html = ensurePanelCss(stripDownloadPanel(html));
  if (entry.adaptation) {
    html = html.replace(/<\/head>/i, adaptationIncludes + '</head>');
  }
  const markedPanel = entry.adaptation
    ? `<!-- download-panel:start:${entry.slug} -->\n${panel}\n<!-- download-panel:end:${entry.slug} -->` : panel;
  if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, (tag, offset) => {
    const newline = entry.adaptation && html[offset - 1] !== '\n' ? '\n' : '';
    return `${newline}${markedPanel}\n${tag}`;
  });
  else html += `\n${markedPanel}\n`;
  fs.writeFileSync(sourceFile, html, "utf8");
}

function promptFor(entry) {
  const interfaceRequirements = entry.interfaceRequirements || [
    "короткая инструкция для ученика;",
    "область задания;",
    "поле или кнопки для ответа;",
    "кнопка «Проверить»;",
    "кнопка «Следующее задание»;",
    "блок результата;",
    "мягкая подсказка после ошибки;",
    "счётчик прогресса или серия заданий, если это уместно."
  ];
  return `# Промпт для адаптации тренажёра в DeepSeek

Этот файл не является исходным промптом, по которому был создан тренажёр. Это аккуратный промпт для создания похожего HTML-тренажёра или адаптации идеи под другую тему.

## Роль

Ты опытный разработчик учебных HTML-тренажёров и методист по математике. Ты создаёшь спокойные интерактивные задания для школьников, которые помогают многократно тренировать один навык и получать мягкую обратную связь.

## Цель

Создай интерактивный HTML-тренажёр по теме: **${entry.topic}**.

Ориентир: «${entry.title}» на сайте mathexam.space.

## Аудитория

- Предмет: ${entry.subject}
- Уровень: ${entry.level}
- Пользователи: ученик, школьный учитель, репетитор

## Методическая логика

Тренажёр должен помогать ученику отрабатывать конкретный навык, а не просто угадывать ответ.

Описание исходной идеи:

${entry.description}

Продумай:

- какое действие ученик должен повторить много раз;
- какие типичные ошибки нужно ловить;
- какие подсказки стоит давать;
- как не показывать готовое решение слишком рано;
- когда задание можно считать освоенным.

## Интерфейс

Сделай одну HTML-страницу, которая работает без сервера. Интерфейс должен быть понятен на компьютере и телефоне.

Нужны:

${interfaceRequirements.map(item => `- ${item}`).join("\n")}

## Генерация заданий

Задания должны быть случайными, но корректными. Исключай невозможные, некрасивые или методически неудачные варианты. При повторе числа и формулировки должны меняться.

## Проверка ответа

Проверяй ответ строго по математическому смыслу. Если есть несколько допустимых записей, учти их. Ошибка должна объясняться спокойно: что именно проверить, куда посмотреть, какой шаг повторить.

## Требования к коду

- HTML, CSS и JavaScript в одном файле, если это возможно.
- Без backend и регистрации.
- Без внешних библиотек, если они не нужны.
- Код должен быть достаточно понятным, чтобы учитель мог заменить тему, числа, тексты подсказок и критерии проверки.
- Не противопоставляй тренажёр учителю: тренажёр помогает отработке, а методическая логика остаётся за педагогом.

## Что выдать

1. Полный HTML-код.
2. Краткую инструкцию, как сохранить файл и открыть его в браузере.
3. Список мест в коде, где педагог может поменять тему, числа, подсказки и тексты заданий.
`;
}

function copyAssetToPackage(assetPath, pkgDir, preserveRoot = false) {
  const src = repoPath(assetPath);
  if (!fs.existsSync(src)) {
    warnings.push(`Не найден asset: ${assetPath}`);
    return;
  }
  const rel = assetPath.replace(/^[\\/]+/, "");
  const dest = preserveRoot || rel.startsWith("assets/") || rel.startsWith("data/")
    ? path.join(pkgDir, rel)
    : path.join(pkgDir, path.basename(rel));
  copyFile(src, dest);
}

function createZip(sourceDir, zipPath) {
  fs.rmSync(zipPath, { force: true });
  if (process.platform !== "win32") {
    // Python's standard library keeps the existing builder usable on cloud/Linux.
    const result = spawnSync("python3", ["-c", `
from pathlib import Path
import sys, zipfile
source, output = map(Path, sys.argv[1:])
with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for file in sorted(source.rglob('*')):
        if file.is_file():
            info = zipfile.ZipInfo(file.relative_to(source).as_posix(), (2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, file.read_bytes())
`, sourceDir, zipPath], { cwd: root, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`Cannot create ZIP ${zipPath}: ${result.stderr || result.error || result.stdout}`);
    return;
  }
  const ps = `
$ErrorActionPreference = 'Stop'
$src = ${JSON.stringify(sourceDir)}
$dst = ${JSON.stringify(zipPath)}
if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
$items = Get-ChildItem -LiteralPath $src
Compress-Archive -Path $items.FullName -DestinationPath $dst -Force
`;
  const result = spawnSync("powershell.exe", ["-NoProfile", "-Command", ps], {
    cwd: root,
    encoding: "utf8"
  });
  if (result.status !== 0) {
    warnings.push(`Не удалось собрать ZIP ${zipPath}: ${result.stderr || result.stdout}`);
  }
}


function packagedOgeLesson(source) {
  return stripOgeMenu(stripDownloadPanel(source))
    .replace(/<link\b[^>]*\bhref="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/gi, '');
}

// The downloadable map opens web lessons. Inside the ZIP the SAME map must
// keep its sibling links, including the diagnostic's extra packaging exercise.
function packageOgePlots(pkgDir, webMap) {
  const practiceDir = path.join(pkgDir, 'oge-basics');
  const basics = repoPath('trainers/oge-basics');
  const extra = 'oge-basics/rounding.html?practice=packages';
  ensureDir(practiceDir);
  for (const asset of ['learning-loader.js', 'basics-help.css', 'basics-help.js',
    'basics-standalone.css', 'basics-standalone.js', 'practice-steps.js']) {
    copyFile(path.join(basics, asset), path.join(practiceDir, asset));
  }
  const rounding = stripOgeMenu(offlineHtml(path.join(basics, 'rounding.html')).toString('utf8'));
  fs.writeFileSync(path.join(practiceDir, 'rounding.html'), rounding.replace(
    '<a href="index.html">← К карте математической базы</a>',
    '<a href="../practice-1-5-entry-diagnostic-2026.html">← К диагностике</a>'), 'utf8');

  for (const name of fs.readdirSync(pkgDir)) {
    if (!name.endsWith('.html') || name === 'index.html') continue;
    const file = path.join(pkgDir, name);
    if (name === 'oge-1-5-trainers.html') continue;
    let html = packagedOgeLesson(fs.readFileSync(file, 'utf8'));
    if (name === 'practice-1-5-entry-diagnostic-2026.html') {
      if (html.split('../' + extra).length !== 2) throw Error('Unexpected packaging exercise URL');
      html = html.replace('../' + extra, extra);
    }
    fs.writeFileSync(file, html, 'utf8');
  }
  // Readers may start with either filename. Neither should leave the archive.
  copyFile(path.join(pkgDir, 'practice-1-5-map.html'), path.join(pkgDir, 'oge-1-5-trainers.html'));
  return linkedOgeMap(webMap);
}

function linkedOgeMap(webMap) {
  return stripOgeMenu(webMap).replace('<div class="wrap">', '<div class="wrap">\n' +
    '<p>Эта карта открывает занятия на сайте. Для работы без интернета <a href="https://mathexam.space/downloads/trainers/oge-1-5-trainers/oge-1-5-trainers-package.zip">скачайте ZIP</a>, распакуйте его и откройте index.html.</p>');
}

function renderHtml(entry) {
  const source = offlineHtml(repoPath(entry.sourceHtml)).toString("utf8");
  const html = entry.adaptation?.preserveSourceSpacing
    ? stripInjectedAdaptation(source, entry)
    : stripDownloadPanel(source);
  // The sections course already builds and validates its own standalone edition.
  const exported = entry.standaloneSource
    ? fs.readFileSync(repoPath(entry.standaloneSource), "utf8")
    : entry.adaptation
      ? exportStandalone(root, html.trimEnd() + "\n", entry)
      : inlineTrainerAssets(fixLocalAssetLinks(html), entry);

  let result = entry.mode === "single" && !entry.standaloneSource
    ? standaloneLinks(exported, entry.sourceHtml)
    : exported;
  if (!registry.offline.includes(entry.slug)) return result;
  if (entry.slug === 'oge-task6-fractions') {
    const mixed = '/trainers/drobi-oge-trainer.html#practice=';
    result = result.split('href="' + mixed).join('href="https://mathexam.space' + mixed);
    // The completion template is JavaScript, outside the normal link resolver.
    for (const lesson of ['fraction-common-denominator','decimal-add-subtract']) {
      const target = '/trainers/oge-basics/' + lesson + '.html"';
      result = result.split('href="' + target).join('href="https://mathexam.space' + target);
      if (result.split('https://mathexam.space' + target).length < 3) throw Error('Broken practice route ' + lesson);
    }
    const support = fs.readFileSync(path.join(root, 'assets/oge-task6-support.js'), 'utf8');
    if (support.includes('</script') || result.includes('data-oge6-support')) throw Error('Unsafe OGE 6 support');
    const at = result.lastIndexOf('</body>');
    if (at < 0) throw Error('Missing OGE 6 body');
    result = result.slice(0,at) + '<script data-oge6-support="v1">\n' + support + '</script>\n' + result.slice(at);
  }
  const engine = entry.sourceHtml.replace(/index[.]html$/, "");
  if (!registry.hosts.some(row => row.routes.includes(engine))) throw Error("Unregistered engine: " + engine);
  const asset = fs.readFileSync(path.join(root, "assets/mathexam-bridge.js"), "utf8");
  const marker = '<script data-mathexam-bridge="v1" data-engine="' + engine + '">';
  const end = result.lastIndexOf("</body>");
  if (end < 0 || result.includes(marker) || asset.includes("</script")) throw Error("Unsafe bridge inclusion: " + entry.slug);
  const number = engine.match(/^\/trainers\/(?:oge-task|oge|task)(\d+)/)?.[1];
  let row = '';
  if (Number(number)>=7 && Number(number)<=25) {
    const source=fs.readFileSync(path.join(root,'assets/oge-row-return.js'),'utf8');
    if(source.includes('</script'))throw Error('Unsafe offline controls');
    row = '<script data-number="'+number+'" data-engine="'+engine+'">\n'+source+'</script>\n';
  }
  return result.slice(0,end) + marker + "\n" + asset + "</script>\n" + row + result.slice(end);
}

// Use the actual exporter, including its escaping, embedded images and link rules.
// Check the ZIP member itself, independent of compression, timestamps and platform.
function checkInlineDownloads() {
  let checked = 0, failed = 0;
  for (const entry of manifest.trainers) {
    if (!entry.public || !entry.inlineAssets?.length || (onlySlugs.size && !onlySlugs.has(entry.slug))) continue;
    checked++;
    try {
      const rendered = renderHtml(entry);
      // The OGE map deliberately has different web and ZIP addresses.
      const plots = entry.slug === 'oge-1-5-trainers' && entry.mode === 'folder';
      const expected = plots ? linkedOgeMap(rendered) : rendered;
      const actual = fs.readFileSync(repoPath(entry.downloadHtml));
      if (!actual.equals(Buffer.from(expected))) {
        const tags = expected.match(/<(script|style) data-inline-source="[^"]+"[^>]*>[\s\S]*?<\/\1>/g) || [];
        const stale = tags.filter(tag => !actual.includes(tag)).map(tag => tag.split('"')[1]);
        throw new Error(`HTML differs from build${stale.length ? ': ' + stale.join(', ') : ''}`);
      }
      const member = plots
        ? packagedOgeLesson(offlineHtml(repoPath(entry.sourceHtml)).toString('utf8'))
        : rendered;
      const zip = spawnSync("python3", ["-c", `
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as archive:
    name = sys.argv[2]
    if archive.namelist().count(name) != 1 or archive.read(name) != sys.stdin.buffer.read():
        sys.exit("ZIP must contain one byte-identical " + name)
`, repoPath(entry.package), path.basename(entry.downloadHtml)], {input: member, encoding: "utf8"});
      if (zip.status !== 0) throw new Error(zip.stderr || zip.error || "ZIP check failed");
    } catch (error) {
      failed++;
      console.error(`${entry.slug}: ${error.message}`);
    }
  }
  console.log(`Inline downloads checked: ${checked}, failed: ${failed}`);
  if (failed || !checked) process.exitCode = 1;
}

function prepareTrainer(entry) {
  if (!entry.public) return;

  for (const cleanupPath of downloadsOnly ? [] : entry.cleanupHtml || []) {
    const cleanupFile = repoPath(cleanupPath);
    if (fs.existsSync(cleanupFile)) {
      fs.writeFileSync(cleanupFile, stripDownloadPanel(fs.readFileSync(cleanupFile, "utf8")), "utf8");
    }
  }

  const sourceFile = repoPath(entry.sourceHtml);
  if (!fs.existsSync(sourceFile)) {
    warnings.push(`Не найден HTML: ${entry.sourceHtml}`);
    return;
  }
  const cleanHtml = renderHtml(entry);

  const destDir = path.join(downloadsRoot, entry.slug);
  const pkgDir = path.join(tmpRoot, entry.slug);
  // Separate classroom handouts share this directory but are not build products.
  const keep = new Set(entry.independentDownloads || []);
  if (keep.size && fs.lstatSync(destDir, {throwIfNoEntry: false})?.isDirectory()) {
    for (const item of fs.readdirSync(destDir, {withFileTypes: true})) {
      if (keep.has(item.name)) {
        if (!item.isFile()) throw new Error(`Expected a regular classroom handout: ${item.name}`);
      } else {
        removeDir(path.join(destDir, item.name));
      }
    }
  } else {
    removeDir(destDir);
  }
  removeDir(pkgDir);
  ensureDir(destDir);
  ensureDir(pkgDir);

  if (entry.mode === "folder" && entry.sourceDir) {
    const sourceDir = repoPath(entry.sourceDir);
    if (fs.existsSync(sourceDir)) {
      copyDir(sourceDir, pkgDir);
      if (entry.slug === 'oge-1-5-trainers') includeFolderParentScripts(sourceDir, pkgDir);
    } else {
      warnings.push(`Не найдена папка: ${entry.sourceDir}`);
    }
  }

  const htmlName = `${entry.slug}.html`;
  fs.writeFileSync(path.join(destDir, htmlName), cleanHtml, "utf8");
  fs.writeFileSync(path.join(pkgDir, htmlName), cleanHtml, "utf8");

  if (entry.mode === "folder" && fs.existsSync(path.join(pkgDir, "index.html"))) {
    const folderIndex = path.join(pkgDir, "index.html");
    fs.writeFileSync(folderIndex, fixLocalAssetLinks(stripDownloadPanel(fs.readFileSync(folderIndex, "utf8"))), "utf8");
  }

  for (const asset of entry.assets || []) {
    copyAssetToPackage(asset, destDir, Boolean(entry.assetCopyRoot));
    copyAssetToPackage(asset, pkgDir, Boolean(entry.assetCopyRoot));
  }

  if (entry.slug === 'oge-1-5-trainers' && entry.mode === 'folder') {
    const linkedMap = packageOgePlots(pkgDir, cleanHtml);
    fs.writeFileSync(path.join(destDir, htmlName), linkedMap, 'utf8');
  }

  if (entry.slug === 'geometry-course' && entry.mode === 'folder') {
    prepareGeometryFolder(root, repoPath(entry.sourceDir), pkgDir);
    const catalog = fs.readFileSync(path.join(pkgDir, htmlName), "utf8");
    fs.writeFileSync(path.join(destDir, htmlName), geometryCatalog(catalog, entry.sourceHtml), "utf8");
  }

  if (entry.slug === 'azbuka-postroeniy-reviewed' && entry.mode === 'folder') {
    packageConstructions(pkgDir, entry);
    fs.copyFileSync(path.join(pkgDir, htmlName), path.join(destDir, htmlName));
  }

  const promptName = `${entry.slug}-deepseek-prompt.md`;
  const promptText = entry.adaptation ? adaptationPrompt(entry) : promptFor(entry);
  fs.writeFileSync(path.join(destDir, promptName), promptText, "utf8");
  fs.writeFileSync(path.join(pkgDir, promptName), promptText, "utf8");
  if (entry.adaptation) writeAdaptationFiles(root, pkgDir, entry);

  const zipName = `${entry.slug}-package.zip`;
  createZip(pkgDir, path.join(destDir, zipName));

  // Rounding already has its own collapsible download panel on the public page.
  if (!downloadsOnly && entry.slug !== "rounding-stepwise") injectPanel(sourceFile, entry);

  entry.downloadHtml = `/downloads/trainers/${entry.slug}/${htmlName}`;
  entry.prompt = `/downloads/trainers/${entry.slug}/${promptName}`;
  entry.package = `/downloads/trainers/${entry.slug}/${zipName}`;

  built.push(entry.slug);
}

function upsertBlock(filePath, id, block, beforeNeedle) {
  let html = fs.readFileSync(filePath, "utf8");
  const start = `<!-- ${id}:start -->`;
  const end = `<!-- ${id}:end -->`;
  const wrapped = `${start}\n${block}\n${end}`;
  const re = new RegExp(`${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}`);
  if (re.test(html)) {
    html = html.replace(re, wrapped);
  } else if (beforeNeedle && html.includes(beforeNeedle)) {
    html = html.replace(beforeNeedle, `${wrapped}\n\n${beforeNeedle}`);
  } else if (/<\/main>/i.test(html)) {
    html = html.replace(/<\/main>/i, `${wrapped}\n</main>`);
  } else {
    html += `\n${wrapped}\n`;
  }
  fs.writeFileSync(filePath, html, "utf8");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function updateOgeDownloads() {
  const section = path.join(root, 'trainers/oge-course/index.html');
  const html = fs.readFileSync(section, 'utf8');
  const first = manifest.trainers.find(entry => entry.slug === 'oge-1-5-trainers');
  const statements = manifest.trainers.find(entry => entry.slug === 'task19-trainer');
  const links = [`<a href="${first.package}" download>№1–5 · ZIP</a>`];
  const entries = manifest.trainers.filter(entry => entry.public && entry.ogeTask);
  const byTask = new Map([...entries, { ...statements, ogeTask: 19 }].map(entry => [entry.ogeTask, entry]));
  for (const [no, entry] of [...byTask.entries()].sort(([a], [b]) => a - b)) {
    links.push(`<a href="${entry.package}" download>№${no} · ${entry.topic} · ZIP</a>`);
  }
  const block = `<details id="downloads">
  <summary>Скачать тренажёры</summary>
  <p>Распакуй архив и открой HTML. В комплекте №1–5 есть также диагностика, чтение плана и проверочная по маршрутам.</p>
  <div class="downloads">
    ${links.join('\n    ')}
  </div>
  <p><a href="${guideUrl}#adaptation-example">Как изменить тренажёр · GIF и шаги</a>. Все темы можно <a href="#all-topics">решать на сайте</a>.</p>
</details>`;
  const downloadBlock = /<details id="downloads">[\s\S]*?<\/details>/g;
  if ([...html.matchAll(downloadBlock)].length !== 1) throw new Error('Expected one OGE download list');
  fs.writeFileSync(section, html.replace(downloadBlock, () => block), 'utf8');
}

function updateSitePages() {
  const pedagogamBlock = `<section class="section alt">
  <div class="container">
    <h2>Скачивайте и адаптируйте</h2>
    <div class="entry-grid">
      <article class="entry">
        <span class="kicker">открытая библиотека</span>
        <h3><a href="/pedagogam/kak-skachat-i-adaptirovat-trenazher/">Как скачать и адаптировать тренажёр</a></h3>
        <p>У ключевых тренажёров постепенно появляются кнопки скачивания: HTML, промпт для DeepSeek и ZIP-архив. Это помогает не только использовать готовые задания, но и создавать свои похожие тренажёры под класс, тему или тип ошибки.</p>
        <a class="go" href="/pedagogam/kak-skachat-i-adaptirovat-trenazher/">Открыть инструкцию</a>
      </article>
    </div>
    <p class="byline">Перед использованием изменённого тренажёра обязательно проверьте математику, подсказки и работу на телефоне. Нейросеть может помочь с кодом, но методическая логика остаётся за педагогом.</p>
  </div>
</section>`;
  upsertBlock(
    path.join(root, "pedagogam", "index.html"),
    "download-instructions",
    pedagogamBlock,
    '<section class="section">\n  <div class="container">\n    <h2>Читайте также</h2>'
  );

  const homeBlock = `<article class="entry">
        <span class="kicker">инструкция</span>
        <h3><a href="/pedagogam/kak-skachat-i-adaptirovat-trenazher/">Как скачать и адаптировать тренажёр</a></h3>
        <p>HTML-файлы, промпты для DeepSeek и архивы для педагогов, которые хотят использовать тренажёры как основу для своих заданий.</p>
        <a class="go" href="/pedagogam/kak-skachat-i-adaptirovat-trenazher/">Читать</a>
      </article>`;
  // This public article now lives in the tutor laboratory; keep its stable block markers.
  const homeFile = path.join(root, "laboratory", "index.html");
  let home = fs.readFileSync(homeFile, "utf8");
  const homeStart = "<!-- home-download-article:start -->";
  const homeEnd = "<!-- home-download-article:end -->";
  const homeWrapped = `${homeStart}\n      ${homeBlock}\n      ${homeEnd}`;
  const homeRe = new RegExp(`${escapeRegExp(homeStart)}[\\s\\S]*?${escapeRegExp(homeEnd)}`);
  if (homeRe.test(home)) {
    home = home.replace(homeRe, homeWrapped);
  } else {
    home = home.replace(
      /(<a class="go" href="\/articles\/pedagogicheskiy-webcoding\/">[^<]*<\/a>\s*<\/article>)/,
      `$1\n      ${homeWrapped}`
    );
  }
  fs.writeFileSync(homeFile, home, "utf8");

  const catalogBlock = `<section class="section" id="downloadable-trainers-note">
  <div class="card" style="min-height:auto">
    <h2>Можно скачать и адаптировать</h2>
    <p>У ключевых тренажёров постепенно появляются кнопки: скачать HTML, скачать промпт для DeepSeek и скачать архивом. Архив удобен, если у тренажёра есть дополнительные файлы.</p>
    <div class="actions">
      <a class="btn secondary" href="/pedagogam/kak-skachat-i-adaptirovat-trenazher/">Как скачать и адаптировать</a>
    </div>
  </div>
</section>`;
  upsertBlock(
    path.join(root, "trainers", "index.html"),
    "catalog-download-note",
    catalogBlock,
    "</main><div class=\"tools\">"
  );
}

if (checkInline) {
  checkInlineDownloads();
} else {
  ensureDir(downloadsRoot);
  removeDir(tmpRoot);
  try {
    for (const entry of manifest.trainers || []) {
      if (onlySlugs.size && !onlySlugs.has(entry.slug)) continue;
      prepareTrainer(entry);
    }

    if (!downloadsOnly && manifest.trainers.some(entry => built.includes(entry.slug) && entry.ogeTask)) updateOgeDownloads();
    if (!onlySlugs.size && !downloadsOnly) updateSitePages();

    manifest.updated = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  } finally {
    removeDir(tmpRoot);
  }

  console.log(`Создано/обновлено тренажёров: ${built.length}`);
  for (const slug of built) console.log(`- ${slug}`);
  if (warnings.length) {
    console.log("\nПредупреждения:");
    for (const warning of warnings) console.log(`- ${warning}`);
  }
}
