// Search only the lesson index and the selected textbook references.
// Page numbers restart in the second part. A nearby heading is not an exact exercise match.
(function(root){
'use strict';
const L=root.P5Lab, topics=root.PetersonWorkshopData?.topics;
if(!L?.topics||!topics?.length)return;
const aliases={
 p01:'скобки буквы буквенные выражения',p02:'скобки подстановка числовые выражения',
 p03:'условие текстовые задачи схема уравнение',p04:'текстовые задачи схема уравнение',p05:'подбор пробы уравнение',
 p06:'логика задачи перебор комбинации варианты все способы дерево цифры комбинаторика',
 p07:'логика задачи правда ложь истина истинные ложные верные неверные отрицание',
 p08:'логика задачи контрпример опровержение все каждый',p09:'логика задачи существует гарантия',
 p10:'логика задачи доказательство докажи доказать рассуждение пример контрпример',
 p11:'обозначения переменная буквенные выражения уравнение',p12:'делимость множители',
 p13:'простое составное число',p14:'доказательство признаки делимости произведение',p15:'доказательство признаки делимости сумма разность',
 p16:'последняя цифра четные нечетные числа четность',p17:'сумма цифр',p18:'факторизация разложение на множители',
 p19:'нод взаимно простые',p20:'нок общие кратные',p21:'степени квадрат куб показатель',
 p22:'распределительное свойство',p23:'логика задачи следствие равносильные условия если то',p24:'логика задачи определение понятие',
 p25:'обыкновенные дроби правильные неправильные смешанные числа доли числитель знаменатель',
 p26:'обыкновенные дроби сокращение сократить расширение общий знаменатель',p27:'обыкновенные дроби общие разные знаменатели',
 p28:'обыкновенные дроби общие разные знаменатели',p29:'обыкновенные дроби смешанные числа заем',
 p30:'обыкновенные дроби произведение',p31:'обыкновенные дроби обратная дробь',
 p32:'обыкновенные дроби скобки',p33:'текстовые задачи целое часть доли',p34:'текстовые задачи целое остаток доли',
 p35:'дроби текстовые задачи производительность бассейн трубы',p36:'десятичные дроби разряды запятая',
 p37:'перевод дробей',p38:'десятичные дроби округлить округление',p39:'знаки больше меньше',
 p40:'запятая',p41:'запятая',p42:'запятая',p43:'запятая'
};
const normalize=s=>String(s??'').toLowerCase().replace(/ё/g,'е').replace(/%/g,' процент ').trim();
const words=s=>normalize(s).match(/[а-яa-z0-9]+/g)||[];
const stems=[
 'логик','логич','доказательств','утверждени','высказывани','контрпример','перебор','равносильн',
 'делител','делимост','дроб','десятичн','обыкновенн','смешанн','числител','числ','цел','сравн',
 'округл','процент','задач','знаменател','выражени','степен','сложени','вычитани','умножени','делени',
 'разряд','кратн','част','дол','букв','признак','вариант','способ','истин','отрицани','множител',
 'разн','общ','четн','нечетн','ложн','верн','неверн'
];
function stem(word){
 const base=stems.find(start=>word.startsWith(start));
 return base==='логич'?'логик':base||word;
}
const lessons=L.topics.map((l,i)=>{
 const t=topics.find(t=>t.id===l.id);
 const terms=words([l.title,t?.goal,aliases[l.id]].join(' '));
 const next=L.topics[i+1];
 const tasks=l.tasks.map((q,index)=>{
  const number=normalize(q.source.number);
  const match=/^(\d+)(?:\s*\(([\dа-я]+)\)|([а-я]))?/.exec(number);
  return {index,id:l.id,part:l.part,reference:q.source.reference,page:q.source.page,
   n:Number(match?.[1]),sub:match?.[2]||match?.[3]||''};
 });
 return {id:l.id,part:l.part,page:l.page,tasks,terms,stems:terms.map(stem),
  end:next?.part===l.part?next.page-1:Math.max(l.page,...tasks.map(t=>t.page))};
});
function findTopics(query,filter='all'){
 const raw=normalize(query).slice(0,160);
 const partMatch=/(?:^|[\s,;:])ч(?:асть)?\.?\s*([12])(?=$|[\s,;:№])/.exec(raw)||
  /^([12])\s*(?:часть|ч\.?)(?=$|[\s,;:№])/.exec(raw);
 const part=partMatch?Number(partMatch[1]):0;
 const q=raw.replace(partMatch?.[0]||'',' ').replace(/^[,;:\s]+|[,;:\s]+$/g,'');
 const page=/(?:^|[\s,;:])(?:с|стр|страница|странице)\.?\s*(\d{1,4})(?=$|[\s,;:№])/.exec(q);
 const rest=q.replace(page?.[0]||'',' ').replace(/^[,;:\s]+|[,;:\s]+$/g,'');
 const exercise=/^(?:№|номер|задание|задача|упр\.?|упражнение)?\s*(\d{1,4})(?:\s*(?:\(([а-я]|\d{1,3})\)|([а-я])))?$/.exec(rest);
 const topic=/^(?:тема|p)\s*(\d{1,2})$/.exec(q);
 const plus=/^(?:(?:нестандартн|олимпиадн)[а-я]*(?:\s+задач[а-я]*)?|петерсон\s*(?:\+|плюс)|задачи со зв[её]здочкой)$/.test(q);
 const terms=words(q).filter(x=>!['по','при','и','как','что','такое','найти','на','с','из','об','о','в','за'].includes(x));
 const result={ids:[],exercises:[],part,page:page?Number(page[1]):null,number:exercise?Number(exercise[1]):null,plus};
 if(page&&rest&&!exercise)return result;
 for(const l of lessons){
  if(part && part!==l.part)continue;
  if(filter==='start'?Number(l.id.slice(1))>11:filter!=='all'&&String(l.part)!==String(filter))continue;
  if(exercise){
   const sub=exercise[2]||exercise[3];
   const found=l.tasks.filter(t=>t.n===result.number&&(!sub||sub===t.sub)&&(!page||t.page===result.page));
   if(!found.length)continue;
   result.exercises.push(...found);
  }else if(page){
   if(result.page<l.page||result.page>l.end)continue;
   result.exercises.push(...l.tasks.filter(t=>t.page===result.page));
  }else if(plus){
   if(!L.plusTopics?.includes(l.id))continue;
  }else if(topic){
   if(Number(l.id.slice(1))!==Number(topic[1]))continue;
  }else if(q){
   if(!terms.length||q.includes('№')||!terms.every(w=>/^\d+$/.test(w)?l.terms.includes(w):
    l.terms.some(t=>t.startsWith(w))||l.stems.includes(stem(w))))continue;
  }
  result.ids.push(l.id);
 }
 return result;
}
L.findTopics=findTopics;
L.matchTopics=query=>findTopics(query).ids;
})(globalThis);
