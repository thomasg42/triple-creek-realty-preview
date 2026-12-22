'use strict';
/* 646 Hulbert walkthrough. Scrolling moves one continuous film; the house map is raised from the listing floor plans. */
(()=>{const T=window.FILM,box=document.getElementById('tour');if(!T||!box||!box.showModal)return;
const $=s=>box.querySelector(s),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const still=matchMedia('(prefers-reduced-motion:reduce)'),R=T.rooms,W=R.filter(r=>r.t!==undefined),N=R.length,D=T.length,src=n=>(window.FILMSRC||{})[n]||n;
const reel=$('.reel'),lane=$('.walk'),v=$('video'),sc=$('.frames'),cv=$('canvas:not(.frames)'),pins=$('.pins');
let gl,Q,cur=0,shown=0,auto=0,stopAt=0,tw=null,raf=0,open=false,map=false,last=0,late=0,flr=1,spin=-.5,tspin=-.5,lift=0,drag=null,mapReady=false,opener=null,file='';
const F=[];
/* house map */
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=b[k*4+j]*a[i*4+k];return o};
const rx=a=>{const c=Math.cos(a),n=Math.sin(a);return new Float32Array([1,0,0,0,0,c,n,0,0,-n,c,0,0,0,0,1])},ry=a=>{const c=Math.cos(a),n=Math.sin(a);return new Float32Array([c,0,-n,0,0,1,0,0,n,0,c,0,0,0,0,1])},mv=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const persp=(tx,ty,n,f)=>new Float32Array([1/tx,0,0,0,0,1/ty,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
function init(){F.length=0;gl=cv.getContext('webgl',{antialias:true,alpha:false});if(!gl)throw Error('webgl');
const mk=(t,c)=>{const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);return o},p=gl.createProgram(),PV='precision highp float;';
gl.attachShader(p,mk(gl.VERTEX_SHADER,PV+'attribute vec3 a;attribute vec4 n;uniform mat4 m;varying vec4 v;void main(){v=n;gl_Position=m*vec4(a,1.);}'));
gl.attachShader(p,mk(gl.FRAGMENT_SHADER,PV+'varying vec4 v;uniform sampler2D t;void main(){if(v.w>1.5){vec4 c=texture2D(t,v.xy);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb,1.);}else{float l=.62+.38*max(0.,dot(v.xyz,normalize(vec3(-.45,.75,.5))));vec3 c=mix(vec3(.96,.95,.92),vec3(.13,.23,.42),step(.5,v.w));gl_FragColor=vec4(c*l,1.);}}'));
gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('link');Q={p,a:gl.getAttribLocation(p,'a'),n:gl.getAttribLocation(p,'n'),m:gl.getUniformLocation(p,'m')};
T.floors.forEach((f,k)=>{const V=[],[x0,y0,x1,y1]=f.box,put=(p,n,w)=>V.push(...p,...n,w),q4=(a,b,c,d,n,w)=>{put(a,n,w);put(b,n,w);put(c,n,w);put(a,n,w);put(c,n,w);put(d,n,w)},H=46;
const fl=(x,y,u,w)=>V.push(x,0,y,u,w,0,2);fl(x0,y0,0,0);fl(x0,y1,0,1);fl(x1,y1,1,1);fl(x0,y0,0,0);fl(x1,y1,1,1);fl(x1,y0,1,0);
for(const [a,b,c,d] of f.walls){q4([a,H,b],[a,H,d],[c,H,d],[c,H,b],[0,1,0],1);q4([a,0,d],[c,0,d],[c,H,d],[a,H,d],[0,0,1],0);q4([a,0,b],[a,H,b],[c,H,b],[c,0,b],[0,0,-1],0);q4([a,0,b],[a,0,d],[a,H,d],[a,H,b],[-1,0,0],0);q4([c,0,b],[c,H,b],[c,H,d],[c,0,d],[1,0,0],0)}
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);F[k]={b,n:V.length/7};
const im=new Image();im.onload=()=>{if(gl.isContextLost())return;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);F[k].t=t;kick()};im.src=src(`plan${k}.webp`)});
gl.enable(gl.DEPTH_TEST);mapReady=true}
const small=()=>cv.clientWidth<760||cv.clientHeight<480,tall=()=>box.clientHeight>box.clientWidth;
function house(){const dpr=Math.min(devicePixelRatio||1,2),pw=Math.round(cv.clientWidth*dpr),ph=Math.round(cv.clientHeight*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
gl.viewport(0,0,pw,ph);gl.clearColor(.075,.13,.25,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const w=cv.clientWidth,H=cv.clientHeight,A=w/H,all=flr<0,gap=150*lift,few=small(),low=$('.t-low').offsetHeight-60,up=few?64:76;
const f0=T.floors[all?1:flr].box,cx=(f0[0]+f0[2])/2,cz=(f0[1]+f0[3])/2,hw=(f0[2]-f0[0])/2,hd=(f0[3]-f0[1])/2,tilt=all?.62:.86,cs=Math.abs(Math.cos(spin)),sn=Math.abs(Math.sin(spin));
const use=Math.max(.3,(H-low-up-(few?30:40))/H),ty=.36,tx=ty*A,ew=hw*cs+hd*sn+20,eh=(hw*sn+hd*cs)*Math.sin(tilt)+(all?250:40),near=(hw*sn+hd*cs)*Math.cos(tilt)*.55,dist=Math.max(ew/tx,eh/(ty*use))+near;
const pr=persp(tx,ty,20,9000);pr[9]=-(low-up-(few?30:40))/H;gl.useProgram(Q.p);const keep=[];
T.floors.forEach((f,k)=>{const y=all?(k-1)*(120+gap):0;const m=mul(mul(mul(mul(mv(-cx,y-(all?30:20),-cz),ry(spin)),rx(tilt)),mv(0,0,-dist)),pr);keep[k]=m;if(!(all||k===flr)||!F[k]||!F[k].t)return;
gl.bindBuffer(gl.ARRAY_BUFFER,F[k].b);gl.enableVertexAttribArray(Q.a);gl.vertexAttribPointer(Q.a,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(Q.n);gl.vertexAttribPointer(Q.n,4,gl.FLOAT,false,28,12);gl.bindTexture(gl.TEXTURE_2D,F[k].t);gl.uniformMatrix4fv(Q.m,false,m);gl.drawArrays(gl.TRIANGLES,0,F[k].n)});
const used=[];[...pins.children].forEach(b=>{const lv=b.dataset.i===undefined,i=+b.dataset.i,k=+b.dataset.f,on=lv?all&&H>=480:!all&&k===flr;if(!on){b.hidden=true;return}
const p=lv?[T.floors[k].box[0]+60,50,T.floors[k].box[3]-60]:[R[i].pos[1],52,R[i].pos[2]],m=keep[k],c=[0,1,3].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]);
b.hidden=false;const bw=b.offsetWidth||120,bh=few?38:48,X0=(c[0]/c[2]+1)/2*w-bw/2,Y0=(1-c[1]/c[2])/2*H-bh,st=few?14:bh/2+2;let X,Y;
for(let g=0;g<40;g++){const a=g*2.4,d=Math.sqrt(g)*st;X=clamp(X0+(few?Math.cos(a)*d:0),8,w-bw-8);Y=clamp(Y0+(few?Math.sin(a)*d:(g%2?-1:1)*Math.ceil(g/2)*st),up,H-low-bh);if(!used.some(u=>X<u[0]+u[2]+2&&X+bw+2>u[0]&&Y<u[1]+bh+2&&Y+bh+2>u[1]))break}used.push([X,Y,bw]);b.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`})}
/* phones: seeking inside a video stutters there, so the film's own frames are decoded ahead and drawn */
let P=null,noP=false;const FPS=24;
function frames(url,dead){const q={at:0,on:-1,total:0,fps:FPS,stats:{drawn:0,made:0}},stop=new AbortController(),keep=new Map(),busy=new Set(),spare=[];let buf=new Uint8Array(0),have=0,X=null,dec=null,cfg=null,fed=-99,dir=1,quiet=0,fails=0,gone=false,flushing=false;const ctx=sc.getContext('2d',{alpha:false});
const bad=e=>{if(!gone){q.close();dead(e)}};
const parse=()=>{const D=new DataView(buf.buffer,0,have),tag=o=>String.fromCharCode(buf[o],buf[o+1],buf[o+2],buf[o+3]);
const kid=(a,b,n)=>{for(let o=a;o+8<=b;){const z=D.getUint32(o);if(z<8)return null;if(tag(o+4)===n)return o+z<=b?[o+8,o+z]:null;o+=z}return null};
let m=kid(0,have,'moov');if(!m)return null;for(const n of ['trak','mdia','minf','stbl'])m=kid(m[0],m[1],n);const g=n=>kid(m[0],m[1],n)[0],u=o=>D.getUint32(o);
const e=g('stsd')+8,w=D.getUint16(e+32),h=D.getUint16(e+34),c=kid(e+86,e+u(e),'avcC'),z=g('stsz'),n=u(z+8),k=g('stss'),t=g('stsc'),o=g('stco'),size=[],off=[],key=new Uint8Array(n);
for(let i=0;i<n;i++)size.push(u(z+4)||u(z+12+i*4));for(let i=0;i<u(k+4);i++)key[u(k+8+i*4)-1]=1;
for(let j=0,i=0,row=0;j<u(o+4);j++){while(row+1<u(t+4)&&u(t+8+(row+1)*12)<=j+1)row++;let a=u(o+8+j*4);for(let q=u(t+12+row*12);q--&&i<n;i++){off.push(a);a+=size[i]}}
if(off.length!==n||!key[0])throw Error('film layout');
return{w,h,n,size,off,key,avc:buf.slice(c[0],c[1])}};
const start=()=>{busy.clear();fed=-99;flushing=false;dec=new VideoDecoder({output:made,error:e=>{if(gone)return;if(++fails>3)return bad(e);start();kick()}});dec.configure(cfg)};
const made=f=>{const i=Math.round(f.timestamp*FPS/1e6);busy.delete(i);quiet=0;q.stats.made++;
if(!gone&&!keep.has(i)){let c=spare.pop();if(!c&&keep.size>=18){/* frames behind the direction of travel go first */const cost=k=>Math.abs(k-q.at)*((k-q.at)*dir<0?3:1);let far=-1,d=cost(i);for(const k of keep.keys()){const e=cost(k);if(e>d){d=e;far=k}}if(far>=0){c=keep.get(far);keep.delete(far)}}else if(!c){c=document.createElement('canvas');c.width=sc.width;c.height=sc.height}
if(c){c.getContext('2d',{alpha:false}).drawImage(f,0,0,c.width,c.height);keep.set(i,c)}}f.close();if(!gone){pump();kick()}};
const pump=()=>{if(!dec||flushing||dec.state!=='configured')return;while(dec.decodeQueueSize<6&&busy.size<12){let d=-1;for(let j=0;j<10;j++){const i=q.at+j*dir;if(i<0||i>=X.n)break;if(!keep.has(i)&&!busy.has(i)){d=i;break}}if(d<0)return;
let a=d;while(!X.key[a])a--;if(fed<d&&fed+1>=a)a=fed+1;if(X.off[d]+X.size[d]>have)return;
for(let i=a;i<=d;i++){busy.add(i);dec.decode(new EncodedVideoChunk({type:X.key[i]?'key':'delta',timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS),data:buf.subarray(X.off[i],X.off[i]+X.size[i])}))}fed=d}};
/* show the wanted frame, or the closest one ready on the way to it */
q.want=(t,dt)=>{if(!X||!dec)return false;const n=clamp(Math.round(t*FPS),0,X.n-1);if(n!==q.at)dir=n>q.at?1:-1;q.at=n;let b=-1;for(const k of keep.keys())if(b<0||Math.abs(k-n)<Math.abs(b-n))b=k;
if(b>=0&&b!==q.on&&(b===n||q.on<0||Math.abs(b-n)<Math.abs(q.on-n))){ctx.drawImage(keep.get(b),0,0);q.on=b;q.stats.drawn++}
pump();quiet=q.on===n?0:quiet+dt;if(quiet>250&&busy.size&&!flushing){quiet=0;flushing=true;const me=dec;me.flush().catch(()=>{}).then(()=>{if(me===dec){flushing=false;fed=-99;busy.clear();pump();kick()}})}return q.on===n};
q.near=t=>q.on>=0&&Math.abs(Math.round(t*FPS)-q.on)<4;
q.close=()=>{gone=true;stop.abort();try{dec&&dec.close()}catch{}keep.clear();spare.length=0};
(async()=>{const a=await fetch(url,{signal:stop.signal});if(!a.ok||!a.body)throw Error('film');buf=new Uint8Array(+a.headers.get('content-length')||1<<22);const rd=a.body.getReader();
for(;;){const {done,value}=await rd.read();if(gone)return;if(done)break;if(have+value.length>buf.length){const b=new Uint8Array(Math.max(buf.length*2,have+value.length));b.set(buf.subarray(0,have));buf=b}buf.set(value,have);have+=value.length;
if(!X&&(X=parse())){const k=Math.min(1,1600/Math.max(X.w,X.h));sc.width=Math.round(X.w*k);sc.height=Math.round(X.h*k);q.total=X.n;cfg={codec:'avc1.'+[1,2,3].map(i=>X.avc[i].toString(16).padStart(2,'0')).join(''),description:X.avc,codedWidth:X.w,codedHeight:X.h,optimizeForLatency:true};if(!(await VideoDecoder.isConfigSupported(cfg)).supported)throw Error('codec');if(gone)return;sc.hidden=false;start()}
if(X)kick()}if(!X)throw Error('film');kick()})().catch(bad);return q}
/* the film: scroll position is the only truth, and the picture glides after it */
const span=()=>Math.max(1,lane.offsetHeight-reel.clientHeight),room=()=>reel.clientHeight,most=()=>reel.scrollHeight-reel.clientHeight;
const where=i=>R[i].t!==undefined?R[i].t/D*span():span()+(i-W.length+1)*room();
const at=()=>{const y=reel.scrollTop,x=y-span();if(x>room()*.5)return Math.min(N-1,W.length-1+Math.round(x/room()));let k=0;W.forEach((r,j)=>{if(r.t-T.near<=cur)k=j});return k};
/* remembered in film time, not pixels, so turning the phone keeps your place */
let spot={film:true,t:0,i:0},size='';const dims=()=>reel.clientWidth+'x'+reel.clientHeight;
const note=()=>{if(size===dims())spot={film:reel.scrollTop<=span()+2,t:clamp(reel.scrollTop/span())*D,i:at()}};
function ui(){const i=at(),r=R[i];note();if(box.dataset.i!==String(i)){box.dataset.i=i;$('.where h3').textContent=r.name;$('.where p').textContent=r.say;$('.where span').textContent=`${r.g}, ${i+1} of ${N}`;$('.back').disabled=i===0;$('.go b').textContent=i===N-1?'Walk it again':'Walk forward';$('.rooms').value=i;$('.askit').hidden=i!==N-1}
$('.bar i').style.transform=`scaleX(${clamp(reel.scrollTop/Math.max(1,most())).toFixed(4)})`;$('.hint').hidden=reel.scrollTop>40||map;box.classList.toggle('slow',late>700)}
function frame(now){raf=0;if(!open)return;const dt=clamp(now-last||16,1,60);last=now;let more=false;
if(map){const k=1-Math.pow(.0015,dt/1000),L=1;spin+=(tspin-spin)*k*1.6;lift+=(L-lift)*k;house();if(Math.abs(tspin-spin)+Math.abs(L-lift)>.0008)more=true}
else{
if(tw){const t=clamp((now-tw.t0)/tw.d);reel.scrollTop=tw.a+(tw.b-tw.a)*ease(t);if(t>=1)tw=null;more=true}
if(P){if(auto){if(P.near(cur))cur=Math.min(stopAt,cur+dt/1000);reel.scrollTop=cur/D*span();more=true}else{const goal=clamp(reel.scrollTop/span())*D;cur+=(goal-cur)*(1-Math.pow(.0009,dt/1000));if(Math.abs(goal-cur)<.01)cur=goal;else more=true}
const ok=P.want(cur,dt);late=ok||P.near(cur)?0:late+dt;if(!ok)more=true;if(auto&&cur>=stopAt-.001)rest()}
else if(auto){cur=v.currentTime;reel.scrollTop=cur/D*span();if(cur>=stopAt-.02||v.ended)rest();more=true}
else{const goal=clamp(reel.scrollTop/span())*D;cur+=(goal-cur)*(1-Math.pow(.0009,dt/1000));if(Math.abs(goal-cur)<.01)cur=goal;
const to=Math.min(cur,D-.03);if(v.readyState&&!v.seeking&&Math.abs(to-v.currentTime)>.02)v.currentTime=to;
late=v.seeking||!v.readyState?late+dt:0;if(cur!==goal||v.seeking||!v.readyState||Math.abs(to-v.currentTime)>.02)more=true}}
ui();if(more)kick()}
function kick(){if(open&&!raf)raf=requestAnimationFrame(frame)}
const label=()=>{const b=$('.auto'),on=auto===2;b.setAttribute('aria-pressed',on);b.textContent=on?'Pause':'Play it all'};
function rest(){if(!auto)return;auto=0;v.pause();label();kick()}
/* forward steps use real playback, so walking is as smooth as the film itself */
function roll(to,mode){tw=null;stopAt=Math.min(to,D-.04);if(cur>=stopAt-.05)return;const goal=clamp(reel.scrollTop/span())*D;cur=goal;auto=mode;label();if(P){last=performance.now();kick();return}if(Math.abs(v.currentTime-goal)>.05)v.currentTime=goal;const p=v.play();if(p)p.catch(()=>{auto=0;label();glide(stopAt/D*span(),3200)});kick()}
function glide(y,d,i){rest();if(still.matches){reel.scrollTop=y;kick();return}tw={a:reel.scrollTop,b:y,t0:performance.now(),d,i};last=performance.now();kick()}
function jump(i){i=clamp(i,0,N-1);const gap=Math.abs(where(i)-reel.scrollTop)/Math.max(1,room());glide(where(i),clamp(500+gap*170,600,2600),i)}
function next(){const i=at();if(i===N-1){reel.scrollTop=0;cur=0;kick();return}const w=W.find(r=>r.t>cur+.25);if(w&&reel.scrollTop<span()-2)roll(w.t,1);else glide(where(Math.max(W.length,i+1)),900,Math.max(W.length,i+1))}
function prev(){const y=reel.scrollTop;let i=N-1;while(i>0&&where(i)>=y-room()*.12)i--;glide(where(i),1100,i)}
/* phones held upright get the middle of the same film at full height */
function pick(){const n=tall()&&box.clientWidth<900?T.phone:T.wide;if(n===file)return;const t=cur;file=n;if(P){P.close();P=null}
if(!noP&&'VideoDecoder' in window&&(matchMedia('(pointer:coarse)').matches||Math.min(box.clientWidth,box.clientHeight)<700)){P=frames(src(n),()=>{P=null;noP=true;rest();sc.hidden=true;file='';if(open)pick()});return}sc.hidden=true;
v.src=src(n);v.load();v.addEventListener('loadedmetadata',()=>{v.currentTime=Math.min(t,D-.03);kick()},{once:true})}
function setMap(on){if(on&&!mapReady){try{init()}catch{on=false;$('.map').hidden=true}}map=on;box.classList.toggle('mapped',on);$('.map').setAttribute('aria-pressed',on);$('.map').textContent=on?'Back to walk':'House map';pins.hidden=!on;if(on){rest();tw=null;const p=R[at()].pos;floor(p?p[0]:-1);lift=still.matches?1:0;spin=tspin-.5}kick()}
function floor(k){flr=k;box.querySelectorAll('.levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.k===k));tspin=tall()?(k<0?-.95:-1.25):k<0?-.55:-.32;const c=$('.chips');c.replaceChildren(...R.flatMap((x,i)=>(k<0?!x.pos:x.pos&&x.pos[0]===k)?[Object.assign(document.createElement('button'),{type:'button',className:'ghost',textContent:x.pos?`${i+1}. ${x.name}`:x.name,onclick(){setMap(false);jump(i)}})]:[]));c.scrollLeft=0;c.classList.toggle('numbered',k>=0);kick()}
function plain(){box.classList.add('plain');const w=$('.album');w.hidden=false;if(!w.children.length)w.innerHTML=`<p>${$('.src').textContent}</p>`+R.map(r=>`<figure><img loading="lazy" src="${src(r.img)}" alt="${r.name}"><figcaption><b>${r.name}</b> ${r.say}</figcaption></figure>`).join('')}
function show(from){if(open)return;opener=from||null;box.showModal();document.documentElement.style.overflow='hidden';open=true;
if(location.hash!=='#walkthrough'){try{history.pushState({tour:1},'','#walkthrough')}catch{}}
if(still.matches||box.classList.contains('plain')){plain();$('.x').focus({preventScroll:true});return}
box.querySelectorAll('[data-src]').forEach(m=>{m.src=src(m.dataset.src);m.removeAttribute('data-src')});cur=0;late=0;tw=null;reel.scrollTop=0;size=dims();delete box.dataset.i;setMap(false);pick();last=performance.now();
/* a touch of playback inside the tap lets phones scrub the film */
const p=P?null:v.play();if(p)p.then(()=>{if(!auto)v.pause()}).catch(()=>{});kick();reel.focus({preventScroll:true})}
function hide(pop){if(!open)return;rest();v.pause();open=false;tw=null;cancelAnimationFrame(raf);raf=0;document.documentElement.style.overflow='';if(box.open)box.close();if(!pop&&location.hash==='#walkthrough'){if(history.state&&history.state.tour)history.back();else history.replaceState(null,'',location.pathname+location.search)}opener&&opener.focus({preventScroll:true})}
/* controls */
const halt=()=>{tw=null;rest()};
reel.addEventListener('scroll',kick,{passive:true});for(const e of ['wheel','touchstart','pointerdown'])reel.addEventListener(e,halt,{passive:true});
v.addEventListener('seeked',()=>{late=0;kick()});v.addEventListener('loadeddata',kick);v.addEventListener('error',()=>{if(open&&v.error)plain()});
$('.x').onclick=()=>hide();box.addEventListener('cancel',e=>{e.preventDefault();map?setMap(false):hide()});box.addEventListener('close',()=>hide());
addEventListener('popstate',()=>{if(location.hash==='#walkthrough')show();else hide(true)});
$('.go').onclick=next;$('.back').onclick=prev;$('.map').onclick=()=>setMap(!map);
$('.auto').onclick=()=>{if(auto===2)return rest();rest();if(cur>=D-.3||reel.scrollTop>=span()-2){reel.scrollTop=0;cur=0;v.currentTime=0}roll(D,2)};
const sel=$('.rooms');R.forEach((r,i)=>sel.append(new Option(r.name,i)));sel.onchange=()=>{if(map)setMap(false);jump(+sel.value)};
T.floors.forEach((f,k)=>{const b=document.createElement('button');b.type='button';b.textContent=f.name;b.dataset.f=k;b.className='lv';b.onclick=()=>floor(k);pins.append(b)});
R.forEach((r,i)=>{if(!r.pos)return;const b=document.createElement('button');b.type='button';b.innerHTML=`<i>${i+1}</i><span>${r.name}</span>`;b.dataset.i=i;b.dataset.f=r.pos[0];b.setAttribute('aria-label','Go to '+r.name);b.onclick=()=>{setMap(false);jump(i)};pins.append(b)});
box.querySelectorAll('.levels button').forEach(b=>b.onclick=()=>floor(+b.dataset.k));
$('.askit').onclick=()=>{open&&(location.hash==='#walkthrough'&&history.replaceState(null,'','#ask'));opener=null;hide(true);const f=document.getElementById('ask');f.scrollIntoView();f.focus({preventScroll:true});f.elements.message.value='I just walked through 646 Hulbert Road W. '};
box.addEventListener('keydown',e=>{const k=e.key;if(e.target===sel)return;if(k==='ArrowRight'){e.preventDefault();map?(tspin+=.3,kick()):next()}else if(k==='ArrowLeft'){e.preventDefault();map?(tspin-=.3,kick()):prev()}else if(!map&&/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(k)){halt();if(e.target!==reel){e.preventDefault();const h=room();reel.scrollTop=k==='Home'?0:k==='End'?most():reel.scrollTop+({ArrowUp:-60,ArrowDown:60,PageUp:-h*.9,PageDown:h*.9})[k]}}});
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:tspin};cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(drag){tspin=drag.a+(e.clientX-drag.x)*.006;kick()}});for(const e of ['pointerup','pointercancel'])cv.addEventListener(e,()=>drag=null);cv.addEventListener('wheel',e=>{e.preventDefault();tspin+=e.deltaY*.002;kick()},{passive:false});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();mapReady=false;if(map)setMap(false)});cv.addEventListener('webglcontextrestored',()=>{try{init()}catch{}});
addEventListener('resize',()=>{if(!open||box.classList.contains('plain'))return;const b=tw&&tw.i;tw=null;pick();if(!auto)reel.scrollTop=b!=null?where(b):spot.film?spot.t/D*span():where(spot.i);size=dims();kick()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)rest()});
document.addEventListener('click',e=>{const a=e.target.closest('[data-tour]');if(a){e.preventDefault();show(a)}});
window.hulbert={show,hide,jump,next,prev,get t(){return cur},get shown(){return P?P.on/FPS:v.currentTime},get frames(){return P},get at(){return at()},get auto(){return auto},get map(){return map},get busy(){return !!(tw||auto||(P?P.on!==P.at:v.seeking))},where,video:v,reel};
if(location.hash==='#walkthrough')show()})();
