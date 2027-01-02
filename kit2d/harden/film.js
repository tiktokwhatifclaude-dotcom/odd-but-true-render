// THE PRINCE WHOSE KINGDOM WAS A ROCK. g = seconds in the narration
const A0=require('../golf/kit'),{K,L,rng,lerp,cl,blob,line,P,strand,createCanvas,N,G,Mt,S,lt,dk,ao,scr,mul,pr,put,R0,circ,ell,two,glow,grad}=A0;let {human}=A0;const M=require('../core/motion'),T=require('../rig2/harden'),{Stage,subtitle}=require('../core/stage'),{GlobalFonts,Image}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path');
L.W=1080;L.H=1920;L.natural=true;L.ink=true;L.soft=true;L.anat=null;const RIG2=require('../rig2/human');RIG2.human.real=true;RIG2.human.arm2=true;human=RIG2.human;const caps=require('./caps.json'),env=require('./env.json');GlobalFonts.registerFromPath(path.join(__dirname,'fonts/Inter.ttf'),'Cap');
const W=1080,H=1920,DUR=48.9,sm=K.sm,hk=M.hk,ss=(a,b,x)=>sm(cl((x-a)/(b-a))),GO=G.MOOD.golden;const DAY={...GO,shade:'#3a2a5a',rim:'#fff4cc',glow:'#ffe09a'},ROOM={...GO,shade:'#3a1c2c',rim:'#ffeec0'},POLAR={...G.MOOD.morning,shade:'#4a5a8a',rim:'#fff4e0',glow:'#ffe8c8'},STUDIO={...GO,shade:'#1a1c4a',rim:'#c8d8ff',glow:'#8ab0ff'},STAGE={...GO,shade:'#2a0c1c',rim:'#ffe0b0',glow:'#ffc880'};let m=DAY;
const pic0=n=>{let v;return()=>{if(v)return v;const im=new Image();im.src=fs.readFileSync(path.join(__dirname,'art',n));const c=createCanvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);return v=c}};const pic=n=>{let v;return()=>{if(v)return v;const im=new Image();im.src=fs.readFileSync(path.join(__dirname,'art',n));const c=createCanvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);return v=c}},PL={};
const mk=(o={})=>new Stage({W,H,homeX:1300,homeY:960,worldW:2600,worldH:1920,margin:0,...o});const ST=mk(),LAB=mk({worldW:3600,homeX:1800});let st=ST;
const A=(x,y,pose='relax',rot=0,b=0,front=1)=>({to:[x,y],pose,rot,b:0,front});const cam=(g,x,y,z,r)=>({x:hk(g,x),y:hk(g,y),z:Math.exp(hk(g,z.map(q=>[q[0],Math.log(q[1])]))),r:r||0});const lit=(f,o)=>G.lit(f,m,o||{});
const shd=(x,y,s,a=.55)=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';blob(x+60*s,y+3,230*s,22*s,`rgba(46,20,54,${a})`);c.restore()};const stance=(p,g,seed)=>{const r=rng(seed*31+7),w=(r()<.5?-1:1)*(7+r()*7)+7*Math.sin(g*.8+seed*1.7),a=6+r()*12,f=r()*9;return{hipX:w,lean:(p.lean||0)-w*.0032,headRot:(p.headRot||0)+w*.0022,footL:[-30-a*(w<0?.4:1),w<0?0:f*.5,-.92],footR:[32+a*(w>0?.4:1),w>0?0:f*.5,.92],hipY:(p.hipY||0)+4}};
const pose=(p,g,seed,amt)=>{let q={...M.REST,...p};if((q.smile||0)>.55&&(q.mouth||0)<(q.smile-.55)*.7)q.mouth=(q.smile-.55)*.7;if(!q.footL)q={...q,...stance(q,g,seed)};return M.alive(q,g,seed,{amount:amt??1})};const FT={footL:[-46,0,-1,0],footR:[48,0,1,0]};
let BODYM=null;const inBody=fn=>()=>{const c=L.ctx;c.save();c.setTransform(BODYM);fn();c.restore()};
const who=(ch,x,y,s,p,g,seed=1,o={})=>{if(process.env.NOCH)return;s*=ch.hk||1;if(o.shadow!==0)shd(x,y,s);lit(()=>{const b={x,y,s,shadow:0,...pose(p,g,seed,o.amt)};{const c=L.ctx;c.save();c.translate(x,y);c.scale(s*(p.flip||1),s);BODYM=c.getTransform();c.restore()}const sf=L.soft;L.soft=false;human(ch,b);L.soft=sf;if(o.over){const c=L.ctx;c.save();c.translate(x,y);c.scale(s*(p.flip||1),s);o.over();c.restore();human(ch,{...b,onlyArms:1})}},{ink:s,...o.lit})};
const U=y=>(y-1010)/805.6;const gw=(ch,x,y,p,g,seed,o)=>who(ch,x,y,U(y),p,g,seed,o);
// pose to pose: [[start, duration, pose]], each change eases in with a small settle and hands travel on arcs
const ACT=(g,keys,base={})=>M.act(g,keys,{...M.REST,...base});const ez=(g,t0,d,amt=.08)=>M.settle(cl((g-t0)/d),amt);
// a real walk: feet planted while they carry weight; k goes to 0 to stop, and the feet settle into a relaxed stance
const walkP=(g,xf,p,s,seed,k=1,dir=1,stp=150)=>{const w=M.walk(g,t=>xf(t)/s,{stride:stp,dir,k:1,lift:44}),st=stance(p,g,seed);const F=(a,b)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),k>.5?b[2]:a[2],lerp(a[3]||0,b[3]||0,k)];const sw=(a,v)=>a.hold?a:{...a,to:[a.to[0]+v*.7*k,a.to[1]]};return{...p,footL:F(st.footL,w.footL),footR:F(st.footR,w.footR),kneeL:w.kneeL,kneeR:w.kneeR,hipX:st.hipX*(1-k),hipY:(p.hipY||0)+lerp(4,w.hipY+8,k),lean:(p.lean||0)+w.lean*k,headRot:(p.headRot||0)+w.headBob*k,armL:sw(p.armL,w.swingL),armR:sw(p.armR,w.swingR)}};
// talking hands: a new gesture on each beat, eased with a settle
const gest=(g,sd,side=1,per=.7)=>{const t=g/per+sd*.37,i=Math.floor(t),u=t-i,R=j=>{const r=rng(sd*131+j*17);return[side*(140+r()*120),-560-r()*170,['open','point','open','flat'][(j+sd)%4],side*(r()-.5)*.6]};const a=R(i),b=R(i+1),e=M.settle(Math.min(1,u/.45),.08);return A(lerp(a[0],b[0],e),lerp(a[1],b[1],e),e<.5?a[2]:b[2],lerp(a[3],b[3],e))};
// a beat that kicks up fast and falls back slowly (cheering, fist pumps)
const pump=(q,f,ph)=>{const t=q*f+ph/6.283,u=t-Math.floor(t);return u<.24?M.settle(u/.24,.16):1-sm((u-.24)/.76)};
const walkTo=(ch,X,y,g,p={},seed=21,o={})=>{const s=U(y)*(ch.hk||1),w=M.walkSide(X/(M.WS*s)*(p.flip||1),1);shd(X,y,s,.5);const sw=Math.sin(X/(M.WS*s)*(p.flip||1)*Math.PI*2*.5);who(ch,X,y,U(y),{...w,armL:{to:[-112+sw*34,-450],pose:'relax',rot:0,b:0,front:1},armR:{to:[112-sw*34,-450],pose:'relax',rot:0,b:0,front:1},...p},g,seed,{shadow:0,amt:.4})};
const talk=(g,a,b)=>g>a&&g<b?M.talk(env,g):0;
function pollenBig(g,n=80,col=['255,214,120','255,246,206']){const c=L.ctx;c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='screen';for(let i=0;i<n;i++){const r=rng(9100+i),z=.4+r()*r()*1.7,a=r(),b=r(),p=r()*6.3,w=.4+r()*.7,X=(((a*1240+g*(26+z*34)+Math.sin(g*w+p)*40*z-(st.cam.x-1300)*z*.35)%1240)+1240)%1240-80,Y=(((b*2080-g*(9+z*15)+Math.cos(g*w*.8+p)*34*z-(st.cam.y-960)*z*.35)%2080)+2080)%2080-80,R=4+z*8,al=.5+.4*Math.sin(g*(.9+w)+p);blob(X,Y,R*3,R*3,`rgba(${col[0]},${.36*al})`);blob(X,Y,R,R,`rgba(${col[1]},${.95*al})`)}c.restore()}
// snow crystals drifting sideways on the ice
function flurry(g,n=90){const c=L.ctx;c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='screen';for(let i=0;i<n;i++){const r=rng(700+i),z=.4+r()*1.4,X=((r()*1300+g*(90+z*120))%1300)-110,Y=((r()*2100+g*(30+z*30)+Math.sin(g+i)*30)%2100)-90;blob(X,Y,2+z*3,2+z*3,`rgba(255,255,255,${.5+.4*r()})`)}c.restore()}
const finish=(g,o={})=>{const x=L.ctx;x.setTransform(1,0,0,1,0,0);if(o.pollen!==0)G.pollen(W,H,g,m,{n:o.pollen||24});G.sparks(W,H,g,m,{n:o.sparks??16});return st.light(g,{rays:.3,dust:40,vignette:.44,...o.light})};
const flash=(a,col='#fff6dc')=>{if(a<=0)return;const c=L.ctx;c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='screen';c.globalAlpha=a;c.fillStyle=col;c.fillRect(0,0,W,H);c.restore()};
function whip(A1,B1,a){const c=createCanvas(W,H),x=c.getContext('2d'),e=sm(a),v=Math.sin(Math.PI*a)*260;const n=1+Math.round(v/9);for(let i=0;i<n;i++){const o=n>1?(i/(n-1)-.5)*v:0;x.globalAlpha=1/(i+1);x.drawImage(A1,-e*W+o,0);x.drawImage(B1,W-e*W+o,0)}return c}
function melt(A1,B1,a){const c=createCanvas(W,H),x=c.getContext('2d');x.drawImage(A1,0,0);x.globalAlpha=sm(a);x.drawImage(B1,0,0);x.globalCompositeOperation='screen';x.globalAlpha=.3*Math.sin(Math.PI*a);x.fillStyle=GO.glow;x.fillRect(0,0,W,H);return c}
function bloom(c){const q=createCanvas(W/4,H/4),y=q.getContext('2d');y.filter='brightness(.95) contrast(4) saturate(1.15)';y.drawImage(c,0,0,W/4,H/4);const b=createCanvas(W/4,H/4),z=b.getContext('2d');z.filter='blur(14px)';z.drawImage(q,0,0);const x=c.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='screen';x.globalAlpha=.1;x.drawImage(b,0,0,W,H);x.restore()}
function grade(c,k=.4,edge='#ead6c4'){const x=c.getContext('2d'),t=createCanvas(W,H),y=t.getContext('2d');y.drawImage(c,0,0);x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=k;x.globalCompositeOperation='soft-light';x.drawImage(t,0,0);x.globalAlpha=1;x.globalCompositeOperation='multiply';let q=x.createRadialGradient(W/2,1010,360,W/2,980,1260);q.addColorStop(0,'#fffaf0');q.addColorStop(.5,'#fbf4ee');q.addColorStop(1,edge);x.fillStyle=q;x.fillRect(0,0,W,H);x.restore()}
const PLB={},blurred=(place,b)=>{const k=place+b;if(PLB[k])return PLB[k];const s0=PL[place](),q=createCanvas(s0.width,s0.height),x=q.getContext('2d');x.filter=`blur(${b}px)`;x.drawImage(s0,0,0);return PLB[k]=q};
const PLD={},deep=(place,b,yb,yf)=>{const k=place+b+'_'+yb+'_'+yf;if(PLD[k])return PLD[k];const s0=PL[place](),q=createCanvas(s0.width,s0.height),x=q.getContext('2d'),sc=s0.height/1920;x.drawImage(s0,0,0);const bl=createCanvas(s0.width,s0.height),y=bl.getContext('2d');y.filter=`blur(${b*sc}px)`;y.drawImage(s0,0,0);y.filter='none';y.globalCompositeOperation='destination-in';const gr=y.createLinearGradient(0,yb*sc,0,yf*sc);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');y.fillStyle=gr;y.fillRect(0,0,s0.width,s0.height);x.drawImage(bl,0,0);return PLD[k]=q};
const DEEP={rock:[2,600,860],rockB:[2,600,860],cove:[4,760,1300],park:[4,1100,1400],study:[3,1000,1500],ny:[3,1000,1500],state:[3,1000,1500],news:[3,1000,1500],mansion:[3,1000,1500]};
// out-of-focus things close to the lens at the frame's edges, like the reference: grass and flowers outside, plants and drapes inside
const FGC={};const fgFrame=(kind)=>{if(FGC[kind])return FGC[kind];const c=createCanvas(W+400,H),x=c.getContext('2d'),pc=L.ctx;L.ctx=x;const r=rng(kind.length*17+3);
 if(kind=='grass'){for(const side of[0,1])for(let i=0;i<70;i++){const bx=side?W+400-r()*340:r()*340,by=H+20,h=220+r()*520,lean=(side?-1:1)*(40+r()*160);const cl2=['#2a4a1c','#3e6a24','#5a8a30','#7aa040'][r()*4|0];S(`M${bx-12} ${by} Q${bx+lean*.4} ${by-h*.6} ${bx+lean} ${by-h} Q${bx+lean*.4+6} ${by-h*.55} ${bx+12} ${by}Z`,cl2,{ol:0,rim:null,shade:null,lite:null})}for(let i=0;i<9;i++){const side=i%2,fx=side?W+400-60-r()*260:60+r()*260,fy=H-160-r()*380;for(let k=0;k<6;k++){const a=k*1.047;blob(fx+Math.cos(a)*22,fy+Math.sin(a)*22,20,20,['rgba(255,240,240,1)','rgba(255,220,120,1)','rgba(240,120,140,1)'][i%3])}blob(fx,fy,12,12,'rgba(250,200,60,1)')}}
 if(kind=='leaves'){for(const side of[0,1])for(let i=0;i<16;i++){const bx=side?W+400-r()*170:r()*170,by=H-r()*560,a=(side?Math.PI:0)+(r()-.5)*1.4,l=160+r()*200;x.save();x.translate(bx,by);x.rotate(a);S(`M0 0 Q${l*.5} ${-l*.3} ${l} 0 Q${l*.5} ${l*.3} 0 0Z`,['#1e3a1c','#2e5628','#426e30'][r()*3|0],{ol:0,rim:null,shade:null,lite:null});x.restore()}}
 L.ctx=pc;const b=createCanvas(W+400,H),y=b.getContext('2d');y.filter='blur(16px)';y.drawImage(c,0,0);return FGC[kind]=b};
const FG={rock:'grass',rockB:'grass',park:'grass'};
const FRONT={};const front=n=>{if(FRONT[n])return FRONT[n];const im=new Image();im.src=fs.readFileSync(path.join(__dirname,'art',n+'.png'));const c=createCanvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);return FRONT[n]=c};
const scene=(place,g,cm,fn,o={})=>{if(process.env.THZ)cm={...cm,z:cm.z*+process.env.THZ,y:cm.y+(+process.env.THY||0),x:cm.x+(+process.env.THX||0)};st=o.lab?LAB:ST;m=o.m||DAY;st.begin(cm);const dp=o.deep===0?0:(o.deep||DEEP[place]);{const im0=dp?deep(place,...dp):o.dof?blurred(place,o.dof):PL[place](),ww=st.o.worldW;if(im0.width!==ww){const xx=st.depth(1);xx.imageSmoothingQuality='high';xx.drawImage(im0,0,0,ww,im0.height*ww/im0.width)}else st.draw(im0,1)}st.depth(1);fn();{const fk=o.fg===0?0:(o.fg||FG[place]);if(fk){const x=L.ctx;x.save();x.setTransform(1,0,0,1,0,0);const sh2=Math.max(-200,Math.min(200,-(cm.x-1300)*.6));x.drawImage(fgFrame(fk),-200+sh2,0);x.restore()}}if(o.front)st.draw(front(o.front),1);if(o.bokeh){const x=L.ctx;x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='screen';G.bokeh(W,H,g,m,{n:o.bokeh,size:46,alpha:.32});x.restore()}if(o.pol!==0)pollenBig(g,o.pol||44,o.pc);if(o.snow)flurry(g);return finish(g,{pollen:o.pol===0?0:(o.out?90:40),sparks:o.sparks??18,light:{rays:.18,warm:.1,bloom:.05,...(o.pol===0?{dust:0}:{}),...o.light,...(o.light&&o.light.rays?{rays:Math.min(.22,o.light.rays*.55)}:{})}})};
const SHOCK={open:1.25,mouth:.75,round:1,brow:1.5,smile:-.4},CHEER={smile:1,mouth:.7,brow:1,open:1},ANGRY={anger:1,brow:-.6,smile:-.8,flush:.4,mouth:.5};
const hips={armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')};
const clap=(g,sd=0)=>{const q=Math.abs(Math.sin(g*9+sd));return{armL:A(-22-26*q,-640-8*q,'flat',.1),armR:A(22+26*q,-648-8*q,'flat',-.1)}};
const conf=(g,t0,n=60,o={})=>{const v0=g-t0;if(v0<0)return;const c=L.ctx;for(let i=0;i<n;i++){const r=rng(i*7+(o.sd||3)),v=v0-r()*.35;if(v<0)continue;const X=(o.x||1300)+(r()-.5)*(o.w||1200)*(.35+.65*Math.min(1,v*2))+26*Math.sin(v*4+i),Y=(o.y||900)-430*v*(1-r()*.5)+330*v*v*(.6+.6*r()),z=9+7*r();if(Y>1900)continue;put(X,Y,v*5+i,1,()=>{c.scale(1,.35+.65*Math.abs(Math.cos(v*7+i)));S(i%3?R0(-z,-z*.55,z*2,z*1.1):circ(0,0,z*.8),(o.cols||['#e8505a','#f8c040','#4a90d8','#fff4e0','#d8343c','#1f4f9a'])[i%6],{ol:0,rim:null,sb:0,sx:0,sy:0,shade:null,lite:null})})}};
// paper ballots fluttering down over the whole frame
const litter=(y0,y1,n,sd=1)=>{const r=rng(sd),c=L.ctx;mul0(()=>{});for(let i=0;i<n;i++){const y=y0+Math.pow(r(),.8)*(y1-y0),k=U(y)*1.1,x=r()*2600;if(r()<.55){put(x,y,r()*6.3,k,()=>{c.scale(1,.32);S(R0(-20,-14,40,28),'#fffaf0',{ol:.6,rim:null,sb:2,detail(){line('M-12 -4 h24 M-12 4 h16','#8a8a9a',2,.6);S(R0(4,-10,10,8),'#d8343c',{ol:0,rim:null})}})})}else{const cc=['#d8343c','#fff6ec','#1f4f9a','#f4b83c','#3f9a68'][i%5];put(x,y,r()*6.3,k,()=>{c.scale(1,.35);S(R0(-7,-4,14,8),cc,{ol:0,rim:null,sb:1})})}}};const mul0=f=>f();
const ballots=(g,n=40,sd=1)=>{const c=L.ctx;for(let i=0;i<n;i++){const r=rng(i*13+sd),f=((g*.22+r())%1),X=r()*2400+100+Math.sin(g*1.6+i)*60,Y=-100+f*2100,z=14+8*r();put(X,Y,Math.sin(g*2.2+i)*.9,1,()=>{c.scale(1,.3+.7*Math.abs(Math.cos(g*3+i)));S(R0(-z,-z*.7,z*2,z*1.4),'#fffaf0',{ol:.8,rim:null,sb:3,detail(){line(`M${-z*.6} ${-z*.2} h${z*1.2} M${-z*.6} ${z*.2} h${z*.8}`,'#8a8a9a',1.4,.6);S(R0(z*.35,-z*.45,z*.4,z*.4),'none'==0?'':'#ffffff',{ol:1,rim:null})}})})}};
// ================= HARDEN-HICKEY: places, props and scenes
Object.assign(PL,{rock:pic('rockTop.jpg'),rockB:pic('rockTopB.jpg'),wide:pic('wide.jpg'),cove:pic('cove.jpg'),park:pic('park.jpg'),study:pic('study.jpg'),ny:pic('nyOffice.jpg'),state:pic('state.jpg'),news:pic('news.jpg'),mansion:pic('mansion.jpg')});
const NP=require('../norton/places');
const SEA={...DAY,shade:'#2a3a6a',rim:'#fff6d8',glow:'#ffe8b0'},DAWN={...GO,shade:'#4a3a6a',rim:'#ffe2b8',glow:'#ffcf9a'},EVE={...GO,shade:'#3a1c3c',rim:'#ffd8a0',glow:'#ffb870'};
// ---------- flags: a design painted once, then waved in strips
const FLAGS={};const design=(k)=>{if(FLAGS[k])return FLAGS[k];const w=520,h=340,c=createCanvas(w,h),x=c.getContext('2d');
 if(k=='trin'){x.fillStyle='#f2c23c';x.fillRect(0,0,w,h);x.fillStyle='#d8283c';x.beginPath();x.moveTo(0,0);x.lineTo(110,0);x.lineTo(w,h-110);x.lineTo(w,h);x.lineTo(w-110,h);x.lineTo(0,110);x.fill();x.fillStyle='#fffaf0';x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,R=i%2?22:54;x.lineTo(w*.5+Math.cos(a)*R,h*.5+Math.sin(a)*R)}x.fill()}
 if(k=='uk'){x.fillStyle='#1f2f6a';x.fillRect(0,0,w,h);const L2=(a,b,c2,d,lw,col)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.moveTo(a,b);x.lineTo(c2,d);x.stroke()};L2(0,0,w,h,64,'#fff');L2(w,0,0,h,64,'#fff');L2(0,0,w,h,22,'#c8202c');L2(w,0,0,h,22,'#c8202c');L2(w/2,0,w/2,h,100,'#fff');L2(0,h/2,w,h/2,100,'#fff');L2(w/2,0,w/2,h,58,'#c8202c');L2(0,h/2,w,h/2,58,'#c8202c')}
 if(k=='br'){x.fillStyle='#1f8a3c';x.fillRect(0,0,w,h);x.fillStyle='#f6d030';x.beginPath();x.moveTo(w/2,22);x.lineTo(w-34,h/2);x.lineTo(w/2,h-22);x.lineTo(34,h/2);x.fill();x.fillStyle='#1f3a8a';x.beginPath();x.arc(w/2,h/2,84,0,7);x.fill();x.save();x.clip();x.strokeStyle='#fffaf0';x.lineWidth=16;x.beginPath();x.arc(w/2+40,h/2+200,240,-2.2,-1.1);x.stroke();x.restore();x.fillStyle='#fff';for(let i=0;i<14;i++){const a=i*2.4,r=20+(i*13)%50;x.fillRect(w/2+Math.cos(a)*r,h/2+20+Math.sin(a)*r*.6,4,4)}}
 // cloth texture: soft folds
 const g=x.createLinearGradient(0,0,w,0);for(let i=0;i<=8;i++)g.addColorStop(i/8,i%2?'rgba(0,0,0,.12)':'rgba(255,255,255,.1)');x.fillStyle=g;x.fillRect(0,0,w,h);return FLAGS[k]=c};
// pole foot at x,y; k scale; the cloth flies to the right (dir) and ripples with g
const flagPole=(x,y,k,g,kind,o={})=>put(x,y,o.rot||0,k,()=>{const c=L.ctx,H2=o.h||1500,dir=o.dir||1,amp=o.amp??26,d=design(kind),n=70,w=520*(o.sc||1),h=340*(o.sc||1);
 S(`M-11 0 L-8 ${-H2} h16 L11 0Z`,grad(-11,0,11,0,'#e8c890','#8a5a34','#3a2018'),{ol:1.6,sb:6});S(`M-16 ${-H2-8} a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0Z`,Mt.metalFill(-16,-H2-24,16,-H2+8,'gold'),{ol:1.4});
 if(o.furl!==undefined&&o.furl>=1)return;const u0=cl(o.unfurl??1);if(u0<=0)return;
 c.save();c.translate(8,-H2+10+(1-cl(o.rise??1))*(H2-h-80)*.55);c.scale(dir,1);const ww=w*u0;for(let i=0;i<n;i++){const t=i/n,t1=(i+1)/n,wv=q=>Math.sin(g*6.5-q*7)*amp*q+Math.sin(g*3.1-q*4)*amp*.4*q,dy=wv(t),dy1=wv(t1),sh2=.82+.25*Math.cos(g*6.5-t*7);c.save();c.beginPath();c.moveTo(t*ww,dy);c.lineTo(t1*ww+1,dy1);c.lineTo(t1*ww+1,dy1+h-t1*h*.08);c.lineTo(t*ww,dy+h-t*h*.08);c.closePath();c.clip();c.drawImage(d,t*520,0,520/n+1,340,t*ww,dy,ww/n+1.5,h-t*h*.08);c.fillStyle=`rgba(${sh2<1?'20,10,40':'255,250,230'},${Math.abs(sh2-1)*.6})`;c.fillRect(t*ww,-400,ww/n+2,h+800);c.restore()}
 c.strokeStyle='rgba(30,14,30,.8)';c.lineWidth=2.2;c.beginPath();for(let i=0;i<=n;i++){const t=i/n;c.lineTo(t*ww,Math.sin(g*6.5-t*7)*amp*t+Math.sin(g*3.1-t*4)*amp*.4*t)}for(let i=n;i>=0;i--){const t=i/n;c.lineTo(t*ww,Math.sin(g*6.5-t*7)*amp*t+Math.sin(g*3.1-t*4)*amp*.4*t+h-t*h*.08)}c.closePath();c.stroke();c.restore()});
// his crown as an object (base at 0)
const crownObj=(x,y,k,rot=0)=>put(x,y,rot,k,()=>{L.ctx.translate(0,96);T.crownHat({},0)});
// ---------- birds that live on the rock: brown boobies, white belly, yellow beak, blue feet
const booby=(x,y,k,g,o={})=>put(x,y,0,k,()=>{const c=L.ctx,pose=o.pose||'stand',bob=Math.sin(g*2+(o.ph||0))*1.5;
 // soft contact shadow on the rock right under the feet or belly
 {const sw=pose=='sit'?90:54,sx=pose=='sit'?-10:0,sy=pose=='sit'?4:2;for(const[f,a]of[[1.15,.12],[.9,.16],[.65,.2],[.4,.24]]){c.fillStyle=`rgba(36,20,20,${a})`;c.beginPath();c.ellipse(sx,sy,sw*f,sw*f*.2,0,0,7);c.fill()}}
 const fl=o.flip<0?-1:1,sq=o.squash||0;c.save();if(pose=='sit')c.translate(0,12);c.scale(fl*(1-sq*.5),1+sq*.05-bob*.004);c.drawImage(front('booby_'+pose),-150,-236,280,260);c.restore()});
// ---------- green sea turtles crawling up the sand; k scale, v = crawl phase, look = head raised to us
const turtle=(x,y,k,g,o={})=>put(x,y,0,k,()=>{const c=L.ctx,v=o.v??g*1.6,f=Math.sin(v*Math.PI*2),lk=o.look||0;if(o.flip<0)c.scale(-1,1);ao(0,10,250,30,.55);
 // front flippers row the sand, rear flippers push
 for(const[s2,ph]of[[-1,0],[1,Math.PI]]){const a=Math.sin(v*Math.PI*2+ph);c.save();c.translate(s2*56,-34);c.scale(s2,1);c.rotate(.15+a*.28);c.drawImage(front('turtleFlipF'),-20,-40,250,110);c.restore()}
 for(const[s2,ph]of[[-1,Math.PI],[1,0]]){const a=Math.sin(v*Math.PI*2+ph);c.save();c.translate(s2*96,4);c.scale(s2,1);c.rotate(.35+a*.15);c.drawImage(front('turtleFlipR'),-20,-40,150,90);c.restore()}
 c.save();c.translate(0,-6+Math.abs(f)*3);c.drawImage(front('turtleShell'),-180,-166,360,180);c.restore();
 c.save();c.translate(128,-34);c.rotate(-.3*lk+.05*f);c.drawImage(front('turtleHead'),-20,-54,150,90);c.restore()});
// gulls in the sky, live
const gulls=(g,n,x0,y0,w,h,sd=1)=>{for(let i=0;i<n;i++){const r=rng(sd*31+i),X=x0+((r()*w+g*(40+r()*50))%w),Y=y0+r()*h+Math.sin(g*.8+i)*20;put(X,Y,Math.sin(g*.6+i)*.15,.35+r()*.35,()=>NP.gull(g+i*.7,0))}};
// a thin rapier drawn in screen space from the hand: ang in radians, length in units
const rapier=(ang,len=760)=>()=>{const c=L.ctx,m=c.getTransform(),a0=Math.atan2(m.b,m.a);c.rotate(-a0+ang);if(m.a*m.d-m.b*m.c<0)c.scale(1,-1);S(`M0 -6 L${len} -2 L${len+18} 0 L${len} 2 L0 6Z`,grad(0,-6,0,6,'#ffffff','#d8dce8','#6a6a78'),{ol:1.4,rim:null,sb:2});line(`M10 -2 L${len*.9} -1`,'rgba(255,255,255,.9)',2);S('M-18 -30 C4 -34 24 -20 26 0 C24 20 4 34 -18 30 C-8 10 -8 -10 -18 -30Z',Mt.metalFill(-18,-34,26,34,'steel'),{ol:1.4,sb:4});S('M-60 -6 h54 v12 h-54Z','#3a2418',{ol:1.2});S('M-70 -10 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0Z',Mt.metalFill(-70,-20,-50,0,'brass'),{ol:1})};
// sea spray where waves hit the rock below the ledge
const spray=(g,x,y,k,sd=1)=>{const c=L.ctx;c.save();c.globalCompositeOperation='screen';for(let j=0;j<3;j++){const t=((g*.55+j/3+sd*.13)%1),a=Math.sin(t*Math.PI);for(let i=0;i<18;i++){const r=rng(sd*97+j*31+i),X=x+(r()-.5)*260*k*(.4+t),Y=y-t*260*k*(.5+r())+t*t*140*k;blob(X,Y,(8+r()*26)*k*(.5+t),(6+r()*18)*k*(.5+t),`rgba(255,255,255,${.5*a*(.4+r()*.6)})`)}}c.restore()};
// dust kicked up when something hits the ground
const dust=(g,t0,x,y,k=1)=>{const v=g-t0;if(v<0||v>1.2)return;const c=L.ctx;for(let i=0;i<16;i++){const r=rng(i*7+3),a=-Math.PI*r(),d=(40+r()*140)*k*Math.min(1,v*3),X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d*.35-v*30*k;blob(X,Y,(10+r()*24)*k*(.6+v),(7+r()*14)*k*(.6+v),`rgba(230,214,190,${.55*(1-v/1.2)})`)}};
const shake=(g,t0,amt=14,d=.45)=>{const v=g-t0;if(v<0||v>d)return[0,0];const e=(1-v/d)*amt;return[Math.sin(v*90)*e,Math.cos(v*77)*e*.6]};
const camS=(cm,s)=>({...cm,x:cm.x+s[0]/cm.z,y:cm.y+s[1]/cm.z});
// ================= 1. HOOK: he drives the flag into the rock, then crowns himself
const PR=[1160,1690];
function A_(g){const hit=.42,kdown=ss(0,hit,g),crownOn=g>2.66,s=U(PR[1]);let cm=cam(g,[[0,1310],[.5,1310],[1.6,1300],[3.5,1290]],[[0,980],[.45,1010],[1.6,1060],[3.5,1110]],[[0,1.9],[.45,1.8],[1.6,1.5],[3.5,1.32]]);cm=camS(cm,shake(g,hit,26));
 return scene('rock',g,cm,()=>{gulls(g,5,300,240,2000,420,3);spray(g,240,1860,1.6,1);
  // he holds the pole in both fists, lifts it and rams it down; the rock bites, dust flies, the flag cracks open in the wind
  const up=(1-Math.pow(kdown,2.4))*(g<hit?1:0),lift=1,py=-(160+120*lift)*up;
  const FX=PR[0]+200*s,FY=PR[1]+py*s;flagPole(FX,FY,s*.95,g,'trin',{h:1500,unfurl:.55+.45*ss(hit,hit+.5,g),amp:g<hit?44:30});dust(g,hit,FX,PR[1],1.4);
  const rel=ss(1.62,1.9,g),gy=py-(g<hit?0:0);
  const arms=g<1.62?{armR:A(190,-960+gy*.6,'grip',0),armL:A(186,-640+gy*.6,'grip',0),lean:.04+.06*kdown,smile:.15,anger:.5*kdown,brow:-.3*kdown+.6,mouth:.25+.35*ss(.2,.42,g)*(1-ss(.7,.9,g)),look:[.5,.1]}:{};
  const base={turn:.3,bodyTurn:.2,look:[.4,-.2],brow:.9,smile:.5,lean:.02};
  // then he lifts the crown from under his arm high over his head, and lowers it onto himself
  const lf=ss(1.85,2.3,g),pl=ss(2.3,2.66,g);const cy=lerp(-560,-1180,lf)+pl*150,cx=lerp(130,0,lf);
  const cr=g>=1.62&&!crownOn?{armR:A(cx+60,cy+40,'grip',-.3),armL:A(cx-60,cy+40,'grip',.3),look:[0,-.45-.4*lf+.6*pl],up:.3*lf*(1-pl),smile:.6+.3*lf,brow:1.1,open:1.05}:{};
  const after=crownOn?ACT(g,[[2.66,.2,{armL:A(-260,-880,'open',.3),armR:A(260,-880,'open',-.3),smile:1,look:[.15,-.05]}],[2.86,.3,{armL:A(-116,-470,'relax',.1),armR:A(250,-640,'open',-.35),chest:1,smile:1,smirk:.7,look:[.15,-.05],turn:.25,lean:-.03}]],{armL:A(-60,-1000,'grip'),armR:A(60,-1000,'grip')}):{};
  gw(crownOn?T.princeC:T.prince,PR[0],PR[1],{...base,...arms,...cr,...after},g,1,{amt:.5});
  if(g>=1.62&&!crownOn)crownObj(PR[0]+cx*s,PR[1]+cy*s,s*.95,0);
  if(crownOn&&g<3.1){const k2=1-ss(2.66,3.1,g);scr(()=>blob(PR[0],PR[1]-1080*s,160*k2,110*k2,'rgba(255,236,160,.65)'))}
 },{m:SEA,out:1,pol:40,light:{rays:.35}})}
// ================= 2. the whole rock, a speck in the ocean
function B_(g){const u=ss(3.4,5.5,g);return scene('wide',g,cam(g,[[3.4,1300],[5.6,1300]],[[3.4,1040],[5.6,980]],[[3.4,3.2],[5.6,1.05]]),()=>{gulls(g,3,900,700,900,300,9);
 // a tiny flag on the highest peak, still waving
 flagPole(1182,862,.05,g,'trin',{h:1400,amp:20});},{m:SEA,out:1,pol:30,light:{rays:.3}})}
// ================= 3. population: some seabirds, and a few turtles
function C_(g){return scene('cove',g,cam(g,[[5.3,1320],[6.2,1140],[7.3,1130],[8.8,1200]],[[5.3,1120],[6.2,1120],[7.3,1300],[8.8,1320]],[[5.3,1.25],[6.2,1.6],[7.3,1.6],[8.8,1.4]]),()=>{
 gulls(g,4,400,200,1900,300,5);
 // the prince on the beach, arms wide, presenting his kingdom to its population
 gw(T.princeC,1420,1640,ACT(g,[[5.55,.45,{armL:A(-250,-700,'open',.3),armR:A(250,-700,'open',-.3),chest:1,smile:1,brow:1,look:[.0,-.1],lean:-.03}],[7.3,.5,{armL:A(-116,-446,'relax'),armR:A(116,-446,'relax'),turn:-.5,look:[-.7,.35],smile:.4,brow:.4}]],{turn:.1,look:[.1,-.1],smile:.8,brow:.6,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,2);
 // three boobies on the boulder turn to stare at him, one after another
 const bx=[[820,1556,1,'stand'],[960,1540,1,'sit'],[1080,1552,-1,'preen']];bx.forEach(([x,y,f,p],i)=>{const tn=ss(6.55+i*.22,6.8+i*.22,g),fl=i==0?(tn>.5?-1:1):f;booby(x,y,.78,g,{pose:p,flip:fl,ph:i,squash:i==0?Math.sin(tn*Math.PI)*.6:0})});
 booby(1740,1540,.74,g,{pose:'stand',flip:-1,ph:5});
 // turtles crawl up the sand; at "turtles" the nearest stops and lifts its head at him
 const st=ss(7.8,8.1,g);turtle(lerp(900,980,ss(5.3,8.8,g)),1800,.92,g,{v:g*1.4*(1-st)+st*8.1*1.4,look:st});turtle(1640,1860,.85,g,{flip:-1,v:g*1.2+.3});turtle(560,1640,.55,g,{v:g*1.3+.6})},{m:SEA,out:1,pol:50,light:{rays:.3}})}
// ================= 4. a dozen duels: he beats one, the next is already waiting
function D_(g){const t=g-8.7;return scene('park',g,cam(g,[[8.6,1290],[10.7,1330]],[[8.6,1180],[10.7,1150]],[[8.6,1.5],[10.7,1.42]]),()=>{
 // a queue of challengers waiting their turn, behind
 for(const[i,ch]of[[0,T.rep1],[1,T.buyer],[2,T.rep4]])gw(ch,1660+i*130,1330-i*10,{turn:-.6,look:[-.6,0],smile:-.1,brow:.3,armL:A(-50,-600,'grip'),armR:A(50,-610,'grip'),...(i==1?{armR:A(110,-440,'relax')}:{})},g,60+i,{amt:.5});
 // the duel: lunge, parry, lunge; the challenger's sword flies out of his hand at "dozen"
 const ph=Math.sin(t*7),lunge=Math.max(0,ph),disarm=ss(10.0,10.15,g);
 gw(T.princeS,1100+lunge*60,1600,{turn:.5,bodyTurn:.35,look:[.7,-.1],brow:1.1,smile:.3,anger:.2,lean:.06*lunge,footL:[-80,0,-1],footR:[90+lunge*40,0,1],armR:{...A(250+lunge*80,-660,'grip',-.1),under:rapier(-.05-lunge*.05,680)},armL:A(-180,-760,'open',.4)},g,3);
 const fx=1560+disarm*60;gw(T.duelist,fx,1620,{flip:-1,turn:.5,bodyTurn:.35,look:[.7,-.1],brow:.8-1.8*disarm,smile:-.4,open:1+.3*disarm,lean:-.05*lunge-.08*disarm,footL:[-80,0,-1],footR:[90,0,1],armR:disarm<.5?{...A(240-lunge*60,-640+lunge*40,'grip',-.1),under:rapier(.1+lunge*.2,640)}:A(160,-820,'open',-.3),armL:A(-160,-760,'open',.4)},g,4);
 if(disarm>0){const v=g-10.05;if(v>0){const X=fx-240+v*420,Y=1620-660*U(1620)-v*900+v*v*1400;if(Y<1640)put(X,Y,v*14,U(1620),rapier(0,640))}}
 },{m:DAWN,out:1,pol:60,light:{rays:.4}})}
// ---------- props for the study
const bookStack=(x,y,k,n)=>put(x,y,0,k,()=>{ao(0,4,130,14,.5);for(let i=0;i<n;i++){const r=rng(i*7+2),c=['#7a2c3a','#34588a','#c08a3c','#3f6a5a','#6a4a7a','#9a5a34','#a83c34','#4a6a88'][i%8],w=150+r()*24,o=(r()-.5)*16;S(`M${-w/2+o} ${-i*34} h${w} v-32 h${-w}Z`,grad(-w/2,0,w/2,0,lt(c,.3),c,dk(c,.4)),{ol:1.4,sb:4,detail(){line(`M${-w/2+o+8} ${-i*34-10} h${w-16}`,'#f4d890',2.4,.9);line(`M${-w/2+o+8} ${-i*34-22} h${w-16}`,'#f4d890',2.4,.9)}});S(`M${w/2+o-6} ${-i*34} v-32 h6 v32Z`,'#fff8ea',{ol:.8,rim:null})}});
// the globe ball: the antique map wrapped on a tilted sphere, lit from the window; spinning blurs it a little
const GB={};const globeImg=(rot,spin)=>{const N=360;if(!GB.map){const tx=front('globeTex'),tw=tx.width,th=tx.height,td=tx.getContext('2d').getImageData(0,0,tw,th).data,map=new Float32Array(N*N*3),ti=.4;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=(i+.5)/N*2-1,v=(j+.5)/N*2-1,r=u*u+v*v,k=(j*N+i)*3;if(r>=1){map[k+2]=-1;continue}const z=Math.sqrt(1-r),y1=v*Math.cos(ti)-z*Math.sin(ti),z1=v*Math.sin(ti)+z*Math.cos(ti),lat=Math.asin(-y1),lon=Math.atan2(u,z1);map[k]=lat;map[k+1]=lon;map[k+2]=cl(.35+.75*(z*.6-u*.35-v*.35))*(1-.35*Math.pow(r,3))}Object.assign(GB,{map,td,tw,th,c:createCanvas(N,N)})}
 const {map,td,tw,th,c}=GB,x=c.getContext('2d'),im=x.createImageData(N,N),D=im.data;for(let p=0;p<N*N;p++){const l=map[p*3+2];if(l<0)continue;const lat=map[p*3],lon=map[p*3+1]+rot;let U=((lon/(2*Math.PI))%1+1)%1,V=.5-lat/Math.PI;const ti=(Math.floor(V*th)*tw+Math.floor(U*tw))*4;const hl=Math.pow(cl(l-.75)*4,3)*60;D[p*4]=td[ti]*l+hl;D[p*4+1]=td[ti+1]*l+hl;D[p*4+2]=td[ti+2]*l+hl;D[p*4+3]=255}
 x.putImageData(im,0,0);if(spin>.05){const b=createCanvas(N,N),y=b.getContext('2d');y.filter=`blur(${spin*3}px)`;y.drawImage(c,0,0);y.filter='none';y.globalCompositeOperation='destination-in';y.beginPath();y.arc(N/2,N/2,N/2,0,7);y.fill();return b}return c};
const globeS=(x,y,k,rot,spin=0)=>put(x,y,0,k,()=>{const c=L.ctx;ao(0,4,150,18,.5);for(const X of[-110,-10,90])S(`M${X} 0 C${X+10} -60 ${X*.5} -160 ${X*.3} -230 h24 C${X*.5+24} -160 ${X+36} -60 ${X+26} 0Z`,'#8a4c30',{ol:2,sb:9});S('M-190 -470 a190 40 0 1 0 380 0 a190 40 0 1 0 -380 0Z','#b8743f',{ol:2.2,sb:9});c.drawImage(globeImg(rot,spin),-160,-640,320,320);line('M-40 -664 C-240 -640 -230 -330 -30 -300','#4a2410',18);line('M-40 -664 C-240 -640 -230 -330 -30 -300','#e8b84c',11)});
// a studio easel: square-cut legs with a lit face and a dark side, a back leg, a ledge with depth
const easel=(x,y,k,fn)=>put(x,y,0,k,()=>{ao(0,4,170,18,.6);const W2=(x0,y0,x1,y1,w)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l*w/2,ny=dx/l*w/2;S(`M${x0+nx} ${y0+ny} L${x1+nx*.7} ${y1+ny*.7} L${x1-nx*.7} ${y1-ny*.7} L${x0-nx} ${y0-ny}Z`,grad(x0-nx,0,x0+nx,0,'#c8844c','#8a4e2a','#4a2614'),{ol:0,sb:5,sx:3,detail(){for(let i=0;i<5;i++)line(`M${x0+nx*(i/5-.5)*1.4} ${y0} L${x1+nx*(i/5-.5)} ${y1}`,'rgba(60,30,10,.22)',1.4)}})};
 W2(0,-40,0,-870,18);W2(-130,0,-14,-900,22);W2(130,0,14,-900,22);S('M-10 -900 h20 v-24 h-20Z','#5a3018',{ol:0});
 S('M-160 -430 h320 v22 h-320Z',grad(0,-430,0,-408,'#c8844c','#7a4222'),{ol:0,sb:4});S('M-160 -408 h320 l-8 14 h-304Z','#4a2614',{ol:0,rim:null});S('M-160 -452 h14 v22 h-14Z M146 -452 h14 v22 h-14Z','#6a3a1c',{ol:0});
 L.ctx.translate(0,-426);fn()});
// a stretched canvas with a visible edge; the flag painted on it with soft brush edges
const board=(u)=>{const c=L.ctx;S('M-140 0 h280 v-300 h-280Z',grad(-140,-300,140,0,'#fffdf6','#f2e8d6','#d8ccb8'),{ol:0,sb:12,sx:6,detail(){const r=rng(4);for(let i=0;i<60;i++)line(`M${-140+r()*280} ${-300+r()*300} l${4+r()*10} ${r()*2}`,'rgba(150,130,110,.12)',1.2)}});S('M140 0 v-300 l10 6 v294Z','#c8b89c',{ol:0,rim:null});S('M-140 0 h280 l10 6 h-280Z','#a8987c',{ol:0,rim:null});
 c.save();c.beginPath();c.rect(-124,-286,248*u,176);c.clip();c.globalAlpha=.95;c.drawImage(design('trin'),-124,-286,248,170);c.restore();if(u>0&&u<1){c.save();c.globalAlpha=.6;blob(-124+248*u,-200,10,80,'rgba(200,40,60,.6)');c.restore()}

 };
// a wooden shield painted with his arms: gold field, red band, a star; bevelled gilt rim with studs
const shield=(u)=>{const c=L.ctx,P0='M-130 -300 h260 v120 C130 -60 60 -10 0 20 C-60 -10 -130 -60 -130 -180Z';S(P0,Mt.metalFill(-130,-300,130,20,'gold'),{ol:0,sb:14,sx:8});
 c.save();c.beginPath();c.rect(-130,-320,260,340*u);c.clip();S('M-112 -282 h224 v102 C112 -78 52 -34 0 -6 C-52 -34 -112 -78 -112 -180Z',grad(-112,-282,112,0,'#ffd870','#e8b43c','#b88420'),{ol:0,rim:null,sb:10,detail(){S('M-112 -282 L-70 -282 L112 -100 L112 -40 Z','#c8202c',{ol:0,rim:null,sb:6});S('M0 -200 l12 26 l28 3 l-21 19 l6 28 l-25 -14 l-25 14 l6 -28 l-21 -19 l28 -3Z','#fffaf0',{ol:0,rim:null,sb:3})}});c.restore();
 for(let i=0;i<10;i++){const t=i/9,X=-122+t*244,Y=-292;blob(X,Y,6,6,'rgba(255,240,180,1)');blob(X+1,Y+1,3,3,'rgba(120,80,20,.6)')}blob(-60,-250,50,30,'rgba(255,255,255,.25)')};
const cushion=(x,y,k)=>put(x,y,0,k,()=>{S('M-120 0 C-130 -40 -90 -60 0 -60 C90 -60 130 -40 120 0 C90 14 -90 14 -120 0Z',grad(0,-60,0,14,'#e84a5a','#a81c30','#6a0c1c'),{ol:1.8,sb:8});for(const X of[-120,120])blob(X,-4,10,8,'#e8b848')});
const purse=(x,y,k)=>put(x,y,0,k,()=>{S('M-50 0 C-60 -60 -30 -90 0 -90 C30 -90 60 -60 50 0 C30 14 -30 14 -50 0Z',grad(-60,-90,60,14,'#c8a06a','#8a5a30','#4a2a18'),{ol:1.8,sb:6});line('M-24 -84 q24 14 48 0','#e8c060',5)});
const bag=()=>{const c=L.ctx;c.save();c.translate(0,40);S('M-50 0 C-60 60 -30 100 0 100 C30 100 60 60 50 0 C30 -14 -30 -14 -50 0Z',grad(-60,-10,60,100,'#c8a06a','#8a5a30','#4a2a18'),{ol:1.8,sb:6});line('M-24 -4 q24 14 48 0','#e8c060',5);c.restore()};
const coinPop=(g,t0,x,y,k)=>{for(let i=0;i<8;i++){const r=rng(i+9),v=g-t0-r()*.2;if(v<0||v>1)continue;const X=x+(r()-.5)*160*k+v*60*k*(r()-.5),Y=y-v*300*k+v*v*500*k;NP.coin(X,Y,k*.5,'gold')}};
// ================= 5. eleven novels, a globe, a very small island; one long move through his study
const ST3=3600;
function E_(g){const lfT=[10.65,10.85,11.05,11.25,11.4,11.5],nb=lfT.filter(t=>g>t).length;const sp=g<12.2?0:Math.min(6,(g-12.2)*4)*(1-ss(12.9,13.3,g))+ss(12.9,13.3,g)*1.6;
 return scene('study',g,cam(g,[[10.55,680],[11.9,700],[12.5,1230],[13.9,1260],[14.6,1560],[15.6,1600],[16.2,1830],[17.2,2080],[17.6,2480],[18.9,2520],[19.3,3240],[20.8,3250]],[[10.55,1170],[11.9,1170],[12.5,1150],[13.9,1150],[14.6,1130],[17.2,1110],[17.6,1130],[20.8,1130]],[[10.55,1.55],[11.9,1.5],[12.5,1.5],[13.9,1.6],[14.6,1.45],[17.2,1.45],[17.6,1.5],[18.9,1.55],[19.3,1.3],[20.8,1.28]]),()=>{
 // a writing table close to us: he slaps novel after novel onto a growing pile
 put(820,1720,0,U(1720),()=>{ao(0,6,300,26,.6);for(const X of[-250,214])S(`M${X} -520 h36 l-4 520 h-28Z`,grad(X,0,X+36,0,'#a8683e','#6a3a20'),{ol:1.8,sb:6});S('M-290 -560 H290 V-520 H-290Z',grad(0,-560,0,-520,'#c88050','#6a3a20'),{ol:2,sb:8});S('M-250 -520 h500 v40 h-500Z','#5a3020',{ol:1.6});S('M120 -560 v-20 q0 -8 10 -10 v-8 h20 v8 q10 2 10 10 v20Z',Mt.metalFill(120,0,160,0,'dark'),{ol:1.4});line('M150 -588 L190 -650','#2a2a34',4)});
 bookStack(760,1720-560*U(1720),U(1720)*.95,Math.min(11,nb*2));
 // the globe he spins; it stops with his finger on the rock
 {const u=ss(12.2,13.3,g),e=1-Math.pow(1-u,3),rt=.511-14*(1-e),sv=u>0&&u<1?3*Math.pow(1-u,2):0;globeS(1330,1700,U(1700)*1.05,rt,Math.min(1,sv/2))}
 // drawing board with the flag, easel with the coat of arms, the crown on a marble stand
 easel(1640,1710,U(1710)*.95,()=>board(ss(14.9,15.3,g)));easel(1900,1716,U(1716)*.95,()=>shield(ss(15.9,16.4,g)));
 put(2150,1720,0,U(1720),()=>{ao(0,6,140,18,.6);S('M-110 0 h220 v-40 h-220Z','#fff4e4',{ol:2,sb:8});S('M-80 -40 V-600 H80 V-40Z',grad(-80,0,80,0,'#fffdf6','#ecdcc8','#a8969c'),{ol:0,sb:20,detail(){for(let i=-2;i<3;i++)line(`M${i*26} -50 V-590`,'rgba(150,130,120,.35)',5);const r=rng(8);for(let i=0;i<5;i++)line(`M${-70+r()*140} ${-560+r()*60} q${20-r()*40} 120 ${10-r()*20} 260`,'rgba(140,120,130,.3)',2)}});S('M-110 -600 h220 v-40 h-220Z','#fff4e4',{ol:2,sb:8})});cushion(2150,1720-640*U(1720),U(1720)*.9);if(g<16.6||g>18)crownObj(2150,1720-690*U(1720),U(1720)*.8,0);
 // the press: he pulls the bar, a fresh sheet of stamps slides out
 const pull=g>17.7&&g<18.65?Math.sin(ss(17.75,18.6,g)*Math.PI):0;put(2800,1730,0,U(1730)*1.25,()=>{L.ctx.scale(-1,1);NP.press(pull)});if(g>18.15){const v=ss(18.15,18.5,g);put(2800+v*260*U(1730),1730-560*U(1730)*1.25+v*80,0,U(1730)*.85,()=>{S('M-70 0 h140 v-180 h-140Z','#fffaf0',{ol:1.2,sb:4,detail(){for(let j=0;j<5;j++)for(let i=0;i<4;i++){const a=-62+i*32,b=-172+j*34;S(`M${a} ${b} h28 v30 h-28Z`,['#c8283c','#2a5aa8','#2a8a5a'][j%3],{ol:.6,rim:null});blob(a+14,b+14,6,7,'rgba(255,240,210,.9)')}}})})}
 // knighthoods: a rich man bows low, offers a purse, gets tapped on both shoulders with the sword
 if(g>18.5){const tap=g>19.9&&g<20.7?Math.abs(Math.sin((g-19.9)*7.5)):0,give=ss(19.4,19.7,g);
  gw(T.buyer,3500,1640,ACT(g,[[19.15,.35,{lean:.1,look:[.5,.2],smile:.8,brow:.8,armR:{...A(240,-640,'grip'),under:bag}}],[19.7,.35,{lean:.45,hipY:30,look:[.3,.7],up:-.4,smile:.7,brow:.9,armR:{...A(220,-520,'grip'),under:bag}}]],{flip:-1,turn:.45,look:[-.4,.1],smile:.5,lean:.05,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,8);
  
  
  gw(T.princeC,2960,1600,ACT(g,[[19.3,.35,{look:[.7,.2],smile:1,smirk:.9,brow:1}],[19.85,.3,{armR:{...A(170,-900,'grip',-.2),under:rapier(.62-.2*tap,540)},look:[.7,.4]}]],{turn:.55,bodyTurn:.2,look:[.5,0],smile:.8,smirk:.5,brow:.7,chest:1,armL:A(-116,-446,'relax'),armR:{...A(150,-520,'grip',.1),under:rapier(1.3,560)}}),g,1);
  }
 // the prince himself walks through the room
 if(g<18.5){const px=t=>hk(t,[[10.55,560],[11.6,570],[12.0,1120],[13.9,1130],[14.4,1440],[15.6,1450],[15.8,1700],[16.2,1710],[16.5,1960],[17.27,1980],[17.6,2275],[18.5,2275]]),mv=Math.min(1,Math.abs(px(g+.05)-px(g-.05))/8);
  const pose=ACT(g,[
   [10.6,.15,{armR:A(230,-640,'flat',.1),lean:.08,look:[.6,.5],brow:1,smile:.5}],[10.75,.1,{armR:A(230,-740,'flat',.1)}],
   [12.2,.3,{armR:A(260,-700,'open',-.2),look:[.7,.2],smile:.6,lean:.05}],[13.0,.3,{armR:A(250,-620,'point',-.1),look:[.6,.3]}],[13.45,.4,{turn:-.1,look:[-.1,-.05],smile:.9,smirk:.9,brow:1.1,armR:A(150,-520,'relax')}],
   [15.0,.35,{turn:.4,armR:A(250,-700,'open',-.2),look:[.6,-.1],smile:.9}],[16.1,.35,{armR:A(240,-720,'open',-.3),look:[.6,-.1]}],[16.6,.35,{armR:A(200,-700,'grip',-.2),armL:A(130,-690,'grip',.2),look:[.5,.2]}],[17.0,.3,{armR:A(60,-1010,'grip'),armL:A(-60,-1010,'grip'),look:[0,-.5],up:.2}],[17.25,.25,{armR:A(116,-446,'relax'),armL:A(-116,-446,'relax'),look:[.5,0],up:0}],
   [17.55,.2,{armR:A(262,-760,'grip',-.2),armL:A(226,-745,'grip',.2),look:[.6,.1],smile:.5}],[17.75,.85,{lean:.08,armR:A(262,-553,'grip',-.2),armL:A(226,-540,'grip',.2),look:[.5,.3],smile:.9,brow:1}],[18.3,.3,{lean:0,armR:A(116,-446,'relax'),armL:A(-116,-446,'relax'),look:[.7,.3],smile:1,smirk:.8}]],
   {turn:.45,bodyTurn:.15,look:[.5,0],smile:.6,brow:.6,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')});
  const who2=g>17.0?T.princeC:T.prince;if(g>17.72&&g<18.62){const pl=g>17.7&&g<18.65?Math.sin(ss(17.75,18.6,g)*Math.PI):0,an=-.25+pl*.5,kk=U(1730)*1.25,hx=2800-(24+275*Math.cos(an))*kk,hy=1730+(-545+275*Math.sin(an))*kk,cx=(hx-px(g))/U(1610),cy=(hy-1610)/U(1610);pose.armR=A(cx+14,cy,'grip',-.2);pose.armL=A(cx-24,cy+6,'grip',.2);pose.lean=.08*pl}gw(who2,px(g),1610,walkP(g,px,pose,U(1610),1,mv,1,160),g,1)}
 },{lab:1,m:ROOM,pol:0,sparks:0,light:{rays:.4}})}
// ================= 6. the royal palace: one small office in New York
function F_(g){const out=ss(22.2,23.6,g),rat=g>23.2?Math.sin((g-23.2)*40)*(1-ss(23.2,24,g))*5:0;const cF=cam(g,[[20.8,1440],[22.2,1430],[23.6,1340],[24.2,1330]],[[20.8,1020],[22.2,1030],[23.6,1110],[24.2,1110]],[[20.8,2.0],[22.2,1.95],[23.6,1.25],[24.2,1.22]]);return scene('ny',g,{...cF,x:cF.x+rat},()=>{
 const fx=t=>hk(t,[[20.6,1640],[21.7,1500],[30,1500]]),fv=Math.min(1,Math.abs(fx(g+.05)-fx(g-.05))/8);gw(T.princeC,fx(g),1570,walkP(g,fx,ACT(g,[[21.2,.4,{chest:1,smile:1,smirk:.6,brow:1,armR:A(240,-700,'open',-.3)}],[22.5,.4,{smile:.2,brow:1.3,open:1.15,look:[-.6,0],turn:-.3,armR:A(116,-446,'relax'),chest:0}],[23.3,.3,{look:[.7,-.2],turn:.3,brow:1.4,open:1.2,smile:-.2,lean:-.03}]],{turn:.2,look:[.2,-.05],smile:.9,brow:.7,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),U(1570),1,fv,-1,150),g,1)},{m:ROOM,pol:0,sparks:0,light:{rays:.35}})}
// ================= props for the second half
// a Victorian cruiser: black hull, white deck houses, two buff funnels, smoke. origin water line middle; ~1500 long
const warship=(g,o={})=>{const c=L.ctx;S('M-760 -40 L-700 60 H660 L760 -70 L700 -90 H-740Z',grad(0,-90,0,60,'#3a3a44','#16161c'),{ol:2,sb:20});S('M-706 40 H664 L650 60 H-700Z','#a8282c',{ol:1.4,rim:null});for(let i=0;i<18;i++)blob(-600+i*70,-40,7,7,'#fff4d0');
 S('M-420 -90 V-170 H380 V-90Z',grad(0,-170,0,-90,'#fffdf6','#d8d0c4'),{ol:1.8,sb:10,detail(){for(let i=0;i<14;i++)S(`M${-390+i*54} -150 h22 v20 h-22Z`,'#3a4660',{ol:.6,rim:null})}});S('M-200 -170 V-230 H120 V-170Z','#f4ece0',{ol:1.6,sb:6});
 for(const X of[-130,60]){S(`M${X} -230 V-470 H${X+64} V-230Z`,grad(X,0,X+64,0,'#f0d8a8','#c8a060','#8a6a40'),{ol:1.8,sb:10});S(`M${X-2} -470 h68 v-36 h-68Z`,'#1a1a20',{ol:1.4})}
 for(const[X,h]of[[-520,620],[420,560]]){line(`M${X} -90 V${-h}`,'#4a3a2a',10);line(`M${X-80} ${-h*.7} H${X+80}`,'#4a3a2a',6);line(`M${X} ${-h} L${X+300*Math.sign(-X)} -100`,'rgba(40,30,30,.6)',2)}
 put(-700,-120,0,.26,()=>{c.translate(0,-300);c.drawImage(design('uk'),0,0,520,340)});line('M-700 -120 V-220','#3a2a20',5);
 const sg=g*(o.smoke??1);for(const X of[-98,92])for(let i=0;i<7;i++){const u=((sg*.5+i/7)%1);blob(X-u*340,-520-u*200,30+u*90,22+u*60,`rgba(70,66,70,${.55*(1-u)})`)}
 for(let i=0;i<10;i++){const u=(g*.7+i/10)%1;blob(720+u*90,40-u*10,20+u*40,8+u*10,`rgba(255,255,255,${.7*(1-u)})`)}};
// wooden cable drum seen three quarters: back disc, the black cable, front disc with spokes that turn
const drum=(rot=0)=>{const c=L.ctx;ao(0,6,320,34,.65);const rx=70,ry=210,cy=-ry-206,FL=front('flange'),R=224;
 // the trestle it turns on: two wooden A-frames, the back one first
 const trestle=(X,back)=>{const top=cy,wl=(a,b,c2,d)=>{const gg=c.createLinearGradient(a-10,0,a+10,0);gg.addColorStop(0,back?'#5a3820':'#a8743e');gg.addColorStop(1,back?'#2e1a10':'#5a3220');c.strokeStyle=gg;c.lineWidth=22;c.lineCap='round';c.beginPath();c.moveTo(a,b);c.lineTo(c2,d);c.stroke()};wl(X,top,X-90,0);wl(X,top,X+90,0);wl(X-52,top*.42,X+52,top*.42);c.fillStyle=back?'#3a2414':'#6a4228';c.fillRect(X-16,top-14,32,28)};
 trestle(-170,1);
 const face=(X,dark)=>{c.save();c.translate(X,cy);c.scale(rx/R,ry/R);c.rotate(rot);c.drawImage(FL,-R,-R,2*R,2*R);c.restore();c.save();c.beginPath();c.ellipse(X,cy,rx,ry,0,0,7);c.clip();const g=c.createLinearGradient(X-rx,cy-ry,X+rx,cy+ry);g.addColorStop(0,`rgba(255,236,200,${dark?0:.25})`);g.addColorStop(1,`rgba(30,14,20,${dark?.6:.45})`);c.fillStyle=g;c.globalCompositeOperation=dark?'multiply':'soft-light';c.fillRect(X-rx,cy-ry,2*rx,2*ry);if(dark){c.globalCompositeOperation='multiply';c.fillStyle='rgba(120,100,110,1)';c.fillRect(X-rx,cy-ry,2*rx,2*ry)}c.restore()};
 // back flange (its inner face, in shadow), its rim
 face(-130,1);
 // the barrel wound with black cable
 c.save();c.beginPath();c.ellipse(-130,cy,rx*.72,ry*.72,0,0,7);c.rect(-130,cy-ry*.72,240,ry*1.44);c.clip();c.drawImage(front('cableBand'),-130-rx*.72,cy-ry*.72,240+rx*.72,ry*1.44);c.restore();
 // front flange: its thickness, then the face turning with the crank
 c.save();c.fillStyle='#5a3420';c.beginPath();c.ellipse(122,cy,rx,ry,0,0,7);c.fill();c.fillStyle='#2e1a12';c.beginPath();c.ellipse(124,cy,rx*.96,ry*.98,0,-Math.PI/2,Math.PI/2);c.fill();c.restore();
 face(110,0);trestle(150,0);
 // axle stub and the crank handle
 const ax=176,ca=rot*1.0,ex=ax+Math.cos(ca)*20,ey=cy+Math.sin(ca)*62;c.lineCap='round';line(`M118 ${cy} L${ax} ${cy}`,'#2a2a30',16);line(`M118 ${cy-4} L${ax} ${cy-4}`,'rgba(220,220,230,.6)',4);line(`M${ax} ${cy} L${ex} ${ey}`,'#2a2a30',12);line(`M${ax} ${cy-3} L${ex} ${ey-3}`,'rgba(220,220,230,.5)',3);
 c.save();c.translate(ex,ey);const g2=c.createLinearGradient(0,-8,0,8);g2.addColorStop(0,'#c8844c');g2.addColorStop(1,'#5a2a14');c.fillStyle=g2;c.beginPath();c.ellipse(18,0,22,9,0,0,7);c.fill();c.restore()};
// the cable itself, a soft black curve from a to b sagging on the ground
const cable=(a,b,sag=30)=>{const c=L.ctx;c.lineCap='round';const q=`Q${(a[0]+b[0])/2} ${Math.max(a[1],b[1])+sag}`;c.save();c.globalCompositeOperation='multiply';c.filter='blur(4px)';line(`M${a[0]+6} ${a[1]+8} ${q.replace(/Q([\d.-]+) ([\d.-]+)/,(m,u,v)=>`Q${+u+6} ${+v+8}`)} ${b[0]+6} ${b[1]+8}`,'rgba(40,30,30,.5)',16);c.restore();line(`M${a[0]} ${a[1]} ${q} ${b[0]} ${b[1]}`,'#0c0c10',15);line(`M${a[0]} ${a[1]} ${q} ${b[0]} ${b[1]}`,'#24242c',9);line(`M${a[0]} ${a[1]-4} Q${(a[0]+b[0])/2} ${Math.max(a[1],b[1])+sag-4} ${b[0]} ${b[1]-4}`,'rgba(200,200,215,.45)',2.5)};
// a letter: cream sheet, lines of handwriting with no letters, red wax seal. origin middle
const letter=(fold=0)=>{const h=260*(1-fold*.6);S(`M-100 ${-h/2} H100 V${h/2} H-100Z`,grad(-100,-h/2,100,h/2,'#fffdf4','#ecdcc0'),{ol:1.6,sb:6,detail(){for(let i=0;i<7&&i*32<h-50;i++)line(`M-74 ${-h/2+34+i*32} q20 -8 40 0 t40 0 t40 0 t30 0`,'rgba(40,40,90,.7)',3)}});blob(40,h/2-40,22,20,'#b8202c')};
// tomorrow's paper: dark masthead band, grey columns, and a big drawing of him in his crown
const heldAt=(cx,cy,fn,wob=0)=>{const c=L.ctx;c.save();const m=c.getTransform(),k=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c));c.setTransform(k,0,0,k,m.e,m.f);c.translate(cx,cy);c.rotate(wob*.04);fn();c.restore()};
const frontPage=()=>{L.ctx.drawImage(front('paperFront'),-130,-170,260,340)};
const paperP=(laugh=0,side=0)=>{const im=front('paperFront'),c=L.ctx;c.save();const m=c.getTransform(),a0=Math.atan2(m.b,m.a);c.rotate(-a0);if(m.a*m.d-m.b*m.c<0)c.scale(1,-1);c.rotate(laugh*.06);c.drawImage(im,side>0?-50:side<0?-270:-160,side?-300:-210,320,420);c.restore()};
// big planning map on a table: sea, a green island for Britain and a small rock, toy ships that slide
const mapTable=(g,t=0,jump=0)=>{const c=L.ctx;ao(0,6,420,30,.6);for(const X of[-380,350])S(`M${X} -400 h30 l-4 400 h-22Z`,grad(X,0,X+30,0,'#a8683e','#5a3020'),{ol:1.6,sb:6});
 S('M-440 -440 H440 L410 -400 H-410Z',grad(0,-440,0,-400,'#c88050','#6a3a20'),{ol:2,sb:8});c.save();c.translate(0,-452);c.scale(1,.34);
 {const im=front('chartPlain'),n=60;for(let i=0;i<n;i++){const v0=i/n,f=.82+.18*v0,sy=im.height*v0,sh=im.height/n+1;c.drawImage(im,0,sy,im.width,sh,-400*f,-300+600*v0,800*f,600/n+1.5)}c.globalCompositeOperation='multiply';const gq=c.createLinearGradient(0,-300,0,300);gq.addColorStop(0,'rgba(170,140,130,1)');gq.addColorStop(1,'rgba(236,220,200,1)');c.fillStyle=gq;c.beginPath();c.moveTo(-328,-300);c.lineTo(328,-300);c.lineTo(400,300);c.lineTo(-400,300);c.fill();c.globalCompositeOperation='source-over';c.fillStyle='#5a3020';c.beginPath();c.moveTo(-400,300);c.lineTo(400,300);c.lineTo(400,340);c.lineTo(-400,340);c.fill()}for(let i=0;i<5;i++){const u=ss(0,1,t),x0=-280+i*20,y0=110-i*46,X=lerp(x0,110,u),Y=lerp(y0,-60+i*40,u)-jump*60*Math.abs(Math.sin(i+1));c.save();c.translate(X,Y);c.scale(1,2.6);S('M-34 0 L34 0 L26 14 H-26Z','#5a3020',{ol:1.2,rim:null});S('M-4 0 V-44 L20 -18Z','#fff',{ol:1,rim:null});c.restore()}c.restore()};
// a lady's folding fan, open by u
const fan=(u=1)=>{for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*.18*u;S(`M0 0 L${Math.cos(a-.09*u)*150} ${Math.sin(a-.09*u)*150} A150 150 0 0 1 ${Math.cos(a+.09*u)*150} ${Math.sin(a+.09*u)*150}Z`,i%2?'#f0d0e0':'#e0b0c8',{ol:1,rim:null,sb:2})}blob(0,0,8,8,'#c8a040')};
// a wall clock whose hands spin round
const clockSpin=(x,y,k,t)=>put(x,y,0,k,()=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';blob(10,14,96,96,'rgba(40,20,20,.45)');c.restore();
 {const g=c.createRadialGradient(-30,-30,10,0,0,92);g.addColorStop(0,'#fff0b0');g.addColorStop(.5,'#c8902c');g.addColorStop(1,'#5a3a10');c.fillStyle=g;c.beginPath();c.arc(0,0,92,0,7);c.fill()}
 {const g=c.createRadialGradient(-20,-24,6,0,0,76);g.addColorStop(0,'#fffdf4');g.addColorStop(1,'#e4d6bc');c.fillStyle=g;c.beginPath();c.arc(0,0,76,0,7);c.fill()}
 c.strokeStyle='rgba(90,60,20,.6)';c.lineWidth=2;c.beginPath();c.arc(0,0,70,0,7);c.stroke();
 for(let i=0;i<60;i++){const a=i*Math.PI/30,l=i%5?4:12,w=i%5?1.4:4;c.strokeStyle='#2a2420';c.lineWidth=w;c.beginPath();c.moveTo(Math.cos(a)*(66-l),Math.sin(a)*(66-l));c.lineTo(Math.cos(a)*66,Math.sin(a)*66);c.stroke()}
 c.lineCap='round';c.strokeStyle='#1a1614';c.lineWidth=6;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(t*.5-1.57)*38,Math.sin(t*.5-1.57)*38);c.stroke();c.lineWidth=3.5;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(t*6-1.57)*58,Math.sin(t*6-1.57)*58);c.stroke();
 c.fillStyle='#c8902c';c.beginPath();c.arc(0,0,6,0,7);c.fill();c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.ellipse(-24,-30,40,22,-.6,0,7);c.fill()});
// big laugh: squeezed eyes, open mouth, the body shakes
const LAUGH=(g,sd=0)=>({smile:1,mouth:.8,open:.35,brow:1.1,lean:-.05+.03*Math.sin(g*16+sd),hipY:8*Math.abs(Math.sin(g*16+sd)),headRot:.06*Math.sin(g*16+sd)});
// plan of the invasion on a board: sea, a big green island, a row of little ships and fat arrows
const planBoard=()=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';blob(14,18,240,176,'rgba(40,20,20,.45)');c.restore();
 {const g=c.createLinearGradient(-232,-172,232,172);g.addColorStop(0,'#b07a46');g.addColorStop(.5,'#7a4a26');g.addColorStop(1,'#4a2a14');c.fillStyle=g;c.fillRect(-232,-172,464,344)}
 c.strokeStyle='rgba(255,220,170,.5)';c.lineWidth=3;c.beginPath();c.moveTo(-230,170);c.lineTo(-230,-170);c.lineTo(230,-170);c.stroke();c.strokeStyle='rgba(30,14,8,.6)';c.beginPath();c.moveTo(230,-170);c.lineTo(230,170);c.lineTo(-230,170);c.stroke();
 c.drawImage(front('chart'),-214,-156,428,312);c.strokeStyle='rgba(40,20,10,.55)';c.lineWidth=4;c.strokeRect(-214,-156,428,312);
 for(const[a,b]of[[-200,-142],[200,-142],[-200,142],[200,142]]){const g=c.createRadialGradient(a-2,b-2,1,a,b,7);g.addColorStop(0,'#fff2b0');g.addColorStop(.5,'#c8902c');g.addColorStop(1,'#5a3a10');c.fillStyle=g;c.beginPath();c.arc(a,b,7,0,7);c.fill()}};
const hearth=(g,X,Y,k)=>{const c=L.ctx;c.save();c.globalCompositeOperation='screen';for(let i=0;i<26;i++){const r=rng(i*7+1),ph=g*(5+r()*4)+i,u=(Math.sin(ph)*.5+.5),x=X+(r()-.5)*170*k,h=(80+r()*150)*k*(.6+.4*u);blob(x,Y-h*.5,(18+r()*26)*k,h*.6,i%3?'rgba(255,150,40,.55)':'rgba(255,220,120,.6)')}for(let i=0;i<10;i++){const r=rng(i*13+5),t=(g*.6+r())%1;blob(X+(r()-.5)*120*k+Math.sin(g*3+i)*10*k,Y-t*260*k,3*k,3*k,`rgba(255,200,120,${.9*(1-t)})`)}blob(X,Y-60*k,260*k,160*k,'rgba(255,140,60,.25)');c.restore()};
const dapple=(x0,x1,y0,y1,sd=3)=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';const r=rng(sd);for(let i=0;i<60;i++){const X=x0+r()*(x1-x0),Y=y0+Math.pow(r(),.8)*(y1-y0),k=.4+(Y-y0)/(y1-y0);blob(X,Y,(60+r()*140)*k,(14+r()*30)*k,'rgba(120,100,140,.45)')}c.restore();c.save();c.globalCompositeOperation='screen';for(let i=0;i<30;i++){const X=x0+r()*(x1-x0),Y=y0+Math.pow(r(),.8)*(y1-y0),k=.4+(Y-y0)/(y1-y0);blob(X,Y,(30+r()*60)*k,(6+r()*12)*k,'rgba(255,230,180,.35)')}c.restore()};
const bundles=(n)=>{ao(0,4,140,18,.7);const r=rng(n*13);for(let j=0;j<n;j++){const y=-j*40,dx=(r()-.5)*24,tilt=(r()-.5)*.04;L.ctx.save();L.ctx.translate(dx,y);L.ctx.rotate(tilt);S('M-116 0 h232 v-40 h-232Z',grad(0,-40,0,0,'#f2ead8','#d8ccb4','#a8987c'),{ol:0,sb:10,sx:6,detail(){for(let q=0;q<7;q++)line(`M-114 ${-4-q*5} h228`,'rgba(110,96,80,.28)',1.4)}});S('M-116 -40 h232 l-10 -8 h-212Z','#fbf6ea',{ol:0,rim:null});for(const X of[-36,44]){line(`M${X} 0 v-40 l4 -8`,'#8a6a3c',4)}L.ctx.restore()}};
// ================= 7. Britain shows up and takes the island for a telegraph cable
const FXR=PR[0]+200*U(PR[1]);
function G_(g){return scene('rockB',g,cam(g,[[23.9,1310],[25.9,1330],[26.25,1330],[26.95,1080],[28.1,1040]],[[23.9,1050],[26.25,1060],[26.95,1120],[28.1,1130]],[[23.9,1.36],[25.4,1.5],[26.25,1.45],[26.95,1.34],[28.1,1.4]]),()=>{gulls(g,4,300,240,2000,420,13);spray(g,240,1860,1.6,2);
 const sx=hk(g,[[23.9,560],[26.5,980],[28.2,1080]]);put(sx,1260,0,.28,()=>warship(g));
 const s=U(PR[1]),rT=1-ss(24.95,25.35,g),rU=ss(25.45,25.95,g);if(g<25.4)flagPole(FXR,PR[1],s*.95,g,'trin',{h:1500,rise:rT,amp:26});else flagPole(FXR,PR[1],s*.95,g,'uk',{h:1500,rise:rU,amp:30});
 // the cable drum waits on the grass; later a marine winds the cable off it down to the sea
 const rot=g>26.6?(g-26.6)*4:0,dk=U(1730);put(880,1730,0,dk,()=>drum(rot));cable([880-20*dk,1730-270*dk],[640,1790],60);cable([640,1790],[420,1784],10);cable([420,1784],[250,1950],10);
 // marine A marches in, hauls the flag down, runs the Union Jack up, and salutes
 const ax=t=>hk(t,[[23.9,1780],[24.85,1490],[28,1490]]),amv=Math.min(1,Math.abs(ax(g+.05)-ax(g-.05))/8),hz=Math.sin(g*14),ox=(FXR-1490)/U(1700);
 const hau=g>24.9&&g<26?{armL:A(ox-10,-760+70*hz,'grip'),armR:A(ox+12,-640-70*hz,'grip'),look:[-.4,-.4],up:.2}:g>=26?ACT(g,[[26,.3,{armR:A(72,-985,'flat',.9),look:[-.1,-.05],chest:1}]],{}):{};
 gw(T.marA,ax(g),1700,walkP(g,ax,{turn:-.45,look:[-.5,-.1],brow:.2,smile:.1,chest:.5,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax'),...hau},U(1700),5,amv,-1,150),g,5);
 // marine B turns the drum's crank
 const bx=t=>hk(t,[[23.9,1180],[26.2,1180],[26.6,1150],[28,1150]]),bmv=Math.min(1,Math.abs(bx(g+.05)-bx(g-.05))/8);
 const hX=(880+(176+Math.cos(rot)*20+18)*dk-bx(g))/U(1735),hY=(1730+(-416+Math.sin(rot)*62)*dk-1735)/U(1735);
 const crank=g>26.6?{armL:A(hX-14,hY,'grip'),armR:A(hX+10,hY+4,'grip'),lean:.12,look:[-.5,.4],up:-.2,smile:.3,brow:.4}:{};
 gw(T.marB,bx(g),1735,walkP(g,bx,{turn:g<26?.35:-.5,look:g<26?[.5,-.2]:[-.5,.2],brow:.6,smile:.4,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax'),...(g<26&&g>25.5?{armR:A(72,-985,'flat',.9),chest:1}:{}),...crank},U(1735),6,bmv,-1,150),g,6);
 },{m:SEA,out:1,light:{rays:.35}})}
// ================= 8. he writes to America for help
function H_(g){const LIFT=inBody(()=>{if(g<29.45)return;const e=ss(29.45,29.75,g),s0=U(1630),dk=U(1760),dx=40*dk/s0,dy=(1760-566*dk-1630)/s0;L.ctx.translate(lerp(dx,0,e),lerp(dy,-590,e));L.ctx.scale(1,lerp(.3,1,e));L.ctx.rotate(-.04*e);L.ctx.scale(lerp(1,.66,e),lerp(1,.66,e));letter(0)});return scene('ny',g,cam(g,[[27.9,1300],[29.6,1290],[30.4,1330]],[[27.9,1120],[29.6,1110],[30.4,1060]],[[27.9,1.35],[29.5,1.45],[30.4,1.75]]),()=>{
 const wr=g<29.45,q=Math.sin(g*20);
 const quill=()=>{if(g>29.47)return;S('M0 0 L10 -8 L120 -150 C150 -200 200 -220 210 -210 C200 -180 170 -140 120 -110 L16 4Z','#fffaf0',{ol:1.2,sb:3});line('M10 -4 L150 -170','rgba(120,120,140,.6)',2)};
 gw(T.princeC,1290,1630,ACT(g,[[28.0,.3,{lean:.1,look:[.1,.6],up:-.3,armR:{...A(110+30*q,-530,'grip'),under:quill},armL:{...A(-60,-520,'flat'),under:LIFT},brow:.9,mouth:.2}],
  [29.45,.35,{lean:0,look:[.3,-.2],up:.1,armR:{...A(132,-610,'pinch',-.2),under:null},armL:{...A(-132,-610,'pinch',.2),under:LIFT},look:[0,.45],up:-.25,smile:1,smirk:.6,brow:1.1}]],{turn:.2,smile:.6,brow:.6,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,1);
 const dk=U(1760);put(1290,1760,0,dk,()=>{ao(0,6,300,26,.6);for(const X of[-250,214])S(`M${X} -520 h36 l-4 520 h-28Z`,grad(X,0,X+36,0,'#a8683e','#6a3a20'),{ol:1.8,sb:6});S('M-290 -560 H290 V-520 H-290Z',grad(0,-560,0,-520,'#c88050','#6a3a20'),{ol:2,sb:8});S('M-250 -520 h500 v40 h-500Z','#5a3020',{ol:1.6});S('M-210 -560 v-22 h40 v22Z',Mt.metalFill(-210,0,-170,0,'dark'),{ol:1.2});if(wr){L.ctx.save();L.ctx.translate(40,-566);L.ctx.scale(1,.3);letter(0);L.ctx.restore()}for(let i=0;i<4;i++){L.ctx.save();L.ctx.translate(-120+i*18,-566-i*3);L.ctx.rotate(.2*i-.3);L.ctx.scale(.7,.2);letter(0);L.ctx.restore()}});
 },{m:ROOM,pol:0,sparks:0,light:{rays:.4}})}
// ================= 9. Washington hands his letter straight to the newspapers
function I_(g){const gv=ss(30.9,31.2,g),run=ss(31.5,32.6,g);return scene('state',g,cam(g,[[30.3,1250],[31.3,1300],[32.6,1520]],[[30.3,1100],[32.6,1110]],[[30.3,1.55],[31.0,1.42],[32.6,1.35]]),()=>{
 const lt2=()=>heldAt(0,120,()=>letter(0));
 gw(T.official,1120,1610,ACT(g,[[30.3,.25,{armR:{...A(150,-690,'grip',-.2),under:lt2},armL:A(-60,-560,'flat'),look:[.2,.55],up:-.25,brow:1.4,smirk:.8,smile:.3}],[30.88,.3,{armR:{...A(280,-680,'grip'),under:g<31.15?lt2:null},armL:A(-116,-446,'relax'),look:[.7,0],up:0,turn:.5,brow:1,smile:.8,smirk:.6}],[31.4,.3,{armR:A(116,-446,'relax'),look:[.6,0],smile:.9}]],{turn:.2,smile:.2,brow:.6,armL:A(-116,-446,'relax'),armR:{...A(150,-690,'grip',-.2),under:lt2}}),g,3);
 const r1=t=>hk(t,[[30.3,1620],[31.5,1500],[32.7,2100]]),r2=t=>hk(t,[[30.3,1790],[31.6,1700],[32.7,2280]]),m1=Math.min(1,Math.abs(r1(g+.05)-r1(g-.05))/8),m2=Math.min(1,Math.abs(r2(g+.05)-r2(g-.05))/8);
 gw(T.rep1,r1(g),1640,walkP(g,r1,ACT(g,[[30.8,.25,{armL:{...A(-250,-690,'grip'),under:g>31.15?lt2:undefined},look:[-.6,0],...CHEER}],[31.5,.3,{turn:.45,look:[.5,-.1],armL:{...A(-170,-620,'grip'),under:lt2},smile:1,mouth:.5}]],{turn:-.45,look:[-.5,0],brow:1,smile:.5,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),U(1640),4,m1,g>31.5?1:-1,150),g,4);
 gw(T.rep2,r2(g),1690,walkP(g,r2,{turn:g>31.55?.45:-.4,look:g>31.55?[.5,0]:[-.5,-.1],brow:1.2,smile:.9,mouth:.4,armL:A(-116,-446,'relax'),armR:A(70,-900,'point',-.3)},U(1690),7,m2,g>31.55?1:-1,150),g,7);
 },{m:ROOM,pol:0,sparks:0,light:{rays:.45}})}
// ================= 10. the newspapers laugh for weeks
function J_(g){const tk=g<33.9?0:(g-33.9)*60;return scene('news',g,cam(g,[[32.5,1560],[33.9,1500],[34.6,1330],[35.4,1310]],[[32.5,1130],[33.9,1130],[34.6,1040],[35.4,1000]],[[32.5,1.3],[33.9,1.34],[34.6,1.7],[35.4,1.8]]),()=>{
 for(const[X,Y,nm,k]of[[1090,1800,'bundleA',1.2],[2250,1830,'bundleB',1.2],[760,1720,'bundleC',1.1]])put(X,Y,0,U(Y)*k,()=>{const im=front(nm);L.ctx.drawImage(im,-120,-im.height/1.6+20,im.width/1.6,im.height/1.6)});
 clockSpin(1300,700,1.15,tk);
 const pp=(sd)=>({...A(-138,-590,'pinch',.55),under:inBody(()=>{L.ctx.translate(0,-560);L.ctx.rotate(.02*Math.sin(g*16+sd));frontPage()})});
 gw(T.rep3,980,1620,{turn:.3,look:[.2,-.1],...LAUGH(g,0),armL:pp(0),armR:A(138,-590,'pinch',-.55)},g,11);
 gw(T.rep1,1320,1700,{turn:-.2,look:[-.3,.1],...LAUGH(g,1.3),lean:.1+.04*Math.sin(g*16+1.3),armL:A(-40,-520,'flat'),armR:A(60,-500,'flat')},g,12);
 gw(T.rep4,1660,1640,{turn:-.35,look:[-.4,-.2],...LAUGH(g,2.6),armL:pp(2.6),armR:A(138,-590,'pinch',-.55)},g,13);
 gw(T.rep2,1960,1610,{turn:-.3,look:[-.5,0],...LAUGH(g,3.7),armR:A(200,-560,'flat'),armL:A(-116,-446,'relax')},g,14);
 },{m:ROOM,pol:0,sparks:0,light:{rays:.45}})}
// ================= 11. new plan: invade Britain, with toy ships on a map
function K_(g){const hit=36.94,j=g>hit?Math.max(0,1-(g-hit)*3)*Math.abs(Math.sin((g-hit)*18)):0;let cm=cam(g,[[35.3,1300],[37.9,1300]],[[35.3,1100],[36.9,1130],[37.9,1120]],[[35.3,1.35],[36.9,1.5],[37.9,1.42]]);cm=camS(cm,shake(g,hit,12));
 return scene('ny',g,cm,()=>{
 const stick=(a)=>()=>{const c=L.ctx,m=c.getTransform(),a0=Math.atan2(m.b,m.a);c.rotate(-a0+a);line('M-20 0 L520 0','#3a2014',12);line('M-20 0 L520 0','#a8683c',7);blob(524,0,8,8,'#e8c060')};
 const tp=ss(35.6,36.75,g);
 gw(T.princeC,1170,1620,ACT(g,[[35.5,.3,{lean:.08,look:[.6,.5],up:-.2,armR:{...A(220,-620,'grip'),under:stick(.5)},armL:A(-40,-560,'flat'),smile:.6,brow:1.1,anger:.3}],[36.7,.2,{armR:{...A(200,-880,'grip',-.2),under:stick(-.2)},look:[.6,.1],mouth:.4,brow:-.2,anger:.8,smile:.5}],[hit-.08,.1,{armR:{...A(240,-560,'grip',.1),under:stick(.62)},lean:.12,mouth:.7,anger:.9,smile:.6}],[37.3,.35,{lean:0,armR:A(116,-446,'relax'),chest:1,look:[-.1,-.05],turn:.05,smile:1,smirk:1,brow:1.2,anger:0}]],{turn:.35,smile:.6,brow:.6,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,1);
 put(1370,1770,0,U(1770),()=>mapTable(g,tp,j));
 },{m:ROOM,pol:0,sparks:0,light:{rays:.4}})}
// ================= 12. his wife's rich family is asked to pay for the army; they say no
function L_(g){const no=40.88;return scene('mansion',g,cam(g,[[37.9,1560],[39.3,1560],[40.4,1180],[41.2,1200],[42,1250]],[[37.9,1120],[40.4,1100],[42,1100]],[[37.9,1.5],[39.3,1.5],[40.4,1.32],[41.2,1.36],[42,1.3]]),()=>{hearth(g,1300,1318,1);
 easel(1870,1700,U(1700)*.95,planBoard);
 gw(T.princeC,1640,1630,ACT(g,[[38.0,.3,{turn:.3,armR:A(260,-700,'point',-.2),look:[.6,-.1],smile:1,brow:1.1,chest:1}],[39.2,.35,{turn:-.45,armR:A(116,-446,'relax'),armL:A(-240,-680,'open',.2),look:[-.6,0],smile:.9,brow:1}],[no+.05,.2,{...SHOCK,turn:-.4,look:[-.6,0],armL:A(-116,-446,'relax'),lean:-.04}]],{turn:.25,smile:.6,brow:.6,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,1);
 const shk=g>no&&g<no+.9?Math.sin((g-no)*22)*.12:0;
 gw(T.father,1080,1650,ACT(g,[[39.6,.3,{look:[.6,-.05],brow:.2,smile:0}],[no-.1,.25,{armL:A(70,-640,'grip'),armR:A(-70,-660,'grip'),look:[.6,0],brow:-.6,anger:.6,smile:-.6,mouth:.35,headRot:shk}]],{turn:.9,look:[.7,0],smile:.2,brow:.4,chest:1,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,2);
 const fo=1-ss(no,no+.25,g);
 gw(T.mother,830,1610,ACT(g,[[no+.05,.35,{turn:-.5,look:[-.6,-.3],up:.2,smile:-.5,brow:-.2,armR:{...A(40,-860,'grip'),under:()=>fan(fo)}}]],{turn:.9,look:[.7,0],smile:.3,brow:.8,armL:A(-116,-446,'relax'),armR:{...A(150,-860,'grip'),under:()=>{L.ctx.rotate(Math.sin(g*8)*.15);fan(1)}}}),g,3);
 gw(T.wife,1360,1640,ACT(g,[[39.0,.3,{look:[.5,-.1],smile:.5,brow:.9}],[no+.25,.3,{armL:A(-10,-930,'flat',.5),look:[.2,.6],up:-.3,smile:-.2,brow:1.3,open:.3}]],{turn:-.35,look:[-.5,0],smile:.6,brow:.6,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),g,4);
 },{m:ROOM,pol:0,sparks:0,light:{rays:.45}})}
// ================= 13. Brazil gets the island, Britain gets nothing
function M2_(g){return scene('rockB',g,cam(g,[[41.9,1330],[43.2,1330],[44.9,1240]],[[41.9,1020],[43.2,1050],[44.9,1090]],[[41.9,1.5],[43.2,1.42],[44.9,1.3]]),()=>{gulls(g,4,300,240,2000,420,17);spray(g,240,1860,1.6,3);
 const s=U(PR[1]),rU=1-ss(41.95,42.3,g),rB=ss(42.45,43.0,g);if(g<42.35)flagPole(FXR,PR[1],s*.95,g,'uk',{h:1500,rise:rU,amp:30});else flagPole(FXR,PR[1],s*.95,g,'br',{h:1500,rise:rB,amp:30});
 const dk=U(1730);put(880,1730,0,dk,()=>drum(0));cable([880-20*dk,1730-270*dk],[640,1790],60);cable([640,1790],[420,1784],10);cable([420,1784],[250,1950],10);
 const hz=Math.sin(g*14),ox=(FXR-1480)/U(1700);
 gw(T.sailA,1480,1700,ACT(g,[[43.05,.3,{armR:A(72,-985,'flat',.9),armL:A(-116,-446,'relax'),look:[-.1,-.05],chest:1,smile:.9}]],{turn:-.45,look:[-.4,-.4],up:.2,smile:.5,brow:.7,armL:A(ox-10,-760+70*hz,'grip'),armR:A(ox+12,-640-70*hz,'grip')}),g,8);
 gw(T.sailB,1740,1730,{turn:-.3,look:[-.4,-.3],smile:.8,brow:.8,chest:1,armL:A(-116,-446,'relax'),armR:g>42.5?A(72,-985,'flat',.9):A(116,-446,'relax')},g,9);
 // the marines walk off; one turns back and shows his empty hands
 const m1=t=>hk(t,[[41.9,960],[42.3,960],[44.9,480]]),m2=t=>hk(t,[[41.9,1230],[42.7,1200],[43.8,980],[44.3,980],[44.9,850]]),v1=Math.min(1,Math.abs(m1(g+.05)-m1(g-.05))/8),v2=Math.min(1,Math.abs(m2(g+.05)-m2(g-.05))/8);
 gw(T.marA,m1(g),1760,walkP(g,m1,{turn:-.45,look:[-.5,.1],smile:-.4,brow:-.2,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')},U(1760),5,v1,-1,150),g,5);
 gw(T.marB,m2(g),1790,walkP(g,m2,ACT(g,[[43.85,.25,{turn:.2,look:[.2,-.05],armL:A(-240,-580,'open',.3),armR:A(240,-580,'open',-.3),brow:1.3,smile:-.3,mouth:.3,chest:.3}],[44.35,.2,{turn:-.45,look:[-.5,0],armL:A(-116,-446,'relax'),armR:A(116,-446,'relax'),smile:-.3,brow:.4}]],{turn:-.45,look:[-.5,0],smile:-.2,brow:.3,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}),U(1790),6,v2,-1,150),g,6);
 },{m:SEA,out:1,light:{rays:.35}})}
// ================= 14. he keeps the one thing nobody wanted: his homemade crown
function N_(g){return scene('ny',g,cam(g,[[44.9,1380],[48.9,1440]],[[44.9,1100],[48.9,1010]],[[44.9,1.3],[47.4,1.55],[48.9,1.95]]),()=>{
 const on=g>48.15,lf=ss(47.68,47.92,g),pl=ss(47.95,48.15,g),cy=lerp(-620,-1060,lf)+pl*40;
 const tw0=.18*Math.sin((g-45)*2.6)*(1-lf),hold=!on?{armL:A(-70,cy+30+tw0*120,'grip',.3),armR:A(70,cy+30-tw0*120,'grip',-.3)}:{};
 gw(on?T.princeC:T.princeSash,1450,1600,{...ACT(g,[[45.2,.4,{look:[0,.6],up:-.3,smile:.5,brow:.9,lean:.03}],[46.4,.35,{look:[.1,-.05],up:0,turn:.15,smile:.7,smirk:1,brow:1.3,lean:0}],[47.5,.3,{look:[0,-.5],up:.25,smile:.9,brow:1}],[48.15,.3,{look:[.05,-.05],up:0,smile:1,smirk:.5,brow:1,chest:1,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax')}]],{turn:.1,look:[0,.3],smile:.4,brow:.7}),...hold},g,1,{amt:.5});
 if(!on){const tw=.18*Math.sin((g-45)*2.6)*(1-lf);crownObj(1450,1600+(cy-30)*U(1600),U(1600)*.95,tw);const gl=ss(46.2,46.6,g)*(1-ss(46.6,47,g));if(gl>0){const c=L.ctx;c.save();c.globalCompositeOperation='screen';blob(1450+lerp(-60,60,ss(46.2,47,g))*U(1600),1600+(cy-110)*U(1600),40*U(1600)*gl,40*U(1600)*gl,'rgba(255,250,220,.95)');c.restore()}}
 {const c=L.ctx;c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='soft-light';const gg=c.createLinearGradient(0,0,W,H);gg.addColorStop(0,'rgba(255,140,60,.85)');gg.addColorStop(1,'rgba(120,40,90,.7)');c.fillStyle=gg;c.fillRect(0,0,W,H);c.globalCompositeOperation='screen';const rg=c.createRadialGradient(W*.55,H*.18,0,W*.55,H*.18,H*.6);rg.addColorStop(0,'rgba(255,170,90,.45)');rg.addColorStop(1,'rgba(255,120,60,0)');c.fillStyle=rg;c.fillRect(0,0,W,H);c.restore()}
 },{m:EVE,pol:0,sparks:0,light:{rays:.55}})}

// ================= outro: the host reaches out, taps the lens, picks the camera up and talks to us selfie-style; screen buttons pop up as he names them
let OUTENV=null;const VO=1.0,OUTD=VO+8.83+.55;const OT=(g)=>OUTENV&&g>VO?M.talk(OUTENV,g-VO):0;
const HW=[[0.152,0.32,"You're"],[0.4,0.64,'still'],[0.72,1.2,'here?'],[1.52,2.04,'Okay,'],[2.16,2.4,'prove'],[2.48,2.8,'it.'],[2.96,3.2,'Drop'],[3.28,3.36,'a'],[3.44,3.68,'crown'],[3.88,4.08,'emoji'],[4.12,4.16,'in'],[4.2,4.24,'the'],[4.32,5.07,'comments.'],[5.09,5.12,'And'],[5.2,5.28,'if'],[5.32,5.36,'you'],[5.52,5.68,'liked'],[5.84,6.04,'it,'],[6.08,6.24,'like'],[6.32,6.4,'and'],[6.84,7.32,'subscribe.'],[7.56,7.6,'It'],[7.68,7.92,'really'],[8,8.24,'helps'],[8.28,8.32,'me'],[8.4,8.88,'out!']].map(w=>[w[0]+VO,w[1]+VO,w[2]]);
const KN=[.2,.42],GRAB=[.58,.9];let HS=null;
const bp=(m,x,y)=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f];
function O_(g){const sel=ss(GRAB[0]+.12,GRAB[1],g);
 const cm=cam(g,[[0,1462],[.6,1462],[.9,1452],[OUTD,1448]],[[0,905],[.6,905],[.9,930],[OUTD,925]],[[0,3.3],[.6,3.3],[.9,2.75],[OUTD,2.85]]);
 let sh=[0,0];for(const k of KN)if(g>k&&g<k+.16){const a=(1-(g-k)/.16);sh=[Math.sin((g-k)*90)*9*a,Math.cos((g-k)*80)*6*a]}
 const c=scene('rockB',g,camS(cm,sh),()=>{gulls(g,4,300,240,2000,420,21);
  const tk=OT(g);
  gw(T.host,1460,1690,ACT(g,[
   [0,.1,{lean:.03,smile:.8,brow:1.5,look:[0,0],open:1.05,armR:A(140,-440,'relax'),armL:A(-116,-446,'relax')}],
   [.9,.3,{armR:A(140,-440,'relax'),smile:.6,brow:1.5,open:1.1,look:[0,0]}],
   [VO+1.5,.3,{brow:1.6,smirk:.8,smile:.7,armL:A(-200,-640,'open',.3)}],
   [VO+3.3,.3,{armL:A(-150,-560,'point',.5),look:[-.1,.55],brow:1.2,smile:.9}],
   [VO+5.4,.3,{armL:A(-170,-540,'point',.6),look:[-.2,.4],smile:1,brow:1.2}],[VO+6.5,.3,{armL:A(-116,-460,'relax'),look:[0,0],smile:1,brow:1.2}],
   [VO+7.4,.35,{armL:A(-40,-640,'flat',.2),smile:1,brow:1.0,look:[0,0]}],
   [VO+8.7,.3,{wink:1,smile:1,smirk:.7}]],
   {turn:-.04,look:[0,0],smile:.6,brow:1,armL:A(-116,-446,'relax'),armR:A(116,-446,'relax'),mouth:.12+tk*.85,open:.95}),g,31);
  HS=BODYM?bp(BODYM,95,-785):[800,1335];if(process.env.DOTS){const X=L.ctx;X.save();X.setTransform(1,0,0,1,0,0);for(const[bx,by,cc]of[[70,-770,'red'],[100,-800,'blue'],[60,-830,'lime'],[0,-800,'cyan'],[130,-780,'magenta']]){const q=bp(BODYM,bx,by);X.fillStyle=cc;X.beginPath();X.arc(q[0],q[1],12,0,7);X.fill()}X.restore()}
  },{m:SEA,out:1,light:{rays:.35}});
 return {c,sel};}
// a sleeve-and-hand painted close to the lens: wide where it is near us, narrow at his shoulder
function armTo(x,S,E,w0,w1,hand){const dx=E[0]-S[0],dy=E[1]-S[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
 const gr=x.createLinearGradient(S[0]+nx*w0,S[1]+ny*w0,S[0]-nx*w0,S[1]-ny*w0);gr.addColorStop(0,'#8a5a14');gr.addColorStop(.45,'#e6ac40');gr.addColorStop(.7,'#f4c45c');gr.addColorStop(1,'#a06c1c');
 x.fillStyle=gr;x.beginPath();x.moveTo(S[0]+nx*w0/2,S[1]+ny*w0/2);x.lineTo(E[0]+nx*w1/2,E[1]+ny*w1/2);x.lineTo(E[0]-nx*w1/2,E[1]-ny*w1/2);x.lineTo(S[0]-nx*w0/2,S[1]-ny*w0/2);x.closePath();x.fill();
 x.strokeStyle='rgba(120,70,20,.35)';x.lineWidth=4;for(const u of[.35,.62]){const px=S[0]+dx*u,py=S[1]+dy*u,w=lerp(w0,w1,u)*.42;x.beginPath();x.moveTo(px+nx*w,py+ny*w);x.quadraticCurveTo(px+dx/l*20,py+dy/l*20,px-nx*w*.6,py-ny*w*.6);x.stroke()}
 x.strokeStyle='rgba(70,40,10,.55)';x.lineWidth=3;x.beginPath();x.moveTo(S[0]+nx*w0/2,S[1]+ny*w0/2);x.lineTo(E[0]+nx*w1/2,E[1]+ny*w1/2);x.moveTo(S[0]-nx*w0/2,S[1]-ny*w0/2);x.lineTo(E[0]-nx*w1/2,E[1]-ny*w1/2);x.stroke();
 if(hand){const[hx,hy]=E,ang=Math.atan2(dy,dx);x.save();x.translate(hx,hy);x.rotate(ang);const sk=x.createLinearGradient(0,-w1,0,w1);sk.addColorStop(0,'#8a5434');sk.addColorStop(.45,'#dca070');sk.addColorStop(.65,'#eab488');sk.addColorStop(1,'#9a5e38');
  x.fillStyle='#f4ece0';x.beginPath();x.ellipse(0,0,w1*.16,w1*.52,0,0,7);x.fill();
  x.fillStyle=sk;x.beginPath();x.ellipse(w1*.42,0,w1*.5,w1*.46,0,0,7);x.fill();
  if(hand.finger){const fl=hand.finger,fw=w1*.3;x.beginPath();x.moveTo(w1*.6,-fw/2-w1*.12);x.lineTo(w1*.6+fl,-fw*.42-w1*.12);x.arc(w1*.6+fl,-w1*.12,fw*.42,-Math.PI/2,Math.PI/2);x.lineTo(w1*.6,fw/2-w1*.12);x.closePath();x.fill();
   x.fillStyle='rgba(255,214,200,.8)';x.beginPath();x.ellipse(w1*.6+fl-fw*.18,-w1*.12-fw*.08,fw*.3,fw*.22,0,0,7);x.fill()}
  x.strokeStyle='rgba(110,60,35,.5)';x.lineWidth=3;for(let k=0;k<3;k++){x.beginPath();x.arc(w1*.78,-w1*.28+k*w1*.2,w1*.12,-1.2,1.2);x.stroke()}
  x.restore()}}
const rr=(x,X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()};
const crownIco=(x,X,Y,s)=>{x.save();x.translate(X,Y);x.scale(s,s);const gr=x.createLinearGradient(0,-20,0,20);gr.addColorStop(0,'#ffe27a');gr.addColorStop(1,'#d08a10');x.fillStyle=gr;x.beginPath();x.moveTo(-20,14);x.lineTo(-22,-12);x.lineTo(-10,0);x.lineTo(0,-18);x.lineTo(10,0);x.lineTo(22,-12);x.lineTo(20,14);x.closePath();x.fill();for(const[a,b,c]of[[-11,8,'#e0404a'],[0,8,'#3a7ae0'],[11,8,'#3ab060']]){x.fillStyle=c;x.beginPath();x.arc(a,b,3.5,0,7);x.fill()}x.restore()};
const thumb=(x,X,Y,s,fill)=>{x.save();x.translate(X-50*s,Y-50*s);x.scale(s,s);x.lineJoin='round';x.beginPath();x.rect(12,44,18,44);x.moveTo(36,44);x.lineTo(54,12);x.quadraticCurveTo(64,4,68,16);x.lineTo(63,38);x.lineTo(86,38);x.quadraticCurveTo(96,40,93,52);x.lineTo(87,82);x.quadraticCurveTo(85,88,77,88);x.lineTo(36,88);x.closePath();if(fill){x.fillStyle=fill;x.fill()}x.strokeStyle='#ffffff';x.lineWidth=7;x.stroke();x.restore()};
const pop=(g,a,b)=>{if(g<a||g>b+.3)return 0;const u=cl((g-a)/.28),o=1-cl((g-b)/.3);return (u<1?1+Math.sin(u*Math.PI)*.18*(1-u)+0:1)*Math.min(1,u*1.6)*o};
const ripple=(x,X,Y,g,t)=>{if(g<t||g>t+.4)return;const u=(g-t)/.4;x.strokeStyle=`rgba(255,255,255,${.8*(1-u)})`;x.lineWidth=6;x.beginPath();x.arc(X,Y,30+u*90,0,7);x.stroke();x.fillStyle=`rgba(255,255,255,${.35*(1-u)})`;x.beginPath();x.arc(X,Y,30+u*40,0,7);x.fill()};
const tapHand=(x,X,Y,press)=>{x.save();x.translate(X,Y);x.scale(1-press*.08,1-press*.08);x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(8,14,34,44,0,0,7);x.fill();x.fillStyle='#f0f0f4';x.strokeStyle='#1a1a22';x.lineWidth=4;x.beginPath();x.moveTo(-10,-46);x.quadraticCurveTo(0,-58,10,-46);x.lineTo(10,-6);x.lineTo(34,0);x.quadraticCurveTo(44,6,40,30);x.lineTo(30,56);x.lineTo(-18,56);x.lineTo(-34,14);x.quadraticCurveTo(-36,0,-22,4);x.lineTo(-10,14);x.closePath();x.fill();x.stroke();x.restore()};
function ui(x,g){const t=g-VO;x.save();x.setTransform(1,0,0,1,0,0);
 // comments: a box slides up, a comment with a crown is typed and sent, and lands at the top of the list
 {const a=2.85,b=5.75;if(t>a-.05&&t<b+.35){const u=ss(a,a+.35,t)*(1-ss(b,b+.35,t)),Y=1430+(1-u)*520;x.globalAlpha=Math.min(1,u*1.5);
  rr(x,50,Y,980,360,38);x.fillStyle='rgba(18,18,24,.9)';x.fill();x.fillStyle='#ffffff';x.font='bold 36px Cap';x.fillText('Comments',90,Y+58);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(90,Y+80,900,2);
  const sent=ss(4.55,4.8,t);
  // an earlier comment that slides down when ours arrives
  const oy=Y+112+sent*92;x.fillStyle='#6a7ad8';x.beginPath();x.arc(120,oy+26,26,0,7);x.fill();x.fillStyle='rgba(255,255,255,.55)';x.font='26px Cap';x.fillText('@islandfan',160,oy+16);x.fillStyle='#ffffff';x.font='30px Cap';x.fillText('A prince with no people, amazing',160,oy+54);
  if(sent>0){x.globalAlpha*=sent;const ny=Y+112-(1-sent)*20;x.fillStyle='#e0a23c';x.beginPath();x.arc(120,ny+26,26,0,7);x.fill();x.fillStyle='rgba(255,255,255,.55)';x.font='26px Cap';x.fillText('@you',160,ny+16);crownIco(x,180,ny+46,.9);x.fillStyle='#ffffff';x.font='30px Cap';x.fillText('Still here!',212,ny+54);x.globalAlpha=Math.min(1,u*1.5)}
  // the box at the bottom where it is typed
  const iy=Y+270;rr(x,80,iy,780,66,33);x.fillStyle='rgba(255,255,255,.1)';x.fill();const typ=ss(3.25,4.35,t),txt='Still here!',nc=Math.floor(typ*(txt.length+1));
  if(t<4.55){let cx=110;if(typ>0){crownIco(x,cx+20,iy+34,.8);cx+=50}x.fillStyle='#ffffff';x.font='30px Cap';const s2=nc>1?txt.slice(0,nc-1):'';x.fillText(s2,cx,iy+44);if(Math.floor(t*3)%2==0){const w=x.measureText(s2).width;x.fillRect(cx+w+3,iy+16,3,36)}}
  else{x.fillStyle='rgba(255,255,255,.35)';x.font='30px Cap';x.fillText('Add a comment...',110,iy+44)}
  const pr=Math.max(0,1-Math.abs(t-4.5)/.1);x.fillStyle=t>4.35&&t<4.7?'#3ea6ff':'rgba(255,255,255,.25)';x.beginPath();x.arc(930,iy+33,33*(1-pr*.15),0,7);x.fill();x.fillStyle='#ffffff';x.beginPath();x.moveTo(916,iy+18);x.lineTo(950,iy+33);x.lineTo(916,iy+48);x.lineTo(922,iy+33);x.closePath();x.fill();
  if(t>4.2&&t<4.75)tapHand(x,958,iy+70,pr);ripple(x,930,iy+33,t,4.5);x.globalAlpha=1}}
 // like and subscribe buttons
 {const L1=pop(t,5.85,8.55),S1=pop(t,6.45,8.55);
  if(L1>0){x.save();x.translate(250,1640);x.scale(L1,L1);const on=t>6.15,b=on?1+.25*Math.max(0,1-(t-6.15)/.25):1;rr(x,-110,-80,220,160,80);x.fillStyle='rgba(18,18,24,.88)';x.fill();x.scale(b,b);thumb(x,0,-2,1.05,on?'#3ea6ff':null);x.restore();
   if(t>6.15&&t<6.6)for(let k=0;k<8;k++){const a=k/8*6.28,r=60+(t-6.15)*300;x.fillStyle=`rgba(62,166,255,${1-(t-6.15)/.45})`;x.beginPath();x.arc(250+Math.cos(a)*r,1640+Math.sin(a)*r,9,0,7);x.fill()}
   ripple(x,250,1640,t,6.12);if(t>5.9&&t<6.3)tapHand(x,285,1690,Math.max(0,1-Math.abs(t-6.12)/.08))}
  if(S1>0){const on=t>7.02;x.save();x.translate(690,1640);x.scale(S1,S1);rr(x,-260,-72,520,144,72);x.fillStyle=on?'#3a3a42':'#e8322e';x.fill();x.fillStyle='#ffffff';x.font='bold 50px Cap';x.textAlign='center';x.fillText(on?'SUBSCRIBED':'SUBSCRIBE',on?24:0,18);
   if(on){x.save();x.translate(-178,-2);x.fillStyle='#ffffff';x.beginPath();x.moveTo(-18,14);x.quadraticCurveTo(-18,-20,0,-22);x.quadraticCurveTo(18,-20,18,14);x.lineTo(24,20);x.lineTo(-24,20);x.closePath();x.fill();x.beginPath();x.arc(0,26,6,0,7);x.fill();x.restore()}x.restore();
   ripple(x,760,1640,t,7.0);if(t>6.6&&t<7.35)tapHand(x,lerp(880,790,ss(6.6,6.95,t)),lerp(1780,1690,ss(6.6,6.95,t)),Math.max(0,1-Math.abs(t-7)/.08))}}
 x.restore()}
// the arm that holds the camera: it leaves his shoulder and grows as it comes toward the lens, out past the bottom corner
function selfieArm(x,sx,sy){const P=[[sx-60,sy+20],[sx+70,sy-30]];x.save();
 const gr=x.createLinearGradient(760,2000,1300,1500);gr.addColorStop(0,'#7e520e');gr.addColorStop(.3,'#d99a30');gr.addColorStop(.55,'#f6c65e');gr.addColorStop(.8,'#e2a83c');gr.addColorStop(1,'#8e5e14');
 x.fillStyle=gr;x.beginPath();x.moveTo(P[0][0],P[0][1]);x.bezierCurveTo(sx-30,sy+260,820,1800,760,2020);x.lineTo(1300,2020);x.lineTo(1300,1560);x.bezierCurveTo(1150,1500,sx+160,sy+120,P[1][0],P[1][1]);x.quadraticCurveTo(sx,sy-50,P[0][0],P[0][1]);x.closePath();x.fill();
 x.strokeStyle='rgba(80,48,10,.5)';x.lineWidth=4;x.stroke();
 x.strokeStyle='rgba(110,66,16,.35)';x.lineWidth=6;for(const[a,b,c,d]of[[sx+10,sy+200,sx+120,sy+150],[900,1700,1100,1620],[860,1860,1120,1760]]){x.beginPath();x.moveTo(a,b);x.quadraticCurveTo((a+c)/2+10,(b+d)/2+30,c,d);x.stroke()}
 x.fillStyle='rgba(255,236,170,.28)';x.beginPath();x.ellipse(1060,1640,70,260,-.55,0,7);x.fill();x.restore()}
function frameOutro(g){L.W=W;L.H=H;const {c,sel}=O_(g);const x0=c.getContext('2d');
 // the tap: his arm bends toward the lens (upper arm down to an elbow near the bottom edge, forearm back up), his finger knocks on the glass twice; then his hand drops to take the camera
 if(g<GRAB[0]+.22&&HS){const inn=ss(-.02,.14,g),gr=ss(GRAB[0],GRAB[0]+.2,g);let push=0;for(const k of KN)push=Math.max(push,Math.max(0,1-Math.abs(g-k)/.07));
  const off=[(1-inn)*320+gr*260,(1-inn)*560+gr*620],S=HS,E=[1010+off[0]*.4,1890+off[1]*.3],Wr=[830+off[0],1570+off[1]],T=[610+off[0]+push*8,1250+off[1]+push*10];
  x0.save();x0.setTransform(1,0,0,1,0,0);x0.filter='blur(1px)';armTo(x0,S,E,150,230,null);armTo(x0,E,Wr,250,235,null);
  const dx=T[0]-Wr[0],dy=T[1]-Wr[1],ang=Math.atan2(dy,dx),ln=Math.hypot(dx,dy);x0.translate(Wr[0],Wr[1]);x0.rotate(ang);const sc=1+push*.04;x0.scale(sc,sc);
  const sk=x0.createLinearGradient(0,-130,0,130);sk.addColorStop(0,'#9a6038');sk.addColorStop(.4,'#d89c6c');sk.addColorStop(.62,'#ebb88c');sk.addColorStop(1,'#93583a');
  // cuff, back of the hand with its knuckles, the pointing finger with its nail
  x0.fillStyle='#f4ece0';rr(x0,-40,-122,52,244,22);x0.fill();x0.fillStyle=sk;x0.beginPath();x0.moveTo(0,-110);x0.bezierCurveTo(90,-128,170,-110,190,-60);x0.bezierCurveTo(205,-10,200,60,175,95);x0.bezierCurveTo(140,125,40,120,0,105);x0.closePath();x0.fill();
  x0.strokeStyle='rgba(110,60,35,.45)';x0.lineWidth=4;for(let k=0;k<3;k++){x0.beginPath();x0.arc(186,-4+k*34,16,-1.3,1.3);x0.stroke()}
  const fl=(ln-150)*(1-gr),fw=92;if(fl>10){x0.fillStyle=sk;x0.beginPath();x0.moveTo(150,-98);x0.lineTo(150+fl,-98);x0.arc(150+fl,-98+fw/2,fw/2,-Math.PI/2,Math.PI/2);x0.lineTo(150,-98+fw);x0.closePath();x0.fill();
   x0.fillStyle='rgba(255,218,204,.85)';x0.beginPath();x0.ellipse(150+fl-6,-98+fw*.34,fw*.34,fw*.24,0,0,7);x0.fill();x0.strokeStyle='rgba(150,90,70,.5)';x0.lineWidth=3;x0.stroke();
   x0.strokeStyle='rgba(110,60,35,.45)';x0.lineWidth=4;for(const u of[.35,.62]){x0.beginPath();x0.moveTo(150+fl*u,-96);x0.quadraticCurveTo(160+fl*u,-98+fw/2,150+fl*u,-100+fw);x0.stroke()}}
  x0.setTransform(1,0,0,1,0,0);x0.filter='none';for(const k of KN)if(g>k&&g<k+.4){const u=(g-k)/.4;x0.strokeStyle=`rgba(255,255,255,${.6*(1-u)})`;x0.lineWidth=6*(1-u)+1;x0.beginPath();x0.arc(T[0],T[1],40+u*180,0,7);x0.stroke()}x0.restore()}
 let out=c;
 // once he holds it: the camera sits below his face, tilted, moving with his hand; the whip of the pick-up blurs past
 if(g>GRAB[0]+.1){const tk=OT(g),r=sel*(-.11+.03*Math.sin(g*1.6)+.015*Math.sin(g*3.3+1))+(1-sel)*-.35*ss(GRAB[0]+.1,GRAB[0]+.2,g),dx=sel*(16*Math.sin(g*1.2)+7*Math.sin(g*2.7)),dy=sel*(12*Math.sin(g*1.8+2)+tk*6)+(1-sel)*300*ss(GRAB[0]+.1,GRAB[0]+.2,g),k=1+.2*sel+.03*sel*Math.sin(g*.9)+.7*(1-sel)*ss(GRAB[0]+.1,GRAB[0]+.2,g);
  const o=createCanvas(W,H),x=o.getContext('2d');x.translate(W/2+dx,H/2+dy);x.rotate(r);x.scale(k,k);x.drawImage(c,-W/2,-H/2);const wb=Math.max(0,1-Math.abs(g-(GRAB[0]+.2))/.14);if(wb>0){x.globalAlpha=.4*wb;for(const d of[-60,60])x.drawImage(c,-W/2,-H/2+d*wb)}
  // his arm, from his shoulder down to the corner where his hand holds the camera
  if(sel>0&&HS){x.setTransform(1,0,0,1,0,0);x.translate(W/2+dx,H/2+dy);x.rotate(r);x.scale(k,k);const S=[HS[0]-W/2,HS[1]-H/2];x.setTransform(1,0,0,1,0,0);const m=x.getTransform();
   const cs=Math.cos(r),sn=Math.sin(r),sx=W/2+dx+k*(S[0]*cs-S[1]*sn),sy=H/2+dy+k*(S[0]*sn+S[1]*cs);x.globalAlpha=sel;x.filter='blur(1px)';selfieArm(x,sx,sy);x.filter='none';x.globalAlpha=1}
  out=o}
 post(out,g,HW);ui(out.getContext('2d'),g);return out}
function post(c,g,cp){ grade(c,.4,'#ead6c4');bloom(c);{const t=createCanvas(W,H),y=t.getContext('2d');y.filter='contrast(1.12) saturate(1.1) brightness(.97)';y.drawImage(c,0,0);const x=c.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(t,0,0);x.globalCompositeOperation='multiply';const q=x.createRadialGradient(W/2,H*.48,H*.3,W/2,H*.5,H*.78);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(150,120,140,1)');x.fillStyle=q;x.fillRect(0,0,W,H);x.restore()}L.ctx=c.getContext('2d');if(!process.env.NOSUB)subtitle(cp,g,W,1354,{font:'Cap',size:76,color:'#ffffff'});}
// ================= sequence
const SC=[[0,A_],[3.45,B_,'melt'],[5.45,C_,'melt'],[8.7,D_,'whip'],[10.55,E_,'melt'],[20.85,F_,'melt'],[23.95,G_,'melt'],[27.95,H_,'melt'],[30.35,I_,'whip'],[32.55,J_,'melt'],[35.35,K_,'melt'],[37.9,L_,'melt'],[41.95,M2_,'melt'],[44.95,N_,'melt']];const X={melt:.4,whip:.3};
function frame(g){L.W=W;L.H=H;const sc=f=>{L.W=W;L.H=H;return f(g)};let i=0;while(i+1<SC.length&&g>=SC[i+1][0])i++;let c;const nx=SC[i+1],d=nx&&X[nx[2]],p=SC[i][2]&&X[SC[i][2]];if(nx&&d&&g>nx[0]-d/2)c=(nx[2]=='whip'?whip:melt)(sc(SC[i][1]),sc(nx[1]),(g-nx[0]+d/2)/d);else if(p&&g<SC[i][0]+p/2)c=(SC[i][2]=='whip'?whip:melt)(sc(SC[i-1][1]),sc(SC[i][1]),(g-SC[i][0]+p/2)/p);else c=sc(SC[i][1]);
 post(c,g,caps);return c}
// tighter pacing: the pauses between sentences are cut to a short beat; new time -> old time
const WK=require('./warp.json').knots;const warp=t=>{for(let i=1;i<WK.length;i++){const[a0,b0]=WK[i-1],[a1,b1]=WK[i];if(t<=b1||i==WK.length-1)return b1>b0?a0+(a1-a0)*cl((t-b0)/(b1-b0)):a1}return t};
const DUR2=WK[WK.length-1][1];
OUTENV=require('./env_host.json');
const frameAll=t=>{if(t<DUR2-.2)return frame(warp(t));const o=frameOutro(Math.max(0,t-DUR2));if(t>=DUR2+.2)return o;return melt(frame(warp(Math.min(t,DUR2))),o,(t-DUR2+.2)/.4)};
module.exports={frameOutro,frame:frameAll,frameOld:frame,warp,DUR:DUR2+OUTD,DUR2,OUTD,W,H,SC,who,T};
