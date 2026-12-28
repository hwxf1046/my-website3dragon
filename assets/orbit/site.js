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

  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    const show=new IntersectionObserver(entries=>{
      for(const item of entries) if(item.isIntersecting) {
        item.target.classList.remove('waiting');show.unobserve(item.target);
      }
    },{rootMargin:'0px 0px -5% 0px'});
    all('.section h2,.service-body,.market-grid,.demo,.about .intro,.tracks a,.film-grid article,.architecture').forEach(el=>{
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
  const track = $('#home'), reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const mobile=matchMedia('(max-width:760px)'), globe=$('.earth');
  const tip=$('.drag-tip'),title=$('.hero-copy');
  const limit=v=>Math.min(1,Math.max(0,v));
  const step=(a,b,p)=>{const t=limit((p-a)/(b-a));return t*t*(3-2*t)};
  const mix=(a,b,f)=>a+(b-a)*f;
  let storyY=0,span=0,manual=0,lastTarget,handled=false,layout=null;
  function setScene(n){
    if(n===scene)return;
    scene=n;hero.dataset.act=String(n);panel('.scene',scene);
    $('.counter').textContent='0'+(scene+1);
    $('.position b').style.transform='translateX('+(scene*100)+'%)';
    window.dispatchEvent(new CustomEvent('adm:scene',{detail:scene}));
  }
  let eased,previous,started=0,lastFrame=0,restTimer;
  function paint(){
    handled=false;
    const {width:w,height:h,diameter:d}=layout;
    const raw=span>1?limit((scrollY-storyY)/span)*2:manual;
    const now=performance.now(),dt=Math.min(.068,(now-lastFrame)*.001);
    lastFrame=now;
    if(raw!==previous){
      started=now;previous=raw;
      clearTimeout(restTimer);
      if(raw>0&&raw<2)restTimer=setTimeout(schedule,156);
    }
    const settled=now-started>=142;
    const goal=settled?Math.round(raw):raw;
    if(eased==null||reduce.matches||scrollY>track.offsetHeight-hero.offsetHeight+8)eased=goal;
    eased+=(goal-eased)*(1-Math.exp(-dt*(settled?9:16)));
    if(Math.abs(goal-eased)<.002)eased=goal;else schedule();
    const p=eased;
    const move=step(.01,.88,p),cross=step(1.1,1.92,p);
    const n=p<.43?0:p<1.5?1:2;
    setScene(n);
    const small=mobile.matches;
    if(small&&(layout.act!==n||!layout.textEnd)){
      layout.textEnd=title.offsetTop+title.offsetHeight;
      layout.act=n;
    }
    const startR=d*.418;
    const endR=small?Math.min(.446*w,.219*h,Math.max(83,(h-layout.textEnd-137)*.5)):Math.min(.225*w,.381*h);
    const initial=Math.max(layout.intro+(small?48:Math.min(115,h*.122)),h*(small?.535:.536));
    const r=mix(startR,endR,move)*(1-.13*Math.sin(cross*Math.PI));
    const x=mix(w/2,small?w/2:mix(.748*w,.252*w,cross),move);
    const y=mix(initial+startR,small?Math.min(h-endR-82,Math.max(h*.686,layout.textEnd+endR+38)):h*.508,move)+(small?0:32*Math.sin(cross*Math.PI));
    const enter=step(.44,.78,p),leave=step(1.18,1.5,p);
    const alpha=n===0?1-step(.075,.42,p):n===1?enter*(1-leave):step(1.51,1.84,p);
    if(p!==lastTarget){
      lastTarget=p;window.dispatchEvent(new CustomEvent('adm:travel',{detail:[p,move,cross]}));
    }
    hero.style.setProperty('--gx',x+'px');hero.style.setProperty('--gy',y+'px');
    hero.style.setProperty('--scale',r/startR);
    hero.style.setProperty('--fade',alpha);
    hero.style.setProperty('--lift',((n===0?-1:1)*(1-alpha)*(small?18:42))+'px');

    hero.style.setProperty('--focus',move);

    if(tip)tip.style.opacity=String(n===0?alpha:0);
    if(n===0&&p===0)layout.intro=title.offsetHeight+title.offsetTop;

  }
  function measure(){
    storyY=track.getBoundingClientRect().top+scrollY;
    span=track.offsetHeight-hero.offsetHeight;
    const width=hero.clientWidth,height=hero.clientHeight;
    layout={width,height,diameter:globe.offsetWidth,intro:scene===0?title.offsetHeight+title.offsetTop:height*.38};
    paint();
  }
  const schedule=()=>{if(!handled){handled=true;requestAnimationFrame(paint)}};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',measure,{passive:true});
  new ResizeObserver(measure).observe(track);
  function go(n) {
    if(hero.clientWidth!==layout.width||hero.clientHeight!==layout.height)measure();
    n=(n+3)%3;
    if(span>1){
      window.scrollTo({top:storyY+n*span/2,behavior:reduce.matches?'instant':'smooth'});
    }else{manual=n;paint()}
    if(n)switchDirection(n-1);
  }
  all('[data-step]').forEach(b=>b.onclick=()=>go(scene+Number(b.dataset.step)));
  $('.explore').onclick=e=>{e.preventDefault();if(scene<2)go(scene+1);else $('#solutions').scrollIntoView()};
  $('.hero-actions a').addEventListener('click',()=>switchDirection(scene===2?1:0));
  measure();
  document.fonts.ready.then(measure);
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
  // Scrub the image inside its frame without interfering with native scroll.
  if(!reduce.matches){
    const panes=all('.architecture, .tracks a>div');
    const visible=new Set();
    let queued=false;
    const tick=()=>{
      queued=false;
      for(const el of visible){
        const box=el.getBoundingClientRect(),p=limit((innerHeight-box.top)/(innerHeight+box.height));
        el.style.setProperty('--slide',(p-.5)*12+'%');
      }
    };
    const queue=()=>{if(!queued&&visible.size){queued=true;requestAnimationFrame(tick)}};
    const watcher=new IntersectionObserver(list=>{list.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target));queue()});
    panes.forEach(el=>watcher.observe(el));addEventListener('scroll',queue,{passive:true});
  }
  const preview=$('.display');
  const steps=all('[data-stage]');
  const timeline=document.createElement('div');timeline.className='timeline';timeline.setAttribute('aria-hidden','true');
  timeline.innerHTML='<i></i>';preview.prepend(timeline);
  const pulse=()=>timeline.style.setProperty('--progress',(stage+1)*25+'%');
  steps.forEach(btn=>btn.addEventListener('click',pulse));
  $('.advance').addEventListener('click',pulse);$('[data-demo]').addEventListener('click',pulse);pulse();
  const menuGroup=$('.choices');
  function thumb(){
    const picked=$('[aria-pressed=true]',menuGroup);
    if(!picked)return;
    menuGroup.style.setProperty('--left',picked.offsetLeft+'px');
    menuGroup.style.setProperty('--wide',picked.offsetWidth+'px');
  }
  new MutationObserver(thumb).observe(menuGroup,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
  new ResizeObserver(thumb).observe(menuGroup);thumb();
  // A folded ribbon responds to the current step of the local demonstration.
  const system=$('#automation'),wave=document.createElement('canvas');
  wave.className='signal';wave.setAttribute('aria-hidden','true');system.prepend(wave);
  const light=wave.getContext('2d');
  let playing=false,activeFrame=0,phase=0,width=0,height=0,progress=0,previousTick=0,sway=0,mouseY=0;
  function ribbon(now){
    activeFrame=0;
    if(!playing||document.hidden)return;
    const still=reduce.matches||$('.motion').getAttribute('aria-pressed')==='true';
    if(!still&&now-previousTick<46){activeFrame=requestAnimationFrame(ribbon);return}
    const dt=Math.min((now-previousTick)*.001,.07);previousTick=now;
    if(!still)phase+=dt*.42;
    progress+=still?stage-progress:(stage-progress)*(1-Math.exp(-dt*3));
    sway+=(mouseY-sway)*.065;
    light.clearRect(0,0,width,height);
    const grad=light.createLinearGradient(0,0,width,0);
    grad.addColorStop(0,'#293849');grad.addColorStop(.45,'#649bd5');grad.addColorStop(.73,'#cbdff4');grad.addColorStop(1,'#7093b9');
    light.strokeStyle=grad;light.lineWidth=.94;
    const time=phase+progress*.68;
    for(let i=0;i<43;i++){
      const v=i/42,a=v*Math.PI;
      light.globalAlpha=.17+.21*Math.pow(Math.sin(a*2+time),2);
      light.beginPath();
      for(let j=0;j<=115;j++){
        const u=j/115;
        const z=Math.sin(5.6*u-time*.31+a*1.6)*.5+.5;
        const x=(u*1.1-.05)*width;
        const y=height*(.32+.125*Math.sin(9*u-time-.7)+.13*Math.sin(4.8*u+a+time*.55)+.093*(v-.5)+.08*z*Math.sin(10*u+time+a)+.09*sway);
        if(!j)light.moveTo(x,y);else light.lineTo(x,y);
      }
      light.stroke();
    }
    if(!still)activeFrame=requestAnimationFrame(ribbon);
  }
  const refreshWave=()=>{if(playing&&!activeFrame)activeFrame=requestAnimationFrame(ribbon)};
  system.addEventListener('pointermove',e=>{if(!reduce.matches)mouseY=e.clientY/innerHeight-.5});
  system.addEventListener('pointerleave',()=>mouseY=0);
  steps.forEach(b=>b.addEventListener('click',refreshWave));$('.advance').addEventListener('click',refreshWave);
  new ResizeObserver(()=>{
    width=system.clientWidth;height=system.clientHeight;
    const factor=Math.min(1.3,devicePixelRatio||1,1300/width);
    wave.width=Math.round(width*factor);wave.height=Math.round(height*factor);light.setTransform(factor,0,0,factor,0,0);
    refreshWave();
  }).observe(system);
  new IntersectionObserver(([r])=>{playing=r.isIntersecting;refreshWave()}).observe(system);
  document.addEventListener('visibilitychange',refreshWave);
  reduce.addEventListener('change',refreshWave);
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
