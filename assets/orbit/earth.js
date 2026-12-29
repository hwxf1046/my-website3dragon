/* Aether Dragon Medical • orthographic Earth, local NASA imagery, projected routes. */
(() => {
  const host = document.querySelector('.earth');
  const surface = host.querySelector('.terrain'), lines = host.querySelector('.routes');
  const pen = lines.getContext('2d'), hero = document.querySelector('.atlas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  const en = document.documentElement.lang !== 'zh-CN';
  const pi = Math.PI, rad = pi / 180, clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n));
  const radius = 0.418;
  const start = [87, 17];
  let [lon,lat] = start, size = 0, ratio = 1, renderSurface, active = true;
  let frame = 0, prev = 0, t = 0, drag, scene = 0, dirty = true;
  let pause = reduce.matches;
  const motion = document.querySelector('.motion');
  const words=JSON.parse(document.body.dataset.words||'[]');
  function setPaused(value) {
    pause = value;
    if(value){vx=vy=0;}
    motion.setAttribute('aria-pressed', String(value));
    motion.setAttribute('aria-label',value?motion.dataset.play:motion.dataset.pause);
    hero.classList.toggle('paused',value);window.dispatchEvent(new CustomEvent('adm:motion',{detail:value}));
    refresh();
  }
  motion.onclick = () => setPaused(!pause);
  reduce.addEventListener('change', () => setPaused(reduce.matches));
  const vertex = 'attribute vec2 pos;varying vec2 point;void main(){point=pos;gl_Position=vec4(pos,0.,1.);}';
  const fragment = `precision highp float;
uniform sampler2D world;
varying vec2 point;
uniform vec2 view;
uniform float pitch;
const float PI=3.14159265359;
float sq(float x){return x*x;}
float relief(vec2 p){
  vec3 raw=texture2D(world,p).rgb;
  return smoothstep(.02,.17,raw.g*1.6+raw.r*.7-raw.b*.88);
}
void main(){
  vec2 p=point/.836;
  float d=length(p);
  float air=max(0.,d-1.);
  if(d>1.){
    float a=exp(-air*64.)*.54+exp(-air*500.)*.23;
    gl_FragColor=vec4(.80,.863,.94,a);return;
  }
  float z=sqrt(max(.000001,1.-d*d));
  float b=cos(view.y),a=sin(view.y);
  float u=atan(p.x,b*z-a*p.y)+view.x;
  float v=asin(clamp(a*z+b*p.y,-1.,1.));
  vec2 uv=vec2(fract(.5+u/(2.*PI)),.5-v/PI);
  float land=relief(uv);
  vec3 n=vec3(p,z);
  vec3 light=normalize(vec3(-.48,.85,.7));
  float facing=dot(n,light);
  float gloss=pow(max(0.,dot(n,normalize(vec3(-.52,.56,.55)))),26.);
  float bounce=pow(max(0.,dot(n,normalize(vec3(.8,-.22,.55)))),12.);
  float top=pow(max(p.y,0.),3.);
  float fres=pow(1.-z,1.8);
  float silver=clamp(.25+.54*facing+.09*z+.22*top,0.,1.);
  vec3 sea=mix(vec3(.17,.24,.35),vec3(.865,.916,.96),silver);
  sea+=.05*vec3(1.)*cos(p.y*8.+2.2*p.x+.42)*z;
  sea+=vec3(.13,.14,.14)*gloss+vec3(.23,.23,.24)*bounce;
  vec2 grid=abs(fract((uv-.5)*vec2(36.,18.)+.5)-.5);
  float line=1.-smoothstep(.0,.008/pitch,min(grid.x,grid.y));
  sea+=.068*line*z;
  float coast=land-relief(uv+vec2(.00048,.00075));
  vec3 material=mix(vec3(.60,.666,.739),vec3(.994,.997,1.),smoothstep(-.7,1.,facing));
  material+=clamp(coast,-1.,1.)*.175*z;
  float rows=308.;
  float strip=floor(uv.y*rows);
  float cols=floor(2.*rows*cos(PI*((strip+.5)/rows-.5)));
  vec2 st=vec2(uv.x*cols+mod(strip,2.)*.5,uv.y*rows);
  vec2 local=fract(st)-.5;
  float rr=length(local);
  float centers=relief(vec2((floor(st.x)+.5-mod(strip,2.)*.5)/max(1.,cols),(strip+.5)/rows));
  float aa=.085/max(.28,pitch*z);
  float bead=(1.-smoothstep(.402-aa,.402+aa,rr))*centers;
  float edge=1.-smoothstep(.38-aa,.51+aa,length(local-vec2(.06,.114)));
  float pearl=clamp((local.y-local.x)*.42+.15,.0,.43);
  float h=sqrt(max(0.,.17-rr*rr));
  vec3 color=mix(sea,material,.62*land);
  color-=vec3(.21,.18,.15)*edge*centers*z;
  vec3 raised=material+vec3(.12,.095,.084)*(h*2.+.16)-.38*pearl;
  color=mix(color,raised,bead*smoothstep(.08,.46,z));
  color+=vec3(.09,.1,.11)*gloss;
  color=mix(color,vec3(.88,.936,.988),.56*fres);
  color=mix(color,vec3(.985,.99,1.),.84*pow(d,44.));
  color+=.12*exp(-sq((d-.988)*280.));
  gl_FragColor=vec4(color,1.);
}`;
  async function terrain() {
    const gl = surface.getContext('webgl',{alpha:true, premultipliedAlpha:false, antialias:false, depth:false, powerPreference:'low-power'});
    if(!gl)return fallback();
    const program = gl.createProgram();
    function shader(type,source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh,source); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,vertex); shader(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program,'pos');
    gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    await Promise.all(['day'].map(async (name,i) => {
      const img = new Image();
      img.src = '/assets/orbit/'+ name + '.jpg';
      await img.decode();
      if(img.naturalWidth > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw Error('Surface exceeds texture limit');
      gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
      gl.uniform1i(gl.getUniformLocation(program,'world'),i);
    }));
    const view = gl.getUniformLocation(program,'view'), pitch=gl.getUniformLocation(program,'pitch');
    renderSurface = () => {
      gl.viewport(0,0,surface.width,surface.height);
      gl.uniform1f(pitch,surface.width/1350);
      gl.uniform2f(view,lon*rad,lat*rad);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
    usingCPU=false;renderSurface(); host.classList.remove('flat','poster');hero.classList.remove('still-globe');document.querySelector('.drag-zone').setAttribute('tabindex','0');host.classList.add('ready'); refresh();
  }
  // A small CPU projection preserves drag and market selection on devices without WebGL.
  let alternate,usingCPU=false,pending=false;
  function fallback(){
    if(pending)return;
    pending=true;loadTerrain().catch(()=>{
      if(!usingCPU)return;
      renderSurface=null;lon=start[0];lat=start[1];
      host.classList.add("ready","poster");
      hero.classList.add("still-globe");
      document.querySelector(".drag-zone").setAttribute("tabindex","-1");
      dirty=true;refresh();
    }).finally(()=>pending=false);
  }
  async function loadTerrain(){
    usingCPU=true;
    host.classList.add('flat');host.classList.remove('ready');
    if(!alternate){
      alternate=document.createElement('canvas');alternate.className='terrain slow';
      lines.before(alternate);
    }
    const ctx=alternate.getContext('2d',{alpha:true});
    const response=await fetch('/assets/orbit/coast.bin');
    if(!response.ok)throw Error('Coast data unavailable');
    const runs=new Uint8Array(await response.arrayBuffer());
    const tw=1536,th=768,mask=new Uint8Array(tw*th);
    let offset=0;
    for(let i=0;i<runs.length;i+=2){
      const count=runs[i],bits=runs[i+1];
      for(let j=0;j<count;j++)for(let k=0;k<8;k++)mask[offset++]=(bits>>k)&1;
    }
    if(offset!==tw*th)throw Error('Missing map data');
    if(!usingCPU)return;
    const dim=mobile.matches?518:792,half=dim/2,r=dim*radius;
    alternate.width=alternate.height=dim;
    const img=ctx.createImageData(dim,dim),data=img.data;
    let length=0;
    const pixels=new Uint32Array(dim*dim),sea=new Uint8ClampedArray(dim*dim*3),land=new Uint8ClampedArray(dim*dim*3);
    for(let y=0;y<dim;y++){
      for(let x=0;x<dim;x++){
        const ax=(x-half)/r,ay=(half-y)/r,sq=ax*ax+ay*ay;
        if(sq>=1)continue;
        const az=Math.sqrt(1-sq),i=y*dim+x;
        const light=(-ax*.48+ay*.85+az*.7)/1.2;
        const shine=25*Math.pow(Math.max(0,-ax*.55+ay*.59+az*.58),22);
        const lit=clamp(.25+.54*light+.09*az+.22*Math.pow(Math.max(ay,0),3),0,1);
        const f=Math.pow(sq,20),k=clamp(177+78*lit+shine,0,255);
        const g=44+lit*173+shine+10*Math.cos(ay*8+2.2*ax);
        sea[i*3]=g*(1-f)+250*f;sea[i*3+1]=(g+18)*(1-f)+250*f;sea[i*3+2]=(g+38)*(1-f)+255*f;
        land[i*3]=k;land[i*3+1]=k+5;land[i*3+2]=k+11;
        pixels[length++]=i;data[i*4+3]=255;
      }
    }
    const index=pixels.subarray(0,length);
    let last=NaN;const uv=new Int32Array(index.length);
    renderSurface=()=>{
      if(last!==lat){
        const sin=Math.sin(lat*rad),cos=Math.cos(lat*rad);
        for(let q=0;q<index.length;q++){
          const i=index[q],x=(i%dim-half)/r,y=(half-Math.floor(i/dim))/r,z=Math.sqrt(Math.max(0,1-x*x-y*y));
          const u=Math.floor(tw*(.5+Math.atan2(x,cos*z-sin*y)/(2*pi)));
          const v=clamp(Math.floor(th*(.5-Math.asin(clamp(sin*z+cos*y,-1,1))/pi)),0,th-1);
          uv[q]=v*tw+u%tw;
        }
        last=lat;
      }
      const off=(Math.round(lon*tw/360)%tw+tw)%tw;
      for(let q=0;q<index.length;q++){
        const i=index[q],j=uv[q],m=j+off-((j%tw+off)>=tw?tw:0),lut=mask[m]?land:sea;
        data[i*4]=lut[i*3];data[i*4+1]=lut[i*3+1];data[i*4+2]=lut[i*3+2];
      }
      ctx.putImageData(img,0,0);
    };
    renderSurface();host.classList.remove('poster');host.classList.add('ready');dirty=true;refresh();
  }
  surface.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  surface.addEventListener('webglcontextrestored', () => terrain().catch(fallback));
  const cities = [
    [121.47,31.23,'上海','Shanghai'],[139.69,35.68,'东京','Tokyo'],[103.82,1.35,'新加坡','Singapore'],
    [55.27,25.2,'迪拜','Dubai'],[2.35,48.86,'巴黎','Paris'],[151.2,-33.87,'悉尼','Sydney'],
    [116.4,39.9,'北京','Beijing'],[100.5,13.76,'曼谷','Bangkok'],[77.2,28.61,'',''],
    [127,37.57,'首尔','Seoul'],[114.17,22.3,'香港','Hong Kong'],[13.4,52.52,'',''],
    [90,55,'',''],[-122.4,37.77,'旧金山','San Francisco'],[-74,40.7,'纽约','New York'],
    [-.12,51.5,'伦敦','London'],[30.5,50.45,'',''],[18.42,-33.92,'开普敦','Cape Town'],
    [106.85,-6.2,'雅加达','Jakarta'],[46.67,24.7,'利雅得','Riyadh'],[-46.63,-23.55,'圣保罗','São Paulo']
  ];
  function project(city) {
    const a=(city[0]-lon)*rad,b=city[1]*rad,l=lat*rad, c=Math.cos(b), x=c*Math.sin(a), u=c*Math.cos(a);
    return [x, u*Math.sin(l)-Math.sin(b)*Math.cos(l), Math.sin(b)*Math.sin(l)+u*Math.cos(l)];
  }
  function dot(x,y,r,color) {
    pen.beginPath();pen.arc(x,y,r,0,pi*2);pen.fillStyle=color;pen.fill();
  }
  // Each pin follows the same projection as the route endpoints.
  const cityNames=[
    ['上海','新加坡','迪拜','巴黎','纽约'],
    ['Shanghai','Singapore','Dubai','Paris','New York'],
    ['上海','シンガポール','ドバイ','パリ','ニューヨーク'],
    ['상하이','싱가포르','두바이','파리','뉴욕'],
    ['Shanghai','Singapur','Dubai','Paris','New York'],
    ['Shanghai','Singapour','Dubaï','Paris','New York'],
    ['Shanghái','Singapur','Dubái','París','Nueva York'],
    ["شنغهاي","سنغافورة","دبي","باريس","نيويورك"],
    ["Шанхай","Сингапур","Дубай","Париж","Нью-Йорк"],
    ["Xangai","Singapura","Dubai","Paris","Nova York"]
  ];
  const names=cityNames[["zh","en","ja","ko","de","fr","es","ar","ru","pt"].indexOf(document.documentElement.lang.split('-')[0])] || cityNames[1];
  const marketLinks=[...document.querySelectorAll('[data-market]')];
  const pinContainer=document.createElement('div');pinContainer.className='pins';
  document.querySelector('.drag-zone').after(pinContainer);
  const markers=[0,2,3,4,14].map((index,n)=>{
    const key=[3,0,1,2,2][n],link=marketLinks[key];
    const el=document.createElement('a');
    el.href='#markets';el.className='pin';el.hidden=true;
    const badge=document.createElement('span');badge.textContent=names[n];
    const where=document.createElement('b');where.textContent=link.textContent.trim()+' ↗';
    el.setAttribute('aria-label',names[n]+' · '+link.textContent.trim());
    el.append(badge,where);pinContainer.append(el);
    el.addEventListener('click',()=>link.click());
    return {index,el};
  });
  function pinProjection(v,r,scale){
    const cx=parseFloat(hero.style.getPropertyValue('--gx')),cy=parseFloat(hero.style.getPropertyValue('--gy'));
    const w=hero.clientWidth,h=hero.clientHeight,empty=[];
    for(const {index,el} of markers){
      const [x,y,z]=v[index],dx=x*r*scale,dy=y*r*scale;
      const u=cx+dx, b=cy+dy;
      const hide=hero.dataset.ghost==='yes'||(scene===1&&index!==0&&index!==2)||z<.25||u<35||u>w-35||b<37||b>h-77||
        (mobile.matches?b<cy-r*scale*.76:scene===0?u<w*.48:u>w*.49)||empty.some(([a,c])=>Math.abs(a-u)<(mobile.matches?73:106)&&Math.abs(c-b)<35);
      if(hide!==el.hidden)el.hidden=hide;
      if(hide)continue;
      empty.push([u,b]);el.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
      el.classList.toggle('edge',u>w-145);
      el.classList.toggle('named',index===0||index===2||(!mobile.matches&&index!==14));
    }
  }
  function routes(){
    const r=size*radius, v=cities.map(project);
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.clearRect(0,0,size,size);pen.translate(size/2,size/2);
    const scale=Math.max(.4,parseFloat(hero.style.getPropertyValue('--scale'))||1);
    const unit=clamp(r/545,.93,1.32)/Math.pow(scale,.65);
    const paths=[[0,2],[0,1],[0,3],[0,5],[0,13],[0,15],[6,4],[6,13],[2,3],[10,7],[0,9],[1,13],[0,17],[4,14],[3,4]];
    paths.forEach(([i,j],k)=>{
      const a=v[i],b=v[j],main=k<6;
      if(scene===1&&k>5)return;
      if(Math.max(a[2],b[2])<-.018)return;
      const angle=Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-.999,.999));
      const sin=Math.sin(angle),high=Math.min(.171,angle*.213)*(main?1:.71);
      function at(f){
        const h=(1+high*Math.sin(f*pi))/sin,u=h*Math.sin((1-f)*angle),w=h*Math.sin(f*angle);
        const x=a[0]*u+b[0]*w,y=a[1]*u+b[1]*w,z=a[2]*u+b[2]*w;
        return [x*r,y*r,z>=0||x*x+y*y>=1];
      }
      const pct=(t/(4.1+(k%4)*.62)+.719*k+.2)%1;
      const pos=scene===2?1-pct:pct;
      let prev=false;
      pen.beginPath();
      for(let n=0;n<=88;n++){
        const [x,y,visible]=at(n/88);
        if(visible){if(prev)pen.lineTo(x,y);else pen.moveTo(x,y);}
        prev=visible;
      }
      pen.strokeStyle=main?'rgba(255,255,255,.84)':'rgba(255,255,255,.44)';pen.lineWidth=(main?2.25:1.1)*unit;pen.stroke();
      pen.strokeStyle=scene===1&&k===0?'#0265ce':main?'rgba(38,104,185,.69)':'rgba(49,89,138,.42)';pen.lineWidth=(scene===1&&k===0?2.8:main?1:.62)*unit;pen.stroke();
      const [x,y,vis]=at(pos);if(!vis)return;
      const [tx,ty]=at(clamp(pos+(scene===2?.084:-.084),0,1));
      const tail=pen.createLinearGradient(tx,ty,x,y);tail.addColorStop(0,'rgba(0,113,227,0)');tail.addColorStop(1,'#0071e3');
      pen.beginPath();pen.moveTo(x,y);
      for(let j=1;j<=8;j++){const [xx,yy,on]=at(clamp(pos+(scene===2?1:-1)*.01*j,0,1));if(on)pen.lineTo(xx,yy)}
      pen.strokeStyle=tail;pen.lineWidth=unit*(main?1.7:.85);pen.stroke();
      dot(x,y,unit*(main?3:1.75),'#ffffffdb');dot(x,y,unit*(main?1.85:1.15),'#0071e3');
    });
    pinProjection(v,r,scale);
    v.forEach(([px,py,z],i)=>{
      if(z<.035)return;
      const x=px*r,y=py*r,hub=i===0,named=[0,1,2,3,4,5,13,14,15,17].includes(i);
      const w=(hub?4.6:named?2.7:1.7)*unit;
      if(named){
        const f=(t*.42+i*.39)%1;
        dot(x,y,w*(1.35+f*2.4),'rgba(0,113,227,'+(.18*(1-f))+')');
        pen.lineWidth=unit*.94;pen.strokeStyle='rgba(0,91,195,'+((1-f)*.72)+')';
        pen.beginPath();pen.arc(x,y,w*(1.7+f*3.9),0,pi*2);pen.stroke();
      }
      dot(x,y,w+1.48*unit,'#ffffff');dot(x,y,w,hub?'#0064d7':'#388ad9');

    });
  }
  let travel=0,pass=0,offX=0,offY=0,vx=0,vy=0,stamp=0;
  let glance=0,tilt=0,pointX=0,pointY=0;
  function draw(ms) {
    frame=0;
    if(!active||document.hidden)return;
    if(hero.dataset.dormant==='yes')return;
    const dt=clamp((ms-prev)*.001,0,.075);
    if(!dirty&&dt<(usingCPU?.055:.032)){refresh();return;}
    prev=ms;
    if(!pause)t+=dt;
    if(!drag&&!pause&&!reduce.matches){
      offX+=vx*dt;offY=clamp(offY+vy*dt,-42,42);
      vx*=Math.exp(-4.8*dt);vy*=Math.exp(-5.8*dt);
    }
    const canLook=(!drag&&!pause&&!reduce.matches&&!usingCPU);
    glance+=((canLook?pointX:0)-glance)*(1-Math.exp(-4*dt));
    tilt+=((canLook?pointY:0)-tilt)*(1-Math.exp(-4*dt));
    const baseLon=start[0]+travel*(mobile.matches?25:5)-pass*72+Math.sin(travel*pi)*46;
    const baseLat=start[1]+travel*1+pass*12+Math.sin(travel*pi)*6;
    const targetLon=baseLon+offX+glance+(usingCPU?0:Math.sin(t*.155)*(14-12*travel));
    const targetLat=clamp(baseLat+offY+tilt,-71,72);
    const move=!!renderSurface && (Math.abs(targetLon-lon)>.018||Math.abs(targetLat-lat)>.018);
    if(move) {
      const f=reduce.matches?1:1-Math.exp(-dt*(drag?24:11));
      lon+=(targetLon-lon)*f;lat+=(targetLat-lat)*f;
    }
    if(renderSurface && (move||dirty))renderSurface();
    routes();dirty=false;
    if(!pause||move||Math.abs(vx)+Math.abs(vy)>.14)refresh();
  }
  function refresh(){if(active&&!frame)frame=requestAnimationFrame(draw);}
  function sizeGlobe() {
    size=host.clientWidth;
    ratio=Math.min(devicePixelRatio||1,1.55,1580/size);
    lines.width=lines.height=Math.round(size*ratio);
    surface.width=surface.height=Math.min(Math.round(size*ratio),mobile.matches?998:1460);
    dirty=true;refresh();
  }
  new ResizeObserver(sizeGlobe).observe(host);
  new IntersectionObserver(entries => {active=entries[0].isIntersecting;refresh();}).observe(hero);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('adm:travel',e=>{
    [,travel,pass]=e.detail;
    dirty=true;refresh();
  });
  const handle = document.querySelector('.drag-zone');
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||drag||pause||reduce.matches)return;
    pointX=(e.clientX/innerWidth-.5)*10;
    pointY=(e.clientY/hero.offsetHeight-.5)*6;
  });
  hero.addEventListener('pointerleave',()=>{pointX=pointY=0});
  function reset(){
    offX=offY=vx=vy=glance=tilt=0;
    dirty=true;refresh();
  }
  handle.addEventListener('dblclick',reset);
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0||!renderSurface)return;
    handle.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,offX+glance,offY+tilt];vx=vy=glance=tilt=0;
    stamp=e.timeStamp;pointX=pointY=0;
  });
  handle.addEventListener('pointermove',e=>{
    if(!drag||!handle.hasPointerCapture(e.pointerId))return;
    const speed=151/handle.getBoundingClientRect().width;
    const xx=drag[2]+(drag[0]-e.clientX)*speed,yy=clamp(drag[3]+(e.clientY-drag[1])*speed,-42,42);
    const d=Math.max((e.timeStamp-stamp)*.001,.009);
    vx=clamp(.42*vx+.58*(xx-offX)/d,-160,160);vy=clamp(.42*vy+.58*(yy-offY)/d,-65,65);
    stamp=e.timeStamp;offX=xx;offY=yy;dirty=true;refresh();
  });
  handle.addEventListener('lostpointercapture',e=>{
    if(e.timeStamp-stamp>110||reduce.matches||pause)vx=vy=0;
    drag=null;refresh();
  });
  handle.addEventListener('keydown',e=>{
    if(e.key==='Home'){e.preventDefault();reset();return}
    const a={ArrowRight:[15,0],ArrowLeft:[-15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
    if(!a||!renderSurface)return;
    e.preventDefault();offX+=a[0];offY=clamp(offY+a[1],-42,42);vx=vy=0;dirty=true;refresh();
  });
  window.addEventListener('adm:scene',e=>{scene=e.detail;reset()});
  scene=Number(hero.dataset.act)||0;
  travel=scene?1:0;pass=scene===2?1:0;
  sizeGlobe();setPaused(pause);terrain().catch(fallback);
})();