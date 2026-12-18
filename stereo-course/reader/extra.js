(function(root) {
  'use strict';
  // These independent exercises belong to the model, not to the numbered
  // problem. A model attempt never earns credit for the book solution.
  function example(kind, seed) {
    const n=2+seed%11, m=n+1, k=3*n;
    const r=n+2;
    switch(kind){
      case 'sphere':
        return ['Шар радиуса '+(5*n)+' пересекли плоскостью на расстоянии '+(3*n)+' от центра. Найди радиус сечения.',
          4*n,'Радиус шара — гипотенуза. Вычти из её квадрата квадрат расстояния до плоскости и извлеки корень.'];
      case 'prism':
        return ['Боковое ребро наклонной призмы равно '+(m+2)+', высота '+m+', площадь основания '+k+'. Найди объём.',
          k*m,'Нужен перпендикуляр между основаниями. Умножь его длину на площадь основания.'];
      case 'box':
        return ['Рёбра прямоугольного параллелепипеда из одной вершины равны '+[n,2*n,2*n].join(', ')+'. Чему равна пространственная диагональ?',
          3*n,'Сначала найди квадрат диагонали основания. Прибавь квадрат высоты и извлеки корень.'];
      case 'cube':
        return ['Ребро куба равно '+n+'. Найди квадрат его пространственной диагонали.',
          3*n*n,'У диагонали одной грани квадрат длины равен сумме квадратов двух рёбер. Добавь квадрат третьего ребра.'];
      case 'pyramid': case 'tetra':
        return ['В основании пирамиды треугольник со стороной '+(2*n)+' и высотой '+m+' к этой стороне. Высота самой пирамиды равна '+k+'. Найди объём.',
          n*n*m,'Различай две высоты. Площадь основания равна половине произведения стороны на высоту треугольника, а объём равен трети произведения этой площади на высоту пирамиды.'];
      case 'cylinder':
        return ['Осевое сечение цилиндра — квадрат со стороной '+(2*n)+'. Вычисли V/π, где V — объём цилиндра.',
          2*n*n*n,'Одна сторона квадрата равна диаметру, другая — высоте. После сокращения на π остаётся r²h.'];
      case 'cone':
        return ['Образующая прямого кругового конуса равна '+(5*n)+', радиус основания '+(3*n)+'. Найди высоту.',
          4*n,'В половине осевого сечения образующая служит гипотенузой. Примени теорему Пифагора.'];
      case 'frustum':
        return ['У усечённого конуса радиусы оснований '+n+' и '+(4*n)+', образующая '+(5*n)+'. Найди высоту.',
          4*n,'В осевом сечении опусти высоту трапеции. Второй катет равен разности радиусов.'];
      case 'vectors':
        return ['Векторы a = ('+n+'; −2; 3) и b = (2; '+m+'; '+n+') заданы в прямоугольной системе. Найди скалярное произведение.',
          2*n-2*m+3*n,'Перемножь координаты на одинаковых местах и сложи три результата. Сохрани минус у второй координаты.'];
      case 'axes':
        return ['Даны A(1; −2; 3) и B('+(n+1)+'; '+(2*n-2)+'; '+(2*n+3)+'). Найди расстояние AB.',
          3*n,'Найди три разности одноимённых координат. Затем вычисли корень из суммы их квадратов.'];
      case 'triangle':
        return ['Основание треугольника равно '+(2*n)+', высота к его продолжению равна '+m+'. Найди площадь.',
          n*m,'Положение основания высоты за вершиной не меняет формулу площади. Используй половину произведения основания и высоты.'];
      case 'polygon':
        return ['Сколько треугольников получится, если из одной вершины выпуклого '+(n+3)+'-угольника провести все диагонали?',
          n+1,'У каждого треугольника есть ровно одна сторона исходного многоугольника, не проходящая через выбранную вершину.'];
      case 'circle':
        return ['Хорда длиной '+(8*n)+' проведена в окружности радиуса '+(5*n)+'. Найди расстояние от центра до хорды.',
          3*n,'Перпендикуляр из центра делит хорду пополам. В прямоугольном треугольнике радиус служит гипотенузой.'];
      case 'rotation':
        return ['Расстояние от точки до центра поворота равно '+r+'. На какое расстояние она переместится при повороте на 180°?',
          2*r,'Исходная и новая точки — концы одного диаметра.'];
      case 'line': case 'plane':
        return ['Из точки, удалённой от плоскости на '+(3*n)+', провели наклонную длиной '+(5*n)+'. Найди длину её проекции.',
          4*n,'Перпендикуляр к плоскости и проекция наклонной — катеты одного прямоугольного треугольника.'];
      default: return null;
    }
  }
  function mount(c, math) {
    const {element:el,action}=root.BookReader;
    let seed=Array.from(c.id).reduce((a,x)=>a+x.charCodeAt(0),0);
    if(!example(c.model,seed))return;
    const more=el('details',undefined,'br-extra');
    const form=el('form');
    more.append(el('summary','Ещё одна задача по этой теме'),form);
    function fill() {
      const [question,answer,clue]=example(c.model,seed++);
      const field=el('input');
      field.autocomplete='off';
      field.setAttribute('aria-label','Ответ на дополнительную задачу');
      field.placeholder='Ответ числом';
      const submit=el('button','Проверить','br-primary');
      const feedback=el('p',undefined,'br-feedback');
      feedback.setAttribute('role','status');
      form.replaceChildren(el('p',question),field,submit,feedback);
      field.oninput=()=>feedback.replaceChildren();
      form.onsubmit=event=>{
        event.preventDefault();
        const check=math.classifyAnswer(field.value,[String(answer)]);
        if(check.status==='correct'){
          feedback.textContent='Верно! Попробуй ещё раз с другими числами.';
          feedback.append(action('Изменить числа',()=>{fill();form.querySelector('input').focus();}));
        }else feedback.textContent=check.status==='wrong'?clue:check.message;
      };
    }
    fill();
    return more;
  }
  const api={mount,example};
  root.BookExtra=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
