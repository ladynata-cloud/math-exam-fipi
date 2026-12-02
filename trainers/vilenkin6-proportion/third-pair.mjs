const direct = 'прямая';
const inverse = 'обратная';
const neither = 'ни та ни другая';
const relationNames = [direct, inverse, neither];
const sameIndicator = 'Сравни с третьей парой тот же показатель, который сравнивал у первых двух.';

const cases = [
  {key:'a', label:'1. Три измерения', x:[2,4,5], y:[6,12,15], guess:direct, result:direct, conclusion:'Во всех трёх парах y = 3x. Зависимость прямая.'},
  {key:'b', label:'2. Три новых измерения', x:[2,3,6], y:[18,12,6], guess:inverse, result:inverse, conclusion:'Во всех трёх парах x · y = 36. Зависимость обратная.'},
  {key:'c', label:'3. Проверь без таблицы вычислений', x:[2,4,5], y:[6,12,16], guess:direct, result:neither, evidence:'3;16/5', conclusion:'Частное изменилось с 3 до [[16/5]], а произведения первых двух пар равны 12 и 48. Ни одно правило не выполняется для всей таблицы.'},
  {key:'d', label:'4. Вернись через день', x:[2,3,6], y:[24,16,9], guess:inverse, result:neither, evidence:'48;54', conclusion:'Произведение изменилось с 48 до 54, а частные первых двух пар равны 12 и [[16/3]]. Ни одно правило не выполняется для всей таблицы.'}
];

function makeTask(data) {
  const {key,label,x,y,guess,result,evidence} = data;
  const steps = [{
    prompt:'Какую зависимость можно предположить по первым двум парам?',
    answer:guess, answerType:'text', choices:relationNames.slice(0,2),
    hint:'Сравни значения частного и произведения для первых двух пар.',
    explain:'Прогноз по двум парам ещё нужно проверить.'
  }];
  if (evidence) {
    steps.push({
      prompt:'Для проверки прогноза выбери частное или произведение. Запиши его для первой и третьей пар в этом порядке, через точку с запятой.',
      answer:evidence, answerType:'ordered-pair', hint:sameIndicator,
      explain:'Один и тот же показатель у первой и третьей пар различается.'
    });
  } else {
    for (const measure of ['ratio','product']) {
      x.forEach((v,i) => {
        const ratio = measure === 'ratio';
        steps.push({
          prompt:'Пара ' + (i+1) + '. Вычисли ' + (ratio ? '[[y/x]].' : 'x · y.'),
          answer:String(ratio ? y[i]/v : v*y[i]), measure, column:i,
          hint:ratio ? 'Раздели нижнее число этой пары на верхнее.' : 'Перемножь два числа в одном столбце.',
          explain:'Пара ' + (i+1) + ': ' + (ratio ? 'найдено частное.' : 'найдено произведение.')
        });
      });
    }
  }
  steps.push({
    prompt:'Какую зависимость подтверждают все три пары?',
    answer:result, answerType:'text', choices:relationNames, hint:sameIndicator,
    explain:result===direct ? 'Во всех трёх парах одно и то же частное.' :
      result===inverse ? 'Во всех трёх парах одно и то же произведение.' :
      'Для каждого из двух правил нашлась пара, которая ему противоречит.'
  });
  if (evidence) steps.push({
    prompt:'Сколько достаточно найти пар с другим значением показателя, чтобы опровергнуть его постоянство?',
    answer:'1', hint:'Если правило должно выполняться всегда, может ли у него быть исключение?',
    explain:'Достаточно одного контрпримера. Первые две пары вместе опровергают другой вид зависимости.'
  });
  return {id:'third-pair-'+key,label,role:'learn',requireSteps:true,steps,
    prompt:evidence?'Проверь свой прогноз на третьей паре.':'Предскажи вид зависимости и проверь вычислениями.',
    answer:result,answerType:'text',data};
}

export const unit = {id:'third-pair',title:'Проверяем зависимость по трём парам',rules:[
  {title:'Прямая пропорциональность',text:'Во всех парах с ненулевым x одно и то же частное [[y/x]].'},
  {title:'Обратная пропорциональность',text:'Во всех парах одно и то же ненулевое произведение x · y.'}
],tasks:cases.map(makeTask)};

export function draw(host, task, work, math, choose) {
  const {x,y,evidence} = task.data;
  const open = work.step>0;
  const row = (title,values) => '<tr><th scope="row">'+title+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  const cells = values => values.map((v,i)=>i===2 && !open ? '?' : String(v));
  let rows = row('x',cells(x)) + row('y',cells(y));
  if (open && !evidence) {
    for (const [measure,title] of [['ratio',math.fmt('[[y/x]]')],['product','x · y']]) {
      rows+=row(title,x.map((_,col)=>{
        const index=task.steps.findIndex(step=>step.measure===measure && step.column===col);
        return work.step>index ? math.fmt(task.steps[index].answer) : '…';
      }));
    }
  }
  host.hidden=false;
  host.innerHTML='<figure class="rd-model"><table class="rd-table"><caption>Пары значений</caption><thead><tr><th scope="col">Величина</th><th scope="col">1</th><th scope="col">2</th><th scope="col">3</th></tr></thead><tbody>'+rows+'</tbody></table></figure>';
  const active=task.steps[work.step];
  if (active?.choices && !work.complete) {
    const group=document.createElement('div');
    group.className='actions';
    group.setAttribute('role','group');
    group.setAttribute('aria-label',active.prompt);
    for (const value of active.choices) {
      const button=document.createElement('button');
      button.type='button';button.textContent=value;
      button.onclick=()=>choose(value);
      group.append(button);
    }
    host.append(group);
  }
}
