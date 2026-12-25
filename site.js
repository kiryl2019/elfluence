{
const $=i=>document.getElementById(i);
// Поиск на главной
if($('f')){
  let all=null;
  const find=async()=>{
    const q=$('q').value.trim().toLowerCase(),box=$('found');
    $('front').hidden=!!q;box.hidden=!q;
    if(!q){$('n').textContent='';return}
    all=all||await fetch('search.json').then(r=>r.json());
    if(q!==$('q').value.trim().toLowerCase())return;
    const hit=all.filter(p=>(p.t+' '+p.x).toLowerCase().includes(q));
    $('n').textContent='('+hit.length+')';box.textContent='';
    for(const p of hit.slice(0,60)){
      const li=document.createElement('li'),a=document.createElement('a'),s=document.createElement('small');
      a.href=p.u;a.textContent=p.t;s.textContent=' ('+p.s+')';li.append(a,s);box.append(li);
    }
  };
  $('f').addEventListener('submit',e=>{e.preventDefault();find()});
  $('q').addEventListener('input',find);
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
// Транслит, как на старых сайтах
const M={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'j',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:"'",э:'e',ю:'yu',я:'ya'};
const tr=s=>s.replace(/[а-яё]/gi,c=>{const l=c.toLowerCase(),t=M[l];return c===l?t:t.toUpperCase()});
let old=null;
$('lat').addEventListener('click',()=>{
  if(old){for(const [n,s] of old)n.data=s;old=null;return}
  old=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){const n=w.currentNode;if(n.parentNode.tagName!=='SCRIPT'&&/[а-яё]/i.test(n.data)){old.push([n,n.data]);n.data=tr(n.data)}}
});
}
