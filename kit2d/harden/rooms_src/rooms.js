// HARDEN-HICKEY rooms. 2000 x 1920, horizon 860, back wall foot 1330 (1 m = 269 px). Props: put(X,Y,f,k) at the right size for the floor line Y.
require("../core/lib").L.noOl=true;
const K=require('../core/lib');const {L,rng,lerp,cl,blob,line,P,strand}=K;const N=require('../core/nature'),G=require('../core/light'),Mt=require('../core/materials');const {mix,ramp}=N;const {S,grad}=require('../norton/sets');
const R=require('../calment/czrooms');const {ceil,curtain,frame,metal,book,shaft,gasl}=R;const NP=require('../norton/places');const {at,tallWin}=NP;
const NS=require('../norton/sets');const O=require('../caraboo/outside'),I2=require('../caraboo/inside'),D=require('../caraboo/dense');const {layer,W,H,HZ,lt,dk,mul,scr,lazy}=O;const {put,SZ}=D;const C=require('../kopenick/city');
const V=require("../demara/views");
// ---------- rich surfaces painted pixel by pixel: floor boards in perspective, woven rugs, damask wallpaper, wood panelling
const {fbm:FB,noise:NZ}=require('../core/noise');const HX=s=>{const n=parseInt(s.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};const MX=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const pix=(x0,y0,x1,y1,f)=>{const x=L.ctx,m=x.getTransform(),k0=m.a,px0=Math.max(0,Math.floor(x0*k0+m.e)),py0=Math.max(0,Math.floor(y0*k0+m.f)),px1=Math.min(x.canvas.width,Math.ceil(x1*k0+m.e)),py1=Math.min(x.canvas.height,Math.ceil(y1*k0+m.f)),w=px1-px0,h=py1-py0;if(w<=0||h<=0)return;const img=x.getImageData(px0,py0,w,h),D=img.data;for(let j=0;j<h;j++){const Y=(py0+j-m.f)/k0;for(let i=0;i<w;i++){const X=(px0+i-m.e)/k0,k=(j*w+i)*4,o=f(X,Y,[D[k],D[k+1],D[k+2]]);if(!o)continue;const a=o[3]??1;for(let q=0;q<3;q++)D[k+q]=D[k+q]*(1-a)+cl(o[q]/255)*255*a;D[k+3]=Math.max(D[k+3],255*a)}}x.putImageData(img,px0,py0)};
const floor=(y0,c,seed=3)=>{const base=HX(c),r=rng(seed);pix(0,y0,W,H,(X,Y)=>{const z=400/(Y-HZ),u=(X-1000)*z/400,v=z;const pw=.16,pi=Math.floor(u/pw),pr=rng(pi*7+seed)(),pu=u/pw-pi,len=1.6+pr*1.4,vi=Math.floor((v*3+pr*5)/len),seam=Math.min(pu,1-pu),end=((v*3+pr*5)/len)%1;
  const tone=.82+.36*rng(pi*31+vi*7+seed)(),grain=FB(pu*3+pi*11,v*60,3,seed)+.4*Math.sin(v*140+FB(pu*4,v*20,2,seed+1)*8)*.5,col=MX(MX(base,HX('#2a140c'),.25),MX(base,HX('#f0c890'),.35),cl(tone*.5+grain*.35));
  let f=1;if(seam<.02/Math.max(.2,z))f*=.55;if(Math.min(end,1-end)<.004/Math.max(.2,z)*3)f*=.6;const dep=cl((Y-y0)/(H-y0));f*=.75+.35*dep;return[col[0]*f,col[1]*f,col[2]*f]});
 // polish: soft sheen in the middle of the room
 scr(()=>{const x=L.ctx,g=x.createRadialGradient(1000,y0+60,10,1000,y0+60,900);g.addColorStop(0,'rgba(255,236,200,.22)');g.addColorStop(1,'rgba(255,236,200,0)');x.fillStyle=g;x.fillRect(0,y0,W,H-y0)})};
const rug=(cx,y0,y1,w0,w1,c='#8a2c34',b='#e8b860')=>{const F=HX(c),B=HX(b),Dk=MX(F,HX('#140810'),.55),Lt=MX(F,HX('#fff0d8'),.25),Bl=HX('#2a4a6a');mul(()=>blob(cx,y1,w1*.95,40,'rgba(40,14,30,.35)'));
 pix(Math.floor(cx-w1-10),Math.floor(y0),Math.ceil(cx+w1+10),Math.ceil(y1+14),(X,Y)=>{const s=(Y-y0)/(y1-y0),hw=w0+(w1-w0)*s,t=(X-cx)/hw;if(s>1){if(s<1.05&&Math.abs(t)<1&&((X*7|0)%3==0))return[...MX(B,HX('#fff4e0'),.4),.9];return null}if(Math.abs(t)>1)return null;
  const asp=(y1-y0)/hw*1.6,U=t,V=(s*2-1)*asp,eU=1-Math.abs(U),eV=asp-Math.abs(V),e=Math.min(eU,eV);let col;
  const flor=(p,q,sc)=>{const a=((p*sc)%1+1)%1-.5,b=((q*sc)%1+1)%1-.5,r=Math.hypot(a,b),an=Math.atan2(b,a);return r<.12?2:r<.3+.08*Math.cos(an*6)?1:0};
  if(e<.015)col=Dk;else if(e<.02)col=B;else if(e<.13){const along=eU<eV?V:U,m=flor(along,e,9);col=m==2?B:m==1?MX(Bl,Dk,.3):MX(Dk,F,.35)}else if(e<.135)col=B;else if(e<.15)col=Dk;
  else{const d=(Math.abs(U)+Math.abs(V)/asp*1.0)*1.6,ro=Math.hypot(U,V/asp)*3.2;if(ro<.5){const an=Math.atan2(V/asp,U),pet=Math.cos(an*8)*.5+.5,rr=ro+.08*pet;col=rr<.12?B:rr<.34?MX(F,B,.45+.3*pet):rr<.4?MX(F,Lt,.5):MX(F,Dk,.15);}else if(d<0){const an=Math.atan2(V,U),rr=Math.hypot(U,V/asp*1.0),pet=Math.cos(an*8+rr*10)*.5+.5;col=d<.1?B:d<.4-.05*pet?MX(MX(Bl,F,.3),B,pet>.75?.7:0):B;if(d>.39)col=B}
   else{const m=flor(U*1.0,V/asp,7);col=m==2?MX(B,F,.2):m==1?MX(F,Dk,.35):F;const cd=Math.min(Math.hypot(Math.abs(U)-.85,Math.abs(V)-(asp-.15)),9);if(cd<.18)col=cd<.06?B:MX(Bl,Dk,.3)}}
  const pile=.86+.26*FB(X/2.2,Y/1.6,2,9)+.12*(FB(X/40,Y/30,2,10)-.5),sh=.82+.3*s;return[col[0]*pile*sh,col[1]*pile*sh,col[2]*pile*sh]})};
const paperWall=(y0,y1,c,mo,seed=2)=>{const Bc=HX(c),Mc=HX(mo),Dk=MX(Bc,HX('#180808'),.35);pix(0,Math.floor(y0),W,Math.ceil(y1),(X,Y)=>{const cw=110,ch=150,i=Math.floor(X/cw),j=Math.floor((Y-y0)/ch),ox=(j%2)*cw/2,u=(((X+ox)%cw)+cw)%cw/cw-.5,v=(((Y-y0)%ch)+ch)%ch/ch-.5;
  const au=Math.abs(u),leaf=Math.abs(au*2.4-Math.pow(Math.max(0,.45-Math.abs(v+.05)),1)*1.2*(1+.3*Math.sin(v*20)))<.08&&Math.abs(v)<.4,stem=au<.02&&v>-.3&&v<.38,bud=Math.hypot(u,v+.32)<.07,curl=Math.abs(Math.hypot(au-.18,v-.12)-.1)<.022;
  const stripe=Math.abs(((X/cw+.5)%1)-.5)<.012;let col=Bc;if(leaf||stem||bud||curl)col=MX(Bc,Mc,.75);else if(stripe)col=MX(Bc,Dk,.5);const age=FB(X/160,Y/160,3,seed)-.5,fine=(FB(X/3,Y/3,2,seed+3)-.5)*.08,sh=.86+.2*cl((Y-y0)/(y1-y0));const f=(1+age*.14+fine)*sh;return[col[0]*f,col[1]*f,col[2]*f]})};
const panels=(y0,y1,c,n=16)=>{const Bc=HX(c),w=W/n;pix(0,Math.floor(y0),W,Math.ceil(y1),(X,Y)=>{const i=Math.floor(X/w),u=(X-i*w)/w,v=(Y-y0)/(y1-y0),m=.09,mv=.06;const inset=u>m&&u<1-m&&v>mv&&v<1-mv*1.4,bev=inset&&(u<m+.03||u>1-m-.03||v<mv+.025||v>1-mv*1.4-.025);
  const grain=FB(X/5,Y/60,3,i+4)*.5+.5*Math.sin(X/3+FB(X/30,Y/90,2,i)*10)*.5;let col=MX(Bc,HX('#fffaf0'),.1+grain*.12);let f=1;if(bev){if(u<m+.03||v<mv+.025)f=1.18;else f=.72}else if(!inset){f=1.06;if(Math.abs(u-m)<.004||Math.abs(u-1+m)<.004)f=.6}if(v<.04)f*=1.2;if(v>.97)f*=.6;f*=.85+.2*v;return[col[0]*f,col[1]*f,col[2]*f]})};
const CB=['#7a2c3a','#34588a','#c08a3c','#3f6a5a','#6a4a7a','#9a5a34','#a83c34','#4a6a88'];
const sh=(w,a=.6,dx=.3)=>mul(()=>{blob(w*dx,3,w*1.2,w*.12,`rgba(44,22,70,${a})`);blob(0,0,w*.85,w*.05,`rgba(24,8,44,${a})`)});
// light pass like the approved rooms: warm near the window, cool shade away from it, darker near the lens
const grade=(base,o={})=>{const x=L.ctx,sx=o.sx??.5,sy=o.sy??.3;mul(()=>{const g=x.createRadialGradient(W*sx,H*sy,H*(o.r0??.25),W*sx,H*sy,H*(o.r1??1.2));g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,o.c1||'rgba(232,212,232,1)');g.addColorStop(1,o.c2||'rgba(120,96,166,1)');x.fillStyle=g;x.fillRect(0,0,W,H)});scr(()=>{const g=x.createRadialGradient(W*sx,H*sy,0,W*sx,H*sy,H*(o.gr??.9));g.addColorStop(0,o.g1||'rgba(255,214,130,.42)');g.addColorStop(1,'rgba(255,190,110,0)');x.fillStyle=g;x.fillRect(0,0,W,H)});for(const[X,Y,Rr,a]of o.lamps||[])scr(()=>blob(X,Y,Rr,Rr*.86,`rgba(255,176,84,${a})`));mul(()=>{x.fillStyle=grad(0,1500,0,H,'rgba(255,255,255,0)','rgba(92,62,130,.55)');x.fillRect(0,1500,W,H-1500)})};
// Paris roofs through a window: zinc roofs, chimney pots, a dome far away, morning sky
const paris=(w,h,o={})=>{const x=L.ctx;C.berlin(w,h,{seed:o.seed||5,hz:o.hz??.55});};
// a tall French window with its curtains and pelmet
const frWin=(X,Y,w,h,o={})=>{I2.casement(X,Y,w,h,(ww,hh)=>paris(ww,hh,o),{c:o.frame||'#f4ead8'});S(`M${X-20} ${Y+h} h${w+40} v26 h${-w-40}Z`,grad(0,Y+h,0,Y+h+26,'#fffaf0','#c8b098'),{ol:1.6,sb:6});curtain(X-80,Y-60,170,h+120,o.cur||'#a8243c',1);curtain(X+w+80,Y-60,170,h+120,o.cur||'#a8243c',-1);S(`M${X-110} ${Y-86} h${w+220} v46 h${-w-220}Z`,metal(X-110,X+w+110,'gold'),{ol:2,sb:8})};
const bookcase=(x0,x1,y0,y1,sd,wood='#5a3020')=>{const r=rng(sd);Mt.wood(P(`M${x0} ${y0} H${x1} V${y1} H${x0}Z`),{planks:1,vertical:1,col:wood,seed:sd});const n=Math.floor((y1-y0-40)/140);for(let j=0;j<n;j++){const y=y0+150+j*140;S(`M${x0+18} ${y-122} H${x1-18} v122 H${x0+18}Z`,grad(0,y-122,0,y,'#1c1014','#3c2224'),{ol:1.2,rim:null});for(let a=x0+22;a<x1-40;){const w=16+r()*16;if(r()<.05){a+=40;continue}book(a,y,80+r()*32,w,CB[r()*8|0]);a+=w+1}S(`M${x0+8} ${y} H${x1-8} v14 H${x0+8}Z`,grad(0,y,0,y+14,'#c87c48','#5a2c1c'),{ol:1.3})}S(`M${x0-14} ${y0-30} H${x1+14} v34 H${x0-14}Z`,grad(0,y0-30,0,y0+4,'#d88c54','#6a3422'),{ol:1.8,sb:6})};
const chand=(X,Y,s)=>at(X,Y,s,()=>{line('M0 -400 V-60','#5a3010',8);line('M0 -400 V-60','#e8b84c',4);for(let i=-3;i<=3;i++){line(`M0 0 Q${i*40} 60 ${i*56} 10`,'#5a3010',9);line(`M0 0 Q${i*40} 60 ${i*56} 10`,'#e8b84c',5);S(`M${i*56-7} 10 v-36 h14 v36Z`,'#fff8ea',{ol:1.2});blob(i*56,-40,9,17,'rgba(255,240,170,1)');for(let k=0;k<3;k++)S(`M${i*56} ${18+k*14} l5 7 l-5 8 l-5 -8Z`,'#e8f4ff',{ol:.8,sb:3})}S('M-24 -70 q24 -24 48 0 l8 50 q-32 24 -64 0Z',metal(-30,30,'gold'),{ol:1.8});scr(()=>blob(0,-20,340,200,'rgba(255,206,110,.4)'))});
// a gilt chair made into a throne: tall red velvet back, lion feet, a crest
const throne=(k=1)=>{sh(260);const g=(a,b)=>Mt.metalFill(a,0,b,0,'gold');for(const X of[-190,150])S(`M${X} -320 h40 l8 320 h-34Z`,g(X,X+40),{ol:2,sb:8});S('M-220 -360 C-120 -384 120 -384 220 -360 L206 -300 C120 -286 -120 -286 -206 -300Z',grad(0,-384,0,-286,'#e8485a','#a8182c','#6a0c1c'),{ol:2.2,sb:10});S('M-230 -300 H230 V-270 H-230Z',g(-230,230),{ol:1.8});S('M-190 -370 C-200 -600 -160 -860 0 -900 C160 -860 200 -600 190 -370Z',g(-200,200),{ol:2.6,sb:20});S('M-150 -400 C-160 -600 -124 -800 0 -832 C124 -800 160 -600 150 -400Z',grad(-150,-830,150,-400,'#e8485a','#b01c30','#5a0a18'),{ol:2,sb:14,detail(){for(let j=0;j<6;j++)for(let i=-2;i<=2;i++)blob(i*50+(j%2)*25,-460-j*60,6,6,'rgba(250,210,110,.9)')}});S('M-40 -900 l40 -70 l40 70 l-20 -20 l-20 30 l-20 -30Z',g(-40,40),{ol:1.6});for(const s of[-1,1])S(`M${s*200} -350 C${s*260} -360 ${s*270} -420 ${s*230} -460 C${s*210} -430 ${s*214} -390 ${s*190} -380Z`,g(-270,270),{ol:1.8,sb:6})};
const stampSheet=(X,Y,s,sd)=>at(X,Y,s,()=>{S('M-70 0 h140 v-180 h-140Z','#fffaf0',{ol:1.2,sb:4,detail(){for(let j=0;j<5;j++)for(let i=0;i<4;i++){const a=-62+i*32,b=-172+j*34;S(`M${a} ${b} h28 v30 h-28Z`,['#c8283c','#2a5aa8','#2a8a5a'][(sd+j)%3],{ol:.6,rim:null});blob(a+14,b+14,6,7,'rgba(255,240,210,.9)')}}});line('M-74 -180 l12 -20 M74 -180 l-12 -20','#2a1a20',2)});
// ================= his study in Paris, left half: writing desk, books, the great window
const studyA=lazy(()=>layer(W,H,x=>{ceil(240,'#e8d8bc',10);paperWall(240,1000,'#6a1c2c','#d8a850',7);panels(1000,1332,'#efe2cc',14);
 floor(1330,'#7a4228',8);rug(820,1430,1860,560,700,'#2a3a6a','#e8c070');bookcase(40,560,380,1332,4);frWin(800,380,400,560,{seed:5});
 frame(1380,420,240,180,(w,h)=>C.berlin(w,h,{seed:11,hz:.6}));frame(1700,420,220,300,(w,h)=>C.berlin(w,h,{seed:23,hz:.7}));

 chand(1000,170,1);
 put(1540,1380,()=>D.globe(),1.02);
 at(1820,1372,NP.size(1372)*1.05,()=>NS.palm(0));at(1250,1400,NP.size(1400),()=>NS.armchair());
 // his writing desk at the window: papers, inkwell, a green lamp
 at(700,1420,NP.size(1420)*1.02,()=>NP.desk(0));
 put(140,1560,()=>D.vase(['#fffaf4','#d8e0f0','#8a94b8'],3,1),1.2);
 grade(0,{sx:.5,sy:.34,lamps:[[1000,160,200,.3]]});shaft([900,1100],700,{a:.26,w:90})}));
// right half: a pedestal for the crown, the stamp press corner, the dais with his throne
const studyB=lazy(()=>layer(W,H,x=>{ceil(240,'#e8d8bc',10);paperWall(240,1000,'#6a1c2c','#d8a850',7);panels(1000,1332,'#efe2cc',14);
 frWin(180,380,360,560,{seed:9});floor(1330,'#7a4228',8);rug(1150,1440,1860,520,650,'#7a2030','#e8c070');
 // stamps drying on a string across the wall
 line('M640 560 Q1000 620 1300 560','#4a3424',3);for(let i=0;i<7;i++){const u=(i+.5)/7,X=lerp(660,1280,u),Y=560+60*Math.sin(u*3.14)+2;stampSheet(X,Y+188,.9,i)}
 // the dais: two red steps, a gilt rail, the throne in the middle, a banner in his colours behind
 // back cloth of red damask with gold motifs, a canopy with a scalloped valance and fringe, heavy drapes tied back with tassels
 S('M1340 1332 V420 H1960 V1332Z',grad(1340,0,1960,0,'#6a1020','#a8202e','#6a1020'),{ol:0,sb:16,detail(){const r=rng(3);for(let j=0;j<10;j++)for(let i=0;i<7;i++){const X=1370+i*90+(j%2)*45,Y=470+j*88;x.save();x.globalAlpha=.55;S(`M${X} ${Y-26} C${X+16} ${Y-10} ${X+16} ${Y+8} ${X} ${Y+26} C${X-16} ${Y+8} ${X-16} ${Y-10} ${X} ${Y-26}Z`,grad(X,Y-26,X,Y+26,'#e8b850','#a8742c'),{ol:0,rim:null,shade:null});for(const s2 of[-1,1])S(`M${X} ${Y} q${s2*26} -14 ${s2*30} 6 q${-s2*10} -4 ${-s2*30} -6Z`,'#d8a040',{ol:0,rim:null,shade:null});x.restore()}for(let i=0;i<14;i++)line(`M${1360+i*44} 440 Q${1366+i*44} 880 ${1358+i*44} 1330`,i%2?'rgba(255,200,200,.08)':'rgba(40,0,10,.22)',14)}});
 for(const[X0,dir]of[[1340,1],[1960,-1]]){S(`M${X0} 420 C${X0+dir*200} 430 ${X0+dir*210} 700 ${X0+dir*90} 880 C${X0+dir*60} 1000 ${X0+dir*100} 1200 ${X0+dir*130} 1332 H${X0-dir*20} V420Z`,grad(X0-dir*20,0,X0+dir*210,0,'#5a0c1a','#b8283a','#e0485a','#8a1828'),{ol:0,sb:20,detail(){for(let i=0;i<6;i++)line(`M${X0+dir*(10+i*28)} 430 C${X0+dir*(20+i*30)} 650 ${X0+dir*(40+i*8)} 860 ${X0+dir*(30+i*16)} 1330`,i%2?'rgba(255,190,190,.2)':'rgba(40,0,10,.35)',10)}});line(`M${X0+dir*60} 870 q${dir*40} 20 ${dir*80} 0`,'#e8b84c',10);S(`M${X0+dir*110} 880 l${dir*10} 40 l${-dir*12} 60 l${-dir*12} -60Z`,metal(X0+dir*90,X0+dir*124,'gold'),{ol:0,sb:6})}
 S('M1300 380 H2000 V470 Q1950 520 1900 470 Q1850 520 1800 470 Q1750 520 1700 470 Q1650 520 1600 470 Q1550 520 1500 470 Q1450 520 1400 470 Q1350 520 1300 470Z',grad(0,380,0,520,'#c8303c','#7a1424'),{ol:0,sb:10,detail(){for(let i=0;i<14;i++)line(`M${1310+i*50} 476 v${18+(i%2)*8}`,'#e8b84c',5)}});S('M1290 360 h720 v30 h-720Z',metal(1290,2010,'gold'),{ol:0,sb:8});

 S('M1520 470 h260 v380 l-130 80 l-130 -80Z',grad(1520,470,1780,930,'#ffe27a','#e8b83c','#c88a1c'),{ol:2,sb:10,detail(){S('M1520 470 L1780 700 V760 L1520 530Z','#d8283c',{ol:0,rim:null});S('M1650 640 l18 38 l42 4 l-32 28 l10 42 l-38 -22 l-38 22 l10 -42 l-32 -28 l42 -4Z','#fffaf0',{ol:1.2,rim:null})}});
 S('M1300 1332 H2000 V1372 H1300Z',grad(0,1332,0,1372,'#c8303c','#8a1a2c'),{ol:1.8,sb:6});S('M1260 1372 H2000 V1420 H1260Z',grad(0,1372,0,1420,'#d8404c','#8a1a2c'),{ol:1.8,sb:6});
 put(1650,1372,()=>throne(),1.02);at(1240,1400,NP.size(1400)*1.05,()=>NS.palm(0));put(1880,1520,()=>D.column(()=>D.vase(['#fffaf4','#e8c070','#8a5a30'],7,1)),1);
 // a marble pedestal for the crown cushion
 put(520,1400,()=>{sh(120);S('M-110 0 h220 v-40 h-220Z','#fff4e4',{ol:2,sb:8});S('M-80 -40 V-420 H80 V-40Z',grad(-80,0,80,0,'#fffdf6','#ecdcc8','#a8969c'),{ol:2.1,sb:20,detail(){for(let i=-2;i<3;i++)line(`M${i*26} -50 V-410`,'#b8a498',4,.6)}});S('M-110 -420 h220 v-40 h-220Z','#fff4e4',{ol:2,sb:8})},1);
 chand(900,170,.9);
 grade(0,{sx:.2,sy:.34,lamps:[[900,160,200,.3]]});shaft([260,460],700,{a:.26,w:80})}));

// ---------- New York through a window: brick houses with fire escapes, an elevated railway, a water tower
const nyView=(w,h,o={})=>{const x=L.ctx,r=rng(o.seed||7),y0=h*.62,m={...G.MOOD.golden,sky:['#5a90cc','#9ac0e0','#dce4e0','#f8e0b8']},s=w/560,HAZ='#dcd4d0';G.gradientSky(w,y0+40,m,[.1,.95]);G.cirrus(w,y0*.7,m,{seed:(o.seed||7)+1});G.cumulus(w*.66,y0*.6,w*.7,h*.24,m,{seed:(o.seed||7)+4,peak:.45,res:1});
 const row=(Y,n,z,f,sd,tall)=>{const q=rng(sd);for(let i=0;i<n;i++){const a=(i+q()*.5-.25)*w/n-6,W2=w/n*(.9+q()*.35),hh=z*(.7+q()*(tall?1.6:.8)),c=mix(['#a8584a','#c27a5c','#8a4a40','#d8b894','#b88a6a','#9a6a5a'][q()*6|0],HAZ,f);
  S(`M${a} ${Y} v${-hh} h${W2} v${hh}Z`,grad(a,0,a+W2,0,lt(c,.28),c,dk(c,.25)),{ol:.6,sb:4,rim:null,detail(){const cn=Math.max(2,W2/(z*.2)|0);for(let u=0;u<cn;u++)for(let v=0;v<hh/(z*.24)-.7;v++){const lit=q()<.18;S(`M${a+(u+.25)*W2/cn} ${Y-hh+z*.14+v*z*.24} h${W2/cn*.5} v${z*.14} h${-W2/cn*.5}Z`,mix(lit?'#ffdc98':'#485a7c',HAZ,f*.7),{ol:0,shade:null,lite:null,rim:null});line(`M${a+(u+.2)*W2/cn} ${Y-hh+z*.29+v*z*.24} h${W2/cn*.6}`,mix('#f0e0d0',HAZ,f),.8,.6)}for(let v=1;v<hh/(z*.24);v+=3)line(`M${a} ${Y-hh+v*z*.24} h${W2}`,mix(dk(c,.3),HAZ,f),1.2,.7)}});
  S(`M${a-3} ${Y-hh} h${W2+6} v${-z*.06} h${-W2-6}Z`,mix(dk(c,.35),HAZ,f),{ol:0,rim:null,shade:null});
  if(q()<.45){const X=a+W2*(.2+q()*.5),tw=z*.22;S(`M${X} ${Y-hh-z*.06} h${tw} v${-tw*.9} h${-tw}Z`,mix('#7a5034',HAZ,f),{ol:0,sb:3});S(`M${X-tw*.08} ${Y-hh-z*.06-tw*.9} L${X+tw/2} ${Y-hh-z*.06-tw*1.35} L${X+tw*1.08} ${Y-hh-z*.06-tw*.9}Z`,mix('#4a3428',HAZ,f),{ol:0});for(const k of[.1,.9])line(`M${X+tw*k} ${Y-hh-z*.06} v${tw*.5}`,mix('#3a2a20',HAZ,f),1.2)}
  if(q()<.5){const X=a+W2*.8;S(`M${X} ${Y-hh} v${-z*.18} h${z*.08} v${z*.18}Z`,mix('#8a4a3a',HAZ,f),{ol:0});if(q()<.6)for(let e=0;e<5;e++)blob(X+z*.04+e*4*s,Y-hh-z*.26-e*8*s,(4+e*3)*s,(3+e*2)*s,'rgba(250,246,240,.32)')}}};
 row(y0,14,h*.09,.7,31,1);V.church(w*.2,y0+2,h*.2,.55);G.haze(w,y0-h*.05,h*.1,m,.45);row(y0+h*.05,10,h*.13,.45,32,1);G.haze(w,y0+h*.02,h*.08,m,.3);row(y0+h*.15,7,h*.2,.18,33,0);
 // the street below: shop fronts with awnings, gas lamps, a cart
 {const Y0=y0+h*.15;x.fillStyle=grad(0,Y0,0,h,'#8a6a5a','#5a4a48');x.fillRect(0,Y0,w,h-Y0);const q=rng(44);for(let i=0;i<7;i++){const a2=i*w/6-10;S(`M${a2} ${Y0+h*.02} h${w/6-8} l${8*s} ${h*.03} h${-w/6-8}Z`,['#b83a3a','#3a6a5a','#c8a040','#4a5a8a'][i%4],{ol:0,rim:null,detail(){for(let k=0;k<6;k++)line(`M${a2+k*w/36} ${Y0+h*.02} v${h*.03}`,'rgba(255,255,255,.5)',3)}});S(`M${a2+6*s} ${Y0+h*.05} h${w/6-24*s} v${h*.05} h${-w/6+24*s}Z`,'rgba(255,220,150,.55)',{ol:0,rim:null,shade:null})}x.fillStyle=grad(0,h*.92,0,h,'#6a5a52','#3a3034');x.fillRect(0,h*.92,w,h*.08)}
 // the elevated railway crossing the street, a little train on it
 const Y=h*.74;S(`M0 ${Y} H${w} v${h*.035} H0Z`,grad(0,Y,0,Y+h*.035,'#5a5a64','#2a2a32'),{ol:0,sb:4});for(let X=10;X<w;X+=w/5){S(`M${X} ${Y+h*.035} h${9*s} V${h} h${-9*s}Z`,grad(X,0,X+9*s,0,'#5a5a64','#24242c'),{ol:0});line(`M${X} ${Y+h*.035} L${X+w/10} ${Y+h*.12} M${X+9*s} ${Y+h*.035} L${X-w/10+9*s} ${Y+h*.12}`,'#3a3a44',2)}for(let X=0;X<w;X+=14*s)line(`M${X} ${Y+2} l${7*s} ${h*.03}`,'#6a6a72',1.2,.8);
 const tx=w*.3;for(let i=0;i<3;i++){const a=tx+i*48*s;S(`M${a} ${Y} v${-h*.06} h${44*s} v${h*.06}Z`,grad(0,Y-h*.06,0,Y,'#6a8a5a','#3a5a3a'),{ol:0,sb:4,detail(){for(let k=0;k<4;k++)S(`M${a+5*s+k*10*s} ${Y-h*.05} h${6*s} v${h*.02} h${-6*s}Z`,'#ffe0a0',{ol:0,rim:null,shade:null})}})}for(let e=0;e<6;e++)blob(tx-10*s-e*9*s,Y-h*.08-e*5*s,(6+e*4)*s,(4+e*3)*s,'rgba(250,246,240,.4)');
 G.birds(w*.5,y0*.4,6,8*s,9);V.rays(w,h)};
const cabinet=(w=1)=>{sh(150*w);Mt.wood(P(`M${-120*w} -560 H${120*w} V0 H${-120*w}Z`),{planks:1,vertical:1,col:'#6a3a22',seed:3});for(let j=0;j<4;j++){const y=-540+j*135;S(`M${-104*w} ${y} h${208*w} v120 h${-208*w}Z`,grad(0,y,0,y+120,'#8a5230','#5a3020'),{ol:1.6,sb:6});S(`M-30 ${y+48} h60 v16 h-60Z`,metal(-30,30,'brass'),{ol:1.2});S(`M-24 ${y+20} h48 v20 h-48Z`,'#f4ead0',{ol:.8,rim:null})}};
const coatRack=()=>{sh(80);line('M0 0 V-880','#3a2014',16);line('M0 0 V-880','#8a5030',9);for(const s of[-1,1]){line(`M0 0 l${s*80} 30`,'#3a2014',12);line(`M0 -860 q${s*40} -10 ${s*56} 20`,'#3a2014',10)}S('M-90 -840 C-100 -700 -90 -520 -60 -440 H60 C90 -520 100 -700 90 -840 Q0 -880 -90 -840Z',grad(-90,0,90,0,'#3a3a52','#1c1c2a'),{ol:2,sb:16});S('M-70 -900 h140 v-160 q-70 -30 -140 0Z',grad(-70,0,70,0,'#2a2834','#0c0a12'),{ol:2,sb:8});S('M-110 -896 h220 v14 h-220Z','#1a1824',{ol:1.6})};
const radiator=()=>{sh(160);for(let i=0;i<9;i++)S(`M${-150+i*34} -20 V-300 q15 -14 30 0 V-20Z`,Mt.metalFill(-160+i*34,0,-120+i*34,0,'steel'),{ol:1.4});S('M-160 -20 h320 v20 h-320Z','#5a5a64',{ol:1.4})};
const islandMap=(w,h)=>{const x=L.ctx;x.fillStyle=grad(0,0,w,h,'#f4e4c0','#e0c898');x.fillRect(0,0,w,h);x.fillStyle='#8ac0d0';x.fillRect(8,8,w-16,h-16);S(`M${w*.25} ${h*.55} C${w*.2} ${h*.3} ${w*.45} ${h*.2} ${w*.6} ${h*.3} C${w*.8} ${h*.35} ${w*.8} ${h*.6} ${w*.62} ${h*.7} C${w*.45} ${h*.8} ${w*.3} ${h*.72} ${w*.25} ${h*.55}Z`,'#b8a070',{ol:1.4,rim:null,detail(){for(const[a,b]of[[.45,.4],[.55,.45]])S(`M${w*a-8} ${h*b+6} l8 -16 l8 16Z`,'#7a5a3a',{ol:.8,rim:null})}});S(`M${w*.55} ${h*.3} v${-h*.12} l${w*.08} ${h*.03} l${-w*.08} ${h*.03}`,'#d8283c',{ol:1})};

// ================= his "royal palace": one cramped office in New York
const nyOffice=lazy(()=>layer(W,H,x=>{R.woodCeil('#4a2a1c',200);paperWall(200,1040,'#4a5a3c','#b8b070',21);panels(1040,1332,'#5a3420',12);
 I2.casement(830,420,340,440,(w,h)=>nyView(w,h),{c:'#5a3420'});S('M810 880 h380 v26 h-380Z',grad(0,880,0,906,'#c88a50','#5a3020'),{ol:1.6});
 frame(1290,430,200,150,islandMap);frame(560,420,170,220,(w,h)=>C.berlin(w,h,{seed:31,hz:.6}));
 floor(1330,'#5a3420',6);rug(1000,1440,1820,520,760,'#6a2a2c','#d8b060');
 put(330,1370,()=>cabinet(),1);put(560,1380,()=>cabinet(.9),1);put(1520,1372,()=>cabinet(),1);put(1740,1380,()=>cabinet(.9),1);put(1900,1420,coatRack,1);put(110,1440,radiator,1);
 // files piled on the cabinets, a trunk of papers
 for(const[X,Y]of[[330,1370],[1520,1372]])I2.paperPile(X,Y-SZ(Y)*570,6,X);
 put(1000,1372,()=>throne(),.98);
 // boxes stacked to the ceiling, a crowded desk, an umbrella stand
 const box=(w,h,c)=>{S(`M${-w/2} 0 v${-h} h${w} v${h}Z`,grad(-w/2,0,w/2,0,lt(c,.25),c,dk(c,.3)),{ol:1.8,sb:10,detail(){line(`M${-w/2} ${-h*.5} h${w}`,dk(c,.35),3,.6);S(`M-30 ${-h*.7} h60 v30 h-60Z`,'#f4ead0',{ol:.8,rim:null})}})};
 put(230,1500,()=>{sh(220);box(300,200,'#b8905a');at(10,-200,1,()=>box(260,180,'#a8804c'));at(-20,-380,1,()=>box(240,160,'#c09a64'))},1.05);put(1820,1520,()=>{sh(200);box(280,220,'#a8804c');at(0,-220,1,()=>box(230,170,'#b8905a'))},1.05);
 at(560,1560,NP.size(1560)*.95,()=>NP.desk(0));put(1480,1560,()=>{sh(60);S('M-50 0 h100 v-260 h-100Z',grad(-50,0,50,0,'#5a5a64','#2a2a34'),{ol:1.6,sb:8});for(const[a,c]of[[-20,'#2a2a40'],[18,'#6a2030']])line(`M${a} -250 L${a+6} -520 q10 -30 20 0`,c,12)},1.05);
 // a gas lamp on the wall
 gasl(720,700,1);gasl(1280,700,1);
 grade(0,{sx:.5,sy:.32,r0:.2,r1:1.05,c2:'rgba(104,82,150,1)',lamps:[[720,660,160,.35],[1280,660,160,.35]]});shaft([900,1100],560,{a:.22,w:70})}));
// ================= Washington: a big government office, tall windows on the dome, the flag
const usFlag=(X,Y,s)=>at(X,Y,s,()=>{line('M0 0 V-1200','#5a3a24',14);line('M0 0 V-1200','#d8a868',8);S('M-10 -1220 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0Z',metal(-10,10,'gold'),{ol:1.2});S('M8 -1180 C120 -1150 240 -1210 380 -1170 V-880 C240 -920 120 -860 8 -890Z','#fffaf4',{ol:1.8,sb:10,detail(){for(let i=0;i<7;i++){const y=-1180+i*44;S(`M8 ${y} C120 ${y+30} 240 ${y-30} 380 ${y+10} v22 C240 ${y-8} 120 ${y+52} 8 ${y+22}Z`,'#c8202c',{ol:0,rim:null})}S('M8 -1180 C60 -1166 110 -1176 170 -1180 V-1040 C110 -1036 60 -1026 8 -1040Z','#1f2f6a',{ol:0,rim:null});for(let j=0;j<5;j++)for(let i=0;i<6;i++)blob(24+i*26,-1164+j*26,3,3,'rgba(255,255,255,1)')}})});
const domeView=(w,h)=>{const x=L.ctx;x.fillStyle=grad(0,0,0,h,'#8ab8e4','#d8e4ea','#fbe8c8');x.fillRect(0,0,w,h);N.landscape(w,h*.62,h,{seed:8,rows:4,treeMax:10});const cx=w*.5,b=h*.6;S(`M${cx-w*.3} ${b} v${-h*.06} h${w*.6} v${h*.06}Z`,'#f4ecdc',{ol:1,sb:3});S(`M${cx-w*.12} ${b-h*.06} v${-h*.06} h${w*.24} v${h*.06}Z`,'#fffaf0',{ol:1,sb:3});S(`M${cx-w*.13} ${b-h*.12} C${cx-w*.13} ${b-h*.24} ${cx+w*.13} ${b-h*.24} ${cx+w*.13} ${b-h*.12}Z`,grad(cx-w*.1,0,cx+w*.1,0,'#ffffff','#e8e0d4','#b0a8a8'),{ol:1.2,sb:4});S(`M${cx-4} ${b-h*.29} v${-h*.04} h8 v${h*.04}Z`,'#fffaf0',{ol:.8})};
const state=lazy(()=>layer(W,H,x=>{ceil(230,'#e8e0cc',10);paperWall(230,1000,'#2c4a3c','#8ab890',33);panels(1000,1332,'#4a2c1c',14);
 for(const X of[300,1340])tallWin(X,400,360,800,['#8ab8e4','#d8e4ea','#fbe8c8'],{cols:3,rows:5,frame:'#f4ead8',view(){x.save();x.translate(X-10,340);domeView(380,900);x.restore()}});
 for(const X of[240,720,1280,1760])curtain(X,340,140,980,'#2a3a6a',X<1000?1:-1);
 bookcase(800,1200,420,1332,9,'#4a2818');
 floor(1330,'#6a3a24',4);rug(1000,1440,1860,700,1000,'#8a2030','#e8c070');
 usFlag(1760,1380,SZ(1380)*1.0);at(1000,1520,NP.size(1520)*1.15,()=>NP.desk(0));at(640,1440,NP.size(1440),()=>NS.chair());at(1400,1440,NP.size(1440),()=>NS.armchair());frame(560,560,160,200,(w,h)=>C.berlin(w,h,{seed:41,hz:.5}));
 chand(1000,160,1.1);
 grade(0,{sx:.5,sy:.32,lamps:[[1000,150,220,.3]]});shaft([400,1440],640,{a:.24,w:100})}));
// ================= the newsroom: brick, big iron windows, desks covered in paper, the press at the back
const news=lazy(()=>layer(W,H,x=>{const r=rng(41);x.fillStyle=grad(0,0,0,1332,'#5a2c24','#8a4a34');x.fillRect(0,0,W,1332);for(let j=0;j<44;j++)for(let i=0;i<34;i++){const X=i*62+(j%2)*31-20,Y=j*30;S(`M${X} ${Y} h58 v26 h-58Z`,ramp(['#4a2018','#6a3024','#7a3a2a','#8e4a34'],r()),{ol:.8,olc:'#3a1c18',rim:null,shade:null})}
 for(const X of[120,760,1400])I2.casement(X,300,480,620,(w,h)=>nyView(w,h,{seed:X}),{c:'#2a2a34'});
 // pipes, a wall clock, pinned front pages
 line('M0 250 H2000','#3a3a44',18);line('M0 246 H2000','#8a8a94',6);R.clock(1000,1110,56);for(let i=0;i<5;i++)frame([180,300,1380,1500,1620][i],1060,90,120,(w,h)=>{const x=L.ctx;x.fillStyle='#f4ecd8';x.fillRect(0,0,w,h);for(let k=0;k<9;k++){x.fillStyle=k==0?'#2a2a2a':'#8a8480';x.fillRect(6,8+k*12,w-12-(k%3)*8,k==0?8:3)}});
 // type cases under the windows: shallow drawers with brass pulls, galleys of set type on top
 for(const[x0,x1]of[[130,600]]){S(`M${x0} 1332 V1000 H${x1} V1332Z`,grad(0,1000,0,1332,'#a86a3c','#6a3a20'),{ol:2,sb:10,detail(){const r=rng(x0);for(let j=0;j<6;j++)for(let i=0;i<Math.floor((x1-x0-30)/74);i++){const a=x0+16+i*74,b=1016+j*50;S(`M${a} ${b} h66 v42 h-66Z`,grad(0,b,0,b+42,'#c08050','#7a4424'),{ol:1,rim:null});S(`M${a+24} ${b+18} h18 v6 h-18Z`,Mt.metalFill(a+24,0,a+42,0,'brass'),{ol:.6})}}});S(`M${x0-14} 986 H${x1+14} v16 H${x0-14}Z`,'#5a3020',{ol:1.6});for(let i=0;i<4;i++){const a=x0+30+i*((x1-x0-60)/4);S(`M${a} 986 v-22 h80 v22Z`,'#3a3a40',{ol:1});for(let k=0;k<8;k++)line(`M${a+6+k*9} 966 v16`,'#8a8a94',3)}}
 NP.drying(0);
 floor(1330,'#6a4a34',5);
 // the press at the back right and stacks of papers
 at(1620,1380,NP.size(1380)*1.9,()=>NP.press(0));
 for(const[X,Y]of[[420,1450],[1000,1450],[580,1640],[1420,1640]])put(X,Y,()=>D.table(300,420,'#8a5a34',()=>{for(let k=0;k<4;k++)S(`M${-220+k*60} ${-6-k*3} h120 v-6 h-120Z`,'#fffaf0',{ol:.8,rim:null,sb:2});S('M120 -10 h60 v-50 h-60Z','#2a2a30',{ol:1.2});line('M-150 -10 V-120','#3a3a40',6);S('M-190 -120 Q-150 -170 -110 -120Z','#2a6a4a',{ol:1.4})}),1);for(const[X,Y,n]of[[1300,1380,10],[420,1400,8],[1880,1420,12]])put(X,Y,()=>{sh(90);for(let k=0;k<n;k++)S(`M-90 ${-k*16} h180 v-16 h-180Z`,k%2?'#f4ecd8':'#e4dcc8',{ol:1,sb:3,rim:null})},1);
 // sheets of paper dropped on the floor, a wicker basket overflowing, a bentwood chair
 {const r=rng(77);for(let i=0;i<26;i++){const X=200+r()*1600,Y=1400+r()*480,k=.5+(Y-1330)/590,rt=(r()-.5)*1.2;x.save();x.translate(X,Y);x.rotate(rt);x.scale(k,k*.35);S('M-70 -50 h140 v100 h-140Z',grad(-70,-50,70,50,'#fffaf0','#e4dac8'),{ol:0,sb:3,detail(){for(let q=0;q<6;q++)line(`M-60 ${-36+q*14} h${90+(q%2)*20}`,'rgba(60,60,70,.35)',5)}});x.restore()}}
 put(700,1520,()=>{sh(90);S('M-80 0 L-96 -170 H96 L80 0Z',grad(-96,0,96,0,'#c89a5a','#8a6030','#5a3a1c'),{ol:0,sb:8,detail(){for(let q=0;q<9;q++)line(`M-96 ${-10-q*18} H96`,'rgba(60,30,10,.4)',3);for(let q=0;q<12;q++)line(`M${-90+q*16} 0 L${-100+q*17.5} -170`,'rgba(255,230,180,.25)',2)}});for(let q=0;q<6;q++){x.save();x.translate(-60+q*24,-176-((q*7)%3)*8);x.rotate((q%3-1)*.4);S('M-30 -10 h60 v20 h-60Z','#f4ecd8',{ol:0,sb:2});x.restore()}},1);
 put(1480,1500,()=>NS.chair(0),1);
 // bundles of today's paper tied with string, waiting on the floor; a coat stand with two hats
 for(const[X,Y,n,k]of[[260,1760,5,1.25],[1760,1800,4,1.3],[1880,1700,6,1.15],[130,1620,3,1.1]])put(X,Y,()=>{sh(120);for(let j=0;j<n;j++){const y=-j*44;S(`M-110 ${y} h220 v-44 h-220Z`,j%2?'#f4ecd8':'#e8dfcb',{ol:1.4,sb:4,detail(){for(let q=0;q<5;q++)line(`M-106 ${y-6-q*8} h212`,'rgba(120,110,100,.35)',1.2)}});line(`M-20 ${y} v-44 M40 ${y} v-44`,'#8a6a40',3)}},k);
 put(1960,1440,()=>{sh(60);S('M-50 0 h100 l-40 -20 h-20Z','#3a2014',{ol:1.4});S('M-6 -20 V-620 h12 V-20Z',grad(-6,0,6,0,'#a8683c','#5a3020'),{ol:1.4});for(const s2 of[-1,1])line(`M0 -600 q${s2*40} -10 ${s2*54} 20`,'#3a2014',6);S('M-86 -600 q-6 -50 30 -60 q40 -8 46 40 q30 6 20 20 h-100Z','#2a2a30',{ol:1.4,sb:4});S('M20 -560 q0 -40 30 -44 q34 0 34 40 q20 4 14 14 h-86Z','#6a4a30',{ol:1.4,sb:4})},1);
 for(const X of[300,1000,1700]){line(`M${X} 0 V380`,'#2a2a30',4);at(X,400,1,()=>{S('M-70 0 Q0 -60 70 0Z','#2a5a4a',{ol:1.6,sb:6});scr(()=>blob(0,40,200,120,'rgba(255,220,140,.4)'))})}
 grade(0,{sx:.5,sy:.28,lamps:[[300,420,180,.3],[1000,420,180,.3],[1700,420,180,.3]]});shaft([360,1000,1640],600,{a:.2,w:120})}));
// ================= the family mansion: gold, mirrors, palms, a grand fireplace
const mansion=lazy(()=>layer(W,H,x=>{ceil(230,'#f4e8cc',10);paperWall(230,1040,'#d8c8a0','#f4e0a0',51);panels(1040,1332,'#f4ead8',14);
 // a marble fireplace with a gilt mirror, between two tall windows
 for(const X of[220,1420])tallWin(X,380,360,820,['#8ab8e4','#e0e4e0','#fbe4c0'],{cols:3,rows:5,frame:'#fffaf0',view(){x.save();x.translate(X-10,320);I2.country(380,920,{seed:X});x.restore()}});for(const X of[160,640,1360,1840])curtain(X,320,140,1000,'#5a1c4a',X<1000?1:-1);
 S('M760 380 h480 v560 h-480Z',metal(760,1240,'gold'),{ol:2.4,sb:16});{x.save();x.beginPath();x.rect(800,420,400,480);x.clip();x.translate(800,400);I2.country(400,520,{seed:77});x.restore();S('M800 420 h400 v480 h-400Z','rgba(0,0,0,0)',{ol:2,rim:null});mul(()=>{const g=x.createLinearGradient(0,420,0,900);g.addColorStop(0,'rgba(230,200,160,1)');g.addColorStop(1,'rgba(200,170,140,1)');x.fillStyle=g;x.fillRect(800,420,400,480)})}
 for(const X of[700,1300]){S(`M${X-8} 760 h16 v-40 h-16Z`,metal(X-8,X+8,'gold'),{ol:1.2});line(`M${X} 740 q-40 0 -50 -40 M${X} 740 q40 0 50 -40`,'#a8782c',6);for(const d of[-50,50]){S(`M${X+d-6} 700 v-40 h12 v40Z`,'#fffaf0',{ol:1});scr(()=>blob(X+d,650,40,50,'rgba(255,220,150,.55)'))}}
 S('M700 1332 V1040 h600 v292 h-90 v-200 h-420 v200Z',grad(700,0,1300,0,'#fffaf4','#ece0d8','#b8a8ac'),{ol:2.2,sb:16,detail(){for(let i=0;i<6;i++)line(`M${720+i*100} 1050 q40 20 80 0`,'#c8b8b0',2,.6)}});S('M680 1020 h640 v30 h-640Z','#fffaf4',{ol:2,sb:8});S('M790 1332 V1132 h420 v200Z','#1a1018',{ol:1.6});
 I2.fire(0,1000,1320,1);
 for(const X of[760,1240])put(X,1012,()=>{S('M-30 0 h60 v-60 h-60Z',metal(-30,30,'gold'),{ol:1.6});S('M-6 -60 v-100 h12 v100Z','#fffaf0',{ol:1})},.5);
 at(1000,1020,.5,()=>{S('M-70 0 h140 v-30 h-140Z',metal(-70,70,'gold'),{ol:1.6});S('M-56 -30 V-170 Q0 -230 56 -170 V-30Z',metal(-56,56,'gold'),{ol:1.8,sb:8});S('M-36 -120 a36 36 0 1 0 72 0 a36 36 0 1 0 -72 0Z','#fffaf0',{ol:1.4});line('M0 -120 V-146 M0 -120 L18 -112','#2a2a30',3)});
 for(const X of[860,1140])at(X,1022,.42,()=>D.vase(['#fffaf4','#e8c070','#8a5a30'],X,1));
 at(1880,1440,NP.size(1440)*1.05,()=>D.harp());for(const X of[640,1360])put(X,1400,()=>{sh(70);S('M-60 -300 h120 v20 h-120Z','#5a3020',{ol:1.6});for(const d of[-46,40])S(`M${d} -280 l6 280 h-10 l-2 -280Z`,'#5a3020',{ol:1.2});S('M-18 -300 v-60 h36 v60Z','#e8d8c0',{ol:1.2});S('M-50 -360 l20 -80 h60 l20 80Z','#f4e0b0',{ol:1.4,sb:6});scr(()=>blob(0,-400,120,100,'rgba(255,220,150,.45)'))},.8);
 floor(1330,'#8a5030',12);rug(1000,1440,1880,800,1120,'#2a5a5a','#e8c070');
 at(160,1400,NP.size(1400)*1.1,()=>NS.palm(0));at(1860,1400,NP.size(1400)*1.1,()=>NS.palm(0));put(420,1390,()=>D.sofa('#6a2a5a'),.7);put(1600,1390,()=>D.sofa('#6a2a5a'),.7);put(560,1500,()=>D.vase(['#fffaf4','#e8c070','#8a5a30'],5,1),1.1);
 chand(1000,170,1.2);
 grade(0,{sx:.5,sy:.34,lamps:[[1000,150,240,.32],[1000,1250,260,.4]]});shaft([400,1600],620,{a:.22,w:100})}));

module.exports={nyOffice,state,news,mansion,nyView,studyA,studyB,throne,stampSheet,chand,frWin,bookcase,grade,sh};
if(require.main===module){const n=process.argv[2];const v=module.exports[n]();const o=K.createCanvas(2600,1920),x=o.getContext('2d');
 // 2000-wide room kept at its size in the middle of a 2600 world, the edges stretched and blurred
 if(process.argv[4]=='raw'){x.drawImage(v,0,0,2600,1920)}else{x.drawImage(v,0,0,60,v.height,0,0,300,1920);x.drawImage(v,v.width-60,0,60,v.height,2300,0,300,1920);x.filter='blur(6px)';x.drawImage(o,0,0);x.filter='none';x.drawImage(v,0,0,v.width,v.height,300,0,2000,1920)}
 require('fs').writeFileSync(process.argv[3],o.toBuffer('image/jpeg',92));console.log(n,'saved')}
