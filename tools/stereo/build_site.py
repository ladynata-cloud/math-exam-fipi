import json
import sys
from pathlib import Path
R=Path(__file__).resolve().parents[2];D=R/'stereo-course';A=D/'assets'
sys.path.insert(0, str(R/'tools'))
from public_navigator_preservation import SNIPPET
c=json.loads((D/'data/course.json').read_text());p=json.loads((D/'data/proofs.json').read_text())
proof_ids=[unit['proof'] for unit in c['units']]
assert len(proof_ids)==len(set(proof_ids))==39 and set(proof_ids)==set(p)
assert all(p[key]['id']==key for key in proof_ids)
scripts='<script>window.STEREO_COURSE='+json.dumps(c,ensure_ascii=False).replace('<','\\u003c')+';window.STEREO_PROOFS='+json.dumps(p,ensure_ascii=False).replace('<','\\u003c')+';</script>'
for name in ['space.js','viewer.js','task-scene-viewer.js','task-scenes.js','task-proof-scenes.js','practice.js','investigation-models.js','investigations.js','answer.js','tasks.js','store.js','math-text.js','app.js']:scripts+='<script>'+(A/name).read_text().replace('</script','<\\/script')+'</script>'
html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Атанасян 10–11 · Пространственная мастерская</title><meta name="description" content="Стереометрия по Атанасяну для 10–11 классов. Вращай модели многогранников, строй сечения, измеряй углы и обосновывай каждый шаг доказательства."><link rel="canonical" href="https://mathexam.space/stereo-course/"><style>'+(A/'style.css').read_text()+(A/'task-scenes.css').read_text()+(A/'investigations.css').read_text()+'</style></head><body><header class="topbar"><button id="home" class="brand">MathExam · 10–11</button><nav class="toplinks" aria-label="Курсы и прогресс"><details class="course-menu"><summary>Ещё</summary><div class="course-menu-links"><a href="/trainers/atanasyan-theory-2-10.html">Зачёт по теории · пункты 2–10</a><a href="textbook/">Задачник Атанасяна 10–11</a><a href="literacy/">Стереометрия с нуля</a><a href="../ege-profil/start/index.html">Профильный ЕГЭ</a><a href="../geometry-course/index.html">Геометрия 7–9</a><button id="export-progress">Скачать прогресс</button></div></details></nav></header><div class="container"><p id="storage-notice" class="warning" role="alert" hidden></p><main id="app"></main><footer>Авторские объяснения и задачи по темам учебника Атанасяна и др., 10–11 классы, 2024. Исследование модели помогает построить догадку; общее доказательство требует рассуждения. Сохраните файл прогресса для переноса на другое устройство.</footer></div>'+scripts+'</body></html>'
# Rebuild the public entry with the same two reviewed includes as the rollout.
html=html.replace('</head>', SNIPPET.decode('ascii')+'</head>', 1)
from seo_metadata import enrich_pages
html = enrich_pages({'/stereo-course/': html})['/stereo-course/']
(D/'index.html').write_text(html)
print('Built single-file course:',len(c['units']),'units;',len(p),'argument chains;',len(html.encode()),'bytes')
