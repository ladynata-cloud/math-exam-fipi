// HTML для автономной печати. В ученические версии ключи не попадают.
import { pathToFileURL } from "node:url";
import { WORKSHEETS_5_7 } from "./templates-5-7.mjs";
import { validateAllWorksheets } from "../../scripts/validate-raboty-invariants.mjs";

function escape(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const styles = `
:root{color-scheme:light;color:#142c30;background:#f1f6f6;font:17px/1.5 system-ui,sans-serif}
*{box-sizing:border-box}
body{max-width:1050px;margin:0 auto;padding:clamp(14px,3vw,36px)}
h1,h2{line-height:1.17;margin:0 0 .5em;letter-spacing:-.025em}
h1{font-size:clamp(24px,4vw,36px)} h2{font-size:21px}
a{color:#116054;text-underline-offset:3px}
p{margin:0 0 12px}
nav{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 22px}
nav a,button{font:inherit;font-weight:600;font-size:15px;display:inline-flex;align-items:center;justify-content:center;padding:10px 15px;border:1px solid #99bcb5;border-radius:8px;background:white;color:#12574e;cursor:pointer;text-decoration:none;min-height:44px}
button{background:#12574e;color:white;border-color:#12574e}
:focus-visible{outline:3px solid #b8591c;outline-offset:4px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:16px}
article{min-width:0;border:1px solid #c4d8d6;background:white;border-radius:14px;padding:clamp(15px,3vw,28px)}
.kicker{font-size:.83em;color:#126153;font-weight:700}
ol{padding-left:1.6em;margin:0}
li{margin:0 0 .8em}
.teacher p,.teacher h2{margin-bottom:5px}
.teacher .rubric{border-left:3px solid #12574e;padding-left:10px}
li::marker{font-weight:bold;color:#12574e}
small{white-space:nowrap;color:#425860}
.identity{display:none}
.keys{display:block} .keys article{margin-bottom:12px} .answers{font-weight:650;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(110px,100%),1fr));gap:4px}
@page{size:A4;margin:10mm}
@media print{
  :root{color:black;background:white;font:10pt/1.25 Arial,sans-serif}
  body{padding:0;margin:0}
  header,nav{display:none}
  .teacher header{display:block}
  .teacher h1{font-size:14pt}
  .teacher .kicker{font-size:10pt}
  .teacher h2{font-size:11pt}
  .teacher .answers{grid-template-columns:repeat(4,1fr)}
  .teacher h2,.teacher .keys p{margin:0 0 1mm}
  .teacher .diary{margin-top:4mm}
  main{grid-template-columns:1fr 1fr;gap:4mm}
  article{padding:4mm;border:1px dashed #84989a;border-radius:0;break-inside:avoid;height:135mm}
  h2{font-size:11.5pt;margin-bottom:2mm}
  .compact li{margin-bottom:2.5mm;font-size:10.5pt}
  p,li{margin:0 0 1.8mm}
  .identity{display:block}
  .work main{display:block}
  .work article{height:136mm;margin:0 0 1mm}
  .work article:nth-child(2){break-after:page}
  .work article ol{height:calc(100% - 22mm);display:flex;flex-direction:column}
  .work li{flex:1;margin-bottom:1mm;border-bottom:1px dotted #94a3a8;padding-bottom:3mm}
  .work.geometry article{height:273mm;break-after:page;font-size:12pt}
  .keys article{height:auto;margin:0;padding:2mm;border:none;border-bottom:1px solid #cad5d5}
}`;

export function renderWorksheetHtml(worksheetId, mode = "compact") {
  const ws = WORKSHEETS_5_7.find(item => item.id === worksheetId);
  if (!ws || !["compact", "work", "keys"].includes(mode)) {
    throw new Error(`Неизвестный комплект или формат: ${worksheetId}, ${mode}`);
  }
  const { ok, errors } = validateAllWorksheets([ws]);
  if (!ok) throw new Error(errors.join("\n"));

  const title = escape(ws.title);
  const total = ws.slots.reduce((sum, task) => sum + task.points, 0);
  const meta = `${escape(ws.grade)} · ${ws.durationMin} минут · ${total} б.`;
  const keys = mode === "keys";
  const geometry = ws.id === "triangles-congruence";
  const rubric = ws.slots.every(task => task.points === 1)
    ? "За каждое верно выполненное задание поставьте 1 балл."
    : "За задание на 2 балла дайте 1 балл за обоснованный ход и 1 балл за верный результат. Задания на 1 балл зачтите при полном выполнении.";
  const material = ws.id !== "arith-decimals";
  const canonical = material ? `materialy/${ws.slug}/4-varianta/list.html` : `raboty/${ws.slug}/`;
  const body = keys ? ws.slots.map(slot => `
    <article><h2>№ ${slot.num} · ${slot.points} б.</h2>
      <p class="answers">${slot.variants.map((v, i) => `<span>В${i + 1} · ${escape(v.answer)}</span>`).join("")}</p>
      <p>${escape(slot.teacherTrap)}</p></article>`).join("") : [0, 1, 2, 3].map(i => `
    <article>
      <p class="kicker">Вариант ${i+1} · ${meta}</p>
      <h2>${title}</h2>
      <p class="identity">Имя _______________________ Класс _____</p>
      <ol>${ws.slots.map(slot => `
        <li>${escape(slot.variants[i].prompt)} <small>[${slot.points} б.]</small></li>`).join("")}
      </ol>
    </article>`).join("");

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="https://mathexam.space/pedagogam/${canonical}">
<title>${title} · ${keys ? "Ответы" : "Четыре варианта"} | MathExam</title>
<style>${styles}</style>
</head>
<body class="${keys ? "teacher" : mode}${geometry ? " geometry" : ""}">
<header>
<p class="kicker">MathExam · ${escape(ws.kindLabel)}</p>
<h1>${title}</h1>
<p>${meta} · ${keys ? "Лист учителя" : "Четыре варианта"}</p>
${keys ? `<p class="rubric">${rubric}</p>` : ""}
</header>
<nav aria-label="Печать и PDF">
<button type="button" onclick="window.print()">Печать А4</button>
${material && !keys ? `<a href="compact.pdf" download>4 варианта на листе</a>
<a href="zadaniya.pdf" download>С местом для решения</a>
<a data-role="teacher-only" href="otvety.pdf" download>Ответы и критерии</a>` : ""}
<a data-mathexam-home-link href="/" target="_self">На главную MathExam</a>
</nav>
<main${keys ? ' class="keys"' : ""}>${body}</main>
${keys ? `<p class="diary"><strong>Вопрос для домашней работы.</strong> ${escape(ws.diaryPrompt)}</p>` : ""}
<script>
if (location.protocol === "file:") document.querySelector("[data-mathexam-home-link]").href = "https://mathexam.space/";
const query = new URLSearchParams(location.search);
if (["class", "projector"].includes(query.get("mode")) || ["wl","class","student","clean","embed","projector"].some(k => query.get(k) === "1")) {
  document.querySelector("nav").remove();
}
</script>
</body>
</html>
`;
}

// Один проверенный снимок для построения HTML, PDF и общего архива.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const kits = WORKSHEETS_5_7.filter(ws => ws.id !== "arith-decimals");
  console.log(JSON.stringify(kits.map(ws => ({ ...ws, html: renderWorksheetHtml(ws.id) }))));
}
