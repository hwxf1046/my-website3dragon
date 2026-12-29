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
 if(one('.abstract')){
  const syncTopic=()=>{
   const anchor=/^#note-(?:10|[1-9])$/.test(location.hash)?location.hash:'';
   document.querySelectorAll('.locales a').forEach(a=>a.hash=anchor);
  };
  syncTopic();
  addEventListener('hashchange',syncTopic);
 }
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
    const r=await fetch('/assets/field/find-'+code+'.json?v=5');if(!r.ok)throw Error('offline');
    rows=await r.json();loading=false;return update()
   }catch{loading=false;count.textContent=({ar:"تصفح المؤسسات أدناه.",ru:"Учреждения перечислены ниже.",pt:"Veja as instituições abaixo.",zh:'索引未加载，可直接浏览下方机构。',en:'Browse the institutions below.',ja:'下の一覧から選択してください。',ko:'아래 기관 목록을 이용하세요.',de:'Bitte unten auswählen.',es:'Consulte la lista inferior.',fr:'Parcourez la liste ci-dessous.'})[code];return}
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
(() => {
  'use strict';
  const $ = (q,root=document) => root.querySelector(q);
  const all = (q,root=document) => [...root.querySelectorAll(q)];
  const en = document.documentElement.lang === 'en';
  const tr = (zh,english) => en ? english : zh;
  const header = $('.header'), toggle = $('.menu-toggle'), links=all('#menu a');

  if(!document.body.classList.contains('studio'))return;
  const words=JSON.parse(document.body.dataset.words||'[]');
  const menu=(open=false)=>{header.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open))};
  toggle.onclick=()=>menu(!header.classList.contains('open'));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu()});
  const sides=all('.direction'),tabs=all('.switch a');
  let direction=0;
  function show(k){
    direction=k;
    sides.forEach((el,n)=>el.hidden=n!==k);
    tabs.forEach((el,n)=>el.setAttribute('aria-current',n===k?'true':'false'));
  }
  tabs.forEach((a,i)=>a.onclick=e=>{e.preventDefault();show(i);history.replaceState(null,'',a.hash);onHash();if($('.switch').getBoundingClientRect().top>innerHeight*.52) $('.switch').scrollIntoView({block:'start'})});
  function onHash(){
    if(location.hash==='#abroad'||location.hash==='#china')show(location.hash==='#china'?1:0);
    for(const a of all('.locales a'))a.hash=location.hash;
  }
  show(0);onHash();window.addEventListener('hashchange',onHash);
  for (const side of sides) {
    const items=all('details',side),pictures=all('picture',side);
    items.forEach((el,i)=>el.addEventListener('toggle',()=>{
      if(!el.open)return;
      items.forEach((it,j)=>{if(i!==j)it.open=false;pictures[j].classList.toggle('chosen',i===j)});
    }));
    pictures[0].classList.add('chosen');
  }
  all('[data-market]').forEach((b,i,list)=>b.onclick=()=>{
    list.forEach((q,j)=>q.setAttribute('aria-pressed',String(i===j)));
    all('.market-detail article').forEach((a,j)=>a.hidden=i!==j);
  });
  const views=all('.views button'), totals=all('.totals');
  const redraw=n=>{
    views.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===n)));
    totals.forEach((el,j)=>el.hidden=n!==j);
  };
  views.forEach((el,n)=>el.onclick=()=>redraw(n));redraw(0);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  if(!reduce.matches){
    const observer=new IntersectionObserver(list=>{for(const entry of list)if(entry.isIntersecting){entry.target.classList.add('seen');observer.unobserve(entry.target)}},{threshold:.04});
    for(const el of all('.biography,.letter,.shelves,.film-grid article,.questions'))observer.observe(el);
  }
  const dialog=$('dialog'),form=$('form',dialog),draft=$('.draft'),body=$('textarea',draft);
  const fields=form.elements;
  function editing(value) {
    form.hidden=!value; draft.hidden=value;
    if($('.copy span'))$('.copy span').textContent=words[7]||tr('复制正文','Copy text');
  }
  all('[data-contact]').forEach(button=>button.onclick=()=>{
    menu();editing(true);
    fields.direction.selectedIndex=Number(button.dataset.route??direction);
    const m=fields.message;
    m.setCustomValidity("");
    if(!m.value||m.value===m.dataset.auto) {
      const region=button.dataset.region;
      m.dataset.auto=region?(words[10]?words[10].replace('{region}',region)+' ':tr('目标市场为'+region+'，','Target market is '+region+'. ')):'';
      m.value=m.dataset.auto;
    }
    dialog.showModal();document.documentElement.classList.add('locked');
  });
  $('.close').onclick=()=>dialog.close();
  dialog.onclose=()=>document.documentElement.classList.remove('locked');
  dialog.addEventListener('click',e=>{
    const box=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<box.x||e.clientX>box.right||e.clientY<box.y||e.clientY>box.bottom))dialog.close();
  });
  for(const field of [fields.organization,fields.message]){
    field.oninput=()=>field.setCustomValidity('');
  }
  form.onsubmit=e=>{
    e.preventDefault();
    for(const field of [fields.organization,fields.message]){
      if(!field.value.trim()||field.value===field.dataset.auto){
        field.setCustomValidity(words[4]||tr('请补充具体内容','Please add details.'));field.reportValidity();return;
      }
    }
    const v=new FormData(form);
    const subject=(words[5]||tr('机构合作','Institutional partnership'))+' | '+v.get('direction')+' | '+v.get('organization').trim();
    body.value=[words[6]||tr('烛龙医疗团队，您好！','Hello Aether Dragon Medical,'),'',v.get('direction'),v.get('organization').trim(),v.get('email'),'',v.get('message').trim()].join('\n');
    $('.compose').href='mailto:helpeveryday@foxmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.value);
    editing(false);$('.compose').focus();
  };
  $('.edit').onclick=()=>{editing(true);fields.message.focus()};
  if($('.copy'))$('.copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(body.value);$('.copy span').textContent=words[8]||tr('已复制','Copied')}
    catch{body.focus();body.select();$('.copy span').textContent=words[9]||tr('请手动复制','Copy manually')}
  };
})();