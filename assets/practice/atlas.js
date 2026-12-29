/* Aether Dragon Medical | A scroll-controlled globe, helix and hospital project team. */
(()=>{
'use strict';
const one=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)];
const atlas=one('.atlas'),track=one('.storyline'),world=one('.earth'),handle=one('.drag-zone'),slides=all('.passage'),bar=all('[data-scene]');
const small=matchMedia('(max-width:760px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin,mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const css=(k,v)=>atlas.style.setProperty('--'+k,v);
const send=(k,detail)=>window.dispatchEvent(new CustomEvent('adm:'+k,{detail}));
const layer=one('.helix'),ctx=layer.getContext('2d'),field=one('.agent-field'),network=one('canvas',field),net=network.getContext('2d');
const buttons=all('.role'),plans=all('.plan'),projects=all('[data-project]'),advance=one('.advance');
let w,h,d,margin,span,canvasSize,worldSize,topOfTrack=0,stage=-1,p=0,target=0;
let paused=reduce.matches,visible=true,teamVisible=false,task=0,role=0,clock=0,screenX=0,screenY=0,pan=0,tilt=0;
let playId=0,last=0,oldPos=-1,manual=-1,failSafe=0,activated=0;
const geometry={},dots=[],particles=[],sprites=[];
let seed=3192;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function fit(c,width,height,r){c.width=Math.round(width*r);c.height=Math.round(height*r);c.getContext('2d').setTransform(r,0,0,r,0,0)}
function size(){
 settled=null;clearTimeout(settleTimer);
 w=atlas.clientWidth;h=atlas.clientHeight;worldSize=world.clientWidth;span=track.offsetHeight-h;
 topOfTrack=track.getBoundingClientRect().top+window.scrollY-parseFloat(getComputedStyle(atlas).getPropertyValue('--head'));
 margin=slides.map(el=>el.offsetHeight+parseFloat(getComputedStyle(el).top));
 d=Math.min(1.65,devicePixelRatio||1,2150/w);
 fit(layer,w,h,d);
 canvasSize=[network.clientWidth,network.clientHeight];fit(network,...canvasSize,Math.min(devicePixelRatio||1,1.8));
 oldPos=-1;
 if(span<=1)target=p=stage<0?0:stage;
 else measure();
 kick()
}
const resize=new ResizeObserver(size);resize.observe(atlas);resize.observe(field);slides.forEach(el=>resize.observe(el));
let settleTimer,settled=null;
function measure(){
 if(span<=1)return;
 const progress=clamp((scrollY-topOfTrack)/span);
 const raw=2*progress;
 // Leave room to read each chapter without intercepting the natural scroll.
 if(settled!==null&&Math.abs(raw-settled)<.065)return;
 settled=null;
 const dest=smooth(.14,.78,raw)+smooth(1.16,1.84,raw);
 target=dest;
 clearTimeout(settleTimer);
 if(dest!==Math.round(dest)){
   settleTimer=setTimeout(()=>{if(span>1){target=Math.round(dest);settled=raw;kick()}},270)
 }
 if(manual>=0&&Math.abs(target-manual)<.001)manual=-1;
 if(scrollY>12)atlas.classList.remove('entering');
 kick()
}
function move(n){
 settled=null;clearTimeout(settleTimer);
 n=clamp(n,0,2);
 atlas.classList.remove('entering');
 if(span>1){
  manual=n;window.scrollTo({top:topOfTrack+span*(n/2),behavior:reduce.matches?'instant':'smooth'});
  clearTimeout(failSafe);failSafe=setTimeout(()=>{manual=-1;measure()},1300);
 }else{target=n;if(reduce.matches)p=n;oldPos=-1;kick()}
}
bar.forEach((b,n)=>b.onclick=()=>move(n));
all('[data-shift]').forEach(b=>b.onclick=()=>move((stage+Number(b.dataset.shift)+3)%3));
one('.lower').onclick=()=>stage<2?move(stage+1):one('#automation').scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
addEventListener('scroll',measure,{passive:true});
addEventListener('adm:motion',e=>{paused=e.detail;if(paused)atlas.classList.remove('entering');kick()});
reduce.addEventListener('change',()=>{atlas.classList.remove('entering');size()});
addEventListener('hashchange',()=>{if(location.hash==='#home'&&span<=1)move(0)});
if(!reduce.matches&&scrollY<10&&!location.hash.replace('#home','')){atlas.classList.add('entering');setTimeout(()=>atlas.classList.remove('entering'),1500)}
atlas.addEventListener('pointermove',e=>{if(!paused&&e.pointerType==='mouse'){const r=atlas.getBoundingClientRect();screenX=(e.clientX-r.left)/w-.5;screenY=(e.clientY-r.top)/h-.5}});
atlas.addEventListener('pointerleave',()=>{screenX=screenY=0});
function position(){
 const n=Math.round(p),a=smooth(.25,.75,p),b=smooth(1.21,1.79,p);
 if(n!==stage){
   stage=n;atlas.dataset.act=n;
   slides.forEach((el,i)=>{el.inert=n!==i;el.setAttribute('aria-hidden',String(i!==n));bar[i].setAttribute('aria-pressed',String(i===n))});
   send('scene',n)
 }
 const panel=slides[stage],fade=smooth(.12,.52,Math.abs(p-stage));
 panel.style.opacity=String(1-fade*.88);panel.style.translate=(stage===1?-1:1)*(p-stage)*(-w*.085)+'px 0';
 panel.style.filter=fade>.02?'blur('+fade*4+'px)':'none';
 const mobile=small.matches;
 const gap=mobile?Math.min(mix(mix(margin[0],margin[1],a),margin[2],b)+15,h*.74):0;
 const startSize=worldSize*.418;
 const r0=mobile?Math.min(startSize,(h-69-gap)/2):Math.min(startSize,h*.434,w*.284);
 const zoom=mobile?1+.14*a+.33*sin(a*pi):1+(Math.min(2.38,w*.465/r0)-1)*a+1.04*sin(a*pi);
 const cx=mobile?w*.5:w*mix(.735,.026,a);
 const cy=mobile?mix((h-69+gap)*.5,(h-68+gap)*.5+.055*r0,a):h*mix(.46,.459,a);
 const sc=r0*zoom/startSize*(1-.35*b);
 Object.assign(geometry,{cx,cy,r:startSize*sc,gap,b,a,r0});
 css('gx',cx+'px');css('gy',cy+'px');css('scale',sc.toFixed(5));css('m',a.toFixed(4));css('solid',(1-smooth(.035,.6,b)).toFixed(4));
 css('shadow',(.29*(1-a)).toFixed(3));css('shade',(a*(1-b)).toFixed(3));css('p',p.toFixed(4));
 atlas.dataset.ghost=fade>.55||b>.1?'yes':'no';
 atlas.dataset.dormant=b>.61?'yes':'no';
 handle.inert=b>.38;handle.style.pointerEvents=b>.38?'none':'auto';
 send('travel',[stage,a,b])
}
// Small, pre-shaded glass spheres are projected from a rotating double helix.
for(const stops of [
 ['#ffffff','#f4faff','#b4c5da','#5a769c','#9bafcb'],
 ['#fcffff','#d7efff','#699ed5','#14539a','#518ed6'],
 ['#fff','#eaf3fb','#d2dfed','#91a3ba','#bacee8']
]){
 const c=document.createElement('canvas');c.width=c.height=60;const a=c.getContext('2d');
 const g=a.createRadialGradient(19,15,2,30,30,28);
 stops.forEach((s,i)=>g.addColorStop([0,.24,.62,.94,1][i],s));
 a.beginPath();a.arc(30,30,28,0,tau);a.fillStyle=g;a.fill();sprites.push(c)
}
for(let i=0;i<154;i++)dots.push({u:random(),v:random(),s:.5+random()*1.6,f:random()*tau});
const count=small.matches?84:114;
for(let j=0;j<=count;j++){
 const u=j/count;
 for(let k=0;k<2;k++){
  particles.push({u,k,side:1,b:0,tint:k,sz:1.25});
  for(let m=0;m<6;m++)particles.push({u,k,side:1,b:(m+.5)*tau/6,tint:m%3===0?k:2,sz:random()*.38+.25});
 }
 if(j%4===0)for(let f=1;f<15;f++)particles.push({u,k:0,side:1-f/7.5,b:0,tint:(j/4)%2===0?2:1,sz:.37});
}
for(const [i,o] of particles.entries()){
 const ph=i*2.399963,g=1-2*(i+.5)/particles.length;
 Object.assign(o,{x0:Math.sqrt(1-g*g)*cos(ph),y0:g,z0:Math.sqrt(1-g*g)*sin(ph),f:random()*tau,force:random()*.5+.5});
}
const sorted=particles.slice();
function helix(){
 const {cx,cy,r,b,gap,r0}=geometry;
 if(b<.01)return;
 const mobile=small.matches;
 const x1=mobile?w*.5:w*.758,y1=mobile?(gap+h-66)/2:h*.45;
 const length=mobile?Math.min(w*1.23,(h-55-gap)*1.58):Math.min(w*.744,h*1.38);
 const angle=mobile?-.46:-1.06+.07*pan;
 const radius=length*(mobile?.158:.133);
 const ct=cos(angle),st=sin(angle),q=sin(pi*b);
 const t=clock*.53;
 for(const o of particles){
  const {u,k,side,f,force}=o;
  const phi=t+u*4.75*pi+pi*k+pan*.86;
  const wave=sin(pi*u);
  const helixR=(.91+.08*cos(3*pi*u+clock*.3))*radius*side;
  const x=(u-.5)*length;
  const y=helixR*cos(phi)+(o.b?radius*.126*cos(o.b+t):0)+tilt*wave*length*.12+sin(u*tau+t/2)*length*.024;
  const z=helixR*sin(phi)+(o.b?radius*.126*sin(o.b+t):0);
  const az=t*.2+b*pi*1.7*force;
  const xs=o.x0*cos(az)-o.z0*sin(az),zs=o.x0*sin(az)+o.z0*cos(az);
  const sz=1+z/length;
  o.x=mix(cx+r*xs,x1+(x*ct-y*st)*sz,b)+q*cos(f+az)*w*.39*force;
  o.y=mix(cy+r*o.y0,y1+(x*st+y*ct)*sz,b)+q*sin(f+az)*h*.46*force;
  o.z=mix(zs,z/radius,b);
  o.scale=mix(1.5+zs*.65,o.sz*length*.0097*sz,b);
  o.alpha=mix(.62+.28*zs,(.56+.35*o.z)*(.46+.54*smooth(0,.085,Math.min(u,1-u))),b);
 }
 sorted.sort((a,b)=>a.z-b.z);
 for(const o of sorted){
  if(o.x<-30||o.x>w+30||o.y<-30||o.y>h+30)continue;
  const sz=o.scale;ctx.globalAlpha=clamp(o.alpha*smooth(0,.24,b));
  ctx.drawImage(sprites[o.tint],o.x-sz,o.y-sz,2*sz,2*sz)
 }
 ctx.globalAlpha=1
}
function paint(){
 ctx.clearRect(0,0,w,h);
 const {cx,cy,r,b,a,gap}=geometry;
 ctx.save();
 if(small.matches){ctx.beginPath();ctx.rect(0,gap-4,w,h-gap-53);ctx.clip()}
 if(b<.95){
  ctx.save();ctx.translate(cx,cy);
  ctx.globalAlpha=(1-smooth(.05,.82,b))*(1-.52*a);
  for(let j=0;j<3;j++){
   const rot=-.32+j*.205+sin(clock*.09+j)*.12+tilt*.12;
   const rx=r*(1.28+j*.15),ry=r*(.38+.067*j);
   ctx.save();ctx.rotate(rot);
   ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau);ctx.strokeStyle=j===1?'#ffffffb3':'#819bba40';ctx.lineWidth=.78;ctx.stroke();
   for(let i=0;i<5;i++){
    const t=clock*(.13+j*.042)+j*2.2+i*1.256;
    const x=rx*cos(t),y=ry*sin(t);
    if(x*x+y*y<r*r&&y<0)continue;
    const sz=(j+2)*.91;
    ctx.drawImage(sprites[i%3],x-sz,y-sz,2*sz,2*sz)
   }
   ctx.restore()
  }
  ctx.restore()
 }
 for(const {u,v,s,f} of dots){
  const x=w*u+cos(f+clock*.14)*17+pan*80*s,y=v*h+sin(f*.7+clock*.1)*20+tilt*50*s;
  const over=Math.hypot(x-cx,y-cy)<r;
  if(over&&b<.15)continue;
  ctx.globalAlpha=.32+.24*sin(f+clock*.75);ctx.fillStyle=s>1.08?'white':'#82a3c4';
  ctx.beginPath();ctx.arc(x,y,s,0,tau);ctx.fill()
 }
 ctx.globalAlpha=1;
 helix();ctx.restore()
}

// Four people approve different parts of one project. Plot the selected handoff.
function select(project,step){
 task=project;role=step;
 projects.forEach((b,n)=>b.setAttribute('aria-pressed',String(task===n)));
 buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(role===n)));
 plans.forEach((el,n)=>{
   el.hidden=n!==task;
   all('.artifact',el).forEach((a,i)=>a.hidden=role!==i)
 });
 const contact=one('.agent-contact');contact.dataset.route=[0,1,2][project];
 activated=clock;
 kick()
}
projects.forEach((el,i)=>el.onclick=()=>select(i,0));
buttons.forEach((el,i)=>el.onclick=()=>select(task,i));
advance.onclick=()=>select(task,(role+1)%4);
function team(){
 const [tw,th]=canvasSize;
 net.clearRect(0,0,tw,th);
 const cx=tw*.5,cy=th*.5,rx=tw*.304,ry=th*.339;
 net.save();net.translate(cx,cy);
 let grad=net.createRadialGradient(0,0,rx*.16,0,0,rx*1.52);
 grad.addColorStop(0,'#b3c8de91');grad.addColorStop(.65,'#e1ebf663');grad.addColorStop(1,'#fff0');
 net.fillStyle=grad;net.fillRect(-cx,-cy,tw,th);
 const angle=(role-1)*pi*.5;
 for(let j=0;j<21;j++){
   const q=j/20-.5,t=clock*.25;
   net.beginPath();
   for(let i=0;i<=128;i++){
     const a=tau*i/128;
     const scale=.87+q*.33*sin(3*a+t)+.072*cos(4*a-t+q*6)+.083*cos(2*a+q*4+t);
     const x=rx*cos(a)*scale,y=ry*sin(a)*scale;
     if(i===0)net.moveTo(x,y);else net.lineTo(x,y)
   }
   net.strokeStyle=j%4===0?'#7198c266':'#7393c841';net.lineWidth=.72;net.stroke()
 }
 for(let i=0;i<4;i++){
  const a=(i-1)*pi*.5;
  const x=rx*cos(a),y=ry*sin(a);
  net.beginPath();net.moveTo(0,0);net.lineTo(x,y);
  net.lineWidth=i===role?1.6:1;net.strokeStyle=i===role?'#2169b5':'#9cb3cd8a';net.stroke();
  for(let j=0;j<3;j++){
   let f=((i===role?clock-activated:clock)*.44+j/3)%1;
   const r=i===role?5.6:3.55;
   net.drawImage(sprites[i===role?1:0],x*f-r,y*f-r,r*2,r*2)
  }
 }
 for(let i=0;i<128;i++){
   const a=tau*i/128+clock*.08,ph=a*3+clock*.55;
   const r=1.08+.092*sin(ph+task),x=rx*r*cos(a),y=ry*r*sin(a);
   const sz=1.15+Math.pow(Math.max(0,cos(a-angle)),9)*2.5;
   net.drawImage(sprites[i%9===0?1:0],x-sz,y-sz,2*sz,2*sz)
 }
 net.restore()
}
function kick(){if(!playId&&!document.hidden)playId=requestAnimationFrame(frame)}
function frame(ms){
 playId=0;
 if(document.hidden||!w)return;
 const dt=clamp((ms-last)*.001,.001,.072);
 if(ms-last<30&&Math.abs(target-p)<.001&&last&&!paused){kick();return}
 last=ms;
 if(!paused&&(visible||teamVisible))clock+=dt;
 p=reduce.matches||!visible||paused?target:mix(p,target,1-Math.exp(-dt*12));
 if(Math.abs(target-p)<.001)p=target;
 if(oldPos!==p){position();oldPos=p}
 if(visible){
   const f=1-Math.exp(-dt*5);pan=mix(pan,screenX,f);tilt=mix(tilt,screenY,f);
   paint()
 }
 if(teamVisible)team();
 if((!paused&&(visible||teamVisible))||p!==target)kick()
}
const floating=new Set();
let scrollFrame=0;
function photos(){
 scrollFrame=0;
 for(const el of floating){
   const rect=el.getBoundingClientRect(),y=clamp((innerHeight*.5-rect.top-rect.height*.5)/(innerHeight+rect.height),-.5,.5);
   el.style.setProperty('--image-y',(!reduce.matches&&!paused?y*9.6:0)+'%')
 }
}
const view=new IntersectionObserver(list=>{
 for(const {isIntersecting,target:el} of list){
  if(isIntersecting){el.classList.add('has-entered');if(el.matches('.case-photos,.portrait'))floating.add(el)}
  else floating.delete(el)
 }
 if(!scrollFrame)scrollFrame=requestAnimationFrame(photos)
});
all('.case-photos,.portrait,.topics,.report').forEach(el=>view.observe(el));
addEventListener('scroll',()=>{if(!scrollFrame&&floating.size)scrollFrame=requestAnimationFrame(photos)},{passive:true});
const watch=new IntersectionObserver(rows=>{for(const r of rows){
 if(r.target===atlas)visible=r.isIntersecting;
 if(r.target===field)teamVisible=r.isIntersecting;
}kick()});
watch.observe(atlas);watch.observe(field);
document.addEventListener('visibilitychange',kick);
size();select(0,0);position();measure();
})();