(() => {
  const params=new URLSearchParams(location.search);
  const panels=[...document.querySelectorAll('section.pane')];
  const clean=params.getAll('mode').some(mode=>['class','projector'].includes(mode)) || params.get('wl')==='1';
  if(clean){
    document.documentElement.dataset.viewMode='class';
    document.body.classList.add('student-view');
    window.addEventListener('DOMContentLoaded',()=>{
      document.querySelectorAll('#mathexam-home-navigation,#maxexam-public-assistant').forEach(node=>node.remove());
    },{once:true});
    document.body.classList.toggle('projector',params.has('mode','projector'));
    document.querySelectorAll('header,footer,.extra,details,section a,.eyebrow').forEach(node=>node.remove());
    function display(){
      const active=panels.find(p=>'#'+p.id===location.hash);
      for(const panel of panels)panel.hidden=!!active && active!==panel;
      window.scrollTo(0,0);
    }
    display();
    window.addEventListener('hashchange',display);
    return;
  }
  const notes=[...document.querySelectorAll('.teacher')];
  let opened;
  const heading=document.querySelector('h1'), title=heading.textContent;
  document.querySelector('.actions').hidden=false;
  document.getElementById('pupil').onclick=()=>window.print();
  document.getElementById('key').onclick=()=>{
    opened=notes.map(el=>el.open);
    notes.forEach(el=>el.open=true);
    document.body.classList.add('answers');
    heading.textContent='Контрастные пары · разборы для учителя';
    window.print();
  };
  window.addEventListener('afterprint',()=>{
    if(!opened)return;
    notes.forEach((el,i)=>el.open=opened[i]);
    document.body.classList.remove('answers');
    heading.textContent=title;
    opened=null;
  });
})();
