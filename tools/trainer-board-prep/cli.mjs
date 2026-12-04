import { execFileSync, spawnSync } from 'node:child_process';
import { lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import registry from '../../board-server/trainer-registry.js';
import preflight from '../board-platform-preflight.cjs';
import { analyzeHtml, CANONICAL_ORIGIN, normalizePublicUrl, sha256 } from '../trainer-inventory/index.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const manifestFile = 'trainers/board-compat.json';
const pickerFile = 'trainers/board-picker-data.json';
const pickerScript = 'trainers/board-picker.js';
const receiptsFile = 'tools/fixtures/board-registry-transitions.json';
const bridgeFile = 'trainers/board-bridge.js';
const boardFile = 'trainers/trainer-board.html';
const workshopPlayer = 'https://mathexam-praktika.ladynata3000.chatgpt.site';
const pilot = 'trainers/proportions-percent-route-6.html';

// Each reviewed adapter supplies its own teacher/student acceptance test.
const acceptance = new Map([
  [pilot, {
    test:'percent-route.browser.cjs',
    reason:'Structured route state, verified with two local browser sessions and the board server.'
  }]
]);
const navigationOnly = new Set([
  'oge-basics-map', 'oge-basics-multiplication-division-map', 'oge-basics-percentages-map'
]);

function readRepoFile(file) {
  const local = join(root, file);
  if (!lstatSync(local).isFile() || relative(realpathSync(root), realpathSync(local)).split(sep).join('/') !== file) {
    throw new Error('Expected a regular repository file: ' + file);
  }
  return readFileSync(local, 'utf8');
}

function validate(manifest) {
  const result = registry.validateTrainerManifest(manifest);
  if (!result.ok) throw new Error(result.error);
}

function siteLinks(file) {
  const learner = new URL('/' + file, CANONICAL_ORIGIN);
  const board = new URL('/' + boardFile, CANONICAL_ORIGIN);
  board.searchParams.set('trainer', learner.pathname);
  return {learner: learner.href, teacherBoard: board.href};
}

function workshopLink(input) {
  let link;
  try { link = new URL(input); } catch { throw new Error('Expected a learner link from the MathExam workshop.'); }
  const assignmentId = /^\?z=[0-9a-f]{24}$/.test(link.search) && !link.hash;
  const shareCode = !link.search && link.hash.length <= 360001 && /^#1\.[\w-]+$/.test(link.hash);
  if (link.origin !== workshopPlayer || link.pathname !== '/' || link.username || link.password
    || /[\u0000-\u0020\u007f]/.test(input) || !(assignmentId || shareCode)) {
    throw new Error('Expected a learner link from the MathExam workshop.');
  }
  return {
    status:'separate-window-required', reason:'workshop-player-disallows-embedding',
    links:{learner:link.href, teacherBoard:null}
  };
}

function inspect(file) {
  const source = readRepoFile(file);
  const {html, dependencies, errors} = analyzeHtml(source, file);
  const hasBridgeScript = dependencies.scriptSources.includes(bridgeFile);
  return {
    source,
    title: html.title.replace(/\s+[—|]\s+MathExam$/i, ''),
    sha256: sha256(source),
    hasBridgeScript,
    literalBridgeId:source.match(/\bMathExamBoard\.register\s*\(\s*\{\s*id\s*:\s*['"]([a-z0-9-]+)['"]/)?.[1] ?? null,
    stateSignals: html.stateSignals,
    scripts: dependencies.scriptSources,
    storage: dependencies.storageSignals,
    random: html.usesRandom,
    errors
  };
}

function openOnlyReason(entry, evidence) {
  if (navigationOnly.has(entry.trainerId)) return 'navigation-page';
  if (entry.trainerId === 'dvi-math-18-20-video-studio') return 'video-studio';
  if (evidence.literalBridgeId && evidence.literalBridgeId !== entry.trainerId) return 'bridge-id-mismatch';
  return evidence.hasBridgeScript ? 'acceptance-test-required' : 'state-adapter-and-tests-required';
}

function auditEntry(entry) {
  const {source, title, ...evidence} = inspect(entry.file);
  return {trainerId:entry.trainerId, file:entry.file, title:entry.title,
    reason:openOnlyReason(entry, evidence), ...evidence};
}

function selectFile(selector, manifest) {
  const match = manifest.trainers.find(entry => entry.trainerId === selector);
  if (match) return match.file;
  const known = [...acceptance.keys()].find(file => basename(file, '.html') === selector);
  if (known) return known;
  const url = normalizePublicUrl(selector);
  const file = url.ok && url.pathname.slice(1);
  if (!registry.canonicalTrainerFile(file) || url.rawPathname !== url.pathname
    || /[?#]/.test(selector) || [boardFile, 'trainers/index.html'].includes(file)) {
    throw new Error('Pass a registered ID, an exact trainers/ HTML path or its public URL.');
  }
  return file;
}

function readContract(source) {
  const markers = [...source.matchAll(/<script type="application\/json" id="board-preparation">([\s\S]*?)<\/script>/g)];
  if (markers.length !== 1) throw new Error('Expected one board-preparation contract.');
  const contract = JSON.parse(markers[0][1]);
  const {trainerId, group, version, stateSchemaVersion, bridgeProtocolVersion} = contract;
  return {trainerId, group, version, stateSchemaVersion, bridgeProtocolVersion};
}

function replaceEntry(manifest, entry) {
  const existing = manifest.trainers.find(item => item.file === entry.file);
  const next = {
    ...manifest,
    trainers: existing
      ? manifest.trainers.map(item => item === existing ? entry : item)
      : [...manifest.trainers, entry]
  };
  validate(next);
  return next;
}

function pickerFor(picker, entry) {
  const href = '/' + entry.file;
  const matches = picker.entries.filter(item => {
    const url = normalizePublicUrl(item.href);
    return url.ok && url.pathname === href && !/[?#]/.test(item.href);
  });
  if (matches.length > 1) throw new Error('Duplicate base route in the board picker: ' + href);
  if (matches.length === 1) return picker;
  return {...picker, entries:[...picker.entries, {title:entry.title, group:entry.group, href}]};
}

function proposeTransition(manifest, nextManifest, picker, nextPicker, sources, entry) {
  const prior = manifest.trainers.find(row => row.trainerId === entry.trainerId);
  const receipts = preflight.parseReceipts(sources.get(receiptsFile));
  const before = preflight.capability(prior);
  const after = preflight.capability(entry);
  const reason = acceptance.get(entry.file).reason;
  const transitions = prior && JSON.stringify(before) !== JSON.stringify(after)
    ? [...receipts, {trainerId:entry.trainerId, before, after, reason}] : receipts;
  const script = sources.get(pickerScript);
  const changes = preflight.checkEvolution(manifest, nextManifest, receipts, transitions,
    preflight.visibleMirrorIds(manifest, picker, script),
    preflight.visibleMirrorIds(nextManifest, nextPicker, script));
  if (changes.errors.length) throw new Error(changes.errors.join('\n'));
  return transitions;
}

function json(value) {
  return JSON.stringify(value, null, 2) + '\n';
}

function patchFor(file, oldText, newText, scratch) {
  if (oldText === newText) return '';
  const oldFile = join(scratch, 'before');
  const newFile = join(scratch, 'after');
  writeFileSync(oldFile, oldText);
  writeFileSync(newFile, newText);
  const diff = spawnSync('git', ['diff', '--no-index', '--no-color', '--no-ext-diff', oldFile, newFile], {encoding:'utf8'});
  if (diff.status !== 1) throw new Error('Could not generate patch for ' + file);
  const header = `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n`;
  const hunk = diff.stdout.indexOf('\n@@ ');
  if (hunk === -1) throw new Error('No unified diff for ' + file);
  return header + diff.stdout.slice(hunk + 1);
}

function verify(entry, updates, expectedFiles, emitPatch) {
  const scratch = mkdtempSync(join(tmpdir(), 'mathexam-board-prep-'));
  try {
    const manifest = join(scratch, 'board-compat.json');
    const picker = join(scratch, 'board-picker-data.json');
    writeFileSync(manifest, json(updates.get(manifestFile)));
    writeFileSync(picker, json(updates.get(pickerFile)));
    execFileSync(process.execPath, [
      fileURLToPath(new URL(acceptance.get(entry.file).test, import.meta.url)),
      manifest, picker
    ], {cwd:root, stdio:['ignore', 2, 2], timeout:150_000});
    for (const [file, contents] of expectedFiles) {
      if (readRepoFile(file) !== contents) throw new Error('Input changed during verification: ' + file);
    }
    return emitPatch ? [...updates].map(([file, value]) => patchFor(
      file, expectedFiles.get(file), json(value), scratch)).join('') : '';
  } finally {
    rmSync(scratch, {recursive:true, force:true});
  }
}

function plan(selector, verifyRequested, emitPatch, sources, manifest, picker) {
  const file = selectFile(selector, manifest);
  const existing = manifest.trainers.find(entry => entry.file === file);
  const {source, title, ...evidence} = inspect(file);
  const result = {
    file, links:siteLinks(file), current:existing?.boardCompatibility ?? 'unregistered',
    status:'inspection-only', evidence
  };
  if (!acceptance.has(file)) {
    if (verifyRequested) throw new Error('No acceptance test registered for ' + file);
    if (existing) {
      const status = existing.supportsBoardMirror ? 'registered-mirror' : openOnlyReason(existing, evidence);
      return {...result, entry:existing, status};
    }
    if (evidence.errors.length) return {...result, status:'inventory-review-required'};
    const trainerId = (basename(file) === 'index.html' ? basename(dirname(file))
      : basename(file, '.html')).toLowerCase();
    const entry = {
      trainerId, file, title, group:'Другое', boardCompatibility:'opens-in-board',
      supportsSeed:false, supportsBoardMirror:false
    };
    replaceEntry(manifest, entry);
    return {...result, entry, status:'preview-opening-metadata', picker:{
      file:pickerFile, href:'/' + file, alreadyListed:pickerFor(picker, entry) === picker
    }};
  }

  if (!evidence.hasBridgeScript || evidence.errors.length) throw new Error('Bridge script or HTML inventory check failed.');
  const contract = readContract(source);
  if (existing && existing.trainerId !== contract.trainerId) throw new Error('Trainer ID differs from the registry.');
  const entry = {
    ...existing, ...contract, file, title:existing?.title ?? title, group:existing?.group ?? contract.group,
    boardCompatibility:'board-mirror', supportsSeed:false, supportsBoardMirror:true, allowLegacyHtml:false
  };
  const nextManifest = replaceEntry(manifest, entry);
  const nextPicker = pickerFor(picker, entry);
  const transitions = proposeTransition(manifest, nextManifest, picker, nextPicker, sources, entry);
  const updates = new Map([[manifestFile, nextManifest], [pickerFile, nextPicker]]);
  const receipts = JSON.parse(sources.get(receiptsFile));
  if (transitions.length !== receipts.transitions.length) updates.set(receiptsFile, {...receipts, transitions});
  result.status = 'acceptance-test-required';
  if (!verifyRequested) return result;
  sources.set(file, source);
  sources.set(bridgeFile, readRepoFile(bridgeFile));
  const patch = verify(entry, updates, sources, emitPatch);
  return emitPatch ? patch : {...result, status:'verified-locally', entry, picker:{file:pickerFile, href:'/' + file}};
}

export function main(args) {
  const [command, selector, ...flags] = args;
  if (command === 'workshop-link' && args.length === 1) {
    // Read the personal link from stdin. It never enters CLI history or registry changes.
    return json(workshopLink(readFileSync(0, 'utf8').trim()));
  }
  const verifyRequested = flags.includes('--verify');
  const emitPatch = flags.includes('--patch');
  if (!(command === 'audit' && args.length === 1 || command === 'plan' && selector
    && flags.every(flag => ['--verify', '--patch'].includes(flag))
    && new Set(flags).size === flags.length && (!emitPatch || verifyRequested))) {
    throw new Error('Usage: cli.mjs audit | plan <id|path|URL> [--verify [--patch]] | workshop-link');
  }
  const sources = new Map([manifestFile, pickerFile, pickerScript, receiptsFile].map(file => [file, readRepoFile(file)]));
  const manifest = JSON.parse(sources.get(manifestFile));
  const picker = JSON.parse(sources.get(pickerFile));
  validate(manifest);
  if (picker.version !== 1 || !Array.isArray(picker.entries)) throw new Error('Invalid board picker data.');
  if (command === 'audit') {
    const counts = {};
    for (const {boardCompatibility} of manifest.trainers) {
      counts[boardCompatibility] = (counts[boardCompatibility] ?? 0) + 1;
    }
    return json({total:manifest.trainers.length, counts, entries:manifest.trainers
      .filter(entry => !entry.supportsBoardMirror).map(auditEntry)});
  }
  const result = plan(selector, verifyRequested, emitPatch, sources, manifest, picker);
  return emitPatch ? result : json(result);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  try {
    process.stdout.write(main(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
