"""Reproducible lessons with embedded learning code and the existing public navigator."""
import argparse,json,html,csv,io,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; D=ROOT/'geometry-course'; A=D/'assets'
sys.path.insert(0,str(ROOT/'tools'))
from public_navigator_preservation import SNIPPET, ROLLOUT
def publish(name,content):
 if name.startswith('atlas/'):
  content=content.replace('</title>','</title><link rel="canonical" href="https://mathexam.space/geometry-course/'+name+'">',1)
 if 'geometry-course/'+name in ROLLOUT['addedPages']:
  content=content.replace('</head>',SNIPPET.decode()+'</head>',1)
 (D/name).write_text(content)
c=json.loads((D/'data/course.json').read_text());proofs=json.loads((D/'data/proofs.json').read_text());units=c['units'];E=html.escape
research=json.loads((A/'investigations.js').read_text().split('const descriptions=',1)[1].split(';\n',1)[0])
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--lesson', choices=[unit['id'] for unit in units])
target = parser.parse_args().lesson
css=(A/'course.css').read_text()
def js(name):return '<script>'+((A/name).read_text()).replace('</script','<\\/script')+'</script>'
def data(name,obj):return '<script>window.'+name+'='+json.dumps(obj,ensure_ascii=False).replace('<','\\u003c')+';</script>'
def shell(title,body,scripts='',lesson=False,direct_home=False):
 up='../' if lesson else ''
 home='<a data-mathexam-home-link class="button" style="min-height:44px" href="/" target="_self">← На главную</a>' if direct_home else '<a href="'+('../../' if lesson else '../')+'">На главную</a>'
 masthead='<script defer src="/learning/site-return.js"></script>\n' if direct_home else ''
 export='<button id="export-progress" aria-label="Скачать прогресс"><span class="progress-full">Скачать прогресс</span><span class="progress-compact" aria-hidden="true">Прогресс ↓</span></button>' if lesson else '<button id="export-progress">Скачать прогресс</button>'
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(title)+' · MathExam</title><style>'+css+('h1,h2,h3{overflow-wrap:anywhere;min-width:0}input[type=file]{max-width:100%;min-width:0}.chapter-head>*{min-width:0}' if not lesson else '')+'</style>'+masthead+'</head><body><header class="topbar"><a class="brand" href="'+up+'index.html">MathExam <span class="muted">/ Геометрия</span></a><nav class="toplinks">'+home+'<a href="'+up+'index.html">Все темы</a><a href="'+up+'teacher-atlas.html">Учителю</a>'+export+'</nav></header><div class="container"><p id="storage-notice" class="warning" hidden role="alert"></p>'+body+'<footer>Авторские объяснения и задачи по темам учебника Атанасяна и др., 7–9 классы, 2023. Измерение на чертеже помогает исследовать; доказательство объясняет общий случай. Прогресс хранится в этом браузере — скачивай файл для переноса.</footer></div>'+scripts+'</body></html>'
# Explicit prerequisites: small bridges, not a forced linear course.
from prerequisites import PREREQUISITES as req

experiments={'trig-circle':'trig','trig-right':'trig','homothety':'scale','similarity':'scale','polygon-similarity':'scale','similarity-method':'scale','area-parallelogram':'area','area-triangle':'area','pythagoras':'pythagoras','translation-rotation':'rotation','movement':'rotation','central':'rotation','circle-position':'circle','perpendicular':'angles','parallel-angles':'angles','measure-angle':'angles'}
goals={'midpoint':'Построй середину AB, затем передвинь A и B. Почему равенство двух частей сохраняется?','bisector':'Построй биссектрису угла ACB: выбери A, C, B. Передвинь исходные точки и проверь две части угла.','perpendicular':'Проведи через C перпендикуляр к прямой AB. Поменяй положение точек: должен меняться рисунок, а не прямой угол.','median':'Построй середину AB и соедини её с C. Может ли медиана оказаться наклонной к стороне?','perpbisector':'Построй серединный перпендикуляр к AB только окружностями, пересечениями и прямой. Две окружности: центр A через B и центр B через A.','parallel':'Проведи через C параллельную AB. Передвинь A, B и C. Чем это отличается от линии, поставленной на глаз?','altitude':'Проведи высоту из C к прямой AB. Перемести C так, чтобы основание высоты оказалось на продолжении AB.','reflection':'Отрази C относительно прямой AB. Какой отрезок прямая AB делит пополам и под каким углом?','diagonal':'Проведи диагональ четырёхугольника. Передвинь доступные вершины: какие треугольники и равенства можно использовать?','midline':'Построй середины AC и BC, затем соедини их. Поменяй размеры треугольника и сравни новое построение с AB.','explore':'Передвинь доступные точки. Сформулируй, что изменилось, а что осталось неизменным. Попробуй предельное положение и объясни, когда привычная фигура перестаёт существовать.'}
for u in units:u['requires']=req.get(u['id'],[])
if not target:(D/'data/course.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n')
catalog=[{k:u[k] for k in ['id','title','grade','chapter','points','requires']} for u in units]
# Preserve established links and all earlier trainers.
if not target and not (D/'legacy7.html').exists():(D/'legacy7.html').write_text((D/'index.html').read_text())
legacy=[]
retained_labels={row['href']:row['title'] for row in json.loads((D/'data/legacy.json').read_text())}
from html.parser import HTMLParser
class Title(HTMLParser):
 def __init__(self):super().__init__();self.active=False;self.title=''
 def handle_starttag(self,t,a):
  if t=='title':self.active=True
 def handle_endtag(self,t):
  if t=='title':self.active=False
 def handle_data(self,d):
  if self.active:self.title+=d
for p in sorted((D/'trainers').glob('*.html')) if not target else []:
 s=p.read_text();s=s.replace(',user-scalable=no','').replace(', user-scalable=no','').replace('user-scalable=no,','').replace('user-scalable=no','').replace(',maximum-scale=1','').replace(', maximum-scale=1','') # Retained trainers are read-only inputs to this builder.
 parser=Title();parser.feed(s);legacy.append(dict(title=retained_labels.get('trainers/'+p.name,parser.title or p.stem),href='trainers/'+p.name))
if not target:(D/'data/legacy.json').write_text(json.dumps(legacy,ensure_ascii=False,indent=2)+'\n')
(D/'atlas').mkdir(exist_ok=True)
helptext='<details><summary>Нужна помощь с вычислениями?</summary><p><strong>Знаки.</strong> Разность a−(−b)=a+b. Квадрат отрицательного числа положителен: (−3)²=9.</p><p><strong>Дроби.</strong> 2/3+1/4=8/12+3/12=11/12. При делении умножай на обратную дробь: (2/3):(4/5)=5/6.</p><p><strong>Пропорция.</strong> Из a/b=c/d при ненулевых b,d следует ad=bc. Сначала сопоставь одинаковые роли сторон.</p><p><strong>Корни.</strong> √(a²)=модуль a. Длина положительна. √(a+b) обычно не равен √a+√b.</p><p><strong>Формулы.</strong> (a±b)²=a²±2ab+b², a²−b²=(a−b)(a+b).</p><p><strong>Единицы.</strong> 1 м=100 см, но 1 м²=10000 см². Сначала переведи к одним единицам.</p></details>'
area_modules={'area-basics':'area-fundamentals.js','pythagoras':'area-pythagoras.js','heron':'area-heron.js'}
area_units=('area-parallelogram','area-triangle','area-trapezoid',*area_modules)


# Chapter VIII is rendered in the seven existing documents, including file://.
similarity_units=[unit['id'] for unit in units if unit['chapter']==8]
def similarity_cards():
 lessons=json.loads((D/'textbook/data/course.json').read_text())['lessons']
 expected={'main':set(range(640,737)), 'theory':set(range(63,76)), 'selfcheck':set(range(1,19))}
 found={key:set() for key in expected}
 cards=[]
 for row in lessons:
  src=row['source']
  if src.get('chapter')!='VIII':continue
  kind=src['collection']
  n=int(src.get('point') or src['exercise'])
  part=int(row['id'].rsplit('-',1)[1])
  key='selfcheck-chapter-8' if kind=='selfcheck' else kind
  if row['id']!=f'atanasyan-7-9-{key}-{n}-part-{part}':raise ValueError(row['id'])
  if kind=='main':cards.append([n,part,src.get('subpart','')])
  elif part!=1:raise ValueError(row['id'])
  found[kind].add(n)
 if found!=expected or len(cards)!=133 or len({(n,p) for n,p,_ in cards})!=133:
  raise ValueError('Review updated chapter VIII numbering')
 return sorted(cards)

def similarity_lesson(lesson):
 hooks=[
  ('store=GeoStore.open(', 'store=SimStudy.openStore('),
  ('window.GeoProofDiagrams?.figure(P.id,step)', 'SimStudy.proof(P.id,step)'),
  # Keep the independent task in the atlas. After its first opening the
  # earlier guided problem has its own cursor, never a second score.
  ('function task(){return state.practiceVersion===1&&window.GeoPractice?.supports(U.id)?GeoPractice.task(U.id,state.seed):T.task(U.calc,state.seed);}',
   'function task(source=state){return SimStudy.prepareTask(source.practiceVersion===1&&window.GeoPractice?.supports(U.id)?GeoPractice.task(U.id,source.seed):T.task(U.calc,source.seed));}'),
  ('function newTask(redraw=true){state.seed++;','function newTask(redraw=true){SimStudy.park(state);state.seed++;'),
  ('function rememberTask(){const key=T.fingerprint(task());','function rememberTask(source=state){const key=T.fingerprint(task(source));'),
  ('if(state.stage===3)rememberTask();','if(state.stage===3)rememberTask(SimStudy.guided(state));'),
  ('if(n===3){rememberTask();if(state.currentTaskKey===T.fingerprint(task()))','if(n===3){if(state.currentTaskKey===rememberTask(SimStudy.guided(state)))'),
  ("if(a==='independent-start'){newTask(false);stage(4);}", "if(a==='independent-start'){if(!state.currentTaskKey)newTask(false);stage(4);}"),
  ('const t=task(),i=state.taskStep;', 'const w=SimStudy.guided(state),t=task(w),i=w.taskStep;'),
  ("taskFigure(t,state.stage===3?state.taskStep:0)+'<ol", "taskFigure(t,i)+'<ol"),
  ('if(a)a.value=state.draft;', 'if(a)a.value=(state.stage===3?SimStudy.guided(state):state).draft;'),
  ("if(e.target.id==='answer')state.draft=e.target.value;", "if(e.target.id==='answer')SimStudy.draft(state,e.target.value);"),
  ("const t=task(),mode=e.target.dataset.mode,", "const mode=e.target.dataset.mode,w=mode==='guided'?SimStudy.guided(state):state,t=task(w),"),
  ("root.querySelector('h2')?.focus({preventScroll:true});", "SimStudy.focusStage(root);"),
  ('const result=T.check(a,expected);','const result=SimStudy.check(a,expected);'),
  ("?t.steps[state.taskStep]?.answer", "?t.steps[w.taskStep]?.answer"),
  ("state.taskStep++;state.draft='';state.errors=0;if(state.taskStep===t.steps.length)", "w.taskStep++;w.draft='';w.errors=0;SimStudy.flush(w);if(w.taskStep===t.steps.length)"),
  ("state.errors++;feedback.className='feedback error';feedback.textContent='Проверь смысл шага: '+t.steps[state.taskStep].reason+(state.errors",
   "w.errors++;SimStudy.flush(w);feedback.className='feedback error';feedback.textContent='Проверь смысл шага. '+t.steps[w.taskStep].reason+(w.errors"),
  ("state.hints++;state.assisted=true;const s=task().steps[state.taskStep];", "state.hints++;const w=SimStudy.guided(state);if(w===state)state.assisted=true;const s=task(w).steps[w.taskStep];"),
  ("state.proofDone=[];save();render();", "state.proofDone=[];state.proof=false;save();render();"),
  ("save('proof_step');render();", "save('proof_step');render();SimStudy.focusStep(root);"),
  ("save('solved');render();","save('solved');render();SimStudy.focusStep(root);"),
  ("save('solved');}", "save('solved');SimStudy.scored(root,state);}"),
  ('data-action="next">Проверить на модели', 'data-action="prev">Проверить на модели'),
  ('!!state.research?.opened&&state.research.changed&&state.research.observation.trim().length>=10',
   'SimStudy.observed(state.research)'),
  ('GeoInvestigations.mount(', 'SimStudy.mount('),
  ("root.querySelector('h2')?.setAttribute", "SimStudy.render(root,state);root.querySelector('h2')?.setAttribute"),
  ('const first=!state.checked;state.checked=true;if(first)state.attempts++;',
   'const submitted=!state.checked,first=submitted&&SimStudy.freshAttempt(state);state.checked=true;if(submitted)state.attempts++;'),
  ("if(first&&!state.assisted&&!state.repeatedTask)state.independent++;", "if(!SimStudy.demo&&first&&!state.assisted&&!state.repeatedTask)state.independent++;"),
  ('Верно. Этот вариант решён с помощью или после исправления; для самостоятельной проверки возьми другой.',
   'Верно. Этот ответ уже проверен. Для новой самостоятельной попытки возьми другую задачу.'),
  ("f.querySelector('[data-close]').focus();", "f.querySelector('#sm-result').focus({preventScroll:true});"),
  ("document.body.appendChild(f);","SimStudy.finish(f);document.body.appendChild(f);"),
  ("U.bridge+(state.errors", "SimStudy.feedback(t,result.value,U.bridge)+(state.errors"),
 ]
 for old,new in hooks:
  if lesson.count(old)!=1:raise ValueError('Similarity lesson hook changed: '+old)
  lesson=lesson.replace(old,new)
 return lesson

def area_cards():
 # Keep the whole printed numbering (including subparts) with the book.
 lessons=json.loads((D/'textbook/data/course.json').read_text())['lessons']
 cards=[]
 for l in lessons:
  s=l['source']
  if s.get('chapter')!='VII':continue
  n=int(s.get('point') or s['exercise'])
  key={'theory':'theory-','selfcheck':'selfcheck-chapter-7-','main':'main-'}[s['collection']]
  part=int(l['id'].rsplit('-',1)[1])
  if l['id']!=f'atanasyan-7-9-{key}{n}-part-{part}':raise ValueError(l['id'])
  if key=='main-':cards.append([n,part,s.get('subpart','')])
 if len(cards)!=169 or len(set((n,p) for n,p,_ in cards))!=169 or {r[0] for r in cards}!=set(range(541,640)):
  raise ValueError('Review updated chapter VII exercise numbers')
 return sorted(cards)


search_entries=json.loads(Path(__file__).with_name('lesson_search.json').read_text())
unit_ids={u['id'] for u in units}
for key,entry in search_entries.items():
 if key not in unit_ids or entry['link'] not in unit_ids-{key}:
  raise ValueError('Invalid lesson search link for '+key)


def lesson_heading(unit):
 return search_entries.get(unit['id'],{}).get('heading',unit['title'])


def lesson_note(entry):
 # Native disclosure keeps the worked example available offline and out of the first prediction.
 return ('<details class="lesson-example"><summary>'+E(entry['question'])+'</summary>'
         '<p>'+E(entry['task'])+'</p>'
         '<details><summary>Сверить рассуждение</summary><p>'+E(entry['rule'])+'</p>'
         '<p>'+E(entry['example'])+'</p></details>'
         '<p><strong>А если изменить условие?</strong> '+E(entry['transfer'])+'</p>'
         '<details><summary>Проверить себя</summary><p>'+E(entry['check'])+'</p></details>'
         '<a href="'+E(entry['link'])+'.html">'+E(entry['label'])+'</a></details>')


def area_lesson(lesson):
 # Use the same state machine and proof dependencies. Only these six
 # standalone documents need the additional displays and a demo-only store.
 hooks=[
  ('store=GeoStore.open(', 'store=AreaStudio.openStore('),
  ('GeoInvestigations.mount(', 'AreaStudio.mount('),
  ('window.GeoProofDiagrams?.figure(P.id,step)', 'AreaStudio.proofFigure(step)'),
  ('window.GeoTaskDiagrams?.figure(U,t,', 'AreaStudio.taskFigure(U,t,'),
  ("root.querySelector('h2')?.setAttribute", "AreaStudio.render(root,state);root.querySelector('h2')?.setAttribute"),
  ("root.addEventListener('input',e=>{", "root.addEventListener('input',e=>{if(e.target.closest('.atx-root'))return;"),
  ("document.body.appendChild(f);", "AreaStudio.finish(f);document.body.appendChild(f);"),
  ("function stage(n){", "function stage(n){AreaStudio.pause();"),
 ]
 for old,new in hooks:
  if lesson.count(old)!=1:
   raise ValueError('Area lesson hook changed: '+old)
  lesson=lesson.replace(old,new)
 return lesson

for u in units:
 if target and u['id'] != target: continue
 source='; '.join('п. '+str(s['point'])+' «'+s['title']+'», с. '+str(s['page']) for s in u['source'])
 prereq=''.join('<a href="'+x+'.html">'+E(next(z['title'] for z in units if z['id']==x))+'</a>' for x in u['requires']) or '<p>Можно начинать без предыдущих уроков.</p>'
 entry=search_entries.get(u['id'])
 note=lesson_note(entry) if entry else ''
 sidebar='<aside class="panel sidebar">'+note+'<p class="eyebrow">Путь к пониманию</p><h3>Если есть пробел</h3>'+prereq+'<p>Открой нужную тему, затем вернись кнопкой браузера: текущий шаг сохраняется.</p>'+(helptext if u['id']!='angles' else '')+'<details><summary>Связь с учебником</summary><p>'+E(source)+'</p><p>Разборы и числовые варианты авторские. Это не сборник решений всех упражнений.</p></details><a href="../legacy7.html">Ранее созданные тренажёры 7 класса</a></aside>'
 body='<div class="lesson-head"><p class="eyebrow">'+str(u['grade'])+' класс · глава '+str(u['chapter'])+'</p><h1>'+E(lesson_heading(u))+'</h1><span class="pill">Двигаем → строим → объясняем</span></div><nav class="stage-nav" aria-label="Этапы урока"></nav><div class="layout"><section class="panel" id="lesson"></section>'+sidebar+'</div>'
 investigation=goals[u['goal']]
 if u['id']=='angles':
  investigation='У угла ACB вершина C. Потяни A вдоль луча CA, затем поверни луч. В каком случае изменился угол? Запиши, почему ∠ACB можно назвать ∠BCA.'
 elif u['goal']=='altitude' and u['figure']=='right':
  investigation='Проведи высоту из вершины прямого угла C к гипотенузе AB. Двигай C: почему основание высоты остаётся внутри AB? Какие два меньших прямоугольных треугольника получились?'
 elif u['goal']=='altitude' and u['figure']=='iso':
  investigation='Проведи высоту из вершины C к основанию AB равнобедренного треугольника. Двигай вершины: какие ещё роли выполняет эта высота? Объясни, почему основание высоты делит AB пополам.'
 cfg=dict(unit=u,proof=proofs[u['proof']],topicProof=proofs.get(u.get('topicProof')),catalog=catalog,investigation=investigation,experiment=experiments.get(u['id']))
 lesson_assets = ['geometry.js','lab.js','experiments.js','tasks.js','practice.js','investigations.js','proof-diagrams.js','task-diagrams.js','store.js']
 if u['id']=='midline': lesson_assets.append('midline-diagram.js')
 if u['id']=='area-triangle': lesson_assets.append('area-triangle-proof.js')
 if u['id']=='angles': lesson_assets.append('angle-notation.js')
 # Embed the topic's optional paper exercise into the finish screen, including offline.
 continuation=''
 if u['id']=='chords-tangent':
  fragment=(Path(__file__).parent/'templates/tangent-book-practice.html').read_text()
  continuation=' '.join(line.strip() for line in fragment.splitlines()).replace('\\','\\\\').replace("'", "\\'")
 lesson=js('lesson.js').replace('<!--written-continuation-->',continuation)
 practice_marker='(/* independent-practice-feedback */ U.bridge)'
 if u['calc'] in ('inscribed','tangent'):
  lesson_assets.append('independent-practice-feedback.js')
  lesson=lesson.replace(practice_marker,'independentPracticeFeedback(U.calc,t,result.value)')
 else:
  lesson=lesson.replace(practice_marker,'U.bridge')
 if u['id']=='chords-tangent':
  lesson_assets.append('proof-sketch.js')
  proof_mount="GeoLab.mount(el,{figure:'triangle',goal:'explore'},()=>{});"
  if lesson.count(proof_mount)!=1:
   raise ValueError('The proof sketch mount changed in the tangent lesson')
  lesson=lesson.replace(proof_mount,"GeoProofSketch.mount(el);")
 if u['id'] in area_units:
  lesson_assets.extend(['area-model.js','area-transfer.js'])
  if u['id']=='area-triangle': lesson_assets.append('area-triangle-relations.js')
  cfg['areaCards']=area_cards()
  if u['id'] in area_modules: lesson_assets.append(area_modules[u['id']])
  lesson_assets.extend(['area-park.js','area-chapter.js','area-studio.js'])
  lesson=area_lesson(lesson)
 if u['id'] in similarity_units:
  cfg['simCards']=similarity_cards()
  cfg['simUnits']=[row for row in catalog if row['chapter']==8]
  # Use the local MathExam QR encoder so class links work without a network call.
  lesson_assets.extend(['sim-foundations.js','sim-applications.js','sim-trig.js',
                        'sim-practice.js','sim-reserve.js','sim-records.js','sim-lighthouse.js','sim-chapter.js','sim-screen.js','sim-order.js','sim-motion.js','sim-study.js'])
  lesson=similarity_lesson(lesson)
 scripts=data('COURSE_CONFIG',cfg)+''.join(js(f) for f in lesson_assets)+lesson
 if u['id'] in similarity_units:
  # A failed read of the shared journal must never turn the first start
  # event into a write of an empty journal over all the other lessons.
  hook='function persist(){try{localStorage.setItem(KEY,JSON.stringify(memory));'
  if scripts.count(hook)!=1:raise ValueError('Review the chapter VIII journal write guard')
  scripts=scripts.replace(hook,hook.replace('try{','if(readWarning)return false;try{'))
  hook='try{const raw=localStorage.getItem(LEGACY),old='
  if scripts.count(hook)!=1:raise ValueError('Review the chapter VIII legacy progress mirror')
  scripts=scripts.replace(hook,'if(persisted)'+hook)
  # A concurrent tab can submit between the lesson's check and the merge.
  hook="if(['independent','attempts','hints'].includes(k)){"
  if scripts.count(hook)!=1:raise ValueError('Review the chapter VIII simultaneous attempt guard')
  scripts=scripts.replace(hook,hook+"if(k==='independent'&&local.currentTaskKey===remote.currentTaskKey&&(remote.assisted||remote.checked||remote.repeatedTask))continue;")
 title=u['title']
 if entry:
  title=entry['title']+' · '+str(u['grade'])+' класс'
  if u['id'] in area_units:
   # The studio rebuilds the heading as a chapter link. Keep the original h1 text.
   anchor='href="#chapter">Площадь <span>'
   if scripts.count(anchor)!=1: raise ValueError('Area studio heading changed')
   scripts=scripts.replace(anchor, """href="#chapter">'+bar.querySelector('h1').innerHTML+' <span>""")
 page=shell(title,body,scripts,True)
 if entry:
  page=page.replace('</title>','</title><meta name="description" content="'+E(entry['description'])+'">',1)
 if u['id'] in similarity_units:
  licence=(ROOT/'learning/vendor/qrcode-generator.LICENSE.txt').read_text().replace('*/','* /')
  qr_source=(ROOT/'learning/qr.js').read_text().replace('</script','<\\/script')
  qr='<script>/*'+licence+'*/\n'+qr_source+'</script>'
  page=page.replace('<script>window.COURSE_CONFIG=',qr+'<script>window.COURSE_CONFIG=',1)
  page=page.replace('</style>',(A/'sim-study.css').read_text()+'</style>',1)
 if u['id'] in area_units:
  page=page.replace('</style>',(A/'area-studio.css').read_text()+(A/'area-chapter.css').read_text()+'</style>',1)
 if u['id'] in ('area-triangle','area-parallelogram'):
  page=page.replace('</style>','@media(max-width:420px){.lesson-head h1{font-size:clamp(25px,7vw,30px);overflow-wrap:anywhere}}</style>',1)
 if u['id']=='angles':
  page=page.replace('</style>',(A/'angle-notation.css').read_text()+'</style>',1)
  page=page.replace('Двигаем → строим → объясняем','Находим вершину и стороны')
 if u['id']=='area-parallelogram':
  page=page.replace('</body>','<script src="../../ege-baza/return-to-course.js"></script></body>',1)
 publish(f"atlas/{u['id']}.html",page)
if target: raise SystemExit(0)
art='''<svg viewBox="0 0 500 340" aria-hidden="true"><defs><pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#ffffff25"/></pattern></defs><rect width="500" height="340" fill="url(#dots)"/><path d="M85 270 L420 270 L240 55 Z" fill="#77bd9f25" stroke="#e8f1db" stroke-width="2.5"/><path d="M240 55L252 270M169 162L330 162" stroke="#f4bc70" stroke-width="2.5" stroke-dasharray="7 7"/><circle cx="240" cy="55" r="11" fill="#f3ba70"/><circle cx="85" cy="270" r="8" fill="#91cdbb"/><circle cx="420" cy="270" r="8" fill="#91cdbb"/><circle cx="169" cy="162" r="7" fill="#91cdbb"/><circle cx="330" cy="162" r="7" fill="#91cdbb"/><g fill="#fff9ea" font-family="system-ui" font-size="20"><text x="62" y="298">A</text><text x="426" y="298">B</text><text x="250" y="42">C</text><text x="139" y="158">M</text><text x="341" y="158">N</text></g><text x="245" y="322" text-anchor="middle" fill="#b8d5d1" font-size="14" font-family="system-ui">Не просто увидеть. Понять почему.</text></svg>'''
body='<section class="hero"><div><p class="eyebrow">Атанасян · геометрия 7–9</p><h1>Геометрия,<br>которую можно<br>исследовать.</h1><p class="lead">Двигай точки, создавай построения, проверяй догадки. Учись объяснять каждый шаг — и постепенно обходиться без подсказок.</p><div class="row"><a class="button primary" href="atlas/segments.html">Начать с основ →</a><a class="button" href="#course">Выбрать тему</a><a class="button" href="textbook/">Задачи по номерам учебника →</a><a class="button" href="../stereo-course/index.html">Атанасян 10–11 →</a><a class="button" href="/downloads/trainers/geometry-course/geometry-course-package.zip">Скачать курс (ZIP)</a><a class="button" href="first-steps/">7 класс: от начала до построений →</a><a class="button" href="ichenskaya-7-works/">7 класс: самостоятельные и контрольные →</a></div><div class="stats"><div class="stat"><strong>63</strong><span>темы курса</span></div><div class="stat"><strong>137</strong><span>пунктов в карте</span></div><div class="stat"><strong id="independent-count">0</strong><span>тем решено самостоятельно</span></div></div></div><div class="hero-art">'+art+'</div></section><section class="panel"><div class="row"><span class="pill">01 Исследование</span><span class="pill">02 Понимание</span><span class="pill">03 Обоснование</span><span class="pill">04 Своя задача</span></div><p>Карта охватывает все главы издания 2023 года. В каждой теме — свой опыт: прогноз, изменение модели и вывод; затем объяснение, обоснование и самостоятельная практика. Ещё 70 ранее созданных тренажёров доступны отдельно. Полнота карты не означает, что здесь разобрано каждое упражнение учебника.</p></section><div class="filters" id="course"><button class="on" data-grade="all">Все классы</button><button data-grade="7">7 класс</button><button data-grade="8">8 класс</button><button data-grade="9">9 класс</button><input id="search" type="search" aria-label="Найти тему" placeholder="Тема или пункт, например 27"><div class="row" style="flex-basis:100%"><span id="matches" role="status"></span><button id="reset-search" hidden>Сбросить фильтры</button></div></div>'
for chapter,title in enumerate(c['chapters'],1):
 body+='<section class="chapter"><div class="chapter-head"><span class="chapter-number">ГЛАВА '+str(chapter).zfill(2)+'</span><h2>'+E(title)+'</h2></div><div class="cards">'
 for u in [u for u in units if u['chapter']==chapter]:
  description = 'Найди вершину и стороны на рисунке, затем назови тот же угол в обратном порядке.' if u['id']=='angles' else research[u['id']]['action'].split('. ')[0].rstrip('.')+'.'
  if u['id'] in search_entries:
   description=description.rstrip('.')+'.'
   if u['title'] not in lesson_heading(u):
    description=u['title']+'. '+description
  pts=', '.join(map(str,u['points']));body+='<article class="card course-card" data-id="'+u['id']+'"><span class="eyebrow">'+str(u['grade'])+' класс · п. '+pts+'</span><h3><a href="atlas/'+u['id']+'.html">'+E(lesson_heading(u))+'</a></h3><p>' +E(description)+'</p><div class="card-bottom"><span class="status">Можно начать</span><a href="atlas/'+u['id']+'.html" aria-label="Открыть '+E(lesson_heading(u))+'">Открыть →</a></div></article>'
 body+='</div></section>'
body+='<section class="panel"><h2>Перенести свою работу</h2><p>Скачай прогресс в верхнем меню. На другом устройстве выбери этот файл. В нём также сохраняются наблюдения и письменные доказательства.</p><label>Загрузить файл прогресса<input id="import-progress" type="file" accept=".json,application/json"></label><p id="import-result" role="status"></p><details><summary>Ещё 70 тренажёров: наложения, перегибы, построения</summary><div class="legacy-list">'+''.join('<a href="'+x['href']+'">'+E(x['title'])+'</a>' for x in legacy)+'</div></details><details><summary>Как повторять и работать с группой</summary><p>Первый проход: догадка → построение → разбор. Через день: новая задача без подсказки. Через неделю: объяснение без карточек и изменение чертежа. Учитель собирает файлы прогресса и читает письменные работы в отдельной панели.</p><a href="teacher-atlas.html">Открыть панель учителя</a></details></section>'
# Keep the existing public entry's reviewed SEO metadata in its generated source.
CATALOG_HEAD = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Геометрия 7–9 классов по Атанасяну: интерактивный курс | MathExam</title>\n<meta name="description" content="Геометрия по темам Атанасяна для 7–9 классов: двигайте точки, выполняйте построения, разбирайте доказательства и решайте задачи с подсказками.">\n<link rel="canonical" href="https://mathexam.space/geometry-course/">\n<meta property="og:type" content="website">\n<meta property="og:title" content="Геометрия 7–9 классов по Атанасяну: интерактивный курс | MathExam">\n<meta property="og:description" content="Геометрия по темам Атанасяна для 7–9 классов: двигайте точки, выполняйте построения, разбирайте доказательства и решайте задачи с подсказками.">\n<meta property="og:url" content="https://mathexam.space/geometry-course/">\n<meta property="og:site_name" content="MathExam">\n<meta property="og:locale" content="ru_RU">\n<meta name="twitter:card" content="summary">\n<meta name="twitter:title" content="Геометрия 7–9 классов по Атанасяну: интерактивный курс | MathExam">\n<meta name="twitter:description" content="Геометрия по темам Атанасяна для 7–9 классов: двигайте точки, выполняйте построения, разбирайте доказательства и решайте задачи с подсказками."><style>'
catalog_html = shell('Геометрия, которую можно исследовать',body,data('CATALOG',catalog)+js('store.js')+js('catalog.js'))
catalog_html = catalog_html.replace('<a href="index.html">Все темы</a>', '<a href="#course" id="all-topics">Все темы</a>')
publish('index.html',CATALOG_HEAD + catalog_html.split('<style>', 1)[1])
teacher='<div class="lesson-head"><p class="eyebrow">Для занятий с группой</p><h1>Смотреть на рассуждение,<br>а не только на ответ.</h1><p>Открой файлы учеников и сравни самостоятельные попытки, наблюдения и доказательства. Данные читаются здесь, в браузере; страница их никуда не отправляет.</p></div><section class="panel"><label>Файлы работ<input id="report-files" type="file" accept=".json,application/json" multiple></label><div class="row" style="margin-top:20px"><button id="local-report">Показать работу этого браузера</button><button id="clear-reports">Очистить просмотр</button></div><p id="report-error" role="alert"></p><details open><summary>Как читать результат</summary><p>«Разбор решён» означает работу с опорой. «Первая попытка» засчитывается только без открытой помощи в этом варианте. Письменное доказательство требует проверки учителем: текст не оценивается автоматически. Журнал предназначен для обучения, не для защищённого экзамена.</p><p>Для одного занятия выберите один узел. Начните с контрпримера, дайте время на собственный чертёж, обсудите назначение дополнительной линии и только затем откройте карточки. На следующем занятии предложите восстановить рассуждение без них.</p></details></section><div id="reports"></div>'
(D/'teacher-atlas.html').write_text(shell('Работы учеников',teacher,data('CATALOG',catalog)+js('store.js')+js('teacher.js')+'<script>document.getElementById("export-progress").hidden=true;</script>',direct_home=True))
# All source points have a visible route, but assessment scope is explicitly narrower.
f=io.StringIO();w=csv.writer(f,lineterminator='\n');w.writerow(['point','chapter','printed_page','source_title','unit','lesson','practice_type','proof_argument'])
for u in units:
 for s in u['source']:w.writerow([s['point'],s['chapter'],s['page'],s['title'],u['id'],'atlas/'+u['id']+'.html',u['calc'],u.get('topicProof',u['proof'])])
(D/'data/coverage.csv').write_text(f.getvalue())
print('Built',len(units),'standalone lessons, catalog, teacher; retained',len(legacy),'legacy trainers')
