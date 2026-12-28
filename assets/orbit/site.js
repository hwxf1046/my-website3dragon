(() => {
  'use strict';
  const $ = (q,root=document) => root.querySelector(q);
  const all = (q,root=document) => [...root.querySelectorAll(q)];
  const en = document.documentElement.lang === 'en';
  const tr = (zh,english) => en ? english : zh;
  const header = $('.header'), toggle = $('.menu-toggle'), links=all('#menu a');
  const hero = $('.hero');
  const langLinks = all('.locales a').map(l=>[l,l.getAttribute('href')]);
  const words = JSON.parse(document.body.dataset.words||'[]');
  const select = (selector,i) => all(selector).forEach((b,n) => b.setAttribute('aria-pressed',String(i===n)));
  const panel = (selector,i) => all(selector).forEach((el,n) => el.hidden = n!==i);
  function menu(open=false) {
    header.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.onclick=()=>menu(!header.classList.contains('open'));
  document.addEventListener('click',e=>{if(!e.target.closest('.menu-toggle')) menu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && header.classList.contains('open')) {menu();toggle.focus()}});
  const sections=links.map(l=>$(l.hash));
  function scroll() {
    header.classList.toggle('solid',scrollY>28);
    let active=-1;
    sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=innerHeight*.34) active=i});
    links.forEach((a,i)=>{if(active===i)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    for(const [a,path] of langLinks) a.href=path+(active>=0&&links[active].hash!=='#home'?links[active].hash:'');
  }
  addEventListener('scroll',scroll,{passive:true});scroll();
  function paintSky(){
    const s=$('#stars'), p=s.getContext('2d'), w=s.width=hero.clientWidth,h=s.height=hero.clientHeight;
    let seed=9416;
    function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
    for(let i=0;i<w*h/1840;i++){
      const x=rand()*w,y=rand()*h;
      p.fillStyle='rgba(175,215,255,'+(.1+rand()*.6)+')';
      p.beginPath();p.arc(x,y,rand()**4*.78+.29,0,2*Math.PI);p.fill();
    }
  }
  new ResizeObserver(paintSky).observe(hero);
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    const show=new IntersectionObserver(entries=>{
      for(const item of entries) if(item.isIntersecting) {
        item.target.classList.remove('waiting');show.unobserve(item.target);
      }
    },{rootMargin:'0px 0px -5% 0px'});
    all('.section h2,.service-body,.market-grid,.demo,.about .intro').forEach(el=>{
      if(el.getBoundingClientRect().top>innerHeight){
        el.classList.add('reveal','waiting');show.observe(el);
      }
    });
  }
  let scene=0, direction=0, stage=0;
  const switchDirection=i=>{
    direction=i;
    select('[data-dir]',i);panel('.service',i);
    chooseMarket(i?3:0);
  };
  function chooseMarket(i){
    select('[data-market]',i);panel('.market-detail article',i);
  }
  function changeScene(n){
    scene=(n+3)%3;panel('.scene',scene);
    $('.counter').textContent='0'+(scene+1);
    $('.position b').style.transform='translateX('+(scene*100)+'%)';
    if(scene)switchDirection(scene-1);
    window.dispatchEvent(new CustomEvent('adm:scene',{detail:scene}));
  }
  all('[data-step]').forEach(b=>b.onclick=()=>changeScene(scene+Number(b.dataset.step)));
  all('[data-dir]').forEach(b=>b.onclick=()=>switchDirection(+b.dataset.dir));
  all('[data-market]').forEach(b=>b.onclick=()=>chooseMarket(+b.dataset.market));
  all('.service details').forEach(el=>el.ontoggle=()=>{
    if(el.open)all('details',el.parentNode).forEach(other=>{if(other!==el)other.open=false});
  });
  function advance(i) {
    stage=i%4;select('[data-stage]',stage);panel('.demo-content article',stage);
    $('#progress').textContent='0'+(stage+1)+' / 04';
    $('.advance span').textContent=stage===3?(words[1]||tr('重新演示','Restart')):(words[0]||tr('下一步','Next step'));
  }
  all('[data-stage]').forEach(b=>b.onclick=()=>advance(+b.dataset.stage));
  $('.advance').onclick=()=>advance(stage+1);
  $('[data-demo]').onclick=()=>{
    advance(0);location.hash='automation';$('#automation').scrollIntoView({block:'start'});
    $('[data-stage]').focus({preventScroll:true});
  };
  const dialog=$('dialog'),form=$('form',dialog),draft=$('.draft'),body=$('textarea',draft);
  const fields=form.elements;
  function editing(value) {
    form.hidden=!value; draft.hidden=value;
    if($('.copy span'))$('.copy span').textContent=tr('复制正文','Copy text');
  }
  all('[data-contact]').forEach(button=>button.onclick=()=>{
    menu();editing(true);
    fields.direction.selectedIndex=Number(button.dataset.route??direction);
    const m=fields.message;
    m.setCustomValidity("");
    if(!m.value||m.value===m.dataset.auto) {
      const region=button.dataset.region;
      m.dataset.auto=region?tr('目标市场为'+region+'，','Target market is '+region+'. '):'';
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
    try{await navigator.clipboard.writeText(body.value);$('.copy span').textContent=tr('已复制','Copied')}
    catch{body.focus();body.select();$('.copy span').textContent=tr('请手动复制','Copy manually')}
  };
})();
