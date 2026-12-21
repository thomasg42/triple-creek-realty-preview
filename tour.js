'use strict';
/* 646 Hulbert walkthrough. Every view is a listing photo given depth; the house map is raised from the listing floor plans. */
(()=>{const T=window.TOUR,box=document.getElementById('tour');if(!T||!box||!box.showModal)return;
const $=s=>box.querySelector(s),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const still=matchMedia('(prefers-reduced-motion:reduce)'),N=T.stops.length,src=n=>(window.TOURPIC||{})[n]||n+'.webp';
const cv=$('canvas'),pins=$('.pins');let gl,P,Q,quad,s=0,tw=null,yaw=0,pit=0,tyaw=0,tpit=0,ox=0,tox=0,raf=0,open=false,map=false,play=0,last=0,flr=1,spin=-.5,tspin=-.5,lift=0,drag=null,wheelT=0,ready=false,fail=false;
const G=[],F=[];
/* maths */
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=b[k*4+j]*a[i*4+k];return o};
const rx=a=>{const c=Math.cos(a),n=Math.sin(a);return new Float32Array([1,0,0,0,0,c,n,0,0,-n,c,0,0,0,0,1])},ry=a=>{const c=Math.cos(a),n=Math.sin(a);return new Float32Array([c,0,-n,0,0,1,0,0,n,0,c,0,0,0,0,1])},mv=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const persp=(tx,ty,n,f)=>new Float32Array([1/tx,0,0,0,0,1/ty,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
function prog(v,f){const mk=(t,c)=>{const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);return o},p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,v));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('link');const o={p,a:{},u:{}};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){const n=gl.getActiveAttrib(p,i).name;o.a[n]=gl.getAttribLocation(p,n)}for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;o.u[n]=gl.getUniformLocation(p,n)}return o}
const buf=(d,t=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};
function tex(name,done){const im=new Image();im.onload=()=>{if(!gl||gl.isContextLost())return;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);done(t);kick()};im.onerror=()=>done(null);im.src=src(name)}
const PV='precision highp float;';
function init(){G.length=F.length=0;gl=cv.getContext('webgl',{antialias:true,alpha:false});if(!gl)throw Error('webgl');
P=prog(PV+'attribute vec2 a;attribute float z;uniform mat4 m;uniform vec2 r;varying vec2 v;void main(){v=a;float d=1./z;gl_Position=m*vec4((a.x*2.-1.)*r.x*d,(1.-a.y*2.)*r.y*d,-d,1.);}',PV+'varying vec2 v;uniform sampler2D t;uniform float o;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,o);}');
Q=prog(PV+'attribute vec3 a;attribute vec4 n;uniform mat4 m;varying vec4 v;void main(){v=n;gl_Position=m*vec4(a,1.);}',PV+'varying vec4 v;uniform sampler2D t;uniform float o;void main(){if(v.w>1.5){vec4 c=texture2D(t,v.xy);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*o,1.);}else{float l=.62+.38*max(0.,dot(v.xyz,normalize(vec3(-.45,.75,.5))));vec3 c=mix(vec3(.96,.95,.92),vec3(.13,.23,.42),step(.5,v.w));gl_FragColor=vec4(c*l*o,1.);}}');
const g=T.gw,h=T.gh,a=[],ix=[];for(let j=0;j<=h;j++)for(let i=0;i<=g;i++){a.push(i/g,j/h);if(i<g&&j<h){const k=j*(g+1)+i;ix.push(k,k+g+1,k+1,k+1,k+g+1,k+g+2)}}
quad={a:buf(new Float32Array(a)),i:buf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER),n:ix.length};
T.floors.forEach((f,k)=>{const V=[],[x0,y0,x1,y1]=f.box,put=(p,n,w)=>V.push(...p,...n,w),q4=(a,b,c,d,n,w)=>{put(a,n,w);put(b,n,w);put(c,n,w);put(a,n,w);put(c,n,w);put(d,n,w)},H=46;
const fl=(x,y,u,v)=>V.push(x,0,y,u,v,0,2);fl(x0,y0,0,0);fl(x0,y1,0,1);fl(x1,y1,1,1);fl(x0,y0,0,0);fl(x1,y1,1,1);fl(x1,y0,1,0);
for(const [a,b,c,d] of f.walls){q4([a,H,b],[a,H,d],[c,H,d],[c,H,b],[0,1,0],1);q4([a,0,d],[c,0,d],[c,H,d],[a,H,d],[0,0,1],0);q4([a,0,b],[a,H,b],[c,H,b],[c,0,b],[0,0,-1],0);q4([a,0,b],[a,0,d],[a,H,d],[a,H,b],[-1,0,0],0);q4([c,0,b],[c,H,b],[c,H,d],[c,0,d],[1,0,0],0)}
F[k]={b:buf(new Float32Array(V)),n:V.length/7};tex('plan'+k,t=>F[k].t=t)});
gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);ready=true}
function load(i){if(i<0||i>=N||G[i])return;const S=T.stops[i],o=G[i]={},b=atob(S.z),by=new Uint8Array(b.length);for(let k=0;k<b.length;k++)by[k]=b.charCodeAt(k);const q=new Uint16Array(by.buffer);o.b=buf(Float32Array.from(q,v=>v/65535*S.top));tex('t'+S.id,t=>o.t=t)}
/* at rest a room is the untouched photo; walking adds a short real move plus a slow lens push */
const B=.35,REST=B/(1+B);
/* one photo room; w is distance walked, 0 to 1 */
function lens(S,e=REST,m=0){const A=cv.width/cv.height,X=T.t*S.a,z=1.13+.3*e,ty=Math.min(T.t/z,X/z/A);return{X,tx:ty*A,ty,ly:Math.max(0,Math.atan(X*.985-m)-Math.atan(ty*A)),lp:Math.max(0,Math.atan(T.t)-Math.atan(ty))}}
function room(i,w,o){const S=T.stops[i],q=G[i];if(!q||!q.t)return false;const e=still.matches?0:clamp(w),sc=S.go/2.2,L=lens(S,e,Math.abs(ox)*sc*.75),g=S.go*.5*(e-REST),dx=(S.to[0]*2-1)*L.X;
const aim=clamp(-Math.atan(dx)*ease(e),-L.ly,L.ly),y=clamp(yaw+aim,-L.ly,L.ly),p=clamp(pit,-L.lp*.9,L.lp*.9);
const m=mul(mul(mul(mv(-dx*g*.8-ox*sc*.6,0,g),ry(-y)),rx(-p)),persp(L.tx,L.ty,.04*Math.max(1,sc),900));
gl.useProgram(P.p);gl.bindBuffer(gl.ARRAY_BUFFER,quad.a);gl.enableVertexAttribArray(P.a.a);gl.vertexAttribPointer(P.a.a,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.b);gl.enableVertexAttribArray(P.a.z);gl.vertexAttribPointer(P.a.z,1,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,quad.i);
gl.bindTexture(gl.TEXTURE_2D,q.t);gl.uniformMatrix4fv(P.u.m,false,m);gl.uniform2f(P.u.r,L.X,T.t);
/* depth first, so a fading room never shows its own far side through its near side */
gl.uniform1f(P.u.o,o);if(o<1){gl.colorMask(false,false,false,false);gl.drawElements(gl.TRIANGLES,quad.n,gl.UNSIGNED_SHORT,0);gl.colorMask(true,true,true,true);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND)}
gl.drawElements(gl.TRIANGLES,quad.n,gl.UNSIGNED_SHORT,0);gl.disable(gl.BLEND);gl.depthFunc(gl.LESS);return true}
const walked=t=>(t+B)/(1+B);
const small=()=>cv.clientWidth<760||cv.clientHeight<480,tall=()=>cv.clientHeight>cv.clientWidth;
function house(){const W=cv.clientWidth,H=cv.clientHeight,A=W/H,all=flr<0,gap=150*lift,few=small(),low=$('.t-low').offsetHeight-60,up=few?64:76;
const f0=T.floors[all?1:flr].box,cx=(f0[0]+f0[2])/2,cz=(f0[1]+f0[3])/2,hw=(f0[2]-f0[0])/2,hd=(f0[3]-f0[1])/2,tilt=all?.62:.86,cs=Math.abs(Math.cos(spin)),sn=Math.abs(Math.sin(spin));
const use=Math.max(.3,(H-low-up-(few?30:40))/H),ty=.36,tx=ty*A,ew=hw*cs+hd*sn+20,eh=(hw*sn+hd*cs)*Math.sin(tilt)+(all?250:40),near=(hw*sn+hd*cs)*Math.cos(tilt)*.55,dist=Math.max(ew/tx,eh/(ty*use))+near;
const pr=persp(tx,ty,20,9000);pr[9]=-(low-up-(few?30:40))/H;gl.useProgram(Q.p);const keep=[];
T.floors.forEach((f,k)=>{const show=all?1:k===flr?1:0;const y=all?(k-1)*(120+gap):0;const m=mul(mul(mul(mul(mv(-cx,y-(all?30:20),-cz),ry(spin)),rx(tilt)),mv(0,0,-dist)),pr);keep[k]=m;if(!show||!F[k]||!F[k].t)return;
gl.bindBuffer(gl.ARRAY_BUFFER,F[k].b);gl.enableVertexAttribArray(Q.a.a);gl.vertexAttribPointer(Q.a.a,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(Q.a.n);gl.vertexAttribPointer(Q.a.n,4,gl.FLOAT,false,28,12);gl.bindTexture(gl.TEXTURE_2D,F[k].t);gl.uniformMatrix4fv(Q.u.m,false,m);gl.uniform1f(Q.u.o,1);gl.drawArrays(gl.TRIANGLES,0,F[k].n)});
const used=[];[...pins.children].forEach(b=>{const i=+b.dataset.i,k=+b.dataset.f,on=b.dataset.i===undefined?all&&H>=480:!all&&k===flr;if(!on){b.hidden=true;return}
const p=b.dataset.i===undefined?[T.floors[k].box[0]+60,50,T.floors[k].box[3]-60]:[T.stops[i].pos[1],52,T.stops[i].pos[2]],m=keep[k],c=[0,1,3].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]);
b.hidden=false;const bw=b.offsetWidth||120,bh=few?38:48;const X0=(c[0]/c[2]+1)/2*W-bw/2,Y0=(1-c[1]/c[2])/2*H-bh,st=few?14:bh/2+2;let X,Y;
for(let g=0;g<40;g++){const a=g*2.4,d=Math.sqrt(g)*st;X=clamp(X0+(few?Math.cos(a)*d:0),8,W-bw-8);Y=clamp(Y0+(few?Math.sin(a)*d:(g%2?-1:1)*Math.ceil(g/2)*st),up,H-low-bh);if(!used.some(u=>X<u[0]+u[2]+2&&X+bw+2>u[0]&&Y<u[1]+bh+2&&Y+bh+2>u[1]))break}used.push([X,Y,bw]);b.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`})}
function ui(){const i=clamp(Math.floor(s+.42),0,N-1),S=T.stops[i];if(box.dataset.i!==String(i)){box.dataset.i=i;$('.where h3').textContent=S.name;$('.where p').textContent=S.say;$('.where span').textContent=`${S.g}, ${i+1} of ${N}`;$('.back').disabled=i===0;$('.go b').textContent=i===N-1?'Walk it again':'Walk forward';$('.rooms').value=i;$('.askit').hidden=i!==N-1}
$('.bar i').style.transform=`scaleX(${(s/(N-1)).toFixed(4)})`}
function frame(now){raf=0;if(!open)return;const dt=Math.min(50,now-last||16);last=now;let more=false;
if(tw){const t=clamp((now-tw.t0)/tw.d);s=tw.a+(tw.b-tw.a)*(tw.lin?t:ease(t));if(t>=1){s=tw.b;tw=null;if(play){if(s>=N-1)playing(false);else play=now+1500}}more=true}
else if(play){if(now>play)walk(s+1,3400);more=true}
const k=1-Math.pow(.0015,dt/1000);yaw+=(tyaw-yaw)*k*1.6;pit+=(tpit-pit)*k*1.6;ox+=(tox-ox)*k;spin+=(tspin-spin)*k*1.6;const L=map?1:0;lift+=(L-lift)*k;
if(Math.abs(tyaw-yaw)+Math.abs(tpit-pit)+Math.abs(tox-ox)+Math.abs(tspin-spin)+Math.abs(L-lift)>.0008)more=true;
const dpr=Math.min(devicePixelRatio||1,cv.clientHeight>cv.clientWidth?2:1.75),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
gl.viewport(0,0,w,h);map?gl.clearColor(.075,.13,.25,1):gl.clearColor(.05,.09,.18,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
if(map)house();else{const i=Math.min(N-1,Math.floor(s)),t=s-i,f=still.matches?(t>0?t:0):ease((t-(1-B))/B);[i,i+1,i-1].forEach(load);
if(f<1)room(i,walked(t),1);if(f>0&&i<N-1){gl.clear(gl.DEPTH_BUFFER_BIT);room(i+1,walked(t-1),f)}}
ui();if(more)kick()}
function kick(){if(open&&!raf&&ready)raf=requestAnimationFrame(frame)}
function walk(to,d=2300){to=clamp(to,0,N-1);const far=Math.abs(to-s)>1.01;load(Math.round(to));if(far){s=to>s?to-.35:Math.min(N-1,to+.0);d=900}tyaw=tpit=0;tw={a:s,b:to,t0:performance.now(),d:still.matches?1:Math.max(500,d*Math.min(1,Math.abs(to-s)))};last=performance.now();kick()}
function playing(on){play=on?performance.now():0;const b=$('.auto');b.setAttribute('aria-pressed',on);b.textContent=on?'Pause tour':'Play tour';if(on&&s>=N-1){s=0}kick()}
const next=()=>{if(s>=N-1-.01){s=0;tw=null;kick()}else walk(Math.floor(s+.05)+1)};
function setMap(on){map=on;box.classList.toggle('mapped',on);$('.map').setAttribute('aria-pressed',on);$('.map').textContent=on?'Back to walk':'House map';pins.hidden=!on;playing(false);if(on){const p=T.stops[clamp(Math.floor(s+.42),0,N-1)].pos;floor(p?p[0]:-1);lift=still.matches?1:0;spin=tspin-.5}kick()}
function floor(k){flr=k;box.querySelectorAll('.levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.k===k));tspin=tall()?(k<0?-.95:-1.25):k<0?-.55:-.32;chips();kick()}
let opener=null;
function show(from){if(open)return;opener=from||null;try{if(!ready)init()}catch(e){fail=true;box.classList.add('plain')}
box.showModal();document.documentElement.style.overflow='hidden';open=true;s=0;tw=null;yaw=tyaw=pit=tpit=0;delete box.dataset.i;setMap(false);last=performance.now();
if(location.hash!=='#walkthrough'){try{history.pushState({tour:1},'','#walkthrough')}catch{}}
if(fail){plain();return}for(let i=0;i<3;i++)load(i);kick();if(!still.matches)setTimeout(()=>{if(open&&s===0&&!tw&&!map)playing(true)},1400);$('.go').focus({preventScroll:true})}
/* no WebGL: the same photos, in order */
function plain(){const w=$('.album');w.hidden=false;if(!w.children.length)w.innerHTML=T.stops.map(S=>`<figure><img loading="lazy" src="${src('t'+S.id)}" alt="${S.name}"><figcaption><b>${S.name}</b> ${S.say}</figcaption></figure>`).join('')}
function hide(pop){if(!open)return;open=false;play=0;tw=null;cancelAnimationFrame(raf);raf=0;document.documentElement.style.overflow='';if(box.open)box.close();if(!pop&&location.hash==='#walkthrough'){if(history.state&&history.state.tour)history.back();else history.replaceState(null,'',location.pathname+location.search)}opener&&opener.focus({preventScroll:true})}
const short=x=>x.name.replace(', from the windows',' windows');
function chips(){const c=$('.chips');c.replaceChildren(...T.stops.flatMap((x,i)=>(flr<0?!x.pos&&x.g==='Outside':x.pos&&x.pos[0]===flr)?[Object.assign(document.createElement('button'),{type:'button',className:'ghost',textContent:x.pos?`${i+1}. ${short(x)}`:short(x),onclick(){setMap(false);walk(i)}})]:[]));c.scrollLeft=0;c.classList.toggle('numbered',flr>=0)}
/* controls */
$('.x').onclick=()=>hide();box.addEventListener('cancel',e=>{e.preventDefault();map?setMap(false):hide()});box.addEventListener('close',()=>hide());
addEventListener('popstate',()=>{if(location.hash==='#walkthrough')show();else hide(true)});
const halt=()=>{if(play)playing(false)};
$('.go').onclick=()=>{halt();next()};$('.back').onclick=()=>{halt();walk(Math.ceil(s-.05)-1)};$('.auto').onclick=()=>playing(!play);$('.map').onclick=()=>setMap(!map);
const sel=$('.rooms');[...new Set(T.stops.map(x=>x.g))].forEach(g=>{const o=document.createElement('optgroup');o.label=g;T.stops.forEach((x,i)=>{if(x.g===g)o.append(new Option(x.name,i))});sel.append(o)});sel.onchange=()=>{halt();if(map)setMap(false);walk(+sel.value)};
T.floors.forEach((f,k)=>{const b=document.createElement('button');b.type='button';b.textContent=f.name;b.dataset.f=k;b.className='lv';b.onclick=()=>floor(k);pins.append(b)});
T.stops.forEach((x,i)=>{if(!x.pos)return;const b=document.createElement('button');b.type='button';b.innerHTML=`<i>${i+1}</i><span>${short(x)}</span>`;b.dataset.i=i;b.dataset.f=x.pos[0];b.setAttribute('aria-label','Walk to '+x.name);b.onclick=()=>{setMap(false);walk(i)};pins.append(b)});
box.querySelectorAll('.levels button').forEach(b=>b.onclick=()=>floor(+b.dataset.k));
$('.askit').onclick=()=>{open&&(location.hash==='#walkthrough'&&history.replaceState(null,'','#ask'));opener=null;hide(true);const f=document.getElementById('ask');f.scrollIntoView();f.focus({preventScroll:true});f.elements.message.value='I just walked through 646 Hulbert Road W. '};
box.addEventListener('keydown',e=>{if(e.target===sel)return;const k=e.key;if(k==='ArrowRight'||k==='ArrowUp'){e.preventDefault();halt();map?(tspin+=.3,kick()):next()}else if(k==='ArrowLeft'||k==='ArrowDown'){e.preventDefault();halt();map?(tspin-=.3,kick()):walk(Math.ceil(s-.05)-1)}});
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,a:map?tspin:yaw,b:pit,m:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.abs(dx)+Math.abs(dy));if(map)tspin=drag.a+dx*.006;else if(drag.m>6){halt();const L=lens(T.stops[clamp(Math.floor(s+.42),0,N-1)]);tyaw=clamp(drag.a+dx*.0022,-L.ly*2,L.ly*2);tpit=clamp(drag.b+dy*.0016,-L.lp,L.lp);if(cv.clientWidth>=760)tox=clamp(-dx/innerWidth*.4,-.12,.12)}}else if(!map&&e.pointerType==='mouse'&&!still.matches)tox=(e.clientX/innerWidth-.5)*.34;kick()});
const up=e=>{if(!drag)return;const tap=drag.m<7;drag=null;if(tap&&e.type==='pointerup'&&!map){halt();if(!tw)next()}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();if(map){tspin+=e.deltaY*.002;kick();return}halt();const b=clamp((tw?tw.b:s)+clamp(e.deltaY,-90,90)*.0022,0,N-1);tw={a:s,b,t0:performance.now(),d:still.matches?1:180};kick();clearTimeout(wheelT);wheelT=setTimeout(()=>{const r=clamp(e.deltaY>0?Math.ceil(s-.08):Math.floor(s+.08),0,N-1);if(open&&Math.abs(r-s)>.002)walk(r,1900)},260)},{passive:false});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});cv.addEventListener('webglcontextrestored',()=>{try{init();kick()}catch{plain()}});
addEventListener('resize',kick);
document.addEventListener('click',e=>{const a=e.target.closest('[data-tour]');if(a){e.preventDefault();show(a)}});
window.hulbert={show,hide,walk,get s(){return s},set s(v){s=v;tw=null;play=0;kick()},get busy(){return !!tw},get map(){return map},ready:i=>!!(G[i]&&G[i].t)};
if(location.hash==='#walkthrough')show()})();
