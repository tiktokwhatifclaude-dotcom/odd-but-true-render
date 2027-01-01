// painted props for the film, exported as PNG sprites (transparent background)
const K=require('../core/lib');const {rng,lerp,cl,createCanvas}=K;const {fbm,noise}=require('../core/noise');const {Path2D}=require('@napi-rs/canvas');
const HF=require('./hf');const {sm,mixc,hx}=HF;const fs=require('fs');
const OUT=process.env.OUT||'/home/claude/odd-but-true-render/kit2d/harden/art';
const mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f];
// per-pixel fill of a path on a canvas whose 1 unit = s pixels
function fillP(x,s,path,box,col,o={}){const PW=x.canvas.width,PH=x.canvas.height,px0=Math.max(0,Math.floor(box[0]*s)),py0=Math.max(0,Math.floor(box[1]*s)),px1=Math.min(PW,Math.ceil(box[2]*s)),py1=Math.min(PH,Math.ceil(box[3]*s)),w=px1-px0,h=py1-py0;if(w<=0||h<=0)return;
 const m=createCanvas(w,h),mc=m.getContext('2d');mc.setTransform(s,0,0,s,-px0,-py0);mc.fillStyle='#fff';if(path)mc.fill(path,o.rule||'nonzero');else mc.fillRect(box[0],box[1],box[2]-box[0],box[3]-box[1]);const md=mc.getImageData(0,0,w,h),D=md.data;
 for(let j=0;j<h;j++){const Y=(py0+j+.5)/s;for(let i=0;i<w;i++){const k=(j*w+i)*4,a=D[k+3];if(!a)continue;const X=(px0+i+.5)/s,cc=col(X,Y);if(!cc){D[k+3]=0;continue}D[k]=cl(cc[0]/255)*255;D[k+1]=cl(cc[1]/255)*255;D[k+2]=cl(cc[2]/255)*255;D[k+3]=a*(cc[3]??1)}}
 mc.setTransform(1,0,0,1,0,0);mc.putImageData(md,0,0);x.save();if(o.op)x.globalCompositeOperation=o.op;if(o.alpha!=null)x.globalAlpha=o.alpha;x.drawImage(m,px0,py0);x.restore()}
const P2=s=>new Path2D(s);
// ================= THE SEA CHART: parchment, Britain and Ireland, a compass rose, rhumb lines, four little warships with dotted routes
const GB=[[-5.7,50.05],[-5.2,49.96],[-4.1,50.35],[-3.4,50.6],[-2.45,50.55],[-1.6,50.72],[-1.1,50.78],[-0.1,50.8],[0.9,50.95],[1.38,51.13],[1.45,51.38],[0.9,51.45],[0.75,51.55],[1.2,51.8],[1.6,52.1],[1.75,52.5],[1.68,52.78],[1.3,52.95],[0.6,52.95],[0.3,52.85],[0.35,53.15],[0.15,53.45],[0.1,53.62],[-0.2,53.75],[-0.1,54.1],[-0.55,54.48],[-1.15,54.65],[-1.45,55.05],[-1.6,55.6],[-2.0,55.8],[-2.55,56.0],[-3.1,56.05],[-2.6,56.25],[-2.8,56.45],[-2.45,56.7],[-2.05,57.15],[-1.8,57.5],[-2.0,57.69],[-3.0,57.68],[-3.5,57.62],[-4.2,57.5],[-3.8,57.85],[-3.9,58.05],[-3.1,58.45],[-3.0,58.64],[-3.4,58.66],[-4.3,58.55],[-5.0,58.62],[-5.2,58.3],[-5.4,58.05],[-5.8,57.8],[-5.6,57.5],[-5.8,57.3],[-5.6,57.0],[-5.9,56.75],[-6.1,56.5],[-5.5,56.4],[-5.7,56.0],[-5.5,55.7],[-5.75,55.3],[-5.35,55.6],[-4.9,55.8],[-4.65,55.55],[-5.0,55.0],[-5.1,54.75],[-4.4,54.85],[-3.6,54.95],[-3.5,54.5],[-3.0,54.15],[-2.9,53.75],[-3.05,53.4],[-3.5,53.33],[-4.0,53.3],[-4.6,53.35],[-4.5,53.1],[-4.75,52.8],[-4.1,52.55],[-4.2,52.25],[-4.7,52.1],[-5.3,51.85],[-4.9,51.65],[-4.2,51.55],[-3.6,51.45],[-3.0,51.55],[-2.7,51.5],[-3.3,51.2],[-4.2,51.2],[-4.55,51.0],[-4.7,50.75],[-5.05,50.5],[-5.5,50.2]];
const IE=[[-6.35,52.17],[-6.15,52.6],[-6.0,53.0],[-6.15,53.4],[-6.2,53.8],[-6.05,54.0],[-5.55,54.3],[-5.7,54.65],[-5.95,55.0],[-6.15,55.22],[-6.9,55.2],[-7.4,55.38],[-7.9,55.2],[-8.35,55.1],[-8.6,54.8],[-8.2,54.5],[-8.7,54.3],[-9.5,54.3],[-9.9,54.2],[-10.1,53.95],[-9.6,53.75],[-10.15,53.5],[-9.5,53.25],[-9.0,53.2],[-9.4,52.95],[-9.9,52.6],[-9.6,52.45],[-10.0,52.25],[-10.4,52.1],[-9.9,51.85],[-10.2,51.6],[-9.6,51.5],[-9.0,51.55],[-8.4,51.75],[-7.8,51.95],[-7.1,52.15]];
const FR=[[4.5,51.2],[2.6,51.05],[1.85,50.95],[1.6,50.72],[1.6,50.2],[1.1,49.92],[0.2,49.7],[0.1,49.45],[-0.3,49.3],[-1.1,49.38],[-1.25,49.7],[-1.9,49.72],[-1.6,49.2],[-1.55,48.75],[-2.2,48.6],[-2.9,48.8],[-3.6,48.75],[-4.4,48.65],[-4.75,48.4],[-4.3,48.1],[-4.6,47.95],[-3.5,47.7],[-2.5,47.3],[-2.0,46.8],[4.5,46.8]];
function chart(w,h,s,opt={}){const c=createCanvas(Math.round(w*s),Math.round(h*s)),x=c.getContext('2d');
 // map projection: lon -17..4.2, lat 48.4..59.3 (squashed by cos of latitude)
 const L0=-16.5,L1=4.2,A0=48.2,A1=59.4,m=30,pj=([lo,la])=>[m+(lo-L0)/(L1-L0)*(w-2*m),m+(A1-la)/(A1-A0)*(h-2*m)];
 const poly=a=>{const p=new Path2D();a.map(pj).forEach(([X,Y],i)=>i?p.lineTo(X,Y):p.moveTo(X,Y));p.closePath();return p};
 const land=new Path2D();land.addPath(poly(GB));land.addPath(poly(IE));land.addPath(poly(FR));
 // a coarse distance field to the coast for the ripple lines and the coloured edges
 const mc=createCanvas(Math.round(w),Math.round(h)),mx=mc.getContext('2d');mx.fillStyle='#fff';mx.fill(land);const md=mx.getImageData(0,0,mc.width,mc.height).data;const isL=(X,Y)=>{const i=Math.floor(X),j=Math.floor(Y);if(i<0||j<0||i>=mc.width||j>=mc.height)return 0;return md[(j*mc.width+i)*4+3]>127?1:0};
 const fc=createCanvas(Math.round(w*s),Math.round(h*s)),fx=fc.getContext('2d');fx.scale(s,s);fx.fillStyle='#fff';fx.fill(land);const fd=fx.getImageData(0,0,fc.width,fc.height).data;const isLf=(X,Y)=>{const i=Math.floor(X*s),j=Math.floor(Y*s);if(i<0||j<0||i>=fc.width||j>=fc.height)return 0;return fd[(j*fc.width+i)*4+3]/255};
 const DF=new Float32Array(mc.width*mc.height).fill(99);{const W0=mc.width,H0=mc.height,q=[];for(let j=0;j<H0;j++)for(let i=0;i<W0;i++){const a=isL(i,j);if(isL(i+1,j)!=a||isL(i,j+1)!=a){DF[j*W0+i]=0;q.push(i,j)}}
  // brushfire distance (chamfer)
  for(let pass=0;pass<2;pass++){for(let j=0;j<H0;j++)for(let i=0;i<W0;i++){const k=j*W0+i;let d=DF[k];if(i>0)d=Math.min(d,DF[k-1]+1);if(j>0)d=Math.min(d,DF[k-W0]+1);if(i>0&&j>0)d=Math.min(d,DF[k-W0-1]+1.41);if(i<W0-1&&j>0)d=Math.min(d,DF[k-W0+1]+1.41);DF[k]=d}
   for(let j=H0-1;j>=0;j--)for(let i=W0-1;i>=0;i--){const k=j*W0+i;let d=DF[k];if(i<W0-1)d=Math.min(d,DF[k+1]+1);if(j<H0-1)d=Math.min(d,DF[k+W0]+1);if(i<W0-1&&j<H0-1)d=Math.min(d,DF[k+W0+1]+1.41);if(i>0&&j<H0-1)d=Math.min(d,DF[k+W0-1]+1.41);DF[k]=d}}}
 const dist=(X,Y)=>{const i=cl(Math.floor(X),0,mc.width-1),j=cl(Math.floor(Y),0,mc.height-1);return DF[j*mc.width+i]};
 // compass rose centre and rhumb lines
 const CR=[m+(w-2*m)*.22,m+(h-2*m)*.3],crR=Math.min(w,h)*.13;
 const INK=[58,40,30],RED=[150,40,30];
 fillP(x,s,null,[0,0,w,h],(X,Y)=>{const u=X/w,v=Y/h;let col=mixc([236,220,180],[214,190,140],fbm(X/60,Y/60,3,5));col=mul(col,1-.18*sm(.55,.95,fbm(X/140,Y/140,2,7)));
  // burnt, darker edges and corners
  const e=Math.min(u,1-u,v,1-v);col=mixc(mul(col,.62),col,sm(0,.09,e+.02*(fbm(X/20,Y/20,2,9)-.5)));
  const inFrame=X>m&&X<w-m&&Y>m&&Y<h-m,L1c=isLf(X,Y)>.5,d=dist(X,Y);
  if(inFrame){if(L1c){// land: watercolour wash, a coloured band along the coast, hill hachures
    const isIr=X<pj([-5.4,53])[0]&&Y>pj([0,55.6])[1]&&X<pj([-5.5,0])[0],isFr=Y>pj([0,51.2])[1]&&X>pj([-5,0])[0]&&Y>pj([0,50.9])[1]&&!(X<pj([1.6,0])[0]&&Y<pj([0,50.6])[1]);
    const tint=isFr?[206,186,150]:isIr?[170,196,130]:[214,160,150];col=mixc(col,mixc(col,tint,.55),.75);col=mixc(col,mul(tint,.8),sm(8,0,d)*.6);
    const hh=fbm(X/18,Y/18,3,11);if(hh>.6&&!isFr){const hy=Math.abs(((Y/3.4+Math.sin(X/5)*.3)%1)-.5);col=mixc(col,INK,sm(.18,.05,hy)*.28*sm(.6,.7,hh))}}
   else{// sea: ripple lines following the coast, a faint blue wash near it
    col=mixc(col,[168,196,200],sm(40,0,d)*.35);const rp=Math.abs(((d/4.2)%1)-.5)<.07&&d<26&&d>2;if(rp)col=mixc(col,INK,.35*(1-d/26))}
   // lat/long grid and rhumb lines from the compass rose
   for(let lo=-15;lo<=4;lo+=5){const gx=pj([lo,50])[0];if(Math.abs(X-gx)<.5)col=mixc(col,INK,.25)}for(let la=50;la<=58;la+=2){const gy=pj([0,la])[1];if(Math.abs(Y-gy)<.5)col=mixc(col,INK,.25)}
   const ang=Math.atan2(Y-CR[1],X-CR[0]),rr=Math.hypot(X-CR[0],Y-CR[1]),sec=((ang/(Math.PI/8))%1+1)%1;if(rr>crR&&(sec<.5/rr*6||sec>1-.5/rr*6))col=mixc(col,ang*8/Math.PI%2<1?RED:INK,.28)}
  // frame: double rule with a chequered degree band between
  const fe=Math.min(X-m+10,w-m+10-X,Y-m+10,h-m+10-Y);if(fe>0&&fe<10){if(fe<1.2||fe>8.8)col=mixc(col,INK,.9);else if(fe>3.6&&fe<6.4){const along=(Math.min(X-m,w-m-X)<Math.min(Y-m,h-m-Y))?Y:X;if(Math.floor(along/14)%2)col=mixc(col,INK,.85)}}
  // fold creases
  for(const fx of[w/2])if(Math.abs(X-fx)<2.5)col=mul(col,X<fx?.86:1.08);for(const fy of[h/2])if(Math.abs(Y-fy)<2.5)col=mul(col,Y<fy?.88:1.06);
  return col});
 x.save();x.scale(s,s);x.beginPath();x.rect(m,m,w-2*m,h-2*m);x.clip();x.strokeStyle='rgba(58,40,30,.9)';x.lineWidth=1.3;x.lineJoin='round';x.stroke(land);x.restore();
 // compass rose: 16 points, alternate red and ink, a fleur at north
 {const[cx,cy]=CR;x.save();x.scale(s,s);for(let i=0;i<16;i++){const a=-Math.PI/2+i*Math.PI/8,R=i%4==0?crR:i%2==0?crR*.72:crR*.5,wd=i%4==0?crR*.14:crR*.09;for(const side of[-1,1]){x.fillStyle=side<0?(i%2?'rgba(150,40,30,.9)':'rgba(58,40,30,.92)'):'rgba(236,222,186,.95)';x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);x.lineTo(cx+Math.cos(a+side*Math.PI/2)*wd,cy+Math.sin(a+side*Math.PI/2)*wd);x.fill();x.strokeStyle='rgba(58,40,30,.9)';x.lineWidth=.8;x.stroke()}}
  x.strokeStyle='rgba(58,40,30,.9)';x.lineWidth=1.2;x.beginPath();x.arc(cx,cy,crR*.34,0,7);x.stroke();x.beginPath();x.arc(cx,cy,crR*1.05,0,7);x.stroke();x.fillStyle='rgba(150,40,30,.95)';x.beginPath();x.arc(cx,cy,crR*.08,0,7);x.fill();
  x.fillStyle='rgba(58,40,30,.95)';x.beginPath();const ny=cy-crR*1.05;x.moveTo(cx,ny-crR*.32);x.quadraticCurveTo(cx+crR*.14,ny-crR*.16,cx,ny);x.quadraticCurveTo(cx-crR*.14,ny-crR*.16,cx,ny-crR*.32);x.fill();x.restore()}
 // the invasion: four warships in the Atlantic with dotted red routes curving to the English coast
 const ships=opt.ships??[[-14.2,51.0,-5.2,50.45],[-12.6,51.9,-4.3,51.3],[-13.2,49.9,-3.6,50.35],[-11.2,49.0,-1.6,50.62]];
 x.save();x.scale(s,s);for(const[lo,la,tlo,tla]of ships){const[a,b]=pj([lo,la]),[c2,d2]=pj([tlo,tla]);x.strokeStyle='rgba(150,40,30,.9)';x.lineWidth=2.2;x.setLineDash([6,5]);x.beginPath();x.moveTo(a+12,b);const mx2=(a+c2)/2,my2=Math.min(b,d2)-(Math.abs(c2-a))*.12;x.quadraticCurveTo(mx2,my2,c2-6,d2);x.stroke();x.setLineDash([]);
  // arrow head at the coast
  const an=Math.atan2(d2-my2,c2-6-mx2);x.fillStyle='rgba(150,40,30,.95)';x.beginPath();x.moveTo(c2-6+Math.cos(an)*10,d2+Math.sin(an)*10);x.lineTo(c2-6+Math.cos(an+2.5)*10,d2+Math.sin(an+2.5)*10);x.lineTo(c2-6+Math.cos(an-2.5)*10,d2+Math.sin(an-2.5)*10);x.fill();
  // the ship: dark hull with a gun line, three masts with full sails, a small pennant
  x.save();x.translate(a,b);const k=w/440*.72;x.scale(k,k);x.fillStyle='rgba(50,34,26,.95)';x.beginPath();x.moveTo(-22,0);x.lineTo(22,0);x.quadraticCurveTo(18,9,12,10);x.lineTo(-14,10);x.quadraticCurveTo(-20,8,-22,0);x.fill();x.fillStyle='rgba(236,222,186,.9)';x.fillRect(-14,3,26,2);
  for(const[mx3,mh]of[[-10,22],[1,28],[12,20]]){x.strokeStyle='rgba(50,34,26,.95)';x.lineWidth=1.4;x.beginPath();x.moveTo(mx3,0);x.lineTo(mx3,-mh);x.stroke();for(let q=0;q<2;q++){const sy=-mh+4+q*9,sw=7-q*.5;x.fillStyle='rgba(244,234,206,.98)';x.beginPath();x.moveTo(mx3-sw,sy);x.quadraticCurveTo(mx3,sy-2,mx3+sw,sy);x.quadraticCurveTo(mx3+sw+1,sy+4,mx3+sw-1,sy+7);x.quadraticCurveTo(mx3,sy+5,mx3-sw+1,sy+7);x.quadraticCurveTo(mx3-sw-1,sy+4,mx3-sw,sy);x.fill();x.strokeStyle='rgba(50,34,26,.8)';x.lineWidth=.8;x.stroke()}}
  x.fillStyle='rgba(150,40,30,.95)';x.beginPath();x.moveTo(1,-28);x.lineTo(10,-25);x.lineTo(1,-23);x.fill();x.restore()}x.restore();
 // stains and a soft sheen
 x.save();x.globalCompositeOperation='multiply';const r=rng(4);for(let i=0;i<5;i++){const X=r()*w*s,Y=r()*h*s,R=(20+r()*40)*s;const g=x.createRadialGradient(X,Y,R*.6,X,Y,R);g.addColorStop(0,'rgba(180,140,90,.16)');g.addColorStop(1,'rgba(180,140,90,0)');x.fillStyle=g;x.fillRect(X-R,Y-R,2*R,2*R)}x.restore();
 return c}
// ================= BROWN BOOBY, in parts: body (feet at 0,0) and head (pivot at the neck joint). Units match the film (about 300 long).
const {vor}=require('../core/noise');
const BR=[74,50,34],BRD=[38,24,16],WH=[246,242,236];
function boobyHead(s){const w=200,h=120,ox=40,oy=80,c=createCanvas(w*s,h*s),x=c.getContext('2d');x.scale(s,s);const P=d=>{const p=new Path2D();p.addPath(P2(d),{a:1,b:0,c:0,d:1,e:ox,f:oy});return p};
 // neck and head (pivot = 0,0 at the base of the neck)
 fillP(x,1,P('M-34 14 C-38 -26 -14 -62 16 -64 C42 -64 58 -46 58 -24 C56 -2 34 14 14 20 C-6 22 -28 20 -34 14Z'),[0,0,w,h],(X0,Y0)=>{const X=X0-ox,Y=Y0-oy,ex=(X-14)/44,ey=(Y+30)/40,hg=Math.sqrt(Math.max(0,1-ex*ex-ey*ey)),f=fbm(X/4,Y/4,2,5);return mixc(BRD,mixc(BR,[120,86,60],.3),cl(.3+hg*.6-ey*.3-ex*.2+f*.2))});
 // bare yellow face skin round the eye and bill base
 fillP(x,1,P('M30 -44 C44 -52 58 -46 62 -34 C62 -24 54 -18 44 -20 C34 -24 28 -34 30 -44Z'),[0,0,w,h],(X0,Y0)=>mixc([236,210,130],[190,150,70],cl((Y0-oy+50)/30)));
 // the long conical bill, pale yellow, a ridge line and a gape line
 fillP(x,1,P('M54 -42 C90 -40 124 -28 150 -16 C130 -10 92 -14 56 -18Z'),[0,0,w,h],(X0,Y0)=>{const X=X0-ox,Y=Y0-oy,top=-42+(X-54)*.27,bot=-18+(X-56)*.02,v=(Y-top)/(bot-top);let col=mixc([255,246,200],[206,176,100],cl(v*1.1));col=mul(col,1-.35*sm(.55,1,v));if(Math.abs(v-.62)<.05)col=mixc(col,[110,80,40],.7);if(X>138)col=mixc(col,[160,140,110],.4);return col});
 // eye: pale iris, dark pupil, a catchlight
 x.save();x.translate(ox,oy);x.fillStyle='#f4ecc8';x.beginPath();x.arc(42,-34,6.5,0,7);x.fill();x.fillStyle='#1a120c';x.beginPath();x.arc(43,-34,3.4,0,7);x.fill();x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(41.5,-35.5,1.3,0,7);x.fill();x.restore();
 return c}
// ================= GREEN SEA TURTLE: domed shell with real scutes (3/4 view), head and flippers with scales
function boobyBody(s){const w=360,h=280,ox=220,oy=250,c=createCanvas(w*s,h*s),x=c.getContext('2d');x.scale(s,s);
 const P=d=>{const p=new Path2D();p.addPath(P2(d),{a:1,b:0,c:0,d:1,e:ox,f:oy});return p};
 const th=-.55,ct=Math.cos(th),st=Math.sin(th),CX=-26,CY=-92,A=102,B=58;
 const loc=(X,Y)=>{const dx=X-CX,dy=Y-CY;return[(dx*ct+dy*st)/A,(-dx*st+dy*ct)/B]};// u along the body (+ = chest), v across (+ = belly side)
 // body: tilted ellipse plus the tail wedge and the neck base
 const body=new Path2D();{const e=new Path2D();e.ellipse(CX+ox,CY+oy,A,B,th,0,7);body.addPath(e);body.addPath(P('M-120 -78 L-202 -16 L-190 6 L-66 -28Z'));body.addPath(P('M8 -150 C20 -166 56 -166 64 -146 C70 -128 66 -112 50 -104 L20 -110Z'))}
 fillP(x,1,body,[0,0,w,h],(X0,Y0)=>{const X=X0-ox,Y=Y0-oy,[u,v]=loc(X,Y),r=u*u+v*v,hg=Math.sqrt(Math.max(0,1-Math.min(1,r)));
  const lit=cl(.5+.5*hg-.35*v+.1*u);const isW=v>.05-u*.35&&u>-.45&&u<.9&&Y>-118&&X<45&&X>-58;
  let col;if(isW){col=mixc([150,140,150],WH,cl(lit*1.1));const e=v-(.05-u*.35);if(e<.06)col=mixc(mixc(BR,WH,.5),col,e/.06)}
  else{const f=fbm(X/5,Y/5,2,3)*.2+fbm(X/18,Y/18,2,4)*.2;col=mixc(BRD,mixc(BR,[120,86,58],.3),cl(lit*.95+f-.1))}
  return col});
 // folded wing over the back: rows of soft scalloped coverts, then long dark primaries reaching past the tail
 const wing=P('M40 -146 C10 -150 -40 -132 -100 -98 C-140 -74 -176 -44 -200 -20 C-176 -30 -140 -40 -104 -52 C-60 -66 -10 -86 30 -104 C46 -112 52 -134 40 -146Z');
 fillP(x,1,wing,[0,0,w,h],(X0,Y0)=>{const X=X0-ox,Y=Y0-oy,[u,v]=loc(X,Y);const U=u*A,V=v*B;let col;
  if(u>-.35){const ri=Math.floor((V+80)/8),fy=((V+80)/8)%1,fxp=((U/11)+ri*.5),fx=((fxp%1)+1)%1,tip=Math.hypot((fx-.5)*1.6,fy-.15),f=sm(.75,.45,tip)*(.6+.4*fbm(X/3,Y/3,2,ri));col=mixc(mul(BRD,1.15),mixc(BR,[128,94,66],.3),.35+f*.35)}
  else{const st2=((V+80)/6.5)%1;col=mixc(BRD,BR,.35+.4*Math.sin(st2*Math.PI))}
  const lit=cl(.75-v*.6+fbm(X/30,Y/30,2,6)*.2);return mul(col,.7+.5*lit)});
 // light on the top of the back, darker under the wing edge
 x.save();x.translate(ox,oy);x.filter='blur(2px)';x.strokeStyle='rgba(255,224,176,.45)';x.lineWidth=4;x.beginPath();x.moveTo(-150,-64);x.bezierCurveTo(-90,-104,-30,-140,20,-152);x.stroke();x.strokeStyle='rgba(20,10,6,.5)';x.lineWidth=5;x.beginPath();x.moveTo(-190,-24);x.bezierCurveTo(-120,-46,-40,-74,30,-104);x.stroke();x.restore();
 return c}
function turtleShell(s){const A=160,Bt=96,Bb=30,cy=-36,w=360,h=180,ox=180,oy=166,c=createCanvas(w*s,h*s),x=c.getContext('2d');
 const img=x.createImageData(w*s,h*s),D=img.data,vc=-.22;
 const scute=(u,vv)=>{const r=Math.hypot(u,vv);if(r>.84){const a=Math.atan2(vv,u),t=(a+Math.PI)/(2*Math.PI)*24,k=Math.floor(t);return{id:100+k,cu:Math.cos(-Math.PI+(k+.5)*Math.PI/12)*.92,cv:Math.sin(-Math.PI+(k+.5)*Math.PI/12)*.92,edge:Math.min(r-.84,1-r,Math.abs((t%1)-.5)*.2)}}
  const av=Math.abs(vv),vb=.3+.06*Math.cos(u*Math.PI*2.5);if(av<vb){const t=(u+.84)/(1.68/5),k=cl(Math.floor(t),0,4);return{id:k,cu:-.84+(k+.5)*1.68/5,cv:0,edge:Math.min(vb-av,Math.abs((t%1)-.5)*.32)}}
  const uu=u/(1-.3*(av-.3)),t=(uu+.82)/.41,k=cl(Math.floor(t),0,3),sg=vv>0?1:-1;return{id:10+k+(sg>0?4:0),cu:(-.82+(k+.5)*.41)*(1-.3*(.57-.3)),cv:sg*.57,edge:Math.min(av-vb,.84-r,Math.abs((t%1)-.5)*.4)}};
 for(let j=0;j<h*s;j++)for(let i=0;i<w*s;i++){const X=i/s-ox,Y=j/s-oy,u=X/A,v=(Y-cy)/(Y<cy?Bt:Bb),r=u*u+v*v;if(r>=1)continue;
  const vv0=v<vc?(v-vc)/(1+vc):(v-vc)/(1-vc),wu=(fbm(u*3,vv0*3,2,21)-.5)*.05,wv=(fbm(u*3+9,vv0*3,2,22)-.5)*.05,sc=scute(u+wu,vv0+wv),vv=vv0,nz=Math.sqrt(1-r);
  // light from the upper left; the dome rises towards its far side
  const lit=cl(.35+.6*(nz*.7-u*.35-v*.45));
  const r0=rng(sc.id*17+3)(),base=mixc([128,100,54],[96,82,42],r0),ang=Math.atan2(vv-sc.cv,u-sc.cu),rd=Math.hypot(u-sc.cu,vv-sc.cv);const ray=fbm(Math.cos(ang)*3+sc.id*5,Math.sin(ang)*3+rd*1.2,3,sc.id)*.6+fbm(ang*5+sc.id,rd*.5,2,sc.id+40)*.4;
  const inner=sm(0,.16,sc.edge);let col=mixc(mul(base,.6),mixc(base,[206,172,104],.35),inner*.8+.1);col=mul(col,.86+.28*cl(ray*1.4-.2));col=mixc(col,[70,60,30],sm(.6,.85,fbm(u*5,vv*5,2,9))*.3);
  if(sc.edge<.08&&Math.abs(((sc.edge*70)%1)-.5)<.1)col=mul(col,.86);
  const g=sm(0,.018,sc.edge);col=mul(col,.55+.45*g);if(sc.edge>.018&&sc.edge<.034)col=mixc(col,[230,206,150],.15);
  col=mul(col,.42+.9*lit);const sp=Math.pow(cl(1-Math.hypot(u+.32,v+.45)*1.5),5);col=mixc(col,[255,246,214],sp*.45);
  // darker rim where the shell edge turns under
  col=mul(col,1-.45*sm(.86,1,r));
  const k=(j*w*s+i)*4;D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255*cl((1-r)*40)}
 x.putImageData(img,0,0);x.scale(s,s);x.translate(ox,oy);x.strokeStyle='rgba(214,200,150,.85)';x.lineWidth=4;x.beginPath();for(let q=-.98;q<=.981;q+=.02)x.lineTo(q*A,cy+Math.sqrt(1-q*q)*Bb-2);x.stroke();return c}
// scaly skin for the head and flippers
const skin=(X,Y,sd,k=1)=>{const[a,b,id]=vor(X/(9*k),Y/(9*k),sd),e=b-a,f=fbm(X/20,Y/20,2,sd);let col=mixc([96,98,62],[150,146,96],(id%7)/7*.6+f*.4);col=mixc(col,[214,206,160],sm(.12,.02,e)*.55);return col};
function turtleHead(s){const w=150,h=90,ox=20,oy=54,c=createCanvas(w*s,h*s),x=c.getContext('2d');x.scale(s,s);const P=d=>{const p=new Path2D();p.addPath(P2(d),{a:1,b:0,c:0,d:1,e:ox,f:oy});return p};
 fillP(x,1,P('M-14 -8 C18 -48 92 -56 114 -22 C122 0 98 20 60 20 C30 20 0 14 -14 -8Z'),[0,0,w,h],(X0,Y0)=>{const X=X0-ox,Y=Y0-oy,ey=(Y+14)/32,lit=.6+.45*cl(-ey*.8+.3);let col=skin(X0,Y0,11,1.3);return mul(col,lit)});
 x.translate(ox,oy);x.fillStyle='#0e0a06';x.beginPath();x.ellipse(86,-24,6,5,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(84.5,-26,1.6,0,7);x.fill();x.strokeStyle='rgba(30,26,14,.8)';x.lineWidth=2.4;x.beginPath();x.moveTo(96,4);x.quadraticCurveTo(108,2,114,-8);x.stroke();
 return c}
function turtleFlipper(s,rear=0){const w=rear?150:250,h=rear?90:110,ox=20,oy=40,c=createCanvas(w*s,h*s),x=c.getContext('2d');x.scale(s,s);const P=d=>{const p=new Path2D();p.addPath(P2(d),{a:1,b:0,c:0,d:1,e:ox,f:oy});return p};
 const d=rear?'M0 -10 C40 -14 90 0 110 30 C80 40 40 30 0 14Z':'M0 -16 C60 -30 150 -10 214 40 C170 52 100 36 0 18Z';
 fillP(x,1,P(d),[0,0,w,h],(X0,Y0)=>{const X=X0-ox,Y=Y0-oy,lit=.6+.45*cl(1-(Y+16)/40);let col=skin(X0,Y0,rear?13:12,1);if(!rear&&Y<-4+X*.18&&X>20)col=mixc(col,[220,210,170],.0);return mul(col,lit)});
 return c}

// ================= CABLE DRUM: a wooden flange seen face on (drawn squashed and turned in the film) and the band of wound cable
function flange(s){const R=220,w=2*R+8,c=createCanvas(w*s,w*s),x=c.getContext('2d');const o=R+4;
 fillP(x,s,(()=>{const p=new Path2D();p.arc(o,o,R,0,7);return p})(),[0,0,w,w],(X0,Y0)=>{const X=X0-o,Y=Y0-o,r=Math.hypot(X,Y),a=Math.atan2(Y,X);
  // boards running up and down, each its own tone, dark gaps between
  const bw=44,bi=Math.floor((X+R)/bw),bu=((X+R)%bw)/bw,tone=rng(bi*13+5)();let col=mixc([150,96,56],[196,140,86],tone);const gr=fbm(bu*3+bi*7,Y/70,3,bi)*.5+.5*(Math.sin(Y/9+fbm(bu*4,Y/40,2,bi+3)*8)*.5+.5);col=mixc(mul(col,.72),col,gr);
  if(bu<.04||bu>.96)col=mul(col,.45);
  // weathering towards the rim, an iron band round the edge with rivets
  col=mul(col,1-.2*sm(.6,1,r/R));if(r>R-16){const rv=Math.abs(((a/(Math.PI*2)*36)%1+1)%1-.5)<.08&&Math.abs(r-(R-8))<4;col=rv?[190,180,170]:mul([70,66,66],.8+.5*sm(R-16,R-10,r)*(1-sm(R-4,R,r)));col=mul(col,.9+.2*fbm(X/8,Y/8,2,4))}
  // two cross battens holding the boards, with bolt heads
  const bat=Math.abs(Y)<16&&r<R-16;if(bat){col=mixc([120,76,44],[170,120,72],fbm(X/60,Y/6,2,9));col=mul(col,Math.abs(Y)>12?.6:1)}
  for(const[bx,by]of[[-120,0],[120,0],[-70,-120],[70,-120],[-70,120],[70,120]]){const d=Math.hypot(X-bx,Y-by);if(d<10)col=mixc([220,210,200],[60,56,56],cl((X-bx+Y-by)/20+.5))}
  // central iron hub plate and the axle hole
  if(r<58){col=mixc([120,116,116],[40,40,44],cl((X+Y)/116+.5));if(Math.abs(r-50)<3)col=[190,186,180];for(let k=0;k<6;k++){const ba=k*Math.PI/3;if(Math.hypot(X-Math.cos(ba)*38,Y-Math.sin(ba)*38)<5)col=[210,206,196]}if(r<18)col=[20,18,20]}
  return col});
 return c}
function cableBand(s){const w=240,h=300,c=createCanvas(w*s,h*s),x=c.getContext('2d');
 fillP(x,s,null,[0,0,w,h],(X,Y)=>{const v=(Y/h)*2-1,round=Math.sqrt(Math.max(0,1-v*v*.92)),coil=((X+Y*.06)/13)%1,ridge=Math.sin(coil*Math.PI);
  let col=mixc([10,10,12],[70,70,78],ridge*.7*round);const hl=Math.pow(cl(1-Math.abs(v+.45)*2.2),3)*Math.pow(ridge,6);col=mixc(col,[200,200,210],hl*.7);
  // tarred, a little grimy; darker at the flanges
  col=mul(col,.85+.2*fbm(X/10,Y/10,2,5));col=mul(col,1-.5*sm(.85,1,Math.abs(X/w*2-1)));return col});
 return c}

// ================= BROWN BOOBY v3: one smooth body made of blended shapes, lit as a single surface (no seams), three poses
const sdE=(px,py,cx,cy,a,b,th=0)=>{const c=Math.cos(th),s=Math.sin(th),dx=px-cx,dy=py-cy,u=(dx*c+dy*s)/a,v=(-dx*s+dy*c)/b;return(Math.hypot(u,v)-1)*Math.min(a,b)};
const sdC=(px,py,ax,ay,bx,by,ra,rb)=>{const dx=bx-ax,dy=by-ay,t=cl(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)),qx=ax+dx*t,qy=ay+dy*t;return Math.hypot(px-qx,py-qy)-(ra+(rb-ra)*t)};
const smin=(a,b,k)=>{const h=cl(.5+.5*(b-a)/k);return b*(1-h)+a*h-k*h*(1-h)};
const POSES={
 stand:{body:[-4,-80,40,60,-.42],tail:[-30,-34,-74,-6,14,3],neck:[10,-124,28,-160,17,14],head:[32,-170,22],bill:[48,-176,98,-160,-1],legs:1,wing:[[2,-128],[-36,-116],[-82,-8],[-42,-36],[-10,-84]],belly:[[44,-104],[-26,-34]]},
 sit:{body:[-8,-46,62,40,-.18],tail:[-62,-40,-98,-30,14,3],neck:[30,-70,44,-108,18,15],head:[46,-118,22],bill:[62,-124,110,-110,-1],legs:0,wing:[[30,-80],[-30,-86],[-104,-34],[-50,-44],[6,-60]],belly:[[52,-60],[-50,-14]]},
 preen:{body:[-4,-80,40,60,-.42],tail:[-30,-34,-74,-6,14,3],neck:[10,-124,-4,-156,17,14],head:[-20,-150,21],bill:[-34,-142,-60,-104,1],legs:1,wing:[[2,-128],[-36,-116],[-82,-8],[-42,-36],[-10,-84]],belly:[[44,-104],[-26,-34]]}};
function booby3(pose,s){const P=POSES[pose],w=280,h=260,ox=150,oy=236,c=createCanvas(w*s,h*s),x=c.getContext('2d');
 const[bcx,bcy,ba,bb,bth]=P.body,[tax,tay,tbx,tby,tra,trb]=P.tail,[nax,nay,nbx,nby,nra,nrb]=P.neck,[hx0,hy0,hr]=P.head;
 const Fb=(X,Y)=>{let f=sdE(X,Y,bcx,bcy,ba,bb,bth);f=smin(f,sdC(X,Y,tax,tay,tbx,tby,tra,trb),10);f=smin(f,sdC(X,Y,nax,nay,nbx,nby,nra,nrb),14);f=smin(f,Math.hypot(X-hx0,Y-hy0)-hr,10);return f};
 const Hb=(X,Y)=>{const f=Fb(X,Y);return f<0?Math.sqrt(-f*22):0};
 // the folded wing as its own raised surface
 const wp=new Path2D();P.wing.forEach(([a,b],i)=>{const X=a+ox,Y=b+oy;i?wp.lineTo(X,Y):wp.moveTo(X,Y)});wp.closePath();
 const wc=createCanvas(w,h),wx=wc.getContext('2d');wx.filter='blur(3px)';wx.fillStyle='#fff';wx.fill(wp);const wd=wx.getImageData(0,0,w,h).data;const Wm=(X,Y)=>{const i=Math.floor(X+ox),j=Math.floor(Y+oy);if(i<0||j<0||i>=w||j>=h)return 0;return wd[(j*w+i)*4+3]/255};
 const L=[-.55,-.65,.6],ll=Math.hypot(...L);
 const[b1x,b1y]=P.belly[0],[b2x,b2y]=P.belly[1];
 const img=x.createImageData(w*s,h*s),D=img.data;
 for(let j=0;j<h*s;j++)for(let i=0;i<w*s;i++){const X=i/s-ox,Y=j/s-oy,f=Fb(X,Y);if(f>1)continue;const a=cl(.5-f*s*.5);
  const e=.8,hX=Hb(X+e,Y)-Hb(X-e,Y),hY=Hb(X,Y+e)-Hb(X,Y-e);let nx=-hX/(2*e),ny=-hY/(2*e),nz=1;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;const dif=(nx*L[0]+ny*L[1]+nz*L[2])/ll;
  // white belly below the line from the front of the breast to the vent (only on the body, not the neck)
  const side=(X-b1x)*(b2y-b1y)-(Y-b1y)*(b2x-b1x),onBody=sdE(X,Y,bcx,bcy,ba+4,bb+4,bth)<0&&Y>nay-6;const white=onBody&&side>0;
  const soft=cl(side/30);let col;
  if(white){col=mixc([200,198,208],[255,253,250],cl(.15+dif*.9));col=mixc(mixc([92,64,44],col,.5),col,sm(0,.6,soft))}
  else{const fe=fbm(X/3,Y/3,2,7)*.18+fbm(X/12,Y/12,2,8)*.12;col=mixc([34,22,14],[128,92,62],cl(dif*.95+fe-.15))}
  // wing on top: rows of soft feather tips on the coverts, long primaries, a shadow line under it
  const wm=Wm(X,Y);if(wm>0){const ang=Math.atan2(P.wing[2][1]-P.wing[0][1],P.wing[2][0]-P.wing[0][0]),ca=Math.cos(ang),sa=Math.sin(ang),U=(X-P.wing[0][0])*ca+(Y-P.wing[0][1])*sa,V=-(X-P.wing[0][0])*sa+(Y-P.wing[0][1])*ca;
   let wcol;if(U<70){const ri=Math.floor(V/7),fy=(V/7)%1,fx=((U/9+ri*.5)%1+1)%1,tip=Math.hypot((fx-.5)*1.5,(fy+1)%1-.2),ff=sm(.7,.4,tip);wcol=mixc([40,26,16],[120,88,60],.35+ff*.3)}else{const st=((V+40)/5)%1;wcol=mixc([26,18,12],[84,60,40],.4+.35*Math.sin(((st%1)+1)%1*Math.PI))}
   wcol=mul(wcol,.75+.45*cl(dif+.1));col=mixc(col,wcol,cl(wm*1.6))}
  else{const near=Wm(X,Y-5);if(near>.2)col=mul(col,1-.35*near)}
  const k=(j*w*s+i)*4;D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255*a}
 x.putImageData(img,0,0);x.scale(s,s);x.translate(ox,oy);
 // bare pale face round the eye, the bill (pale yellow, a gape line), the eye
 const[bx0,by0,bx1,by1,dn]=P.bill,ang=Math.atan2(by1-by0,bx1-bx0),len=Math.hypot(bx1-bx0,by1-by0);
 {const g=x.createRadialGradient(hx0+(bx0-hx0)*.6,hy0+(by0-hy0)*.6,2,hx0+(bx0-hx0)*.6,hy0+(by0-hy0)*.6,14);g.addColorStop(0,'rgba(240,220,150,1)');g.addColorStop(1,'rgba(220,190,120,0)');x.fillStyle=g;x.beginPath();x.arc(hx0+(bx0-hx0)*.6,hy0+(by0-hy0)*.6,14,0,7);x.fill()}
 x.save();x.translate(bx0,by0);x.rotate(ang);const bg=x.createLinearGradient(0,-10,0,9);bg.addColorStop(0,'#fff6cc');bg.addColorStop(.5,'#e8d48c');bg.addColorStop(1,'#a88a48');x.fillStyle=bg;x.beginPath();x.moveTo(-4,-10);x.quadraticCurveTo(len*.5,-8,len,0);x.quadraticCurveTo(len*.5,7,-4,9);x.closePath();x.fill();x.strokeStyle='rgba(110,80,40,.75)';x.lineWidth=1.2;x.beginPath();x.moveTo(0,1);x.quadraticCurveTo(len*.5,2,len-3,0);x.stroke();x.restore();
 const ex=hx0+(bx0-hx0)*.45+2*Math.sin(ang),ey=hy0+(by0-hy0)*.45-4*Math.cos(ang)*(dn>0?-1:1)*-1;x.fillStyle='#f6eed0';x.beginPath();x.arc(ex,ey,4.6,0,7);x.fill();x.fillStyle='#1a120c';x.beginPath();x.arc(ex+.5,ey,2.5,0,7);x.fill();x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(ex-.6,ey-1,1,0,7);x.fill();
 // yellow feet flat on the rock with webbing, short legs
 if(P.legs){for(const fx of[-14,12]){x.strokeStyle='#8a7a2e';x.lineWidth=7;x.lineCap='round';x.beginPath();x.moveTo(fx+2,-30);x.lineTo(fx,-3);x.stroke();x.strokeStyle='#d8c45a';x.lineWidth=3.5;x.beginPath();x.moveTo(fx+1,-30);x.lineTo(fx-1,-3);x.stroke();const fg=x.createLinearGradient(0,-6,0,3);fg.addColorStop(0,'#f2dc6a');fg.addColorStop(1,'#a8902c');x.fillStyle=fg;x.beginPath();x.moveTo(fx-4,-3);x.lineTo(fx-20,2);x.quadraticCurveTo(fx-2,5,fx+18,2);x.closePath();x.fill()}}
 return c}

// ================= GLOBE TEXTURE: an antique world map (equirectangular), parchment sea with ripple lines, tinted lands, coast lines
const CONT=[
 [[-168,66],[-140,70],[-95,72],[-80,63],[-60,55],[-66,45],[-75,35],[-81,25],[-97,26],[-97,20],[-87,15],[-78,8],[-85,12],[-105,22],[-117,32],[-124,40],[-124,48],[-135,58],[-152,60],[-165,62]],
 [[-50,60],[-40,65],[-20,72],[-25,82],[-55,80],[-70,77],[-58,68]],
 [[-78,8],[-60,10],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-65,-42],[-68,-52],[-74,-50],[-72,-30],[-70,-18],[-80,-5]],
 [[-9,37],[-9,43],[-2,44],[-4,48],[2,51],[8,54],[10,57],[12,56],[20,60],[24,66],[30,70],[45,68],[60,70],[80,73],[105,78],[140,72],[170,70],[180,66],[162,60],[156,52],[142,53],[135,45],[129,40],[126,35],[121,31],[120,23],[110,20],[106,10],[104,2],[100,6],[98,16],[92,22],[88,22],[80,15],[77,8],[73,18],[67,25],[57,25],[56,27],[50,30],[48,30],[44,13],[43,13],[35,28],[34,31],[36,36],[30,37],[26,40],[24,38],[22,37],[20,40],[16,38],[12,38],[14,42],[12,44],[8,44],[3,43],[-1,38],[-5,36]],
 [[-17,21],[-10,30],[-6,35],[10,37],[11,33],[20,31],[32,31],[34,28],[43,12],[51,12],[40,-2],[40,-15],[35,-24],[27,-34],[18,-34],[12,-18],[13,-6],[9,4],[-8,5],[-16,12]],
 [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-28],[150,-37],[140,-38],[130,-32],[115,-34]],
 [[-5,50],[1,51],[0,53],[-2,56],[-5,58],[-5,55],[-3,54],[-5,52]],[[130,31],[135,34],[140,36],[142,40],[141,44],[138,38],[132,34]],[[44,-16],[50,-15],[48,-25],[44,-24]],
 [[-180,-72],[180,-72],[180,-90],[-180,-90]]];
function globeTex(w=1024,h=512){const c=createCanvas(w,h),x=c.getContext('2d');const pj=([lo,la])=>[(lo+180)/360*w,(90-la)/180*h];
 const land=new Path2D();for(const p of CONT){p.map(pj).forEach(([X,Y],i)=>i?land.lineTo(X,Y):land.moveTo(X,Y));land.closePath()}
 const mc=createCanvas(w,h),mx=mc.getContext('2d');mx.filter='blur(3px)';mx.fillStyle='#fff';mx.fill(land);const md=mx.getImageData(0,0,w,h).data;
 const mc2=createCanvas(w,h),mx2=mc2.getContext('2d');mx2.fillStyle='#fff';mx2.fill(land);const m2=mx2.getImageData(0,0,w,h).data;
 fillP(x,1,null,[0,0,w,h],(X,Y)=>{const k=(Math.floor(Y)*w+Math.floor(X))*4,l=m2[k+3]/255,near=md[k+3]/255;let sea=mixc([150,190,186],[196,214,196],fbm(X/60,Y/60,2,3));sea=mixc(sea,[120,160,160],(1-near)*.25);
  if(near>.02&&near<.6&&Math.abs(((near*6)%1)-.5)<.12)sea=mixc(sea,[70,90,90],.3);
  const reg=Math.floor(fbm(X/90,Y/90,2,11)*4);const tint=[[222,190,130],[206,170,140],[190,196,130],[226,176,150]][reg];let col=mixc(sea,mixc(tint,mul(tint,.82),fbm(X/14,Y/14,2,12)),l);
  // grid of meridians and parallels
  if(((X/(w/24))%1)<.03||((Y/(h/12))%1)<.03)col=mixc(col,[90,70,50],.25);if(Math.abs(Y-h/2)<1)col=mixc(col,[150,60,40],.5);
  col=mul(col,.9+.12*fbm(X/8,Y/8,2,14));return col});
 x.strokeStyle='rgba(70,50,36,.9)';x.lineWidth=1.6;x.stroke(land);{const[X,Y]=pj([-29.3,-20.5]);x.fillStyle='#b8202c';x.beginPath();x.arc(X,Y,11,0,7);x.fill();x.strokeStyle='#fff4d0';x.lineWidth=3;x.stroke()}return c}

module.exports={chart,fillP,globeTex,booby3,flange,cableBand,boobyBody,boobyHead,turtleShell,turtleHead,turtleFlipper};
if(require.main===module){const what=process.argv[2]||'all';
 if(what=='drum'||what=='all'){fs.writeFileSync(OUT+'/flange.png',flange(2).toBuffer('image/png'));fs.writeFileSync(OUT+'/cableBand.png',cableBand(3).toBuffer('image/png'));console.log('drum')}
 if(what=='globe'||what=='all'){fs.writeFileSync(OUT+'/globeTex.png',globeTex().toBuffer('image/png'));console.log('globe')}
 if(what=='birds'||what=='all'){for(const p of['stand','sit','preen']){fs.writeFileSync(OUT+'/booby_'+p+'.png',booby3(p,3).toBuffer('image/png'));console.log(p)}}
 if(what=='animals'||what=='all'){const S2=3;for(const[n,f]of[['boobyBody',()=>boobyBody(S2)],['boobyHead',()=>boobyHead(S2)],['turtleShell',()=>turtleShell(S2)],['turtleHead',()=>turtleHead(S2)],['turtleFlipF',()=>turtleFlipper(S2,0)],['turtleFlipR',()=>turtleFlipper(S2,1)]]){fs.writeFileSync(OUT+'/'+n+'.png',f().toBuffer('image/png'));console.log(n)}}
 if(what=='chart'||what=='all'){const c=chart(440,320,3);fs.writeFileSync(OUT+'/chart.png',c.toBuffer('image/png'));const c2=chart(440,320,3,{ships:[]});fs.writeFileSync(OUT+'/chartPlain.png',c2.toBuffer('image/png'));console.log('chart',c.width,c.height)}}
