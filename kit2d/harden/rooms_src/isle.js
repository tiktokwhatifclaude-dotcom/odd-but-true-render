// HARDEN-HICKEY: Trindade, the volcanic rock in the South Atlantic. Painted per pixel: ridged relief, lit from the upper left.
// worlds 2600 x 1920, horizon HZ. Sun upper left.
const K=require('../core/lib');const {L,rng,lerp,cl,blob,line,P,strand}=K;const N=require('../core/nature'),G=require('../core/light');const {fbm,noise,ss,vor}=require('../core/noise');const {mix,ramp}=N;const {S,grad}=require('../norton/sets');
const {lt,dk,mul,scr,lazy}=require('../kopenick/city');
const W=2600,H=1920,HZ=820;
const layer=(w,h,fn,q=1.25)=>{const c=K.createCanvas(Math.ceil(w*q),Math.ceil(h*q)),pc=L.ctx,pw=L.W,ph=L.H;L.ctx=c.getContext('2d');L.ctx.scale(q,q);L.W=c.width;L.H=c.height;fn(L.ctx);L.ctx=pc;L.W=pw;L.H=ph;return c};
const M={...G.MOOD.golden,sky:['#2a6cc4','#4f98dc','#98c8ea','#d6e8e4','#fff0cc'],lit:'#fffaf0',mid:'#e8e0ea',dark:'#8aa0d0',haze:'#dfeaf0',glow:'#ffe6a4',rim:'#fff6cc'};
const hx=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
const RA=cs=>{const q=cs.map(hx);return t=>{t=cl(t)*(q.length-1);const i=Math.min(q.length-2,Math.floor(t)),u=t-i;return[0,1,2].map(k=>q[i][k]+(q[i+1][k]-q[i][k])*u)}};
const ridged=(x,y,o,s)=>{let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){const n=1-Math.abs(2*noise(x*f+i*13.1,y*f+i*7.7,s)-1);v+=a*n*n;t+=a;a*=.5;f*=2.07}return v/t};
// ---------- terrain: rock seen from the front. top(x) = skyline, floor = y where it meets the water.
// face: 0 = a mountain side (ridges run down), 1 = a flat top surface seen a little from above (edge(x) = where the top ends)
const ROCK=['#100c12','#1f161c','#34242a','#523834','#7c5646','#a87c60','#d8b08c','#f6dcb8'],VEG=['#12261c','#1a3a24','#2c5a2c','#4a7a34','#7ca044','#c0cc70'];
const terrain=(x0,x1,top,floor,o={})=>{const X=L.ctx,f=o.res||1.5,sd=o.sd||1,sc=o.scale||1,pw=Math.ceil((x1-x0)/f),yt=Math.min(...Array.from({length:60},(_,i)=>top(x0+(x1-x0)*i/59)))-4,ph=Math.ceil((floor-yt)/f)+2,c=K.createCanvas(pw,ph),q=c.getContext('2d'),I=q.createImageData(pw,ph);
 const A=RA(o.pal||ROCK),B=RA(o.veg||VEG),hz=hx(o.haze||'#cfe0ee'),hf=o.hf||0,vg=o.vegAmt??.8,edge=o.edge,lx=-.55,ly=-.62,lz=.56;const Hh=(x,y)=>{const g=ridged(x/(55*sc)+sd*5+.4*fbm(x/300,y/300,2,sd),y/(380*sc),4,sd),b=fbm(x/(170*sc),y/(150*sc),4,sd+3),st=fbm(x/(500*sc),y/(26*sc),2,sd+4);return(g*.9+b*.9+st*.25)*sc*90};
 for(let j=0;j<ph;j++){const y=yt+j*f;for(let i=0;i<pw;i++){const x=x0+i*f,t=top(x);if(y<t)continue;const d=y-t;
   // base normal: a mountain side leans toward the side it faces; the top surface faces up
   let bx=0,by=-.15,bz=1;const tl=top(x-6),tr=top(x+6),sl=(tr-tl)/12;bx=cl(sl*1.6,-1.2,1.2)*Math.exp(-d/(160*sc));if(edge){const e=edge(x);if(y<e){bx*=.3;by=-1.1;bz=.55}else{by=.05}}
   // big chiselled planes with a few deep cracks, over water-worn gullies that run down the rock
   const cw=(o.cell||1)*sc,wx=x+70*sc*(fbm(x/(160*sc),y/(160*sc),3,sd+11)-.5),wy=y+70*sc*(fbm(x/(160*sc)+9,y/(160*sc),3,sd+12)-.5),V1=vor(wx/(170*cw)+sd*3,wy/(230*cw),sd),V2=vor(wx/(60*cw),wy/(90*cw),sd+5),id=V1[2],id2=V2[2];
   const e1=5*sc,gh=(X,Y)=>ridged(X/(70*sc)+.5*fbm(X/400,Y/400,2,sd),Y/(300*sc),3,sd)*.8+fbm(X/(200*sc),Y/(160*sc),3,sd+3)*.6,g0=gh(x,y),gx=(gh(x+e1,y)-g0)/e1*60*sc,gy=(gh(x,y+e1)-g0)/e1*60*sc;
   let nx=bx+(id-.5)*.95+(id2-.5)*.14-gx*.22,ny=by+((id*7.3)%1-.55)*.6+((id2*5.1)%1-.5)*.1-gy*.16,nz=bz;const m=1/Math.hypot(nx,ny,nz);nx*=m;ny*=m;nz*=m;
   let l=nx*lx+ny*ly+nz*lz;l=cl(.06+l*1.0);l=Math.pow(l,1.15);const gr=fbm(x/(10*sc),y/(10*sc),3,sd+9);l=cl(l+(gr-.5)*.12-Math.min(.2,d/(900*sc))*.4);
   const ck=(V1[1]-V1[0])/(((id*13.7)%1)>.45?1:9);if(ck<.03)l*=.55+ck/.03*.45;else if(ck<.07&&nx<-.1)l=cl(l+.1*(1-(ck-.035)/.035));
   const bn=1/Math.hypot(bx-gx*.22,by-gy*.16,bz),upB=-(by-gy*.16)*bn;
   // rim of light on the skyline, darker crevices
   if(d<5*sc)l=cl(l+.25*(1-d/(5*sc))*(nx<0?1:.3));
   const up=cl(upB*1.4+.15),vm=vg*ss(.55,.8,up*.7+fbm(x/(140*sc),y/(110*sc),5,sd+7)*.7-.1)*ss(0,60*sc,d)*(o.vegBand?o.vegBand(x,y):1);
   const warm=[255,226,180],cool=[70,70,130];const rd=fbm(x/(380*sc),y/(300*sc),3,sd+21);let a=A(l);a=a.map((v,n)=>v*[1.0+.16*(rd-.5)*2,1-.05*(rd-.5)*2,1-.14*(rd-.5)*2][n]);a=a.map((v,n)=>lerp(v,l>.55?warm[n]:cool[n],l>.55?(l-.55)*.35:(.55-l)*.3));let b=B(cl(l*1.05+(gr-.5)*.3));const k=(j*pw+i)*4;for(let n=0;n<3;n++){let v=lerp(a[n],b[n],vm);v=lerp(v,hz[n],hf);I.data[k+n]=v}I.data[k+3]=255}}
 q.putImageData(I,0,0);X.save();X.imageSmoothingQuality='high';X.drawImage(c,x0,yt,pw*f,ph*f);X.restore()};
// jagged skyline from ridged noise, shaped by an envelope
const sky=(peaks,sd,amp)=>x=>{let e=0;for(const[px,ph,pw]of peaks)e=Math.max(e,ph*Math.exp(-Math.pow((x-px)/pw,2)));const r=ridged(x/190+sd,sd*.7,4,sd+1);return -e*(.78+.34*r)-amp*fbm(x/60,sd,3,sd+2)};
// ---------- the ocean: deep blue, wave rows in perspective, sun glitter
const ocean=(y0,y1,o={})=>{const X=L.ctx,r=rng(o.sd||3),cs=o.cols||['#174a94','#1c5cac','#2672bc','#2f86c4','#4aa0cc'];X.fillStyle=grad(0,y0,0,y1,...cs);X.fillRect(0,y0,W,y1-y0);
 const n=o.n||2600;for(let i=0;i<n;i++){const u=Math.pow(r(),1.7),y=lerp(y0+2,y1,u),s=.25+u*2.2,x=r()*W,w=(30+r()*90)*s,h=(1.5+r()*3)*s;const dark=r()<.55;blob(x,y,w,h,dark?`rgba(12,40,96,${.22+.2*u})`:`rgba(170,220,250,${.12+.18*u})`);if(!dark&&r()<.25)line(`M${x-w*.6} ${y-h*.4} q${w*.6} ${-h*1.6} ${w*1.2} 0`,`rgba(255,255,255,${.25+.35*u})`,Math.max(.6,h*.5))}
 // sun path on the water
 scr(()=>{for(let i=0;i<700;i++){const u=Math.pow(r(),1.3),y=lerp(y0+4,y1*.9,u),x=(o.sun||700)+(r()-.5)*(120+u*900),w=(8+r()*40)*(.3+u);blob(x,y,w,1+u*2.5,`rgba(255,246,214,${.35*(1-u*.6)*r()})`)}X.save();X.filter='blur(30px)';blob(o.sun||700,y0+20,420,40,'rgba(255,240,200,.35)');X.restore()})};
// surf: white water where the sea breaks on a shore line y(x)
const surf=(x0,x1,yf,o={})=>{const X=L.ctx,r=rng(o.sd||5),s=o.s||1,c=K.createCanvas(Math.ceil(x1-x0+160*s),Math.ceil(200*s)),q=c.getContext('2d'),pc=L.ctx;L.ctx=q;q.translate(-x0+80*s,0);const y0=Math.min(yf(x0),yf(x1),yf((x0+x1)/2))-100*s;q.translate(0,-y0);
 // churning white water: a broken band hugging the shore, lumps of foam above it, lacy streaks spreading out on the sea
 for(let i=0;i<(x1-x0)/2.2;i++){const x=x0+r()*(x1-x0),y=yf(x),u=r(),h=(10+30*fbm(x/50,2,3,o.sd||5))*s;blob(x,y-h*u*.9,(6+r()*18)*s,(4+r()*10)*s,`rgba(255,255,255,${.55+.4*r()})`)}
 for(let i=0;i<(x1-x0)/3;i++){const x=x0-40*s+r()*(x1-x0+80*s),y=yf(Math.min(x1,Math.max(x0,x)))+(6+r()*60)*s;blob(x,y,(10+r()*40)*s,(1.5+r()*4)*s,`rgba(225,245,255,${.18+.4*r()})`)}
 for(let i=0;i<40;i++){const x=x0+r()*(x1-x0),y=yf(x)+r()*30*s;line(`M${x-40*s} ${y} q${20*s} ${-6*s} ${40*s} 0 t${40*s} 0`,`rgba(255,255,255,${.3+.3*r()})`,1.5*s)}
 L.ctx=pc;X.save();X.filter=`blur(${.8*s}px)`;X.drawImage(c,x0-80*s,y0);X.restore()};
// his two-masted schooner (from the castaway ship, without the Christmas lights), origin waterline
const {at}=require('../norton/places');
const schooner=(g=0)=>{const w='#f4e8d0',wd=(X,Y,l,a,c='#8a5a38',t=10)=>at(X,Y,1,()=>S(`M0 ${-t/2} H${l} V${t/2} H0Z`,grad(0,-t/2,0,t/2,lt(c,.4),c,dk(c,.45)),{ol:1.6,sb:4}),a);const f=Math.sin(g*9)*10;
 for(const[X,h]of[[-170,620],[150,690]])S(`M${X-9} -60 L${X-5} ${-h} h10 L${X+9} -60Z`,grad(X-9,0,X+9,0,'#d8a468','#7a4a34','#38202a'),{ol:1.8,sb:6});
 for(const[a,b]of[[-170,-620],[150,-690]])for(const k of[-150,-80,70,140])line(`M${a} ${b+30} L${a+k} -86`,'#2a2030',2.2,.85);line('M150 -690 L-170 -620 L-430 -110 M150 -690 L470 -150','#2a2030',2.4);
 const sail=(d,c)=>S(d,grad(-200,-600,200,-100,'#fffaf0',c||'#e4d4c0','#94849a'),{ol:2.2,sx:16,sb:44,detail(){for(let i=0;i<14;i++)strand(-420+i*70,-640,-440+i*70+f,-400,-420+i*70,-90,7,'#6a5a7a',.3)}});sail(`M-160 -590 C${-60+f} -470 ${-40+f} -300 -20 -150 L-160 -140Z`);sail(`M162 -650 C${290+f} -500 ${310+f} -320 330 -160 L162 -130Z`);sail(`M140 -600 C${40+f} -480 ${20+f} -300 0 -170 L60 -160 L96 -300 L70 -330 L120 -400Z`);S(`M-184 -560 C${-260+f} -400 ${-330+f} -240 -420 -120 L-190 -150Z`,grad(-420,-500,-180,-100,'#fffaf0','#d8c8c0','#8a7a94'),{ol:2.2,sb:40});
 S('M-400 -110 C-380 -20 -330 50 -260 80 H300 C370 40 410 -40 430 -150 L380 -120 C200 -76 -200 -76 -400 -110Z',grad(0,-150,0,80,'#4a7a8c','#264a68','#14223c'),{ol:3,sx:12,sy:14,sb:50,detail(){for(let i=0;i<7;i++)line(`M-420 ${-88+i*22} C-200 ${-54+i*22} 200 ${-54+i*22} 440 ${-124+i*22}`,'#0c1830',2,.55);line('M-420 -84 C-200 -50 200 -50 440 -122','#f4e8d0',11);for(let i=0;i<6;i++){const X=-230+i*90;S(`M${X-15} -22 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0Z`,'#ffd884',{ol:3,olc:'#c89a54',rim:null})}}});S('M-408 -128 C-200 -92 200 -92 390 -136 L434 -168 L436 -148 L388 -114 C200 -70 -200 -70 -404 -106Z',grad(0,-160,0,-80,'#d8a468','#8a5a38'),{ol:2.2,sb:8});wd(420,-150,150,-.35,'#8a5a38',13);
 S('M-300 -112 V-176 H-196 V-104Z',grad(-300,0,-196,0,'#e8c088','#a87048','#5a3830'),{ol:2.2,sb:12});S('M-312 -174 H-184 V-190 H-312Z','#8a3a34',{ol:2});S('M-272 -120 v-36 h40 v36Z','#ffe09a',{ol:2,rim:null});
 // his pennant at the top of the mainmast
 line('M150 -690 v-40','#2a2030',3);S(`M152 -728 L${230+f*.6} -712 L152 -696Z`,grad(150,-728,232,-696,'#ffe27a','#e8b83c'),{ol:1.6,sb:4});S(`M152 -716 L${210+f*.5} -711 L152 -706Z`,'#d8283c',{ol:0,rim:null})};
module.exports={schooner,W,H,HZ,M,layer,terrain,sky,ocean,surf,ridged,RA,ROCK,VEG,lazy,mul,scr,lt,dk};
