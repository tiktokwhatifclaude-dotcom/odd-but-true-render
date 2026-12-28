const K=require('../core/lib');const {L,cl,lerp,rng,P,shape,line,blob,strand,limbPts,ribbon,ik,inner,Path2D}=K;const {eye,brow,grad,hand,HANDS}=require('./parts');const C=()=>L.ctx;
// smooth closed outline through points; also returns samples with outward normals so fur can grow from the edge
function spl(p,n=14){const N=p.length,s=[];for(let i=0;i<N;i++){const a=p[(i+N-1)%N],b=p[i],c=p[(i+1)%N],d=p[(i+2)%N];for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;s.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}
 let A=0;for(let i=0;i<s.length;i++){const q=s[(i+1)%s.length];A+=s[i][0]*q[1]-q[0]*s[i][1]}const sg=A>0?1:-1;const path=new Path2D();s.forEach((q,i)=>i?path.lineTo(...q):path.moveTo(...q));path.closePath();
 return{path,s:s.map((q,i)=>{const a=s[(i+s.length-1)%s.length],b=s[(i+1)%s.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[q[0],q[1],dy/l*sg,-dx/l*sg]})}}
let FUR=['#f29a45','#d96f27','#b8501c','#8e3714','#ffc27a'],BASE=['#e88435','#bd561e'];const setFur=(f,b)=>{FUR=f;BASE=b};
// shaggy coat: dark ragged edge, painted base, then thousands of hairs that hang with gravity
function fur(o){const c=C(),r=rng(o.seed||1),{path,s}=o.sh,len=o.len||60,g=o.g??.75;const bb=path.getBounds();const sk=(q,z)=>o.skip?o.skip(q,z):0;
 const tuft=(col,w,k,grow)=>{for(let i=0;i<s.length;i++){const[q,z,nx,ny]=s[i],r1=r(),r2=r();const f=1-sk(q,z);if(f<.05)continue;const l=len*(.55+r1*.75)*k*(.4+.6*f);const dx=nx*(1-g)+(r2-.5)*.5,dy=ny*(1-g)+g;const x0=q-nx*14,y0=z-ny*14;strand(x0,y0,x0+dx*l*.5+nx*grow,y0+dy*l*.45,x0+dx*l+nx*grow*.4,y0+dy*l,w*f,col,f)}};
 tuft('#2a0f0c',11,1.12,5);tuft(FUR[3],8.5,1.0,2);
 shape(path,{fill:o.fill||grad(bb[0],bb[1],bb[2],bb[3],o.c0||BASE[0],o.c1||BASE[1],o.c2||FUR[3]),shade:o.skip?'rgba(60,8,50,.4)':'rgba(60,8,50,.62)',lite:o.skip?null:'rgba(255,214,130,.55)',ol:0,sx:o.sx??34,sb:o.sb??70,lx:12,lb:26,rim:null});
 for(let i=0;i<s.length;i++){const[q,z,nx,ny]=s[i];for(let k=0;k<2;k++){const r1=r(),r2=r(),r3=r();const f=cl((-.05-ny)*4)*(1-sk(q,z));if(f<.05)continue;const l=len*(.3+r1*.35),t=(nx>=0?1:-1)*(.5+r2*.5);strand(q-nx*10,z-ny*10,q+nx*6+t*l*.35,z+ny*9,q+t*l*.8,z+l*.35,5,FUR[[0,1,4,2][r3*4|0]],.95*f)}}
 tuft(FUR[1],6,.86,1);tuft(FUR[0],3.6,.7,2);
 const n=o.n||900;for(let i=0;i<n;i++){const r1=r(),r2=r(),r3=r(),r4=r(),r5=r(),r6=r(),r7=r();let x,y,a0=0,u;if(o.pos){const p=o.pos(r1,r2);x=p[0];y=p[1];a0=p[2];u=r2}else{x=lerp(bb[0],bb[2],r1);y=lerp(bb[1],bb[3],r2);if(!path.isPointInPath(x,y))continue;u=r1;a0=o.flow?o.flow(x,y):0}
  const l=len*(.6+r3*.9),a=a0+(r4-.5)*.55;const col=u<.35?FUR[[0,0,1,4][r5*4|0]]:u<.7?FUR[[0,1,2][r5*3|0]]:FUR[[1,2,3][r5*3|0]];strand(x,y,x+Math.sin(a)*l*.5+(r6-.5)*14,y+Math.cos(a)*l*.5,x+Math.sin(a+.2)*l,y+Math.cos(a+.2)*l,3.2+r7*2.4,col,.62)}}
const SKN={fill:'#8a6152',shade:'rgba(40,8,48,.62)',lite:'rgba(255,206,150,.5)',ol:3.8,crease:'#3a1c20',palm:0};
const PINCH={f:[[-29,-34,66,14,.42,.75,.35],[-9,-40,80,14,.5,.95,.95],[12,-39,76,13.6,.5,1.0,1.0],[32,-31,64,12.5,.5,1.0,1.0]],th:[[-30,22],[-44,-14],[-26,-54],[8,-70]]};
// Fu. o: x,y,s,rot,turn,look,open,grin,brow
function fuBody(o){const c=C();c.save();c.translate(o.x,o.y);c.scale(o.s,o.s);
 fur({sh:spl([[-120,120],[-230,190],[-300,340],[-330,560],[-320,900],[0,960],[340,900],[350,560],[320,340],[240,190],[120,120],[0,100]]),seed:3,len:120,n:2600,g:.8,flow:(x)=>x*.0011});c.restore()}
function fuHead(o){const c=C();c.save();c.translate(o.x,o.y);c.scale(o.s,o.s);c.rotate(o.rot||0);const T=o.turn||0,f=T*34;
 // crown of hair, parted in the middle and lying down over the cheek pads
 fur({sh:spl([[-168,20],[-150,-110],[-92,-186],[0,-214],[92,-186],[150,-110],[168,20],[100,70],[-100,70]]),seed:5,len:46,n:900,g:.55,step:1,flow:(x)=>x*.012});
 // cheek pads
 const pad=spl([[f*.2,-120],[72+f*.4,-122],[132+f*.2,-96],[172,-34],[190,44],[178,118],[128,166],[60,176],[0,170],[-60,176],[-128,166],[-178,118],[-190,44],[-172,-34],[-132+f*.2,-96],[-72+f*.4,-122]]);
 shape(pad.path,{fill:grad(-210,-140,210,180,'#a87560','#80574c','#4f3136'),shade:'rgba(36,6,46,.7)',lite:'rgba(255,214,160,.6)',ol:5,sx:30,sb:58,lx:10,lb:20,detail(){const r=rng(9);
  for(const s of[-1,1])for(let i=0;i<9;i++){const a=-1.05+i*.27,x0=s*(104+r()*8)+f,y0=20+Math.sin(a)*70,x1=s*(164+r()*14),y1=24+Math.sin(a)*128;line(`M${x0} ${y0} Q${(x0+x1)/2} ${(y0+y1)/2-8} ${x1} ${y1}`,'#33181f',3,.42);line(`M${x0} ${y0+4} Q${(x0+x1)/2} ${(y0+y1)/2-4} ${x1} ${y1+4}`,'#d9a387',1.8,.4)}
  for(let i=0;i<260;i++){const x=r()*420-210,y=r()*330-145;blob(x,y,3+r()*5,3+r()*4,r()<.5?'rgba(255,214,180,.16)':'rgba(40,14,24,.2)')}
  blob(-128,-20,54,70,'rgba(255,206,160,.28)')}});
 // forehead hair: falls from the parting over the top of the pads
 {const r=rng(7);for(const[col,ww,l]of[['#2a0f0c',9,1.1],[FUR[3],7,1],[FUR[2],6,.95],[FUR[1],5,.88],[FUR[0],3.8,.78],[FUR[4],2.4,.6]])for(let i=0;i<120;i++){const u=r()*2-1,x0=f*.5+u*70,y0=-222+Math.abs(u)*30+r()*40;const x1=f*.6+u*(150+r()*34),y1=-104+Math.abs(u)*66+r()*26-(1-Math.abs(u))*6;strand(x0,y0,lerp(x0,x1,.62),lerp(y0,y1,.3)-12,lerp(x0,x1,l),lerp(y0,y1,l),ww,col,.95)}}
 // eye mask: darker skin, heavy brow ridge
 const mask=spl([[f-86,-74],[f-40,-100],[f,-88],[f+40,-100],[f+86,-74],[f+92,-14],[f+58,34],[f,30],[f-58,34],[f-92,-14]]);
 shape(mask.path,{fill:grad(f-90,-90,f+90,40,'#9d6f5e','#70493f','#4a2c30'),shade:'rgba(30,4,40,.55)',lite:'rgba(255,212,160,.4)',ol:0,sx:12,sb:24,rim:null,detail(){line(`M${f-70} -66 Q${f-34} -88 ${f-6} -66 M${f+6} -66 Q${f+34} -88 ${f+70} -66`,'#2c141a',4,.6);line(`M${f-5} -58 q-4 24 0 48 M${f+6} -58 q4 24 0 48`,'#2c141a',2.6,.45)}});
 for(const s of[-1,1])eye({x:s*39+f*1.25,y:-26,w:26*(1-T*s*.14),h:21,open:s>0?(o.openR??o.open):o.open,look:o.look,iris:['#e0a050','#8a4a1c','#2a120a'],lid:'#c08f7c',lash:4.5,flip:s<0,tilt:-.04,ir:17.5,pup:.42,socket:'rgba(30,8,20,.5)'});
 for(const s of[-1,1]){const b=o.brow*13+(s>0?(o.browR||0)*12:0);brow(s*12+f*1.3,-62-b*.6,s*40+f*1.25,-78-b,s*74+f*1.1,-58-b*.7,6.5,'#7c3212',20+s,40)}
 line(`M${f*1.25-66} 4 q26 16 52 2 M${f*1.25+14} 6 q26 14 52-2`,'#2c141a',2.6,.55);
 // muzzle
 const mx=f*1.5,g=o.grin;const mz=spl([[mx-40,18],[mx,8],[mx+40,18],[mx+92,60],[mx+112,112],[mx+82,162],[mx,182],[mx-82,162],[mx-112,112],[mx-92,60]]);
 shape(mz.path,{fill:grad(mx-110,10,mx+110,180,'#d9a688','#b27e68','#7a4c48'),shade:'rgba(60,12,56,.55)',lite:'rgba(255,222,176,.6)',ol:4,sx:22,sb:40,lx:8,lb:16,detail(){const r=rng(4);blob(mx-34,58,46,28,'rgba(255,236,210,.4)');for(let i=0;i<60;i++)blob(mx+r()*180-90,40+r()*120,2.4,2.4,'rgba(60,24,30,.45)');for(let i=0;i<12;i++){const x=mx-88+i*16;line(`M${x} ${54+Math.abs(i-5.5)*3} q${(i-5.5)*1.4} 14 ${(i-5.5)*1.2} 26`,'#5c3036',1.8,.28)}}});
 // nostrils
 for(const s of[-1,1])line(`M${mx+s*7} 36 q${s*12} -10 ${s*19} 5`,'#2a1016',5.5,.95);
 // mouth: wide guilty grin with teeth
 const y=108,w=lerp(58,92,g),up=g*26;const lip=`M${mx-w} ${y-up} C${mx-w*.55} ${y+8} ${mx+w*.55} ${y+8} ${mx+w} ${y-up-(o.smirk||0)*8}`;
 if(o.teeth>.03){const d=o.teeth*30,mo=P(`${lip} C${mx+w*.6} ${y+16+d} ${mx-w*.6} ${y+16+d} ${mx-w} ${y-up}Z`);c.save();c.fillStyle='#3a0d16';c.fill(mo);c.clip(mo);c.fillStyle='#fff3d6';c.fillRect(mx-w,y-up,2*w,up+14+d*.42);c.fillStyle='#f3dfb8';c.fillRect(mx-w,y+12+d*.55,2*w,40);for(let i=-5;i<=5;i++)line(`M${mx+i*15} ${y-40} V${y+60}`,'#8a6048',2,.55);line(`M${mx-w} ${y-4} C${mx-w*.5} ${y+14+d*.4} ${mx+w*.5} ${y+14+d*.4} ${mx+w} ${y-4}`,'#5a2020',3.2,.9);inner(mo,'rgba(30,0,16,.6)',0,5,8);c.restore();line(mo,'#2a1016',4.4)}else line(lip,'#2a1016',5.5);
 line(`M${mx-w-9} ${y-up-12} q-7 12 2 24 M${mx+w+9} ${y-up-12} q7 12-2 24`,'#3a1c20',3.4,.6);line(`M${mx-40} ${y+48} q40 12 80 0`,'#3a1c20',2.6,.4);
 // the wire glints at the corner of the lip
 if(o.wire){line(`M${mx+w-20} ${y-up+10} q12 3 21-7`,'#fdfcff',4);blob(mx+w,y-up+3,20,20,'rgba(255,255,255,.95)')}
 // beard
 {const r=rng(12);for(const[col,ww,l]of[['#2a0f0c',9,1.12],[FUR[3],7,1],[FUR[1],5,.9],[FUR[0],3.4,.8]])for(let i=0;i<54;i++){const u=i/53*2-1,x=mx+u*104,yy=150+32*(1-u*u)*1.0-(Math.abs(u)>.8?22:0);const L1=(74+34*(1-Math.abs(u)))*l*(.8+r()*.4);strand(x,yy-4,x+u*16+(r()-.5)*16,yy+L1*.5,x+u*26+(r()-.5)*22,yy+L1,ww,col)}
  for(let i=0;i<46;i++){const s=i%2?1:-1,x=mx+s*(26+r()*56),yy=66+r()*18;strand(x,yy,x+s*8,yy+12,x+s*(15+r()*8),yy+24+r()*8,1.8,r()<.5?'#d96f27':'#8e3714',.8)}}
 c.restore()}
function fuArm(s0,h0,l1,l2,bend,w0,w1,seed,s=1){const e=ik(s0,h0,l1,l2,bend),a=limbPts(s0,e,h0);const pts=[];const R=ribbon(a,t=>lerp(w0,w1,t));const n=R.L.length;for(let i=0;i<n;i+=6)pts.push(R.L[i]);pts.push(R.L[n-1]);pts.push(R.R[n-1]);for(let i=n-7;i>=0;i-=6)pts.push(R.R[i]);fur({sh:spl(pts,16),seed,len:92*s,n:1100,g:.88,sx:18,sb:36});return Math.atan2(a[a.length-1][1]-a[a.length-5][1],a[a.length-1][0]-a[a.length-5][0])}
module.exports={fur,spl,fuBody,fuHead,fuArm,SKN,PINCH,FUR};
// ---- jointed limb with shorter fur so knees and elbows read; returns end angle
let CX=0;const setCenter=v=>{CX=v};
function limb(a0,b0,c0,w0,wm,w1,seed,len=46,n=900,o={}){if(o.solid)return limb0(a0,b0,c0,w0,wm,w1,seed,len,n,o);const c=C(),cv=K.createCanvas(c.canvas.width,c.canvas.height),k=cv.getContext('2d');const m=c.getTransform();k.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);L.ctx=k;limb0(a0,b0,c0,w0,wm,w1,seed,len,n,o);
 const R=(w0+len*.5)*1.15,dx=c0[0]-a0[0],dy=c0[1]-a0[1],l=Math.hypot(dx,dy)||1,cx=a0[0]-dx/l*w0*.45-Math.sign(a0[0]-CX)*R*.62,cy=a0[1]-dy/l*w0*.45+R*.12;k.globalCompositeOperation='destination-out';const g=k.createRadialGradient(cx,cy,R*.45,cx,cy,R*1.12);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=g;k.beginPath();k.arc(cx,cy,R*1.2,0,7);k.fill();
 L.ctx=c;c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(cv,0,0);c.restore()}
function limb0(a0,b0,c0,w0,wm,w1,seed,len=46,n=900,o={}){const a=limbPts(a0,b0,c0),R=ribbon(a,t=>t<.5?lerp(w0,wm,t*2):lerp(wm,w1,t*2-1));const N=R.L.length,p=[];for(let i=0;i<N;i+=5)p.push(R.L[i]);p.push(R.L[N-1],R.R[N-1]);for(let i=N-6;i>=0;i-=5)p.push(R.R[i]);
 blob(lerp(a0[0],c0[0],.62)+14,lerp(a0[1],c0[1],.62)+26,Math.abs(a0[0]-c0[0])*.4+wm*1.15,Math.abs(a0[1]-c0[1])*.36+wm*.8,'rgba(60,8,30,.42)');
 const wx=(w0+20)*1.25,g=C().createLinearGradient(a0[0]-w0,a0[1]-w0,a0[0]+w0,a0[1]+w0*1.6);g.addColorStop(0,BASE[0]);g.addColorStop(1,BASE[1]);
 fur({sh:spl(p,12),seed,len,n,g:.7,sx:20,sb:40,fill:g,skip:o.solid?null:(X,Y)=>cl(1.25-Math.hypot(X-a0[0],Y-a0[1])/wx),pos:(r1,r2)=>{const q=r1*(N-1),i=Math.min(N-2,q|0),k=q-i,v=.04+r2*.92;const Lx=lerp(R.L[i][0],R.L[i+1][0],k),Ly=lerp(R.L[i][1],R.L[i+1][1],k),Rx=lerp(R.R[i][0],R.R[i+1][0],k),Ry=lerp(R.R[i][1],R.R[i+1][1],k);const dx=a[i+1][0]-a[i][0],dy=a[i+1][1]-a[i][1],l=Math.hypot(dx,dy)||1;
   // hair follows the limb but gravity pulls it down
   const hx=dx/l*.62,hy=dy/l*.62+.62;return[lerp(Lx,Rx,v),lerp(Ly,Ry,v),Math.atan2(hx,hy)]},...o})}
const SK2={fill:'#8b6253',shade:'rgba(38,8,46,.6)',lite:'rgba(255,210,156,.6)',ol:3.4,sx:5,sy:5,sb:10,lx:3,ly:3,lb:6};
function finger(pts,w,nail){const q=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],a=pts[i],b=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<7;k++){const t=k/7,t2=t*t,t3=t2*t;q.push([0,1].map(j=>.5*(2*a[j]+(b[j]-p0[j])*t+(2*p0[j]-5*a[j]+4*b[j]-d[j])*t2+(3*a[j]-p0[j]-3*b[j]+d[j])*t3)))}}q.push(pts[pts.length-1]);
 const R=ribbon(q,t=>w*(1.04-.22*t),true,true);shape(R.path,SK2);const at=u=>Math.floor(u*(q.length-1));for(const u of[.36,.4,.68,.72]){const i=at(u);line(`M${lerp(R.L[i][0],R.R[i][0],.18)} ${lerp(R.L[i][1],R.R[i][1],.18)} L${lerp(R.L[i][0],R.R[i][0],.8)} ${lerp(R.L[i][1],R.R[i][1],.8)}`,'#351820',1.7,.55)}
 if(nail){const e=q[q.length-1],f=q[q.length-5],a=Math.atan2(e[1]-f[1],e[0]-f[0]);const c=C();c.save();c.translate(e[0]+Math.cos(a)*w*.12,e[1]+Math.sin(a)*w*.12);c.rotate(a);c.beginPath();c.ellipse(0,-nail*w*.12,w*.56,w*.4,0,0,7);c.fillStyle='#d2aa94';c.fill();c.lineWidth=1.5;c.strokeStyle='#4a2229';c.stroke();c.beginPath();c.ellipse(-w*.1,-nail*w*.2,w*.26,w*.13,0,0,7);c.fillStyle='rgba(255,240,226,.7)';c.fill();c.restore()}}
// side view of a hand pinching a thin wire. origin = wrist, hand points to -x
function pinchHand(x,y,rot,s,wire){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
 finger([[-70,22],[-112,30],[-126,54],[-96,62],[-72,50]],13);finger([[-74,8],[-122,12],[-138,40],[-106,50],[-80,38]],13.5);finger([[-76,-8],[-128,-10],[-148,20],[-118,34],[-88,24]],14);
 // tail of the wire comes back over the knuckles
 if(wire){line('M-168 -14 C-130 -22 -96 -46 -70 -78 C-62 -88 -66 -98 -76 -96','#1c1424',8);line('M-168 -14 C-130 -22 -96 -46 -70 -78 C-62 -88 -66 -98 -76 -96','#cdc8de',4.6);line('M-166 -16 C-130 -24 -98 -48 -72 -80','#fff',1.6)}
 shape(P('M46-26 C10-40 -54-48 -82-36 C-98-26 -98 10 -84 30 C-60 44 0 40 46 28Z'),{...SK2,ol:3.6,sx:10,sy:10,sb:22,detail(){for(const k of[-26,-8,10])line(`M-80 ${k} C-60 ${k-3} -30 ${k*.7} -6 ${k*.5}`,'#3a1a22',2,.4);const r=rng(5);for(let i=0;i<46;i++)strand(6-r()*62,-34+r()*64,-10-r()*60,-30+r()*60,-34-r()*44,-32+r()*66,1.8,r()<.5?'#d96f27':'#8e3714',.7)}});
 for(const k of[-26,-6,16])line(`M-86 ${k-6} q-7 7 0 13`,'#3a1a22',2.2,.6);
 finger([[-46,2],[-84,20],[-124,16],[-160,-6]],14.5,-1);finger([[-76,-24],[-108,-42],[-142,-38],[-168,-16]],14,1);
 c.restore()}
// relaxed hand hanging over a knee. origin = wrist, fingers down
function restHand(x,y,rot,s,m=1,tp=[0,0,0]){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s*m,s);finger([[-30,34],[-54,60],[-58,92],[-46,114]],12.5,1);finger([[28,70],[38+tp[0]*4,108-tp[0]*4],[34+tp[0]*9,146-tp[0]*12],[22+tp[0]*16,168-tp[0]*20]],12.5,-1);finger([[10,76],[16+tp[1]*4,122-tp[1]*4],[12+tp[1]*9,164-tp[1]*12],[2+tp[1]*16,186-tp[1]*20]],13,-1);finger([[-10,76],[-8+tp[2]*4,124-tp[2]*4],[-12+tp[2]*9,166-tp[2]*12],[-20+tp[2]*16,186-tp[2]*20]],13.2,-1);
 shape(P('M-24-50 C-36 0 -40 60 -26 84 C-6 94 24 92 40 78 C48 46 38 0 24-50Z'),{...SK2,sx:9,sy:8,sb:20,detail(){for(const k of[-8,10,26])line(`M${k*.4} 6 C${k*.7} 30 ${k} 54 ${k} 78`,'#3a1a22',2,.4);const r=rng(6);for(let i=0;i<40;i++){const a=-30+r()*62,b=-6+r()*26;strand(a,b,a+2,b+16,a+4-r()*8,b+34,2,r()<.5?'#d96f27':'#8e3714',.75)}}});c.restore()}
// foot, seen from the front and slightly above: long gripping toes, big toe set apart. origin = ankle
function foot(x,y,s,m=1){const c=C();c.save();c.translate(x,y);c.scale(s*m,s);finger([[40,18],[66,28],[82,46],[78,62]],14,1);
 finger([[26,30],[36,62],[36,88],[28,104]],12.5,-1);finger([[8,36],[10,72],[8,98],[0,112]],13,-1);finger([[-12,36],[-18,72],[-22,96],[-30,108]],13,-1);finger([[-30,28],[-44,60],[-52,82],[-58,92]],12.5,-1);
 shape(P('M-24-66 C-40 -10 -46 26 -34 44 C-12 56 20 54 42 40 C52 20 40-10 24-66Z'),{...SK2,sx:9,sy:8,sb:20,detail(){for(const k of[-22,-4,14,28])line(`M${k*.5} -10 C${k*.8} 10 ${k} 24 ${k} 42`,'#3a1a22',2,.4);const r=rng(8);for(let i=0;i<40;i++){const a=-32+r()*66,b=-28+r()*20;strand(a,b,a,b+14,a+4-r()*8,b+30,2,r()<.5?'#d96f27':'#8e3714',.75)}}});c.restore()}
Object.assign(module.exports,{limb,finger,pinchHand,restHand,foot,SK2});

// head of a female or a youngster: no cheek pads. o.skin [dark,mid,light], o.hair 'cap'|'spike'|'bob', o.eye scale, o.muz muzzle scale, o.pale eyelids
function head2(o){const c=C();c.save();c.translate(o.x,o.y);c.scale(o.s,o.s);c.rotate(o.rot||0);const T=o.turn||0,f=T*30,sk=o.skin,r=rng(o.seed||5),wd=o.wide||1,es=o.eye||1,ms=o.muz||1;
 fur({sh:spl([[-118*wd,60],[-132*wd,-40],[-92*wd,-136],[0,-168],[92*wd,-136],[132*wd,-40],[118*wd,60],[60,120],[-60,120]]),seed:o.seed,len:o.hair=='spike'?74:50,n:620,g:o.hair=='spike'?-.1:.6,flow:X=>o.hair=='spike'?Math.PI-X*.006:X*.012});
 for(const s of[-1,1]){if(s*T>.5)continue;shape(P(`M${s*(112*wd)-T*20} -20 q${s*26} -10 ${s*24} 16 q${-s*2} 22 ${-s*22} 18Z`),{fill:sk[1],ol:3,sx:4,sb:7})}
 const face=spl([[f,-92],[f+52,-88],[f+88*wd,-44],[f+90*wd,16],[f+78,74],[f+40,118],[f,128],[f-40,118],[f-78,74],[f-90*wd,16],[f-88*wd,-44],[f-52,-88]]);shape(face.path,{fill:grad(f-90,-90,f+90,120,sk[2],sk[1],sk[0]),shade:'rgba(36,6,46,.6)',lite:'rgba(255,220,170,.6)',ol:3.8,sx:18,sb:34,detail(){for(let i=0;i<60;i++)blob(f-90+r()*180,-90+r()*200,3+r()*5,3+r()*4,r()<.5?'rgba(255,220,190,.16)':'rgba(40,14,24,.16)')}});
 for(const s of[-1,1]){blob(s*37+f*1.25,-22,34*es,27*es,o.pale||'rgba(240,190,160,.55)');eye({x:s*37+f*1.25,y:-20,w:25*es,h:21*es,open:o.open,look:o.look,iris:o.iris||['#d08a44','#7c4020','#26100a'],lid:o.lid||'#d9a68c',lash:4,lashes:o.lash?7:0,lashL:9,flip:s<0,tilt:-.03,ir:17*es,pup:.46,socket:'rgba(40,10,26,.35)'});const b=o.brow*13;line(`M${s*14+f*1.3} ${-50*es-b*.5} Q${s*38+f*1.3} ${-66*es-b} ${s*64+f*1.2} ${-46*es-b*.6}`,'#4a2018',4.5,.8)}
 const mx=f*1.5,g=o.grin;const mz=spl([[mx-30*ms,20],[mx,12],[mx+30*ms,20],[mx+66*ms,54],[mx+74*ms,92],[mx+52*ms,126],[mx,138],[mx-52*ms,126],[mx-74*ms,92],[mx-66*ms,54]]);shape(mz.path,{fill:grad(mx-70,10,mx+70,138,mix2(sk[2],'#ffe6cc',.35),sk[2],sk[1]),shade:'rgba(60,12,56,.5)',lite:'rgba(255,230,190,.6)',ol:3.2,sx:14,sb:26,lx:6,lb:12,detail(){for(let i=0;i<26;i++)blob(mx-60+r()*120,34+r()*90,2,2,'rgba(60,24,30,.4)')}});
 for(const s of[-1,1])line(`M${mx+s*5} 38 q${s*9} -8 ${s*14} 4`,'#2a1016',4.4,.95);
 const y=88,w=lerp(34,58,g)*ms,up=g*18,op=o.mouth||0;const lip=`M${mx-w} ${y-up} C${mx-w*.5} ${y+6} ${mx+w*.5} ${y+6} ${mx+w} ${y-up}`;
 if(op>.03){const d=op*38,mo=P(`${lip} C${mx+w*.6} ${y+12+d} ${mx-w*.6} ${y+12+d} ${mx-w} ${y-up}Z`);c.save();c.fillStyle='#4a101c';c.fill(mo);c.clip(mo);c.fillStyle='#fff3d6';c.fillRect(mx-w,y-up,2*w,up+7);blob(mx,y+10+d*.7,w*.5,9,'rgba(232,110,110,.95)');c.restore();line(mo,'#2a1016',3.8)}else if(o.pout){line(`M${mx-22} ${y+4} q22 -14 44 0`,'#2a1016',4.6)}else line(lip,'#2a1016',4.6);
 // fringe
 if(o.hair!='spike')for(const[col,ww,l]of[['#2a0f0c',8,1.08],[FUR[3],6.4,1],[FUR[1],5,.92],[FUR[0],3.6,.8],[FUR[4],2.2,.6]])for(let i=0;i<70;i++){const u=r()*2-1,x0=f*.5+u*54,y0=-168+Math.abs(u)*26+r()*26,x1=f*.6+u*(108+r()*24)*wd,y1=-78+Math.abs(u)*(o.hair=='bob'?120:60)+r()*20;strand(x0,y0,lerp(x0,x1,.62),lerp(y0,y1,.3)-8,lerp(x0,x1,l),lerp(y0,y1,l),ww,col,.95)}
 else for(let i=0;i<60;i++){const u=r()*2-1,a=-1.57+u*1.2;strand(f*.4+u*70,-110+Math.abs(u)*20,f*.4+u*80+Math.cos(a)*40,-150+Math.sin(a)*24,f*.4+u*90+Math.cos(a)*84,-150+Math.sin(a)*(50+r()*40),5,FUR[[0,1,2,4][r()*4|0]],.95)}
 if(o.beard){for(const[col,ww,l]of[[FUR[3],6,1],[FUR[1],4.4,.9],[FUR[0],3,.75]])for(let i=0;i<30;i++){const u=i/29*2-1;strand(mx+u*56*ms,116+14*(1-u*u),mx+u*62,140,mx+u*66+(r()-.5)*12,116+(44+20*(1-Math.abs(u)))*l,ww,col)}}
 c.restore()}
const mix2=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));const A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,'0')).join('')};
// hand gripping a branch from behind: knuckles and fingers come over the front
function gripHand(x,y,rot,s){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);shape(P('M-34-16 C-40-46 40-46 34-16 L30 8 H-30Z'),{...SK2,sx:7,sb:14});for(const k of[-27,-9,9,27])finger([[k,-14],[k*1.05,10],[k*1.05,34],[k*.98,50]],10.5,1);c.restore()}
function setSkin(f){SK2.fill=f}
Object.assign(module.exports,{setCenter,setFur,setSkin,head2,gripHand});
