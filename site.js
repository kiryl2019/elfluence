{
const $=i=>document.getElementById(i),en=document.documentElement.lang==='en';
document.addEventListener('keydown',e=>{const m=document.querySelector('.mn[open]');if(m&&e.key==='Escape'){m.open=false;m.querySelector('summary').focus()}});
// Переключатель языка запоминает выбор
for(const a of document.querySelectorAll('.lg'))a.addEventListener('click',()=>{try{localStorage.lang=en?'ru':'en'}catch{}a.href=a.href.split('#')[0]+location.hash});
// Поиск на любой странице
{
  const sd=$('sd'),root=document.body.dataset.r;let all=null;
  const find=async()=>{
    const q=$('q').value.trim().toLowerCase();
    all=all||await fetch(root+'search.json').then(r=>r.json());
    if(q!==$('q').value.trim().toLowerCase())return;
    const hit=q?all.filter(p=>(p.t+' '+p.x).toLowerCase().includes(q)):[],box=$('found');
    $('n').textContent=q?(hit.length?(en?'Found: ':'Нашлось: ')+hit.length:en?'Nothing found':'Ничего не нашлось'):'';box.textContent='';
    for(const p of hit.slice(0,60)){
      const li=document.createElement('li'),a=document.createElement('a'),s=document.createElement('small');
      a.href=root+p.u;a.textContent=p.t;s.textContent=' '+p.s;li.append(a,s);box.append(li);
    }
  };
  $('so').onclick=()=>{sd.showModal();$('q').focus()};
  $('q').addEventListener('input',find);$('q').addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});
  $('found').addEventListener('click',e=>{if(e.target.closest('a'))sd.close()});
}
// Девять треугольников и список разделов подсвечивают друг друга
for(const nine of document.querySelectorAll('.nine')){
  const on=k=>nine.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x.dataset.k===k));
  nine.addEventListener('pointerover',e=>{const t=e.target.closest('[data-k]');t&&on(t.dataset.k)});
  nine.addEventListener('click',e=>{const t=e.target.closest('path');t&&nine.querySelector('li[data-k="'+t.dataset.k+'"] a').click()});
}
// Калькулятор
if($('ct')){
  const calc=()=>{
    const i=Math.max(0,+$('ci').value||0),o=Math.max(0,+$('co').value||0);
    for(const r of $('ct').rows)r.cells[3].textContent=(i*r.dataset.i+o*r.dataset.o).toFixed(2);
    try{localStorage.calc=JSON.stringify([$('ci').value,$('co').value])}catch{}
  };
  try{const v=JSON.parse(localStorage.calc);$('ci').value=v[0];$('co').value=v[1]}catch{}
  $('ci').addEventListener('input',calc);$('co').addEventListener('input',calc);calc();
}
}
