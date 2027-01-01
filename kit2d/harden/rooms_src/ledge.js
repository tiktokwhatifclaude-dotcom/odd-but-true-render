// THE ROCK LEDGE, painted pixel by pixel: golden sky with lit cumulus, a real sea, a basalt spire, a flowering grass ledge.
// World 2600 x 1920, painted at S px per world unit. Sun upper left.
const K=require('../core/lib');const {L,rng,lerp,cl}=K;const {fbm,noise,vor}=require('../core/noise');const {createCanvas}=K;
const S=+(process.env.LS||1.6),WW=2600,WH=1920,HZ=820,SUN=[640,420];
const sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const hx=s=>{const n=parseInt(s.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
const ramp=(cs,t)=>{t=cl(t)*(cs.length-1);const i=Math.min(cs.length-2,Math.floor(t));return mixc(cs[i],cs[i+1],t-i)};
function paint(){const PW=Math.round(WW*S),PH=Math.round(WH*S),c=createCanvas(PW,PH),x=c.getContext('2d');
 // ---------- SKY: clear gradient with the sun, then cumulus built from lit puffs
 {const q=4,w=Math.ceil(PW/q),h=Math.ceil(HZ*S/q)+2,img=x.createImageData(w,h),D=img.data;const top=hx('#2f62b0'),mid=hx('#78a4dc'),low=hx('#f2d6a4'),hor=hx('#ffe8c0');
  for(let j=0;j<h;j++){const Y=j*q/S;for(let i=0;i<w;i++){const X=i*q/S,t=Y/HZ;let col=t<.6?mixc(top,mid,t/.6):mixc(mid,low,(t-.6)/.4);if(t>.88)col=mixc(col,hor,(t-.88)/.12);const dd=Math.hypot(X-SUN[0],Y-SUN[1]);col=mixc(col,hx('#fff0c8'),cl(Math.exp(-dd/330)*.85+Math.exp(-dd/60)));const k=(j*w+i)*4;D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255}}
  const t=createCanvas(w,h);t.getContext('2d').putImageData(img,0,0);x.imageSmoothingQuality='high';x.drawImage(t,0,0,w*q,h*q)}
 {const HF=require('./hf');const r=rng(5),CL=[];const add=(cx,by,w,h,n)=>{for(let i=0;i<n;i++){const u=(r()*2-1),ww=w*(.25+r()*.3),hh=h*(.35+.65*(1-Math.abs(u)))*(.6+.4*r());CL.push([cx+u*w*.42,by-hh*.5,ww,hh,by])}};
  add(1950,770,1150,560,18);add(2380,560,520,280,8);add(1450,800,540,170,8);add(330,770,720,180,12);add(130,500,480,180,9);add(980,805,540,110,8);add(860,360,400,100,7);add(1240,210,300,70,5);
  const H=(X,Y)=>{let m=-1;for(const[cx,cy,w,h,by]of CL){if(Y>by+4)continue;const dx=(X-cx)/(w*.5),dy=(Y-cy)/(h*.5);m=Math.max(m,1-Math.pow(dx*dx+dy*dy,.75))}if(m<-.3)return{h:0,a:0};const T=fbm(X/200,Y/150,4,7),T2=fbm(X/60,Y/50,3,8),T3=fbm(X/18,Y/16,2,9);const lob=Math.pow(cl(T*1.6-.3),.6);const v=m+.45*(lob-.5)+.12*(T2-.5)+.04*(T3-.5);return{h:Math.sqrt(Math.max(0,v))*340+lob*110+T2*30+T3*6,a:HF.sm(-.02,.16,v)}};
  const lit=hx('#fffaf0'),warm=hx('#ffe2b8'),mid=hx('#f0c8c0'),shd=hx('#b8aed4'),deep=hx('#8c88b8');
  HF.shade(x,S,[0,0,WW,HZ+10],H,(X,Y,n,d0,h,c0)=>{const d=d0*.6+.35;let cc=d<0?mixc(deep,shd,cl(d+1)):d<.5?mixc(shd,mid,d/.5):d<.8?mixc(mid,warm,(d-.5)/.3):mixc(warm,lit,cl((d-.8)/.2));const rim=cl(1-c0.a)*cl(1-Math.hypot(X-SUN[0],Y-SUN[1])/1400);cc=mixc(cc,hx('#fff0c0'),rim*.7);const base=cl((Y-300)/500)*.3;cc=mixc(cc,deep,base*cl(.6-d));const hz=cl((Y-560)/260)*.35;return mixc(cc,hx('#f4dcc0'),hz)},{Lpt:[SUN[0],SUN[1],300],e:10,q:2,blur:S})}
 x.save();x.globalCompositeOperation='screen';{const g=x.createRadialGradient(SUN[0]*S,SUN[1]*S,0,SUN[0]*S,SUN[1]*S,560*S);g.addColorStop(0,'rgba(255,252,230,1)');g.addColorStop(.035,'rgba(255,244,200,.95)');g.addColorStop(.16,'rgba(255,214,150,.4)');g.addColorStop(1,'rgba(255,190,120,0)');x.fillStyle=g;x.fillRect(0,0,PW,(HZ+4)*S)}x.restore();
 // ---------- far islets on the horizon
 x.save();x.scale(S,S);for(const[X,w,h]of[[1120,120,46],[1210,60,22],[1420,70,26]]){x.fillStyle='rgba(120,130,170,.75)';x.beginPath();x.moveTo(X-w,HZ+1);for(let i=0;i<=20;i++){const u=i/20;x.lineTo(X-w+2*w*u,HZ-h*Math.pow(Math.sin(u*Math.PI),.7)*(.8+.4*noise(u*6,X,3)))}x.lineTo(X+w,HZ+1);x.fill()}x.restore();
 // ---------- SEA
 {const W0=require('./water');const pc=L.ctx;L.ctx=x;W0.sea(0,PW,HZ*S,1520*S,{hz:HZ*S,sunX:SUN[0]*S,fov:1300*S,eye:1,sd:7,rough:.75,scale:2.4,deep:'#062a52',mid:'#0f5484',skyH:'#e8d0a8',skyZ:'#3f78b8',sunC:'#fff0c8',sunAmt:3.2,shine:110,haze:16,sunUp:.3});L.ctx=pc;
  // a few foam streaks on the nearer swells
  x.save();x.scale(S,S);const r=rng(4);for(let i=0;i<120;i++){const u=Math.pow(r(),1.3),Y=lerp(HZ+60,1480,u),X=r()*WW,w=(8+r()*30)*(.3+u*2.5);x.globalAlpha=.18+.3*r();x.strokeStyle='#ffffff';x.lineWidth=1+u*2.5;x.beginPath();x.moveTo(X-w,Y);x.quadraticCurveTo(X,Y-w*.08,X+w,Y+w*.04);x.stroke()}x.restore()}
 // ---------- helpers for per-pixel stone
 const stone=(inside,o)=>{const x0=Math.floor(o.x0*S),x1=Math.ceil(o.x1*S),y0=Math.floor(o.y0*S),y1=Math.ceil(o.y1*S),w=x1-x0,h=y1-y0,img=x.getImageData(x0,y0,w,h),D=img.data;
  const dark=hx(o.dark||'#2a1c18'),midc=hx(o.mid||'#8a6038'),litc=hx(o.lit||'#dca45a'),hi=hx(o.hi||'#f8d8a0'),moss=hx('#4e6e26'),mossL=hx('#a8bc48'),lich=hx('#d08a34'),grey=hx('#c4c0b0');const cx=o.cw||60,cy=o.ch||120;
  for(let j=0;j<h;j++){const Y=(y0+j)/S;for(let i=0;i<w;i++){const X=(x0+i)/S,a=inside(X,Y);if(a<=0)continue;
    const wx=X+(fbm(X/90,Y/90,2,27)-.5)*40,wy=Y+(fbm(X/90+9,Y/90,2,28)-.5)*40;const[d1,d2,id]=vor(wx/cx,wy/cy,o.sd||29);
    // each facet is a flat plane: its own normal, lit from the upper left
    const nx=Math.cos(id*40)*.9-.15,ny=-.2-Math.abs(Math.sin(id*23))*.6,nz=.5+.5*Math.abs(Math.cos(id*17));const nl=Math.hypot(nx,ny,nz);let b=cl(((-.62*nx-.5*ny+.6*nz)/nl)*.9+.15);
    const edge=cl((d2-d1)*7);b*=.55+.45*edge;const grain=fbm(X/6,Y/6,3,23)-.5,mott=fbm(X/40,Y/40,3,26)-.5;b+=grain*.18+mott*.2;b*=o.side?o.side(X,Y):1;
    let cc=b<.45?mixc(dark,midc,cl(b/.45)):b<.8?mixc(midc,litc,(b-.45)/.35):mixc(litc,hi,cl((b-.8)/.3));
    const up=cl(-ny/nl*1.6-.3)*edge;const ms=up*sm(.45,.6,fbm(X/50,Y/50,3,31))*(o.moss??1);if(ms>0)cc=mixc(cc,mixc(moss,mossL,cl(b*1.2)),ms*.85);
    const lc=sm(.66,.74,fbm(X/12,Y/12,3,25))*(o.lichen??1);if(lc>0)cc=mixc(cc,fbm(X/70,Y/70,2,26)>.5?lich:grey,lc*.75);
    if(o.fade)cc=mixc(cc,hx(o.fadeC||'#d8ccd4'),o.fade(X,Y));
    const k=(j*w+i)*4,al=cl(a*3);for(let q=0;q<3;q++)D[k+q]=D[k+q]*(1-al)+cc[q]*al}}x.putImageData(img,x0,y0)};
 // ---------- rocks in the sea at the foot of the ledge, with foam
 const rocks=[[120,1420,130,70],[330,1440,90,40],[1660,1440,140,70],[1860,1470,120,60]];
 stone((X,Y)=>{let a=0;for(const[cx,cy,rx,ry]of rocks){const dx=(X-cx)/rx,dy=(Y-cy)/ry;if(dy>0.2)continue;const v=1-dx*dx-dy*dy*(dy<0?1:4)+ (fbm(X/30,Y/30,3,31)-.5)*.6;a=Math.max(a,v)}return a},{x0:0,x1:2000,y0:1340,y1:1500,cw:26,ch:30,sd:37,moss:.4});
 x.save();x.scale(S,S);{const r=rng(8);for(const[cx,cy,rx]of rocks)for(let i=0;i<70;i++){const a=r()*Math.PI,d=rx*(.9+r()*.5);x.globalAlpha=.25+.5*r();x.fillStyle='#ffffff';x.beginPath();x.ellipse(cx+Math.cos(a)*d,cy+10+r()*16,6+r()*20,3+r()*6,0,0,7);x.fill()}}x.restore();
 // ---------- THE SPIRE: one tall mass of columnar rock, a jagged crown, a lower shoulder on the left
 const leftAt=Y=>{const main=1930-520*Math.pow(sm(300,1560,Y),.75),shoulder=Y>880?1640-140*sm(880,1560,Y):1e9;return Math.min(main,shoulder)+(fbm(Y/60,3,3,33)-.5)*70};
 const crown=X=>300+Math.abs(X-2010)*.55+(fbm(X/30,1,3,34)-.5)*80+(X>2250?-(X-2250)*.4:0);
 {const HF=require('./hf');const dark=hx('#2a1c16'),m1=hx('#6e4a2c'),m2=hx('#b07a42'),lit=hx('#e6b06a'),hi=hx('#fbdca8'),moss=hx('#3e5a1e'),mossL=hx('#8aa03a'),lich=hx('#d8983c'),grey=hx('#c8c2b0');
  const H=(X,Y)=>{const L0=leftAt(Y),cr=crown(X);const inx=X-L0,iny=Y-cr;if(inx<-4||iny<-4||Y>1590)return{h:0,a:0};const bulge=Math.sqrt(cl(inx/420))*220+Math.sqrt(cl(iny/160))*60;const wx=X+(fbm(X/120,Y/200,3,71)-.5)*60;
   const vv=vor(wx/(90+60*fbm(X/400,Y/400,2,79)),Y/(150+80*fbm(X/300,Y/500,2,80)),78),blk=cl((vv[1]-vv[0])*4),col=HF.ridge(wx/46,Y/140,3,72)*.6+blk*.4,frac=HF.ridge(X/200,Y/60,3,73),fine=fbm(X/7,Y/7,3,74);const ck=Math.pow(cl(1-Math.abs(fbm(X/40,Y/120,3,81)-.5)*8),3)*14+Math.pow(cl(1-Math.abs(fbm(X/160,Y/30,3,82)-.5)*9),3)*10;return{h:bulge+vv[0]*-50+col*26+frac*18+fine*5-ck,a:cl(Math.min(inx,iny)/3)*cl((1590-Y)/20),col,frac}};
  HF.shade(x,S,[1380,200,2600,1600],H,(X,Y,n,d,h,c0)=>{const L0=leftAt(Y);let b=cl(d*1.1);b*=.62+.38*c0.col;b+=(fbm(X/4,Y/4,2,83)-.5)*.1;const far=cl((X-L0)/900);b*=1-far*.35;let cc=b<.35?mixc(dark,m1,b/.35):b<.6?mixc(m1,m2,(b-.35)/.25):b<.85?mixc(m2,lit,(b-.6)/.25):mixc(lit,hi,cl((b-.85)/.2));
   const up=cl(-n[1]*2.6-.35);const ms=up*HF.sm(.5,.64,fbm(X/60,Y/40,3,75));if(ms>0){const mt=fbm(X/5,Y/5,2,84);cc=mixc(cc,mixc(moss,mossL,cl(b*1.2+(mt-.5)*.6)),ms*.8)}const lc=HF.sm(.66,.74,fbm(X/12,Y/12,3,76));if(lc>0)cc=mixc(cc,fbm(X/80,Y/80,2,77)>.5?lich:grey,lc*.6);
   cc=mixc(cc,hx('#8a7ca8'),far*.25);return cc},{L:[-.7,-.45,.55],e:1.5,q:1})}
 // a cool shadow on the far face, and haze at its foot over the water
 x.save();x.scale(S,S);x.globalCompositeOperation='source-atop';x.restore();
 // ---------- THE LEDGE: base colour and soft mottling
 const edgeY=X=>1385+26*Math.sin(X/210)+14*Math.sin(X/77)+(X>1500?(X-1500)*.08:0)-(X<300?(300-X)*.1:0);
 {const y0=1340*S,h=PH-y0,img=x.getImageData(0,y0,PW,h),D=img.data,far=hx('#a8b850'),midg=hx('#5f8a2a'),near=hx('#2c5218'),gold=hx('#d8c860');
  for(let j=0;j<h;j++){const Y=(y0+j)/S;for(let i=0;i<PW;i++){const X=i/S,e=edgeY(X);if(Y<e)continue;const t=cl((Y-e)/(WH-e)),m=fbm(X/90,Y/40,4,41),m2=fbm(X/18,Y/10,3,42);let cc=t<.3?mixc(far,midg,t/.3):mixc(midg,near,(t-.3)/.7);cc=mixc(cc,hx('#1c3410'),t*.45);cc=mixc(cc,gold,cl((m-.5)*2)*.35*(1-t*.6));const f=.82+.35*(m2-.5)+.2*(m-.5);const k=(j*PW+i)*4,al=cl((Y-e)*S/3);for(let q=0;q<3;q++)D[k+q]=D[k+q]*(1-al)+cc[q]*f*al}}x.putImageData(img,0,y0)}
 // ---------- sun patches and cloud shadows on the grass, darker near the lens
 x.save();x.scale(S,S);x.beginPath();x.moveTo(0,WH);for(let X=0;X<=WW;X+=8)x.lineTo(X,edgeY(X)+1);x.lineTo(WW,WH);x.clip();{const r=rng(91);x.globalCompositeOperation='multiply';for(let i=0;i<14;i++){const X=r()*WW,Y=1450+r()*470,w=200+r()*500;const g=x.createRadialGradient(X,Y,0,X,Y,w);g.addColorStop(0,'rgba(90,110,120,.55)');g.addColorStop(1,'rgba(90,110,120,0)');x.fillStyle=g;x.beginPath();x.ellipse(X,Y,w,w*.3,0,0,7);x.fill()}const gd=x.createLinearGradient(0,1500,0,1920);gd.addColorStop(0,'rgba(255,255,255,1)');gd.addColorStop(1,'rgba(120,130,110,1)');x.fillStyle=gd;x.fillRect(0,1500,WW,420);x.globalCompositeOperation='screen';for(let i=0;i<8;i++){const X=200+r()*1300,Y=1400+r()*300,w=200+r()*400;const g=x.createRadialGradient(X,Y,0,X,Y,w);g.addColorStop(0,'rgba(255,220,120,.35)');g.addColorStop(1,'rgba(255,220,120,0)');x.fillStyle=g;x.beginPath();x.ellipse(X,Y,w,w*.3,0,0,7);x.fill()}}x.restore();
 // a dark earthy lip where the ledge drops to the sea
 x.save();x.scale(S,S);x.fillStyle='rgba(40,34,20,.75)';x.beginPath();for(let X=0;X<=1600;X+=6)x.lineTo(X,edgeY(X)+2);for(let X=1600;X>=0;X-=6)x.lineTo(X,edgeY(X)-6-4*noise(X/20,1,9));x.fill();x.restore();
 // ---------- grass blades, far to near, lit from behind by the low sun
 x.save();x.scale(S,S);{const r=rng(51);const cols=[['#2c5418','#5e8c26','#e2e070'],['#24481a','#4c7a22','#b8cc58'],['#3e6420','#7ea034','#fae8a0'],['#4a5a1a','#8a9a30','#f0d070']];
  const N=Math.round(260000*(S/1.6));const pts=[];for(let i=0;i<N;i++){const X=r()*WW,u=Math.pow(r(),1.35),e=edgeY(X),Y=e+u*(WH+20-e);pts.push([X,Y,r(),r(),r()])}pts.sort((a,b)=>a[1]-b[1]);
  for(const[X,Y,a,b,c2]of pts){const t=cl((Y-1380)/540),clump=fbm(X/40,Y/20,2,95),len=(6+t*120)*(.45+a*.7)*(.7+clump*.7),lean=(b-.5)*len*.9+8*t,w=.5+t*4,cs=cols[(c2*3)|0],g=x.createLinearGradient(X,Y,X+lean,Y-len);g.addColorStop(0,cs[0]);g.addColorStop(.6,cs[1]);g.addColorStop(1,cs[2]);x.fillStyle=g;x.beginPath();x.moveTo(X-w,Y);x.quadraticCurveTo(X+lean*.3,Y-len*.6,X+lean,Y-len);x.quadraticCurveTo(X+lean*.3+w*.4,Y-len*.55,X+w,Y);x.fill()}
  // flowers: daisies and buttercups, more of them near the rim and the sides
  const F=Math.round(3200*(S/1.6));for(let i=0;i<F;i++){const X=r()*WW,e=edgeY(X),u=Math.pow(r(),1.2),Y=e+10+u*(WH-e),t=cl((Y-1380)/540),s=1.5+t*15;if(fbm(X/160,Y/70,2,88)<.55)continue;if(Math.abs(X-1250)<240&&Y>1560&&r()<.75)continue;const kind=r();x.save();x.translate(X,Y-s*1.6);if(t>.35){x.strokeStyle='#3e6a22';x.lineWidth=Math.max(.6,s*.12);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(s*.2,s*.8,0,s*1.6);x.stroke()}
   if(kind<.45){x.fillStyle='rgba(255,255,250,.96)';for(let k=0;k<11;k++){x.save();x.rotate(k*.571);x.beginPath();x.ellipse(s*.62,0,s*.58,s*.18,0,0,7);x.fill();x.restore()}x.fillStyle='rgba(120,110,90,.25)';x.beginPath();x.ellipse(0,s*.15,s*.9,s*.35,0,0,7);x.fill();x.fillStyle='#f2b42a';x.beginPath();x.arc(0,0,s*.3,0,7);x.fill();x.fillStyle='#ffe07a';x.beginPath();x.arc(-s*.08,-s*.08,s*.14,0,7);x.fill()}
   else if(kind<.7){x.fillStyle='#f6cc30';for(let k=0;k<5;k++){x.save();x.rotate(k*1.256);x.beginPath();x.ellipse(s*.38,0,s*.4,s*.32,0,0,7);x.fill();x.restore()}x.fillStyle='#fff3a8';x.beginPath();x.arc(-s*.1,-s*.12,s*.16,0,7);x.fill()}
   else if(kind<.86){const g=x.createRadialGradient(-s*.2,-s*.2,0,0,0,s*.9);g.addColorStop(0,'#ff6a4a');g.addColorStop(.7,'#d8202a');g.addColorStop(1,'#8a1018');x.fillStyle=g;for(let k=0;k<4;k++){x.save();x.rotate(k*1.571+.3);x.beginPath();x.ellipse(s*.38,0,s*.5,s*.44,0,0,7);x.fill();x.restore()}x.fillStyle='#1a1418';x.beginPath();x.arc(0,0,s*.18,0,7);x.fill()}
   else{x.fillStyle='#5a7ee0';for(let k=0;k<8;k++){x.save();x.rotate(k*.785);x.beginPath();x.moveTo(s*.1,0);x.lineTo(s*.75,-s*.18);x.lineTo(s*.8,0);x.lineTo(s*.75,s*.18);x.fill();x.restore()}x.fillStyle='#2a3a90';x.beginPath();x.arc(0,0,s*.2,0,7);x.fill()}x.restore()}
 }x.restore();
 // ---------- lichen boulders framing the bottom corners
 const bl=[[860,1960,210,170],[1760,1930,230,190],[1590,1520,110,70],[520,1560,120,70]];
 {const HF=require('./hf');const dark=hx('#2e2a26'),m1=hx('#6c665c'),m2=hx('#a49c8a'),lit=hx('#d8cfb8'),hi=hx('#f4ecd8'),moss=hx('#4a6424'),mossL=hx('#a0b444'),lich=hx('#d89434'),lg=hx('#d8d4c4');
  const H=(X,Y)=>{let best=-1,hh=0;for(const[cx,cy,rx,ry]of bl){const dx=(X-cx)/rx,dy=(Y-cy)/ry;if(dy>.35)continue;const v=1-dx*dx-dy*dy+(fbm(X/60,Y/60,3,61)-.5)*.5;if(v>best){best=v;hh=Math.sqrt(Math.max(0,v))*rx*.8}}if(best<=0)return{h:0,a:0};return{h:hh+HF.ridge(X/40,Y/30,3,62)*10+fbm(X/6,Y/6,3,63)*4,a:cl(best*8)}};
  HF.shade(x,S,[280,1440,2020,1920],H,(X,Y,n,d)=>{const b=cl(d*1.05);let cc=b<.35?mixc(dark,m1,b/.35):b<.6?mixc(m1,m2,(b-.35)/.25):b<.85?mixc(m2,lit,(b-.6)/.25):mixc(lit,hi,cl((b-.85)/.2));const up=cl(-n[1]*2-.1);const ms=up*HF.sm(.4,.56,fbm(X/50,Y/40,3,65));if(ms>0)cc=mixc(cc,mixc(moss,mossL,cl(b*1.3)),ms*.9);const lc=HF.sm(.66,.74,fbm(X/14,Y/14,3,66));if(lc>0)cc=mixc(cc,fbm(X/70,Y/70,2,67)>.45?lich:lg,lc*.6);return cc},{L:[-.7,-.5,.5],e:1.5})}
 // grass tufts over the boulders' feet
 x.save();x.scale(S,S);{const r=rng(71);for(const[cx,cy,rx,ry]of bl)for(let i=0;i<220;i++){const X=cx+(r()-.5)*rx*2.3,Y=cy+ry*.2+r()*ry*.4,t=cl((Y-1380)/540),len=(10+t*60)*(.5+r()),lean=(r()-.5)*len;x.fillStyle=['#3a6420','#5c8a28','#86a83a'][i%3];x.beginPath();x.moveTo(X-2,Y);x.quadraticCurveTo(X+lean*.3,Y-len*.6,X+lean,Y-len);x.lineTo(X+2,Y);x.fill()}}x.restore();
 {const y0=Math.floor(1760*S),h=PH-y0,t=createCanvas(PW,h),z=t.getContext('2d');z.filter=`blur(${3*S}px)`;z.drawImage(c,0,y0,PW,h,0,0,PW,h);z.filter='none';z.globalCompositeOperation='destination-in';const gm=z.createLinearGradient(0,0,0,h);gm.addColorStop(0,'rgba(0,0,0,0)');gm.addColorStop(1,'rgba(0,0,0,1)');z.fillStyle=gm;z.fillRect(0,0,PW,h);x.drawImage(t,0,y0)}
 // ---------- air: haze over the far sea, warm light from the sun, gentle rays
 x.save();x.scale(S,S);let g=x.createLinearGradient(0,HZ-80,0,HZ+260);g.addColorStop(0,'rgba(255,232,200,0)');g.addColorStop(.3,'rgba(255,232,200,.45)');g.addColorStop(1,'rgba(255,232,200,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,HZ-80);for(let Y=HZ-80;Y<=HZ+260;Y+=10)x.lineTo(Math.min(WW,leftAt(Y)),Y);x.lineTo(0,HZ+260);x.fill();
 x.globalCompositeOperation='screen';{const rc=createCanvas(WW/4,WH/4),z=rc.getContext('2d');z.scale(.25,.25);for(let i=0;i<7;i++){const a=.35+i*.16,l=1400;const gr=z.createLinearGradient(SUN[0],SUN[1],SUN[0]+Math.cos(a)*l,SUN[1]+Math.sin(a)*l);gr.addColorStop(0,'rgba(255,226,170,.32)');gr.addColorStop(1,'rgba(255,226,170,0)');z.fillStyle=gr;z.beginPath();z.moveTo(SUN[0],SUN[1]);z.lineTo(SUN[0]+Math.cos(a-.05)*l,SUN[1]+Math.sin(a-.05)*l);z.lineTo(SUN[0]+Math.cos(a+.05)*l,SUN[1]+Math.sin(a+.05)*l);z.fill()}const rb=createCanvas(WW/4,WH/4),zb=rb.getContext('2d');zb.filter='blur(10px)';zb.drawImage(rc,0,0);zb.filter='none';zb.globalCompositeOperation='destination-in';const mk=zb.createLinearGradient(0,0,0,WH/4);mk.addColorStop(0,'rgba(0,0,0,1)');mk.addColorStop(HZ/WH,'rgba(0,0,0,.6)');mk.addColorStop(1,'rgba(0,0,0,0)');zb.fillStyle=mk;zb.fillRect(0,0,WW/4,WH/4);zb.globalCompositeOperation='destination-out';zb.beginPath();zb.moveTo(1380/4,0);zb.lineTo(WW/4,0);zb.lineTo(WW/4,WH/4);zb.lineTo(1380/4,WH/4);zb.fill();x.drawImage(rb,0,0,WW,WH)}
 g=x.createRadialGradient(SUN[0],SUN[1],0,SUN[0],SUN[1],1500);g.addColorStop(0,'rgba(255,200,120,.35)');g.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=g;x.fillRect(0,0,WW,WH);x.restore();
 return c}
module.exports={paint,S};
if(require.main===module){const c=paint();require('fs').writeFileSync(process.argv[2]||'/home/claude/hh/ledge.jpg',c.toBuffer('image/jpeg',92));console.log(c.width,c.height)}
