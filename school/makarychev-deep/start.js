window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{let a=e.target.closest('a[href^="#"]');if(!a)return;if(a.hash==='#main'){e.preventDefault();$('#main').focus();return}if(a.hash===location.hash){e.preventDefault();route()}});
save();route();
