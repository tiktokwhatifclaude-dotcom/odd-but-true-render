// THE CHIMP. young, 0.95 m tall standing = 527 body units (555 units = 1 m). origin = ground between his feet
const K=require('../core/lib');const {L,cl,lerp,rng,P,shape,line,blob,strand,ik,createCanvas}=K;const A=require('../story/apes'),{eye,grad}=require('../story/parts');const {mixA}=require('../characters/human');const C=()=>L.ctx;
const FC=['#5a4a5e','#3a2f42','#261d2e','#150f1c','#94808e'],SKIN=['#f8d4b0','#e2a884','#a8685c'];
const use=()=>{A.setFur(FC,['#54465a','#2a2030']);A.setSkin('#c88e78')};
const S=(d,f,o={})=>shape(typeof d=='string'?P(d):d,{fill:f,ol:2.6,sx:4,sy:3,sb:9,shade:'rgba(70,16,60,.5)',lite:'rgba(255,232,190,.6)',lx:2,lb:5,rim:null,...o});
// sprites: fur that never changes is painted once at double size
const spr={};const sprite=(k,x0,y0,w,h,fn)=>{if(!spr[k]){const q=2.2,cv=createCanvas(w*q,h*q),m=L.ctx,W=L.W,H=L.H;L.ctx=cv.getContext('2d');L.W=w*q;L.H=h*q;L.ctx.scale(q,q);L.ctx.translate(-x0,-y0);use();fn();L.ctx=m;L.W=W;L.H=H;spr[k]=cv}C().drawImage(spr[k],x0,y0,w,h)};
const sf=(pts,seed,len,n,g,flow,o={})=>A.fur({sh:A.spl(pts),seed,len,n,g,flow,sx:12,sb:30,...o});
// ---- hands. origin = wrist, fingers to +x
const F0={relax:[[.9,.5],[1,.55],[1,.6],[.92,.7]],grip:[[.62,2.2],[.66,2.3],[.64,2.4],[.58,2.4]],open:[[1,.05],[1.08,.05],[1.04,.1],[.94,.12]],pinch:[[.8,1.5],[.7,2.1],[.66,2.2],[.6,2.3]]};
function chand(x,y,rot,m=1,pose='relax',s=.36){const c=C(),f=F0[pose]||F0.relax,sp=pose=='open'?.26:.10;c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s*m);
 const th=pose=='open'?[[22,-34],[40,-66],[62,-86],[82,-98]]:[[18,-32],[52,-50],[84,-44],[100,-26]];if(pose!='grip'&&pose!='pinch')A.finger(th,15,1);
 f.forEach(([l,b],i)=>{const y0=-30+i*20,a0=(i-1.5)*sp,q=[[62,y0]];let a=a0;for(const k of[52,40,30]){const e=q[q.length-1];q.push([e[0]+Math.cos(a)*k*l,e[1]+Math.sin(a)*k*l]);a+=b*.62}A.finger(q,13.4,1)});
 S('M-26 -26 C10 -46 60 -48 78 -36 C90 -14 90 26 76 42 C46 54 6 44 -26 26Z','#c88e78',{ol:3.4,sx:8,sb:18,detail(){for(const k of[-18,2,22])line(`M74 ${k} C54 ${k-2} 30 ${k*.8} 14 ${k*.7}`,'#6a3432',2,.4);const r=rng(5);for(let i=0;i<54;i++){const y=-28+r()*56,x=-30+r()*20;strand(x,y,x+16,y*.98,x+26+r()*30,y*.92,2.6,r()<.5?FC[1]:FC[3],.85)}}});
 if(pose=='grip'||pose=='pinch')A.finger([[10,-30],[52,-44],[82,-26],[92,2]],15,1);c.restore()}
function cfoot(x,y,m=1,s=.40,rot=0){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s*m,s);A.finger([[40,-6],[70,4],[90,22],[88,40]],15,1);for(const[a,b,l]of[[24,34,64],[6,10,72],[-12,-14,70],[-28,-38,58]])A.finger([[a,4],[b,4+l*.4],[b-2,4+l*.75],[b-8,4+l]],13.5,-1);
 S('M-28 -66 C-44 -20 -50 4 -38 20 C-14 32 22 30 46 16 C56 -4 44 -30 28 -66Z','#c88e78',{ol:3.4,sx:8,sb:18,detail(){const r=rng(8);for(let i=0;i<50;i++){const a=-34+r()*70;strand(a,-60+r()*16,a,-44+r()*18,a+4-r()*8,-24+r()*22,2.6,r()<.5?FC[1]:FC[3],.85)}}});c.restore()}
// a furry arm or leg: round soft shape, hair combed along it, light from the upper left
const q0=a=>a;
function limb(a,b,c0,w0,wm,w1,sd,o={}){const c=C(),r=rng(sd),q=K.limbPts(a,b,c0),N=q.length,wd=t=>t<.5?lerp(w0,wm,t*2):lerp(wm,w1,t*2-1),nr=[];for(let i=0;i<N;i++){const e=q[Math.min(N-1,i+1)],d=q[Math.max(0,i-1)],dx=e[0]-d[0],dy=e[1]-d[1],l=Math.hypot(dx,dy)||1;nr.push([dx/l,dy/l])}
 const at=(t,v)=>{const u=t*(N-1),i=Math.min(N-2,u|0),k=u-i,x=lerp(q[i][0],q[i+1][0],k),y=lerp(q[i][1],q[i+1][1],k),[dx,dy]=nr[i],w=wd(t);return[x-dy*v*w,y+dx*v*w,dx,dy]};
 const hair=(t,v,l,w,col,al,out=0)=>{const[x,y,dx,dy]=at(t,v),ox=-dy*Math.sign(v)*out,oy=dx*Math.sign(v)*out,hx=dx+ox,hy=dy+oy+.35;strand(x,y,x+hx*l*.5,y+hy*l*.45,x+(dx+ox*.4)*l+(r()-.5)*4,y+(dy+oy*.4+.25)*l,w,col,al)};
 for(let i=0;i<N*2;i++){const t=r()*.97;for(const v of[-1,1])hair(t,v*.92,15+r()*13,5,FC[3],1,.55)}
 c.lineCap='round';c.lineJoin='round';for(let i=0;i<N-1;i++){c.strokeStyle=FC[2];c.lineWidth=2*wd(i/(N-1));c.beginPath();c.moveTo(q[i][0],q[i][1]);c.lineTo(q[i+1][0],q[i+1][1]);c.stroke()}
 {const[dx,dy]=nr[0];for(let i=0;i<150;i++){const an=r()*6.283,q=Math.sqrt(r())*w0*1.02,x=q0(a)[0]+Math.cos(an)*q,y=q0(a)[1]+Math.sin(an)*q,k=-(Math.cos(an)+Math.sin(an))*.5*q/w0+(r()-.5)*.8,l=15+r()*13;strand(x,y,x+dx*l*.5,y+dy*l*.5+4,x+dx*l+(r()-.5)*5,y+dy*l+7,3+r()*2,k>.6?FC[4]:k>.15?FC[0]:k>-.4?FC[1]:FC[3],.85)}}
 const n=o.n||230;for(let i=0;i<n;i++){const t=r()*.96,v=r()*2-1,[,,dx,dy]=at(t,v),lx=(-dy*v)*-.7+(dx*v)*-.7,k=lx+(r()-.5)*.7;hair(t,v*.95,15+r()*14,3+r()*2.2,k>.62?FC[4]:k>.2?FC[0]:k>-.3?FC[1]:FC[3],.8,Math.abs(v)>.8?.4:0)}}
// ---- head. origin = middle of the skull
function chead(o){const c=C(),T=cl(o.turn||0,-1.4,1.4),f=T*17,up=o.up||0,uy=-up*7,op=o.mouth||0,g=o.grin??.4;c.save();c.translate(o.hx,o.hy);c.rotate(o.rot||0);c.scale(o.hs||1,o.hs||1);
 if(o.back){for(const s of[-1,1])ear(s*88,-6,s,1);sprite('hb',-150,-160,300,300,()=>sf([[-84,20],[-88,-40],[-58,-88],[0,-102],[58,-88],[88,-40],[84,20],[52,66],[0,78],[-52,66]],5,26,1500,.55,X=>X*.012));if(o.beret)beret(o,0);c.restore();return}
 for(const s of[-1,1]){if(s*T>.95)continue;ear(s*(90-(s*T>0?T*s*22:0))-T*10,-4+uy*-.4,s,1-cl(s*T)*.45)}
 sprite('h0',-150,-160,300,300,()=>sf([[-80,20],[-86,-40],[-58,-88],[0,-102],[58,-88],[86,-40],[80,20],[50,60],[0,66],[-50,60]],5,24,900,.5,X=>X*.014));
 const jaw=op*20,w=1;const mk=A.spl([[f-44,-52+uy],[f-14,-44+uy],[f+14,-44+uy],[f+44,-52+uy],[f+68,-28+uy],[f+66,6+uy],[f+58,34],[f+56,62+jaw*.4],[f+34,86+jaw],[f,94+jaw],[f-34,86+jaw],[f-56,62+jaw*.4],[f-58,34],[f-66,6+uy],[f-68,-28+uy]]);
 S(mk.path,grad(f-70,-60,f+70,96,SKIN[0],SKIN[1],SKIN[2]),{ol:3,sx:12,sy:4,sb:26,detail(){const r=rng(9);blob(f+48,20,34,70,'rgba(120,50,60,.28)');for(const s of[-1,1]){blob(s*32+f*1.2,-12+uy,30,25,'rgba(150,84,76,.42)');blob(s*46+f,26,18,12,`rgba(232,96,84,${o.flush??.28})`)}for(let i=0;i<40;i++)blob(f-60+r()*120,-40+r()*120,1.6+r()*2,1.5+r()*1.5,r()<.5?'rgba(255,240,214,.3)':'rgba(120,56,50,.22)');
  // brow ridge
  for(const s of[-1,1]){line(`M${s*6+f*1.2} ${-32+uy-(o.brow||0)*4} Q${s*32+f*1.2} ${-50+uy-(o.brow||0)*9} ${s*60+f} ${-28+uy-(o.brow||0)*4}`,'#8a4a44',3.4,.6);line(`M${s*6+f*1.2} ${-35+uy-(o.brow||0)*4} Q${s*32+f*1.2} ${-54+uy-(o.brow||0)*9} ${s*60+f} ${-31+uy-(o.brow||0)*4}`,'#fff0d0',2.6,.5)}
  line(`M${f*1.2-28} 14 q-14 4 -20 16 M${f*1.2+28} 14 q14 4 20 16`,'#8a4a44',2,.4)}});
 for(const s of[-1,1])eye({x:s*30+f*1.25,y:-11+uy,w:18.5*(1-cl(s*T)*.18),h:15.5,open:s>0?(o.openR??o.open??1):(o.open??1),look:o.look||[0,0],iris:['#e0a050','#8a4a1c','#2a120a'],lid:'#c88a74',lash:3,flip:s<0,tilt:-.04-(o.anger||0)*.12,ir:12.5,pup:.48,socket:'rgba(90,30,40,.4)'});
 // muzzle: big, soft, pale
 const mx=f*1.55,mz=A.spl([[mx-22,8],[mx,3],[mx+22,8],[mx+48,28],[mx+58,52],[mx+46,76+jaw],[mx,88+jaw],[mx-46,76+jaw],[mx-58,52],[mx-48,28]]);
 S(mz.path,grad(mx-56,4,mx+56,90,'#fff0d4','#f0c4a0','#b87a6a'),{ol:0,sx:10,sb:20,detail(){const r=rng(4);blob(mx-16,30,24,14,'rgba(255,255,240,.55)');for(let i=0;i<30;i++)blob(mx+r()*90-45,24+r()*54,1.3,1.3,'rgba(110,50,50,.42)')}});line(mz.path,'#8a4a44',1.8,.4);
 for(const s of[-1,1])S(`M${mx+s*3} 19 C${mx+s*6} 11 ${mx+s*17} 12 ${mx+s*18} 19 C${mx+s*14} 23 ${mx+s*7} 23 ${mx+s*3} 19Z`,'#4a1e22',{ol:0,sb:2});line(`M${mx-20} 14 Q${mx} 4 ${mx+20} 14`,'#8a4a44',2.2,.55);
 // mouth
 const y=52,ww=lerp(26,47,g)*(1-(o.round||0)*.45),u=g*13*(o.sad?-.8:1);const lip=`M${mx-ww} ${y-u} C${mx-ww*.5} ${y+6} ${mx+ww*.5} ${y+6} ${mx+ww} ${y-u-(o.smirk||0)*6}`;
 if(o.blue)paintOn(mx,y,o.blue);
 if(op>.04){const d=op*30,mo=P(`${lip} C${mx+ww*.75} ${y+10+d} ${mx-ww*.75} ${y+10+d} ${mx-ww} ${y-u}Z`);c.save();c.fillStyle='#4a0f1c';c.fill(mo);c.clip(mo);if(o.teeth!==0){c.fillStyle='#fff6dc';c.fillRect(mx-ww,y-u-2,2*ww,u+9);for(let i=-4;i<=4;i++)line(`M${mx+i*9.5} ${y-20} V${y+8}`,'#b08a6a',1.2,.6)}blob(mx,y+8+d*.72,ww*.55,9,o.blue?'rgba(60,110,230,.95)':'rgba(236,112,112,.95)');c.restore();line(mo,'#3a1016',3)}else line(lip,'#3a1016',3.4);
 line(`M${mx-ww-4} ${y-u-6} q-4 7 1 13 M${mx+ww+4} ${y-u-6} q4 7 -1 13`,'#8a4a44',2,.6);
 // white hairs of a young one on the chin
 {const r=rng(12);for(let i=0;i<34;i++){const q=i/33*2-1,x=mx+q*38,yy=80+jaw+9*(1-q*q);strand(x,yy-3,x+q*5,yy+6,x+q*8+(r()-.5)*6,yy+11+r()*8,1.7,i%3?'#f4e8dc':'#c8b4ae',.9)}}
 // hairline comes forward over the brow
 {const r=rng(7);for(const[col,wd]of[[FC[3],5.4],[FC[1],4],[FC[0],2.6],[FC[4],1.4]])for(let i=0;i<56;i++){const q=r()*2-1,x0=f*.5+q*46,y0=-92+Math.abs(q)*20+r()*16;strand(x0,y0,f*.7+q*60,-74+Math.abs(q)*18+uy*.5,f*.8+q*(66+r()*8),-52+Math.abs(q)*26+uy+r()*8,wd,col,.92)}}
 if(o.beret)beret(o,f);c.restore()}
function paintOn(mx,y,k){const r=rng(31),c=C(),n=26,p=[];for(let i=0;i<n;i++){const a=i/n*6.283,w=.86+.30*r();p.push([mx+Math.cos(a)*(26+27*k)*w,y+5+Math.sin(a)*(14+17*k)*w])}
 for(let i=0;i<16*k;i++){const a=i%2?-.25+r()*.6:3.39-r()*.6,x0=mx+Math.cos(a)*34,y0=y+4+Math.sin(a)*20,l=14+r()*22;strand(x0,y0,x0+Math.cos(a)*l*.6,y0+Math.sin(a)*l-3,x0+Math.cos(a)*l,y0+Math.sin(a)*l-9*r(),4+r()*5,['#2a58cc','#4a80e8','#1f3f9e'][i%3],.55)}
 S(A.spl(p).path,grad(mx-50,y-30,mx+50,y+36,'#6f9ef4','#2c5cd4','#1b378c'),{ol:0,sx:3,sy:3,sb:10,lite:'rgba(214,232,255,.75)',lx:3,lb:5,detail(){for(let i=0;i<46;i++){const a=r()*6.28,d=.3+r()*.75;strand(mx+Math.cos(a)*44*d,y+4+Math.sin(a)*26*d,mx+Math.cos(a+.2)*48*d,y+4+Math.sin(a+.2)*28*d,mx+Math.cos(a+.45)*50*d,y+4+Math.sin(a+.45)*30*d,2+r()*2.4,r()<.5?'#8ab4fa':'#1f3f9e',.4)}}});
 for(const[q,l]of[[-17,17],[9,26]]){const h=l*k;S(`M${mx+q-6} ${y+24*k} C${mx+q-4} ${y+24*k+h*.6} ${mx+q-7} ${y+24*k+h} ${mx+q} ${y+27*k+h} C${mx+q+7} ${y+24*k+h} ${mx+q+4} ${y+24*k+h*.6} ${mx+q+6} ${y+24*k}Z`,grad(mx+q-6,0,mx+q+6,0,'#7aa6f6','#2c5cd4','#1b378c'),{ol:0,sx:1,sb:3})}}
function ear(x,y,s,k){const c=C();c.save();c.translate(x,y);c.scale(s*k,1);S('M-14 -26 C-8 -52 30 -56 40 -26 C48 0 34 34 10 34 C-4 34 -12 20 -14 8Z',grad(-10,-50,40,34,SKIN[0],SKIN[1],SKIN[2]),{ol:3,sx:5,sb:12,detail(){line('M-4 -22 C4 -40 24 -40 29 -20 C33 0 24 18 10 22','#8a4a44',3,.6);blob(8,-4,13,18,'rgba(150,60,66,.45)')}});c.restore()}
function beret(o,f){const col=o.beret===1?'#c8303c':o.beret,c=C();c.save();c.translate(f*.5,-78);c.rotate(-.12+(o.hat||0));S('M-86 18 C-112 -14 -70 -56 6 -56 C82 -54 116 -20 92 14 C60 30 -46 34 -86 18Z',grad(-90,-50,90,30,'#f06a60',col,'#6a1428'),{ol:3.2,sx:12,sb:28,detail(){const r=rng(3);for(let i=0;i<14;i++)strand(6,-52,-60+i*10,-30,-88+i*14,10,2.4,i%2?'#ff9a8a':'#7a1a2c',.3)}});S('M-70 20 C-30 34 40 32 74 16 L70 27 C36 42 -30 44 -66 31Z','#8a1c30',{ol:2.4,sb:5});line('M6 -56 q-4 -12 4 -18','#3a0c1a',8);line('M6 -56 q-4 -12 4 -18',col,5);c.restore()}
const scarf=(tx,sw=0,col='#2f6fb8')=>{const q=(d,o)=>S(d,grad(-60,-350,60,-300,'#6aa8e8',col,'#1c3a78'),{ol:2.8,sx:5,sb:12,...o});q(`M${tx+10} -322 C${tx+34} -290 ${tx+30+sw*20} -250 ${tx+42+sw*34} -214 L${tx+16+sw*34} -206 C${tx+8+sw*18} -246 ${tx+4} -282 ${tx-10} -316Z`);q(`M${tx-62} -340 C${tx-30} -318 ${tx+30} -318 ${tx+62} -340 C${tx+66} -322 ${tx+58} -308 ${tx+40} -302 C${tx+10} -292 ${tx-30} -294 ${tx-52} -306 C${tx-64} -314 ${tx-66} -328 ${tx-62} -340Z`)};
// ---- whole animal. o: x,y,s, armL/armR {to,pose,rot,hold,front}, footL/footR [x,y], hipY (sits: 60..), lean, bodyTurn, head {..}, back, wear()
function chimp(o){const c=C(),b=o.breath||0,H=o.hipY||0,h=o.head||{},Y0=-330+H,t=(o.bodyTurn||0)*12;c.save();c.translate(o.x,o.y);c.scale(o.s*(o.flip||1),o.s);
 const fL=o.footL||[-58,-20],fR=o.footR||[58,-20],aL=o.armL||{to:[-118,-84+H]},aR=o.armR||{to:[118,-84+H]};
 const leg=(s,ft)=>{const hp=[s*36,-134+H],kn=ik(hp,[ft[0],ft[1]-22],78,74,s*-1);cfoot(ft[0],ft[1]-2,s,.42,ft[2]||0);limb(hp,kn,[ft[0],ft[1]-26],40,29,17,s<0?41:42)};
 const rot=f=>{c.save();c.translate(0,-120+H);c.rotate(o.lean||0);c.translate(0,120-H);f();c.restore()};
 const arm=(s,a)=>{const s0=[s*54,Y0+44-b],E2=[-1,1].map(k=>ik(s0,a.to,132,126,k)),V2=E2.map(q=>(q[0]-s0[0])*s*1.15+(q[1]-s0[1])*.8),wq=cl(.5+(V2[1]-V2[0])/60),w1=wq*wq*(3-2*wq),e=[lerp(E2[0][0],E2[1][0],w1),lerp(E2[0][1],E2[1][1],w1)],an=Math.atan2(a.to[1]-e[1],a.to[0]-e[0]);if(a.hold&&!a.over)a.hold(a.to,an);chand(a.to[0]+Math.cos(an)*4,a.to[1]+Math.sin(an)*4,an+(a.rot||0),a.m??s,a.pose||'relax',a.hs||.39);limb(s0,e,a.to,31,24,14,s<0?51:52);if(a.hold&&a.over)a.hold(a.to,an)};
 use();if(!o.legsFront){leg(-1,fL);leg(1,fR)}
 rot(()=>{if(aL.behind)arm(-1,aL);if(aR.behind)arm(1,aR);c.save();c.translate(0,H);sprite(o.back?'bb':'bf',-170,-420,340,420,()=>{sf([[-34,-340],[-62,-312],[-70,-250],[-80,-180],[-70,-116],[0,-92],[70,-116],[80,-180],[70,-250],[62,-312],[34,-340],[0,-346]],3,20,2300,.8,X=>X*.005,{sb:44,sx:18});if(!o.back){const r=rng(6);blob(0,-190,44,74,'rgba(168,120,116,.34)');for(let i=0;i<260;i++){const x=(r()*2-1)*52,y=-270+r()*160;strand(x,y,x*.96,y+13,x*.9,y+26,2.2,FC[r()*4|0],.6)}}});c.restore();if(o.wear)o.wear();});
 if(o.legsFront){leg(-1,fL);leg(1,fR)}
 rot(()=>{const hx=(h.x||0)+t*.7,hy=Y0-70-b*1.2+(h.y||0);const HD=()=>chead({...h,hx,hy,back:o.back});if(!o.armsOver){if(!aL.front&&!aL.behind)arm(-1,aL);if(!aR.front&&!aR.behind)arm(1,aR)}if(o.scarf&&!o.back){c.save();c.translate(0,H+34);scarf(t*.4,o.sway||0);c.restore()}HD();if(o.armsOver||aL.front)arm(-1,aL);if(o.armsOver||aR.front)arm(1,aR)});c.restore()}
module.exports={chimp,chead,chand,cfoot,limb,use,S,FC,SKIN};
