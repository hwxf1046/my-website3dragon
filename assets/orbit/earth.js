/* Aether Dragon Medical • orthographic Earth, local NASA imagery, projected routes. */
(() => {
  const host = document.querySelector('.earth');
  const surface = host.querySelector('.terrain'), lines = host.querySelector('.routes');
  const pen = lines.getContext('2d'), hero = document.querySelector('.hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  const en = document.documentElement.lang !== 'zh-CN';
  const pi = Math.PI, rad = pi / 180, clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n));
  const radius = 0.418;
  const start = [113, 15];
  let [lon,lat] = start, aim = [...start], size = 0, ratio = 1, renderSurface, active = true;
  let pageOffset = 0, frame = 0, prev = 0, t = 0, drag, scene = 0, dirty = true;
  let pause = reduce.matches;
  const motion = document.querySelector('.motion');
  const words=JSON.parse(document.body.dataset.words||'[]');
  function setPaused(value) {
    pause = value;
    motion.setAttribute('aria-pressed', String(value));
    motion.setAttribute('aria-label', words.length ? words[value?3:2] : en ? (value?'Play animation':'Pause animation') : (value?'播放动画':'暂停动画'));
    refresh();
  }
  motion.onclick = () => setPaused(!pause);
  reduce.addEventListener('change', () => setPaused(reduce.matches));
  const vertex = 'attribute vec2 pos;varying vec2 point;void main(){point=pos;gl_Position=vec4(pos,0.,1.);}';
  const fragment = [
  'precision highp float;',
  'uniform sampler2D world,lights,cloud;',
  'varying vec2 point;',
  'uniform vec2 view;',
  'const float PI=3.14159265359;',
  'void main(){',
  ' vec2 p=point/0.836;',
  ' float d=length(p);',
  ' vec2 sun=normalize(vec2(-.53,.85));',
  ' float flare=max(0.,dot(normalize(p+vec2(.0001)),sun));',
  ' float rim=pow(flare,4.);',
  ' float beam=pow(flare,95.);',
  ' float air=max(0.,d-1.);',
  ' vec3 sky=vec3(.013,.030,.065);',
  ' vec3 azure=vec3(.06,.34,1.);',
  ' vec3 glow=azure*(.30+.58*rim)*exp(-air*14.)+vec3(.24,.58,1.)*(.4+.6*rim)*exp(-air*105.);',
  ' glow+=vec3(.44,.80,1.)*(.22+.9*rim)*exp(-air*400.)+vec3(.24,.41,.76)*beam*exp(-air*7.);',
  ' if(d>1.){gl_FragColor=vec4(sky+glow*(1.-smoothstep(.10,.192,air)),1.);return;}',
  ' float z=sqrt(max(0.,1.-d*d));',
  ' float b=cos(view.y),a=sin(view.y);',
  ' float u=atan(p.x,b*z-a*p.y)+view.x;',
  ' float v=asin(clamp(a*z+b*p.y,-1.,1.));',
  ' vec2 uv=vec2(fract(.5+u/(2.*PI)),.5-v/PI);',
  ' vec3 land=texture2D(world,uv).rgb;',
  ' vec3 night=texture2D(lights,uv).rgb;',
  ' float clouds=texture2D(cloud,uv).r;',
  ' float city=smoothstep(.18,.97,night.r);',
  ' float base=dot(land,vec3(.50,.43,.07));',
  ' float sunward=smoothstep(-.78,1.,dot(p,sun));',
  ' vec3 ocean=mix(vec3(.002,.029,.082),vec3(.018,.155,.34),sunward);',
  ' vec3 earth=ocean+vec3(.075,.185,.235)*smoothstep(.022,.34,base);',
  ' earth+=vec3(.17,.245,.33)*base+vec3(.12,.24,.39)*night.b;',
  ' earth*=.51+.59*sunward;',
  ' earth+=vec3(.40,.61,.79)*pow(clouds,1.45)*(.2+.86*sunward);',
  ' vec3 gold=mix(vec3(1.,.56,.12),vec3(1.,.85,.54),city);',
  ' earth+=gold*city*1.24*(1.-clouds*.55);',
  ' earth+=vec3(.07,.36,.92)*pow(d,5.)*(.12+.53*rim);',
  ' earth+=vec3(.24,.55,.89)*pow(d,25.)*(.18+.65*rim);',
  ' earth+=vec3(.5,.83,1.)*pow(d,145.)*(.6+rim);',
  ' earth+=vec3(.56,.83,1.)*beam*pow(d,12.);',
  ' gl_FragColor=vec4(earth,1.);',
  '}'].join('\n');
  async function terrain() {
    const gl = surface.getContext('webgl',{alpha:false, antialias:false, depth:false, powerPreference:'low-power'});
    if(!gl) return;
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
    await Promise.all(['day','night','clouds'].map(async (name,i) => {
      const img = new Image();
      img.src = '/assets/orbit/'+ name + '.jpg';
      await img.decode();
      if(img.naturalWidth > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw Error('Surface exceeds texture limit');
      gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
      gl.uniform1i(gl.getUniformLocation(program,['world','lights','cloud'][i]),i);
    }));
    const view = gl.getUniformLocation(program,'view');
    renderSurface = () => {
      gl.viewport(0,0,surface.width,surface.height);
      gl.uniform2f(view,lon*rad,lat*rad);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
    renderSurface(); host.classList.add('ready'); refresh();
  }
  function fallback(){
    renderSurface = null;
    host.classList.remove('ready');
    [lon,lat] = start; refresh();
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
  const pairs = [[0,1],[0,2],[0,3],[0,4],[0,5],[0,13],[0,14],[6,15],[6,9],[6,3],[6,13],[10,7],[10,18],[10,1],[2,3],[1,13],[3,4],[3,17],[2,5],[8,7],[15,14],[13,14],[20,14],[19,10],[14,17]];
  function project(city) {
    const a=(city[0]-lon)*rad,b=city[1]*rad,l=lat*rad, c=Math.cos(b), x=c*Math.sin(a), u=c*Math.cos(a);
    return [x, u*Math.sin(l)-Math.sin(b)*Math.cos(l), Math.sin(b)*Math.sin(l)+u*Math.cos(l)];
  }
  function dot(x,y,r,color) {
    pen.beginPath();pen.arc(x,y,r,0,pi*2);pen.fillStyle=color;pen.fill();
  }
  function shine(x,y,w,a) {
    const glow=pen.createRadialGradient(x,y,0,x,y,w);
    glow.addColorStop(0,'rgba(158,236,255,'+a+')');
    glow.addColorStop(.34,'rgba(53,158,255,'+(.58*a)+')');glow.addColorStop(1,'rgba(22,109,255,0)');
    dot(x,y,w,glow);
  }
  function routes() {
    const r=size*radius, v=cities.map(project);
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.clearRect(0,0,size,size);pen.translate(size/2,size/2);
    const unit=clamp(r/500,.76,1.25);
    pairs.forEach(([i,j],k) => {
      const a=v[i], b=v[j], main=k<11;
      if(Math.max(a[2],b[2])<-.02) return;
      const angle=Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-.999,.999));
      const sin=Math.sin(angle), high=Math.min(.17,angle*.18)*(main?1:.74);
      function at(f) {
        const h=(1+high*Math.sin(f*pi))/sin,u=h*Math.sin((1-f)*angle),w=h*Math.sin(f*angle);
        const x=a[0]*u+b[0]*w,y=a[1]*u+b[1]*w,z=a[2]*u+b[2]*w;
        return [x*r,y*r,z>0||x*x+y*y>=1];
      }
      const pct=(t/(3.9+(k%4)*.8)+.719*k+.2)%1;
      const pos=scene===2?1-pct:pct;
      let prev=false;
      pen.beginPath();
      for(let n=0;n<=68;n++){
        const [x,y,visible]=at(n/68);
        if(visible){if(prev)pen.lineTo(x,y);else pen.moveTo(x,y);}
        prev=visible;
      }
      pen.lineWidth=unit*(main?1.04:.78);pen.strokeStyle=main?'rgba(179,228,255,.78)':'rgba(131,201,255,.45)';pen.stroke();
      const [x,y,vis]=at(pos);
      if(vis) {
        const [tx,ty]=at(clamp(pos+(scene===2 ? .085 : -.085),0,1));
        const tail=pen.createLinearGradient(tx,ty,x,y);
        tail.addColorStop(0,'rgba(70,186,255,0)');tail.addColorStop(1,'#cefaff');
        pen.beginPath();pen.moveTo(x,y);
        for(let j=1;j<=8;j++){
          const [px,py,on]=at(clamp(pos+(scene===2?1:-1)*.01*j,0,1));if(on)pen.lineTo(px,py);
        }
        pen.strokeStyle=tail;pen.lineWidth=unit*(main?2:1);pen.stroke();
        shine(x,y,unit*(main?8:5),.85);dot(x,y,unit*(main?1.6:1.1),'#f0fcff');
      }
    });
    const labels=[];
    v.forEach(([px,py,z],i) => {
      if(z<.04) return;
      const x=px*r,y=py*r, hub=i===0, named=[0,1,2,3,4,5,13,14,15,17,20].includes(i);
      const w=(hub?4.6:named?2.7:1.9)*unit;
      shine(x,y,w*6,.94);dot(x,y,w,'white');
      if(named){
        pen.lineWidth=1;pen.strokeStyle='rgba(192,235,255,.85)';pen.beginPath();
        pen.arc(x,y,w*1.95,0,pi*2);pen.stroke();
        const f=(t*.52+i*.39)%1;
        pen.strokeStyle='rgba(142,226,255,'+((1-f)*.75)+')';pen.beginPath();pen.arc(x,y,w*(2+f*4),0,pi*2);pen.stroke();
      }
      if(!named || z<.24 || (!hub && ![1,2,3,4,5,13,14,17,20].includes(i)) || (mobile.matches&&!hub&&i!==2) )return;
      const label=cities[i][en?3:2], offset=i===2?1:-1;
      const sx=x+12,sy=y+offset*18;
      pen.font=(hub?'600 ':'500 ')+(mobile.matches?10:12)+'px system-ui,sans-serif';
      if(labels.some(([ox,oy])=>Math.abs(ox-sx)<76&&Math.abs(oy-sy)<34))return;
      pen.save();pen.shadowBlur=5;pen.shadowColor='#001024';pen.fillStyle=hub?'white':'#d5eaff';pen.fillText(label,sx,sy);pen.restore();
      labels.push([sx,sy]);
    });
  }
  function draw(ms) {
    frame=0;
    if(!active||document.hidden)return;
    const dt=clamp((ms-prev)*.001,0,.07);
    if(!dirty && dt<.03){refresh();return;}
    prev=ms;
    if(!pause)t+=dt;
    const targetLon=aim[0]+(drag||pause?0:Math.sin(t*.133)*3.5+pageOffset*25);
    const targetLat=aim[1]+(drag||pause?0:pageOffset*13);
    const move=renderSurface && (Math.abs(targetLon-lon)>.018||Math.abs(targetLat-lat)>.018);
    if(move) {
      const f=reduce.matches?1:1-Math.exp(-dt*(drag?19:4.1));
      lon+=(targetLon-lon)*f;lat+=(targetLat-lat)*f;
    }
    if(renderSurface && (move||dirty))renderSurface();
    routes();dirty=false;
    if(!pause||move)refresh();
  }
  function refresh(){if(active&&!frame)frame=requestAnimationFrame(draw);}
  function sizeGlobe() {
    size=host.clientWidth;
    ratio=Math.min(devicePixelRatio||1,1.65,2200/size);
    lines.width=lines.height=Math.round(size*ratio);
    surface.width=surface.height=Math.min(Math.round(size*ratio),1850);
    dirty=true;refresh();
  }
  new ResizeObserver(sizeGlobe).observe(host);
  new IntersectionObserver(entries => {active=entries[0].isIntersecting;refresh();}).observe(hero);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('scroll',()=>{
    pageOffset=clamp(scrollY/hero.offsetHeight,0,1);
    if(!pause) host.style.setProperty('--zoom',1+.23*pageOffset);
    refresh();
  },{passive:true});
  const handle = document.querySelector('.drag-zone');
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0||!renderSurface)return;
    handle.setPointerCapture(e.pointerId); drag=[e.clientX,e.clientY,lon,lat]; aim=[lon,lat];
  });
  handle.addEventListener('pointermove',e=>{
    if(drag&&handle.hasPointerCapture(e.pointerId)){
      const speed=165/size;
      aim=[drag[2]+(drag[0]-e.clientX)*speed,clamp(drag[3]+(e.clientY-drag[1])*speed,-55,68)];refresh();
    }
  });
  handle.addEventListener('lostpointercapture',()=>{drag=null;refresh();});
  window.addEventListener('adm:scene',e=>{
    scene=e.detail;aim=[...([start,[72,32],[128,29]][scene])];
    dirty=true;refresh();
  });
  sizeGlobe();setPaused(pause);terrain().catch(fallback);
})();
