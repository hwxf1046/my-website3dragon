(()=>{
 const one=s=>document.querySelector(s);
 const picker=one('.locales');
 if(picker){
  document.addEventListener('click',e=>{if(!picker.contains(e.target))picker.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picker.open){picker.open=false;picker.querySelector('summary').focus()}});
  picker.addEventListener('focusout',e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))picker.open=false});
 }
 document.querySelectorAll('[data-print]').forEach(button=>button.onclick=()=>window.print());
 document.querySelectorAll('.worklist input').forEach(field=>field.checked=false);
 const videos=[...document.querySelectorAll('.screening video')];
 videos.forEach(v=>v.addEventListener('play',()=>videos.forEach(o=>{if(v!==o)o.pause()})));
 const bar=one('.search');if(!bar)return;
 const input=bar.querySelector('input'),select=bar.querySelector('select'),clear=bar.querySelector('button'),empty=bar.querySelector('.empty'),results=bar.querySelector('.matches'),count=bar.querySelector('output'),library=one('.listing');
 const code=document.documentElement.lang.split('-')[0];
 const fold=str=>str.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC');
 let rows=null,loading=false;
 async function update(){
  const term=fold(input.value.trim()),filter=select.value;
  const active=!!term||filter!=='';
  if(!active){library.hidden=false;results.hidden=empty.hidden=true;count.textContent='';return}
  if(!rows){
   if(loading)return;
   loading=true;
   try{
    const r=await fetch('/assets/field/find-'+code+'.json');if(!r.ok)throw Error('offline');
    rows=await r.json();loading=false;return update()
   }catch{loading=false;count.textContent=({zh:'索引未加载，可直接浏览下方机构。',en:'Browse the institutions below.',ja:'下の一覧から選択してください。',ko:'아래 기관 목록을 이용하세요.',de:'Bitte unten auswählen.',es:'Consulte la lista inferior.',fr:'Parcourez la liste ci-dessous.'})[code];return}
  }
  const found=rows.filter(([d,g,a,b])=>(filter===''||Number(filter)===d)&&term.split(/\s+/).every(q=>fold([g,a,b].join(' ')).includes(q)));
  const box=document.createDocumentFragment();
  for(const [,g,a,b,u] of found){
   const link=document.createElement('a'),name=document.createElement('small'),title=document.createElement('strong'),lead=document.createElement('p');
   link.href=u;name.textContent=g;title.textContent=a;lead.textContent=b;link.append(name,title,lead);box.append(link);
  }
  results.replaceChildren(box);library.hidden=true;results.hidden=false;empty.hidden=found.length!==0;count.textContent=found.length+' / '+rows.length;
 }
 input.addEventListener('input',update);select.addEventListener('change',update);
 clear.onclick=()=>{input.value=select.value='';update();input.focus()};
 addEventListener('pageshow',update);
})();