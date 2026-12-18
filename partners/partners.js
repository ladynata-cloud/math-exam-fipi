(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const end = Date.parse('2027-01-04T15:00:00+07:00');
  const open = () => Date.now() < end;
  const all = (sel,fn) => document.querySelectorAll(sel).forEach(fn);
  const base = 'https://mathexam.space/lessons/january-2027/';
  function readCode(value) {
    const clean = value.trim().toUpperCase().replace(/^MX[- ]?/,'').replace(/[- ]/g,'');
    if (!/^[0-9]{8}$/.test(clean) || clean[0]==='0') return '';
    const sum = Array.from(clean).reduce((s,c,i) => s + Number(c)*(i%2 ? 1 : 3),0);
    return sum%10===0 ? 'MX-'+clean.slice(0,4)+'-'+clean.slice(4) : '';
  }
  let active = '';
  function address(which) {
    return base+(active?'?ref='+active:'')+(which==='both'?'':'#'+which);
  }
  function invitation() {
    const which = by('choice').value;
    const topic = {
      a:'№ 13 и 15, уравнения и неравенства. Начало в 15:00 по Новосибирску (11:00 мск).',
      b:'№ 18 и 19, параметры и свойства чисел. Начало в 16:15 по Новосибирску (12:15 мск).',
      both:'Можно выбрать № 13 и 15 (11:00 мск) или № 18 и 19 (12:15 мск).'
    };
    by('family').textContent = 'Здравствуйте! По вашей просьбе отправляю программу январских занятий Натальи Михайловны Алябьевой для 10–11 классов. Профильный ЕГЭ. '+topic[which]+
      '\nОнлайн, 4, 5, 8 и 9 января. В группе 3–4 человека. Четыре занятия по 55 минут стоят 4 400 ₽ с ученика за одно направление.'+
      '\nПо ссылке можно попробовать задачу и узнать у преподавателя, есть ли место. За рекомендацию я могу получить вознаграждение. Цена для вас та же.'+
      '\n'+address(which);
    by('open').href=address(which);
    by('familyStatus').textContent='';
  }
  function display(code) {
    active=code;
    by('activecode').textContent=code;
    by('signed').hidden=!code;
    by('activate').hidden=!!code;
    by('hint').textContent=code?'Выберите группу и скопируйте приглашение. Учитываются только коды, выданные преподавателем.':'После согласования условий я пришлю вам код. Введите его, чтобы подготовить приглашение.';
    by('draft').hidden=!code;
    all('.card',card => {
      const track=card.dataset.track;
      card.querySelector('.details').href=address(track);
      card.querySelector('.select').hidden=!code;
    });
    invitation();
  }
  async function copy(source, status, linkOnly=false) {
    const value=linkOnly?by('open').href:by(source).textContent;
    try {
      await navigator.clipboard.writeText(value);
      by(status).textContent=linkOnly?'Ссылка скопирована. Сообщите семье о вознаграждении.':'Текст скопирован. Вставьте его в переписку.';
    } catch {
      const select=window.getSelection();
      const range=document.createRange();
      if(linkOnly) {
        by(status).textContent=value;
        range.selectNodeContents(by(status));
      } else {
        by(status).textContent='Текст выделен. Выберите «Копировать».';
        range.selectNodeContents(by(source));
      }
      select.removeAllRanges();select.addRange(range);
    }
  }
  const regular=by('hello').textContent;
  function refresh() {
    const available=open();
    all('[data-intake]',node=>node.hidden=!available);
    by('closed').hidden=available;
    const msg=available?'Здравствуйте, Наталья Михайловна! Хочу рекомендовать январские интенсивы ЕГЭ семьям, которые ищут занятия. Давайте обсудим условия сотрудничества, сумму и порядок выплаты. Как получить свой код?':regular;
    by('hello').textContent=msg;
    by('telegram').href='https://t.me/ladynata3000?text='+encodeURIComponent(msg);
    by('email').href='mailto:nata4os@bk.ru?subject='+encodeURIComponent('Партнёрство с MathExam'+(available?' · Январь 2027':''))+'&body='+encodeURIComponent(msg);
  }
  by('activate').onsubmit=e=>{
    e.preventDefault();
    const code=readCode(by('code').value);
    by('problem').textContent=code?'':'Проверьте восемь цифр кода из сообщения преподавателя.';
    if(!code){by('code').focus();return}
    display(code);
    history.replaceState(null,'','#'+code);
    by('reset').focus({preventScroll:true});
  };
  by('reset').onclick=()=>{
    display('');by('code').value='';
    history.replaceState(null,'','#cabinet');by('code').focus();
  };
  by('choice').onchange=invitation;
  all('.card',card=>card.querySelector('.select').onclick=()=>{
    by('choice').value=card.dataset.track;
    invitation();by('draft').focus();by('draft').scrollIntoView({block:'start'});
  });
  by('copyText').onclick=()=>copy('family','familyStatus');
  by('copyLink').onclick=()=>copy('family','familyStatus',true);
  by('copyHello').hidden=false;
  by('copyHello').onclick=()=>copy('hello','helloStatus');
  function fromHash(){
    const hash=location.hash.slice(1);
    if(!/^MX-/i.test(hash))return;
    const code=readCode(hash);
    display(code);
    if(!code)by('problem').textContent='В ссылке ошибка. Уточните код у преподавателя.';
    by('cabinet').scrollIntoView({block:'start'});
  }
  refresh();display('');if(open())fromHash();
  window.addEventListener('hashchange',()=>{if(open())fromHash()});
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',refresh);
  if(open()&&end-Date.now()<2147483647)setTimeout(refresh,end-Date.now()+30);
})();
