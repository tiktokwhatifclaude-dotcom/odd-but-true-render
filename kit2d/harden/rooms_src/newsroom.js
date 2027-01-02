// THE NEWSROOM, painted pixel by pixel: 1890s New York paper. World 2600 x 1920, horizon 860, back wall foot 1330.
// Sun from two tall arched windows (left and right). Columbian hand press at the right, editors' desk under a cork board in the middle,
// type cabinet at the left, printed sheets drying on lines overhead, green lamps. Camera looks at x 800..2100.
const K=require('../core/lib');const {L,rng,lerp,cl,createCanvas}=K;const {fbm,noise}=require('../core/noise');const {Path2D}=require('@napi-rs/canvas');
const HF=require('./hf');const {sm,mixc,hx}=HF;
const S=+(process.env.LS||1.6),W=2600,H=1920,HZ=860,VX=1300,FY=1330;
let [c,x]=(()=>{const c=createCanvas(Math.round(W*S),Math.round(H*S));return[c,c.getContext('2d')]})();
let PW=c.width,PH=c.height;
const mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f];
// ---------- helpers
// paint a Path2D (world coords) with a colour function per pixel; col returns [r,g,b] or [r,g,b,a]
function fillP(path,box,col,o={}){const px0=Math.max(0,Math.floor(box[0]*S)),py0=Math.max(0,Math.floor(box[1]*S)),px1=Math.min(PW,Math.ceil(box[2]*S)),py1=Math.min(PH,Math.ceil(box[3]*S)),w=px1-px0,h=py1-py0;if(w<=0||h<=0)return;
 const m=createCanvas(w,h),mc=m.getContext('2d');mc.setTransform(S,0,0,S,-px0,-py0);mc.fillStyle='#fff';if(path)mc.fill(path,o.rule||'nonzero');else mc.fillRect(box[0],box[1],box[2]-box[0],box[3]-box[1]);const md=mc.getImageData(0,0,w,h),D=md.data;
 for(let j=0;j<h;j++){const Y=(py0+j+.5)/S;for(let i=0;i<w;i++){const k=(j*w+i)*4,a=D[k+3];if(!a)continue;const X=(px0+i+.5)/S,cc=col(X,Y);if(!cc){D[k+3]=0;continue}D[k]=cl(cc[0]/255)*255;D[k+1]=cl(cc[1]/255)*255;D[k+2]=cl(cc[2]/255)*255;D[k+3]=a*(cc[3]??1)}}
 mc.setTransform(1,0,0,1,0,0);mc.putImageData(md,0,0);x.save();if(o.op)x.globalCompositeOperation=o.op;if(o.alpha!=null)x.globalAlpha=o.alpha;if(o.blur)x.filter=`blur(${o.blur*S}px)`;x.drawImage(m,px0,py0);x.restore()}
const P2=s=>new Path2D(s);
// world-space vector drawing with soft blur (shadows, glows, rims)
function soft(fn,{op='source-over',blur=0,alpha=1}={}){const t=createCanvas(PW,PH),tc=t.getContext('2d');tc.setTransform(S,0,0,S,0,0);fn(tc);x.save();x.globalCompositeOperation=op;x.globalAlpha=alpha;if(blur)x.filter=`blur(${blur*S}px)`;x.drawImage(t,0,0);x.restore()}
const rgba=(a,al)=>`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
// room light: warm pools from the two windows, darker towards the corners and the top
const WIN=[[510,700],[2090,700]];
const light=(X,Y)=>{let l=.66;for(const[a,b]of WIN){const d=Math.hypot((X-a)*.8,(Y-b)*1.1);l+=.38*Math.exp(-((d/900)**2))}l*=.86+.14*sm(0,700,Y)*(1-sm(1500,1920,Y)*.2);return l};
// wood: grain running along 'h' or 'v'
const wood=(X,Y,base,dir='h',sd=1,sc=1)=>{const u=dir=='h'?Y:X,v=dir=='h'?X:Y,w=fbm(v/(160*sc),u/(18*sc),3,sd)*16,ring=Math.sin((u/sc+w)*.55)*.5+.5,fine=fbm(v/(30*sc),u/(1.6*sc),2,sd+3),b=hx(base);return mixc(mul(b,.62),mixc(b,[255,220,170],.18),cl(ring*.45+fine*.55))};
// cast iron: blue-black with a soft sheen
const iron=(X,Y,f=1,sd=2)=>{const n=fbm(X/7,Y/7,3,sd)*.18+fbm(X/60,Y/60,2,sd+1)*.12;return mul([34,34,44],f*(.85+n))};
// ================= 1. BRICK WALL (height field: rounded bricks, sunken mortar, chips)
const BW=58,BH=19,MO=3.2;
const brickH=(X,Y)=>{const j=Math.floor(Y/(BH+MO)),ox=(j%2)*(BW+MO)/2+((j*37)%5)*2,i=Math.floor((X+ox)/(BW+MO)),u=X+ox-i*(BW+MO),v=Y-j*(BH+MO);const e=Math.min(u,BW-u,v,BH-v);if(e<0)return{h:0,a:1,i,j,m:1};
 const bev=sm(0,3.2,e),chip=fbm(X/5,Y/5,2,(i*7+j*13)%97)*1.6;return{h:2.4*bev-chip*(1-bev*.5)+fbm(X/12,Y/10,2,5)*.6,a:1,i,j,m:0}};
const BC=['#8a3a28','#9a4630','#a85438','#7a3424','#b0603e','#6a2e26','#94503a','#a04a2c'].map(hx);
HF.shade(x,S,[0,0,W,FY],brickH,(X,Y,n,diff,h,c0)=>{let col;if(c0.m){col=mixc([150,134,118],[96,84,74],fbm(X/6,Y/6,2,3))}else{const r=rng(c0.i*131+c0.j*71)();col=mixc(BC[Math.floor(r*8)],BC[Math.floor(r*64)%8],.35);col=mixc(col,mul(col,.6),fbm(X/14,Y/9,3,c0.i+c0.j*5)*.6);
  // pale salt on a few bricks, burnt ends on others
  if(r>.86)col=mixc(col,[196,170,150],.35*fbm(X/8,Y/8,2,9));if(r<.08)col=mul(col,.72)}
 // soot high up and grime low down, whitewash ghost in big soft patches
 const soot=sm(500,0,Y)*.5+sm(1120,FY,Y)*.25;col=mul(col,1-soot);const ww=sm(.58,.75,fbm(X/500,Y/380,3,21));col=mixc(col,[214,196,178],ww*.32);
 const sh=.5+.75*cl(diff);return mul(col,sh*light(X,Y))},{L:[-.5,-.7,.55],e:1.1});
// baseboard at the wall foot
fillP(null,[0,FY-34,W,FY],(X,Y)=>mul(wood(X,Y,'#4a2a1a','h',4),(Y<FY-30?1.35:.9-.2*(Y-(FY-30))/30)*light(X,Y)));
// iron girder and a steam pipe across the top
fillP(null,[0,0,W,120],(X,Y)=>{const f=Y<16?.6:Y<26?1.25:Y>108?.5:.95-.25*(Y-26)/82;const rv=((X%220)+220)%220,riv=Math.hypot(rv-110,((Y-66)%30+30)%30-15)<5&&Y>36&&Y<100?1.35:1;return mul(mixc(iron(X,Y,f*riv),[96,70,50],.45),light(X,Y)*1.5)});
soft(t=>{t.fillStyle='rgba(20,10,20,.5)';t.fillRect(0,118,W,26)},{op:'multiply',blur:10});
for(const[yP,r]of[[206,13],[246,9]])fillP(null,[0,yP-r,W,yP+r],(X,Y)=>{const v=(Y-yP)/r,nn=Math.sqrt(Math.max(0,1-v*v)),sp=Math.pow(cl(nn*.6-v*.7),12);const b=(((X+40)%420)+420)%420<18?1.15:1;return mixc(mul([92,86,88],(.35+.75*nn)*b*light(X,Y)),[255,236,200],sp*.55)});
soft(t=>{t.fillStyle='rgba(30,14,20,.5)';t.fillRect(0,222,W,14);t.fillRect(0,258,W,10)},{op:'multiply',blur:8});
// ================= 2. TWO ARCHED WINDOWS with the city outside
const V=require('./rooms');
function archP(x0,x1,y0,y1){const r=(x1-x0)/2;return`M${x0} ${y1} V${y0+r} A${r} ${r} 0 0 1 ${x1} ${y0+r} V${y1}Z`}
function windowAt(x0,x1,y0,y1,seed,side){const r=(x1-x0)/2;
 // reveal: the brick jamb seen at an angle (the side facing the middle of the room), plaster soffit
 fillP(P2(archP(x0,x1,y0,y1)),[x0,y0,x1,y1+2],(X,Y)=>{const u=(X-x0)/(x1-x0);return mul([168,140,118],(side<0?.55+.5*u:1.05-.5*u)*light(X,Y)*.9)});
 const g0=side<0?x0+26:x0+10,g1=side<0?x1-10:x1-26,gy0=y0+16,gy1=y1-10,gr=(g1-g0)/2,w=g1-g0,h=gy1-gy0;
 // the view: paint it into its own canvas, then soften (it is far away and seen through old glass)
 const vc=createCanvas(Math.round(w*S),Math.round(h*S)),vx=vc.getContext('2d'),pc=L.ctx;L.ctx=vx;vx.scale(S,S);V.nyView(w,h,{seed});L.ctx=pc;
 x.save();x.scale(S,S);x.beginPath();x.moveTo(g0,gy1);x.lineTo(g0,gy0+gr);x.arc(g0+gr,gy0+gr,gr,Math.PI,0);x.lineTo(g1,gy1);x.closePath();x.clip();x.filter=`blur(${1.2*S}px)`;x.drawImage(vc,g0,gy0,w,h);x.filter='none';
 // haze and warm glare coming through
 const gg=x.createLinearGradient(g0,gy0,g1,gy1);gg.addColorStop(0,'rgba(255,246,226,.42)');gg.addColorStop(.5,'rgba(255,240,214,.14)');gg.addColorStop(1,'rgba(255,230,200,.3)');x.fillStyle=gg;x.fillRect(g0,gy0,w,h);
 // streaks on the glass
 x.globalCompositeOperation='screen';for(const q of[.12,.5,.72]){const gq=x.createLinearGradient(g0+w*q,0,g0+w*(q+.18),0);gq.addColorStop(0,'rgba(255,255,255,0)');gq.addColorStop(.5,'rgba(255,255,255,.16)');gq.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gq;x.beginPath();x.moveTo(g0+w*q,gy1);x.lineTo(g0+w*(q+.25),gy0);x.lineTo(g0+w*(q+.43),gy0);x.lineTo(g0+w*(q+.18),gy1);x.fill()}x.restore();
 // iron sash: mullions, transoms, arch ribs; painted as round bars with a highlight
 const bars=[];const nV=4,nH=6;for(let i=1;i<nV;i++)bars.push(['v',g0+w*i/nV]);for(let j=1;j<nH;j++){const yy=gy0+gr+(h-gr)*(j/nH);bars.push(['h',yy])}
 const sash=new Path2D();const bw=7;for(const[b,v]of bars){if(b=='v')sash.rect(v-bw/2,gy0+(v-g0-gr)**2<gr*gr?gy0+gr-Math.sqrt(gr*gr-(v-g0-gr)**2):gy0,bw,gy1);else sash.rect(g0,v-bw/2,w,bw)}
 sash.rect(g0,gy0+gr-bw/2,w,bw);sash.rect(g0-10,gy1-14,w+20,14);
 x.save();x.scale(S,S);x.beginPath();x.moveTo(g0,gy1);x.lineTo(g0,gy0+gr);x.arc(g0+gr,gy0+gr,gr,Math.PI,0);x.lineTo(g1,gy1);x.closePath();x.restore();
 fillP(sash,[g0-12,gy0,g1+12,gy1],(X,Y)=>{const dv=Math.min(...bars.filter(b=>b[0]=='v').map(b=>Math.abs(X-b[1]))),dh=Math.min(...bars.filter(b=>b[0]=='h').map(b=>Math.abs(Y-b[1])),Math.abs(Y-(gy0+gr))),d=Math.min(dv,dh)/(bw/2),f=.55+.6*Math.sqrt(Math.max(0,1-d*d));return mul([58,52,56],f)});
 // the arch ribs (radial) and the outer ring
 x.save();x.scale(S,S);x.lineCap='round';for(let k=1;k<4;k++){const a=Math.PI+k*Math.PI/4;x.strokeStyle='rgba(40,36,40,1)';x.lineWidth=7;x.beginPath();x.moveTo(g0+gr,gy0+gr);x.lineTo(g0+gr+Math.cos(a)*gr,gy0+gr+Math.sin(a)*gr);x.stroke();x.strokeStyle='rgba(170,160,160,.55)';x.lineWidth=2;x.stroke()}
 x.strokeStyle='#2e2a2e';x.lineWidth=14;x.beginPath();x.moveTo(g0,gy1);x.lineTo(g0,gy0+gr);x.arc(g0+gr,gy0+gr,gr,Math.PI,0);x.lineTo(g1,gy1);x.stroke();x.strokeStyle='rgba(190,176,170,.5)';x.lineWidth=3;x.stroke();x.restore();
 // stone arch and sill, brick voussoirs above
 fillP(P2(`${archP(x0-34,x1+34,y0-34,y1)} ${archP(x0,x1,y0,y1)}`),[x0-34,y0-34,x1+34,y1],(X,Y)=>{const a=Math.atan2(Y-(y0+r),X-(x0+r)),k=Math.floor((a+Math.PI)/(Math.PI/13)),rr=Math.hypot(X-(x0+r),Y-(y0+r)),ed=Math.min(rr-r,r+34-rr),f=(.8+.35*sm(0,4,ed))*(.9+.2*rng(k*7)());if(Y>y0+r)return mul([176,150,126],(.85+.15*fbm(X/9,Y/9,2,4))*light(X,Y));return mul(mixc([196,176,150],[176,150,124],fbm(X/10,Y/10,2,k)),f*light(X,Y))},{rule:'evenodd'});
 fillP(null,[x0-50,y1,x1+50,y1+34],(X,Y)=>{const f=Y<y1+6?1.35:Y>y1+28?.55:1-.3*(Y-y1)/34;return mul(mixc([206,190,166],[170,150,128],fbm(X/12,Y/4,2,8)),f*light(X,Y))});
 soft(t=>{t.fillStyle='rgba(40,20,30,.6)';t.fillRect(x0-40,y1+34,x1-x0+80,18)},{op:'multiply',blur:9});
}
windowAt(260,760,300,1020,7,-1);windowAt(1840,2340,300,1020,23,1);
// light shafts from the windows, falling down and to the right, and the window's bright print on the floor
const shaft=(x0,x1,y0,y1,fx0,fx1,fy0,fy1,a)=>soft(t=>{const g=t.createLinearGradient(0,y0,0,fy1);g.addColorStop(0,`rgba(255,232,180,${a})`);g.addColorStop(1,`rgba(255,220,160,${a*.35})`);t.fillStyle=g;t.beginPath();t.moveTo(x0,y0);t.lineTo(x1,y0);t.lineTo(fx1,fy0);t.lineTo(fx1+40,fy1);t.lineTo(fx0+40,fy1);t.lineTo(fx0,fy0);t.closePath();t.fill()},{op:'screen',blur:30});

// ================= 3. FLOOR: wide pine boards in perspective, worn in the walking lanes
const fb=hx('#8a5c38');
fillP(null,[0,FY,W,H],(X,Y)=>{const z=420/(Y-HZ),u=(X-VX)*z/420,v=z;const pw=.13,pi=Math.floor(u/pw),pr=rng(pi*7+3)(),pu=u/pw-pi,len=1.7+pr*1.5,ph=(v*3.2+pr*5)/len,vi=Math.floor(ph),end=ph-vi;
 const tone=.8+.34*rng(pi*31+vi*7)(),gr=fbm(pu*2+pi*11,v*55,3,4)*.55+.45*(Math.sin(v*150+fbm(pu*3,v*18,2,5)*9)*.5+.5);let col=mixc(mul(fb,.55),mixc(fb,[240,200,150],.3),cl(tone*.5+gr*.4));
 const seam=Math.min(pu,1-pu),sw=.016/Math.max(.25,z);let f=1;if(seam<sw)f*=.45+.55*seam/sw;if(Math.min(end,1-end)<.006)f*=.8;
 // nails at board ends, scuffs, dust in the corners
const wear=sm(.5,.8,fbm(X/260,Y/90,2,7))*.18;col=mixc(col,[200,170,130],wear);
 const dep=cl((Y-FY)/(H-FY));f*=(.7+.25*dep)*(1-.25*sm(FY+60,FY,Y));return mul(col,f*light(X,Y))});
// the window prints on the floor: grid of bright panes, soft edged
for(const[cx,k]of[[980,1],[2340,.8]])soft(t=>{t.fillStyle='rgba(255,226,170,1)';for(let i=0;i<4;i++)for(let j=0;j<3;j++){const y=1420+j*86,sx=1+j*.18,xx=cx-220+i*110*sx+j*70;t.beginPath();t.moveTo(xx,y);t.lineTo(xx+96*sx,y);t.lineTo(xx+96*sx+30,y+72);t.lineTo(xx+30,y+72);t.fill()}},{op:'soft-light',blur:6,alpha:.55*k});
for(const[cx,k]of[[980,1],[2340,.8]])soft(t=>{t.fillStyle='rgba(255,224,170,1)';for(let i=0;i<4;i++)for(let j=0;j<3;j++){const y=1420+j*86,sx=1+j*.18,xx=cx-220+i*110*sx+j*70;t.beginPath();t.moveTo(xx,y);t.lineTo(xx+96*sx,y);t.lineTo(xx+96*sx+30,y+72);t.lineTo(xx+30,y+72);t.fill()}},{op:'screen',blur:10,alpha:.22*k});
// contact shadow where floor meets wall
soft(t=>{const g=t.createLinearGradient(0,FY,0,FY+70);g.addColorStop(0,'rgba(40,20,26,.7)');g.addColorStop(1,'rgba(40,20,26,0)');t.fillStyle=g;t.fillRect(0,FY,W,70)},{op:'multiply'});
// ================= 4. CORK BOARD with pinned front pages on the middle pier
fillP(null,[990,800,1610,1040],(X,Y)=>{const e=Math.min(X-990,1610-X,Y-800,1040-Y);if(e<22){const f=e<4?.6:e>18?.7:1.2-.02*e;return mul(wood(X,Y,'#6a3a20',(Math.min(X-990,1610-X)<Math.min(Y-800,1040-Y))?'v':'h',6),f*light(X,Y))}
 const n=fbm(X/2,Y/2,2,3)*.5+fbm(X/9,Y/9,2,4)*.5;return mul(mixc([150,104,62],[196,150,98],n),.92*light(X,Y))});
soft(t=>{t.fillStyle='rgba(40,20,20,.55)';t.fillRect(996,1040,620,16)},{op:'multiply',blur:8});
// a printed page: masthead block, columns of grey type, a small engraving; slight curl shading
const page=(cx,cy,w,h,rot,sd)=>{const r=rng(sd);const cs=Math.cos(rot),sn=Math.sin(rot);const pth=new Path2D();const pts=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([a,b])=>[cx+a*cs-b*sn,cy+a*sn+b*cs]);pth.moveTo(...pts[0]);for(const p of pts.slice(1))pth.lineTo(...p);pth.closePath();
 soft(t=>{t.fillStyle='rgba(30,14,10,.55)';t.fill(new Path2D(`M${pts[0][0]+8} ${pts[0][1]+10} L${pts[1][0]+8} ${pts[1][1]+10} L${pts[2][0]+8} ${pts[2][1]+10} L${pts[3][0]+8} ${pts[3][1]+10}Z`))},{op:'multiply',blur:6});
 const cols=2+(sd%2),img=[r()<.5?0:1,r()];
 fillP(pth,[cx-w,cy-h,cx+w,cy+h],(X,Y)=>{const dx=X-cx,dy=Y-cy,u=(dx*cs+dy*sn)/w+.5,v=(-dx*sn+dy*cs)/h+.5;let col=[246,238,220];const ageN=fbm(X/30,Y/30,2,sd)*.12;col=mul(col,1-ageN);
  const mx=.07,top=.16;if(v>.05&&v<top-.02&&u>mx&&u<1-mx)col=mixc(col,[40,36,40],.85);else if(v>top&&v<.96&&u>mx&&u<1-mx){const cw=(1-2*mx)/cols,ci=Math.floor((u-mx)/cw),cu=(u-mx)/cw-ci;const ex0=img[0]==ci,inImg=ex0&&v>top+.04&&v<top+.34;
   if(inImg&&cu>.08&&cu<.92){const e=fbm(X/3,Y/3,2,sd+2);col=mixc(col,[60,54,54],cl(e*1.2-.2)*.9)}else if(cu>.06&&cu<.94){const ln=((v*h)/5.2)%1;if(ln<.5&&rng(Math.floor(v*h/5.2)*13+ci)()>.06)col=mixc(col,[90,86,90],.55)}}
  const curl=1-.18*sm(.82,1,v)+.08*sm(.2,0,u);return mul(col,curl*light(X,Y))})};
page(1110,920,160,210,-.05,3);page(1300,905,170,220,.02,8);page(1490,925,160,200,.06,5);page(1205,985,110,90,.1,11);page(1410,990,120,80,-.08,12);
// brass pins
for(const[a,b]of[[1110,822],[1300,802],[1490,833],[1205,945],[1410,955]])soft(t=>{const g=t.createRadialGradient(a-2,b-2,1,a,b,7);g.addColorStop(0,'#fff2b0');g.addColorStop(.5,'#c8902c');g.addColorStop(1,'#5a3a10');t.fillStyle=g;t.beginPath();t.arc(a,b,7,0,7);t.fill()});
// ================= 5. THE EDITORS' DESK against the wall, pigeonholes on top
const dx0=880,dx1=1720,dTop=1120;
soft(t=>{t.fillStyle='rgba(30,12,16,.7)';t.fillRect(dx0-10,FY-6,dx1-dx0+20,26)},{op:'multiply',blur:12});
// pigeonhole unit on the back of the desk
fillP(null,[920,975,1240,dTop],(X,Y)=>{const cw=52,ch=36,cu=((X-934)%cw+cw)%cw,cv=((Y-988)%ch+ch)%ch,inside=X>934&&X<1226&&Y>988&&Y<dTop-4&&cu>6&&cv>6;if(inside){let col=mul([40,22,16],.9);const r=rng(Math.floor((X-934)/cw)*7+Math.floor((Y-988)/ch)*13)();if(r<.7&&cv>ch*.4){col=mixc([238,228,206],[210,198,176],fbm(X/4,Y/4,2,3));col=mul(col,.6+.5*(cv/ch))}return mul(col,light(X,Y))}return mul(wood(X,Y,'#7a4628','v',8),(Y<983?1.3:1)*light(X,Y))});
// desk top and front with drawers
fillP(null,[dx0-14,dTop-14,dx1+14,dTop+8],(X,Y)=>mul(wood(X,Y,'#8a5230','h',9),(Y<dTop-10?1.45:Y>dTop+2?.6:1.1)*light(X,Y)));
fillP(null,[dx0,dTop+8,dx1,FY-4],(X,Y)=>{const dw=(dx1-dx0)/4,i=Math.floor((X-dx0)/dw),u=X-dx0-i*dw,v=Y-dTop-8,ph=FY-12-dTop;let f=.9;const e=Math.min(u,dw-u);if(e<10)f=e<2?.55:1.05;if(v<70&&v>8&&e>14){f=v<12||v>66?.7:1.02;const kb=Math.hypot(u-dw/2,v-38);if(kb<9)return mixc([230,190,90],[120,80,20],kb/9)}else if(v>80&&e>14){f=.88+.1*sm(80,90,v)}
 return mul(wood(X,Y,'#7a4426','h',10+i),f*light(X,Y)*.92)});
// lamp, paper stacks, inkwell, spike, books on the desk
const stack=(cx,by,w,n,sd,t=3.2)=>{const r=rng(sd);for(let k=0;k<n;k++){const y=by-k*t,dx=(r()-.5)*8;fillP(null,[cx-w/2+dx,y-t,cx+w/2+dx,y],(X,Y)=>mul([240,232,214],(Y<y-t*.6?1.08:.78)*light(X,Y)))}
 const ty=by-n*t;fillP(P2(`M${cx-w/2} ${ty} L${cx-w/2+16} ${ty-14} L${cx+w/2+16} ${ty-14} L${cx+w/2} ${ty}Z`),[cx-w/2,ty-16,cx+w/2+18,ty],(X,Y)=>{let col=[248,242,228];if(((X-cx)%9+9)%9<5&&Y<ty-3&&Y>ty-12)col=[190,184,176];return mul(col,light(X,Y)*1.05)})};
stack(1330,dTop-2,140,14,3);stack(1520,dTop-2,120,8,5);stack(1620,dTop-2,110,22,9,3);
// banker's lamp: brass stem, green glass hood with the warm glow under it
const lamp=(cx,by)=>{soft(t=>{const g=t.createRadialGradient(cx,by-10,10,cx,by-10,220);g.addColorStop(0,'rgba(255,220,140,.7)');g.addColorStop(1,'rgba(255,200,120,0)');t.fillStyle=g;t.fillRect(cx-240,by-240,480,300)},{op:'screen',blur:6});
 fillP(P2(`M${cx-38} ${by} Q${cx} ${by-16} ${cx+38} ${by} Z`),[cx-40,by-18,cx+40,by],(X,Y)=>mixc([250,220,130],[120,80,24],cl((X-cx+30)/70)));
 fillP(null,[cx-4,by-96,cx+4,by-8],(X,Y)=>mixc([255,236,160],[110,70,20],cl((X-cx+4)/8)));
 fillP(P2(`M${cx-70} ${by-86} Q${cx} ${by-136} ${cx+70} ${by-86} L${cx+62} ${by-80} H${cx-62}Z`),[cx-72,by-136,cx+72,by-78],(X,Y)=>{const u=(X-cx)/70,v=(Y-(by-130))/50;return mixc(mixc([60,170,110],[12,70,40],cl(v*.8+.3*u)),[220,255,230],Math.pow(cl(1-Math.hypot(u+.35,v-.35)*2.2),3)*.8)});
 soft(t=>{const g=t.createLinearGradient(0,by-80,0,by-74);g.addColorStop(0,'rgba(255,240,180,1)');g.addColorStop(1,'rgba(255,220,140,0)');t.fillStyle=g;t.fillRect(cx-62,by-80,124,8)},{op:'screen',blur:2})};
lamp(1400,dTop-2);lamp(1090,dTop-2);
// inkwell and pen, a spike with papers
fillP(P2(`M1460 ${dTop-2} h40 v-26 q-20 -10 -40 0Z`),[1458,dTop-40,1502,dTop],(X,Y)=>mixc([90,110,130],[20,24,36],cl((X-1460)/40)));
soft(t=>{t.strokeStyle='#e8e0d0';t.lineWidth=3;t.beginPath();t.moveTo(1484,dTop-30);t.lineTo(1520,dTop-96);t.stroke()});
fillP(null,[1266,dTop-90,1270,dTop-2],(X,Y)=>mul([120,120,130],1.2));for(let k=0;k<6;k++)page(1268,dTop-30-k*9,60,34,(k%3-1)*.25,40+k);
// books lying on the desk
for(const[bx,bw,bh,cc]of[[950,140,18,'#6a2a2c'],[960,130,16,'#2a4a6a'],[948,138,14,'#4a5a2a']]){}
{let y=dTop-2;for(const[bw,bh,cc]of[[150,20,'#6a2a2c'],[136,17,'#2a4a6a'],[142,15,'#5a6a2a']]){const bx=1260-bw;fillP(null,[bx-100,y-bh,bx-100+bw,y],(X,Y)=>{const v=(Y-(y-bh))/bh;const sp=X-(bx-100)<10;let col=hx(cc);if(!sp&&v>.2&&v<.85&&X>bx-100+10)col=mixc([236,226,206],[200,190,170],((X*3)|0)%2?.3:0);return mul(col,(v<.15?1.3:v>.85?.6:1)*light(X,Y))});y-=bh}}
// a bentwood chair pushed in at the desk
const chair=(cx,fy,k=1)=>{soft(t=>{t.fillStyle='rgba(30,12,16,.6)';t.beginPath();t.ellipse(cx,fy,70*k,12*k,0,0,7);t.fill()},{op:'multiply',blur:8});
 const bent=(d,wd)=>{const p=new Path2D(d);fillP(null,[cx-130*k,fy-420*k,cx+130*k,fy+4],(X,Y)=>null);const t=createCanvas(PW,PH)};
 soft(t=>{t.lineCap='round';const st=(d,w)=>{t.strokeStyle='#3a1c10';t.lineWidth=w*k;t.stroke(new Path2D(d));t.strokeStyle='rgba(200,130,80,.9)';t.lineWidth=w*k*.45;t.stroke(new Path2D(d))};t.save();t.translate(cx,fy);t.scale(k,k);
  st('M-50 0 L-40 -190',9);st('M50 0 L40 -190',9);st('M-30 6 L-24 -190',8);st('M30 6 L24 -190',8);st('M-44 -80 Q0 -60 44 -80',5);
  st('M-44 -196 C-70 -300 -60 -390 0 -396 C60 -390 70 -300 44 -196',10);st('M-30 -200 C-44 -290 -36 -350 0 -356 C36 -350 44 -290 30 -200',6);t.restore()});
 fillP(P2(`M${cx-66*k} ${fy-196*k} Q${cx} ${fy-226*k} ${cx+66*k} ${fy-196*k} Q${cx} ${fy-170*k} ${cx-66*k} ${fy-196*k}Z`),[cx-70*k,fy-230*k,cx+70*k,fy-168*k],(X,Y)=>mixc(mul(wood(X,Y,'#8a4a2a','h',13),1.2),[120,30,30],0))};

// ================= 6. TYPE CABINET on the left under the window, cases tilted up on top
const tx0=200,tx1=820,tTop=1060;
soft(t=>{t.fillStyle='rgba(30,12,16,.7)';t.fillRect(tx0-10,FY-6,tx1-tx0+20,26)},{op:'multiply',blur:12});
fillP(null,[tx0,tTop,tx1,FY-4],(X,Y)=>{const n=8,dh=(FY-4-tTop)/n,j=Math.floor((Y-tTop)/dh),v=Y-tTop-j*dh,dwn=2,dw=(tx1-tx0)/dwn,i=Math.floor((X-tx0)/dw),u=X-tx0-i*dw;let f=.95;if(v<3||v>dh-2)f=.55;else if(Math.min(u,dw-u)<6)f=.7;else{f=.9+.15*(1-v/dh);const pl=Math.hypot((u-dw/2)/2.4,v-dh*.5);if(pl<7)return mixc([236,200,110],[110,70,20],pl/7)}
 return mul(wood(X,Y,'#8a5230','h',20+i),f*light(X,Y))});
// the upper cases: shallow trays leaning back, with a grid of little compartments full of grey type
fillP(P2(`M${tx0-10} ${tTop} L${tx0+30} ${tTop-120} H${tx1-30} L${tx1+10} ${tTop}Z`),[tx0-10,tTop-122,tx1+10,tTop],(X,Y)=>{const v=(tTop-Y)/120,w0=tx0-10+40*v,w1=tx1+10-40*v,u=(X-w0)/(w1-w0);if(u<.02||u>.98||v>.93||v<.05)return mul(wood(X,Y,'#9a6238','h',22),(v>.93?1.3:.9)*light(X,Y));
 const cu=(u*16)%1,cv=(v*6)%1;if(cu<.08||cv<.1)return mul(wood(X,Y,'#a8703e','h',23),1.05*light(X,Y));const tp=fbm(X/1.5,Y/1.5,2,Math.floor(u*16)+Math.floor(v*6)*16);return mul(mixc([70,70,78],[170,170,180],cl(tp*1.3-.2)),(.75+.3*v)*light(X,Y))});
fillP(null,[tx0-14,tTop-6,tx1+14,tTop+6],(X,Y)=>mul(wood(X,Y,'#6a3a20','h',24),(Y<tTop-2?1.3:.7)*light(X,Y)));
// ================= 7. COLUMBIAN HAND PRESS standing on the floor at the right, backlit by the window
const pf=1400;
soft(t=>{t.fillStyle='rgba(20,8,14,.8)';t.beginPath();t.ellipse(2170,pf+4,340,36,0,0,7);t.fill()},{op:'multiply',blur:16});
const gold=(X,Y,s=.5)=>{const n=fbm(X/4,Y/4,2,31);return mixc([255,230,150],[120,70,16],cl(s+n*.5-.25))};
// painted iron: deep green-black, lit from the window behind (rim on the left edge) and the room in front
const piron=(X,Y,f)=>{const n=fbm(X/6,Y/6,3,41)*.12+fbm(X/50,Y/50,2,42)*.1;return mul([30,38,36],f*(.9+n))};
// the ribs: a long rail on two turned wooden legs, the bed riding on it
for(const lx of[1930,2420]){fillP(P2(`M${lx-16} 1200 C${lx-24} 1240 ${lx-8} 1260 ${lx-14} 1290 C${lx-26} 1330 ${lx-22} 1370 ${lx-20} ${pf} H${lx+20} C${lx+22} 1370 ${lx+26} 1330 ${lx+14} 1290 C${lx+8} 1260 ${lx+24} 1240 ${lx+16} 1200Z`),[lx-30,1196,lx+30,pf],(X,Y)=>{const u=(X-lx)/22;return mul(wood(X,Y,'#6a3a22','v',51),(.45+.8*Math.sqrt(Math.max(0,1-u*u))+(u<0?.1:0))*light(X,Y))})}
fillP(null,[1880,1170,2470,1204],(X,Y)=>{const v=(Y-1170)/34;return mul(wood(X,Y,'#5a3220','h',52),(v<.12?1.5:v>.85?.55:1-.3*v)*light(X,Y))});
fillP(null,[1990,1140,2350,1172],(X,Y)=>{const v=(Y-1140)/32;let col=piron(X,Y,v<.15?1.9:v>.8?.6:1.1);if(Math.abs(v-.5)<.06)col=mixc(col,gold(X,Y),.7);return mul(col,light(X,Y))});
// the tympan and frisket, hinged open at the left end: a thin iron frame holding a sheet of paper
fillP(P2('M1990 1146 L1856 900 L1896 884 L2030 1140Z'),[1852,880,2034,1150],(X,Y)=>{const t=(1146-Y)/262,ax=lerp(1990,1856,t),bx=lerp(2030,1896,t),u=(X-ax)/(bx-ax);if(u<.12||u>.88)return mul(piron(X,Y,1.2),light(X,Y)*1.1);return mul(mixc([246,238,220],[226,214,192],fbm(X/20,Y/20,2,3)),(1.05-.15*t)*light(X,Y))});
// the rounce: a spoked wheel with a handle that runs the bed in and out
{const cx=2430,cy=1240,R=46;soft(t=>{t.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;t.strokeStyle='#1c2220';t.lineWidth=7;t.beginPath();t.moveTo(cx,cy);t.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);t.stroke()}t.strokeStyle='#1c2220';t.lineWidth=10;t.beginPath();t.arc(cx,cy,R,0,7);t.stroke();t.strokeStyle='rgba(220,200,160,.55)';t.lineWidth=2.5;t.beginPath();t.arc(cx,cy,R+2,3.6,5.6);t.stroke();t.fillStyle='#c8902c';t.beginPath();t.arc(cx,cy,9,0,7);t.fill();t.strokeStyle='#4a2a18';t.lineWidth=12;t.beginPath();t.moveTo(cx+Math.cos(.3)*R,cy+Math.sin(.3)*R);t.lineTo(cx+Math.cos(.3)*R+30,cy+Math.sin(.3)*R+10);t.stroke()})}
// two massive uprights: S-curved cheeks, claw feet, a gold lined panel down each face
const upr=(ux,dir)=>{const o=dir;const d=`M${ux-58} ${pf} Q${ux-80} ${pf-20} ${ux-52} ${pf-46} C${ux-30} ${pf-70} ${ux-44} ${pf-150} ${ux-40} ${pf-220} C${ux-36} 1080 ${ux-58} 1000 ${ux-46} 930 L${ux+46} 930 C${ux+58} 1000 ${ux+36} 1080 ${ux+40} ${pf-220} C${ux+44} ${pf-150} ${ux+30} ${pf-70} ${ux+52} ${pf-46} Q${ux+80} ${pf-20} ${ux+58} ${pf}Z`;
 fillP(P2(d),[ux-84,920,ux+84,pf],(X,Y)=>{const u=(X-ux)/48;const round=Math.sqrt(Math.max(0,1-u*u));let f=.35+.7*round*(1-.35*cl(u));const rim=Math.pow(cl(-u-.7)/.3,2);let col=piron(X,Y,f);col=mixc(col,[255,226,170],rim*.55);
  // gold inset panel and a raised boss
  const pe=Math.abs(Math.abs(X-ux)-22);if(pe<2&&Y>980&&Y<pf-260)col=mixc(col,gold(X,Y,.4),.9);if(Math.abs(Y-980)<2&&Math.abs(X-ux)<22||Math.abs(Y-(pf-260))<2&&Math.abs(X-ux)<22)col=mixc(col,gold(X,Y,.4),.9);
  const bd=Math.hypot(X-ux,Y-(pf-180));if(bd<16)col=mixc(gold(X,Y,.2+.5*(X-ux+Y-(pf-180))/32),col,sm(12,16,bd));if(Y>pf-50){col=mul(col,.9)}return mul(col,light(X,Y))})};
upr(1990,-1);upr(2350,1);
// the arched head joining them, with a gold scroll line
fillP(P2('M1930 946 Q2170 860 2410 946 L2410 1016 Q2170 964 1930 1016Z'),[1928,858,2412,1018],(X,Y)=>{const a=(X-2170)/240,top=946-86*(1-a*a),bot=1016-52*(1-a*a),v=(Y-top)/(bot-top);let col=piron(X,Y,v<.12?1.9:.55+.8*(1-v));if(Math.abs(v-.32)<.04||Math.abs(v-.78)<.03)col=mixc(col,gold(X,Y),.85);return mul(col,light(X,Y))});
// the screw column and the platen
fillP(null,[2150,1000,2190,1090],(X,Y)=>{const u=(X-2170)/20;return mul(piron(X,Y,.4+.9*Math.sqrt(Math.max(0,1-u*u))*(1-.3*u)),light(X,Y))});
fillP(null,[2040,1086,2300,1134],(X,Y)=>{const v=(Y-1086)/48;let col=piron(X,Y,v<.1?1.9:v>.85?.5:1.05-.3*v);if(Math.abs(v-.5)<.05)col=mixc(col,gold(X,Y),.8);return mul(col,light(X,Y))});
// the curved bar (handle) reaching out to the right, polished steel with a wooden grip
soft(t=>{t.lineCap='round';t.strokeStyle='#1e2422';t.lineWidth=20;t.beginPath();t.moveTo(2390,1050);t.bezierCurveTo(2450,1020,2500,1030,2530,1090);t.stroke();t.strokeStyle='rgba(235,235,240,.85)';t.lineWidth=5;t.beginPath();t.moveTo(2392,1043);t.bezierCurveTo(2450,1012,2496,1022,2524,1078);t.stroke()});
fillP(P2('M2516 1086 L2546 1080 L2562 1150 L2534 1158Z'),[2512,1076,2566,1160],(X,Y)=>mul(wood(X,Y,'#5a2a14','v',53),(.7+.6*cl(1-(X-2516)/40))*light(X,Y)));
// the great lever over the head with round counterweights, and the gilded eagle with spread wings on top
fillP(P2('M1940 904 C2060 866 2280 866 2400 894 L2400 910 C2280 884 2060 884 1940 920Z'),[1938,864,2402,922],(X,Y)=>mul(piron(X,Y,1.2),light(X,Y)));
for(const[bx,by,br]of[[1948,912,26],[2392,902,22]])fillP(P2(`M${bx-br} ${by} a${br} ${br} 0 1 0 ${2*br} 0 a${br} ${br} 0 1 0 ${-2*br} 0`),[bx-br,by-br,bx+br,by+br],(X,Y)=>{const d=Math.hypot(X-bx+br*.35,Y-by+br*.35)/br;return mixc(gold(X,Y,.6),[255,246,200],Math.pow(cl(1-d*1.4),3))});
{const ex=2170,ey=872;// eagle: body, head in profile, two big wings raised, tail fan; feathers as rows of scallops
 const body=P2(`M${ex-26} ${ey} C${ex-34} ${ey-40} ${ex-22} ${ey-84} ${ex} ${ey-96} C${ex+22} ${ey-84} ${ex+34} ${ey-40} ${ex+26} ${ey}Z`);
 const wing=s=>P2(`M${ex+s*12} ${ey-76} C${ex+s*60} ${ey-120} ${ex+s*110} ${ey-150} ${ex+s*170} ${ey-176} C${ex+s*160} ${ey-150} ${ex+s*172} ${ey-138} ${ex+s*150} ${ey-120} C${ex+s*162} ${ey-108} ${ex+s*150} ${ey-96} ${ex+s*130} ${ey-86} C${ex+s*138} ${ey-74} ${ex+s*120} ${ey-64} ${ex+s*100} ${ey-60} C${ex+s*70} ${ey-52} ${ex+s*36} ${ey-50} ${ex+s*16} ${ey-44}Z`);
 const feath=(X,Y,s)=>{const dx=(X-ex)*s,dy=ey-Y,a=Math.atan2(dy-40,dx),r=Math.hypot(dx,dy-40),row=(r/16)%1,col=Math.floor(r/16),sc=((a*14+col*.5)%1+1)%1;const edge=Math.min(row,Math.abs(sc-.5)*2);return .86+.2*sm(0,.35,edge)+(1-row)*.06};
 for(const s of[-1,1])fillP(wing(s),[ex-180,ey-180,ex+180,ey-40],(X,Y)=>{const f=feath(X,Y,s),hl=Math.pow(cl(1-Math.hypot((X-(ex-s*0-60*s))/140,(Y-(ey-140))/60)),1.2);return mixc(mul(gold(X,Y,.55),f),[255,248,206],hl*.45*(s<0?1.2:.6))});
 fillP(body,[ex-36,ey-98,ex+36,ey],(X,Y)=>{const u=(X-ex)/30,f=.55+.6*Math.sqrt(Math.max(0,1-u*u))*(1-.3*u);return mul(gold(X,Y,.5),f*(.85+.25*(((ey-Y)/9)%1)))});
 fillP(P2(`M${ex-14} ${ey-92} C${ex-16} ${ey-116} ${ex+6} ${ey-126} ${ex+20} ${ey-116} L${ex+38} ${ey-108} L${ex+22} ${ey-102} C${ex+16} ${ey-92} ${ex} ${ey-86} ${ex-14} ${ey-92}Z`),[ex-18,ey-128,ex+40,ey-84],(X,Y)=>{let col=mixc(gold(X,Y,.3),[255,246,200],cl(1-Math.hypot(X-ex,Y-(ey-114))/18)*.6);if(Math.hypot(X-(ex+10),Y-(ey-112))<2.6)col=[40,20,10];return col});
 fillP(P2(`M${ex-20} ${ey} L${ex-44} ${ey+26} L${ex+44} ${ey+26} L${ex+20} ${ey}Z`),[ex-46,ey,ex+46,ey+28],(X,Y)=>mul(gold(X,Y,.5),.8+.3*Math.abs(Math.sin((X-ex)/6))))}
// the window light wraps round its edges (it stands against the glass)
soft(t=>{t.strokeStyle='rgba(255,226,170,.7)';t.lineWidth=4;t.beginPath();t.moveTo(1946,pf-50);t.bezierCurveTo(1962,1200,1940,1000,1946,930);t.stroke();t.beginPath();t.moveTo(1934,1010);t.quadraticCurveTo(2170,950,2406,1010);t.stroke()},{op:'screen',blur:3});
page(2200,1130,160,36,0,77);
// ================= 8. GAS SCONCES on the middle pier, glass globes glowing
for(const gx of[960,1640]){const gy=640;fillP(P2(`M${gx-6} ${gy+90} C${gx-40} ${gy+80} ${gx-50} ${gy+40} ${gx-6} ${gy+30} L${gx+6} ${gy+30} C${gx+50} ${gy+40} ${gx+40} ${gy+80} ${gx+6} ${gy+90}Z`),[gx-52,gy+28,gx+52,gy+92],(X,Y)=>gold(X,Y,.55+.3*(X-gx)/50));
 fillP(P2(`M${gx-20} ${gy+150} C${gx-24} ${gy+120} ${gx-10} ${gy+100} ${gx} ${gy+96} C${gx+10} ${gy+100} ${gx+24} ${gy+120} ${gx+20} ${gy+150}Z`),[gx-26,gy+94,gx+26,gy+152],(X,Y)=>gold(X,Y,.5+.4*(X-gx)/24));
 soft(t=>{const g=t.createRadialGradient(gx,gy-10,4,gx,gy-10,200);g.addColorStop(0,'rgba(255,236,180,.9)');g.addColorStop(.3,'rgba(255,200,120,.35)');g.addColorStop(1,'rgba(255,190,110,0)');t.fillStyle=g;t.fillRect(gx-220,gy-220,440,440)},{op:'screen'});
 fillP(P2(`M${gx-44} ${gy} C${gx-50} ${gy-60} ${gx-30} ${gy-84} ${gx} ${gy-86} C${gx+30} ${gy-84} ${gx+50} ${gy-60} ${gx+44} ${gy} C${gx+40} ${gy+24} ${gx+20} ${gy+32} ${gx} ${gy+32} C${gx-20} ${gy+32} ${gx-40} ${gy+24} ${gx-44} ${gy}Z`),[gx-52,gy-88,gx+52,gy+34],(X,Y)=>{const d=Math.hypot((X-gx)/46,(Y-(gy-20))/58);return mixc([255,250,226],[250,214,150],cl(d*.9))})}
// ================= 9. HANGING LAMPS with green enamel shades
for(const[lx,ly]of[[620,520],[1980,520]]){soft(t=>{t.strokeStyle='rgba(30,24,24,1)';t.lineWidth=3;t.beginPath();t.moveTo(lx,130);t.lineTo(lx,ly-40);t.stroke()});
 fillP(P2(`M${lx-90} ${ly} Q${lx} ${ly-70} ${lx+90} ${ly} Q${lx} ${ly-14} ${lx-90} ${ly}Z`),[lx-92,ly-72,lx+92,ly+2],(X,Y)=>{const u=(X-lx)/90;return mixc(mixc([70,140,90],[20,60,40],cl(.5+u*.6)),[230,255,235],Math.pow(cl(1-Math.abs(u+.3)*2.6),4)*.6)});
 fillP(null,[lx-12,ly-76,lx+12,ly-44],(X,Y)=>mul([40,60,48],1));
 soft(t=>{const g=t.createRadialGradient(lx,ly+4,4,lx,ly+4,140);g.addColorStop(0,'rgba(255,236,180,1)');g.addColorStop(.25,'rgba(255,210,140,.5)');g.addColorStop(1,'rgba(255,200,120,0)');t.fillStyle=g;t.fillRect(lx-160,ly-40,320,240)},{op:'screen'})}
// ================= 10. ON THE FLOOR: a wicker basket full of crumpled paper, tied bundles waiting by the press
const basket=(cx,fy,k=1)=>{soft(t=>{t.fillStyle='rgba(30,12,16,.7)';t.beginPath();t.ellipse(cx,fy,80*k,14*k,0,0,7);t.fill()},{op:'multiply',blur:8});
 const top=fy-130*k;fillP(P2(`M${cx-70*k} ${fy} L${cx-86*k} ${top} H${cx+86*k} L${cx+70*k} ${fy}Z`),[cx-90*k,top,cx+90*k,fy],(X,Y)=>{const v=(fy-Y)/(130*k),hw=(70+16*v)*k,u=(X-cx)/hw;const wv=Math.sin((Y/k)*.5+Math.floor((X-cx)/(9*k))*1.6)*.5+.5,rows=((Y/k)%9)/9;const f=(.6+.55*Math.sqrt(Math.max(0,1-u*u)))*(.8+.3*wv)*(rows<.15?.75:1);return mul([196,150,88],f*light(X,Y))});
 for(const[a,b,r0]of[[-40,-140,26],[10,-150,30],[46,-136,24],[-10,-124,22]]){const X=cx+a*k,Y=fy+b*k,R=r0*k;fillP(P2(`M${X-R} ${Y} a${R} ${R} 0 1 0 ${2*R} 0 a${R} ${R} 0 1 0 ${-2*R} 0`),[X-R,Y-R,X+R,Y+R],(XX,YY)=>{const cr=HF.ridge((XX-X)/(R*.5),(YY-Y)/(R*.5),3,b),sh=.72+.4*cl(1-Math.hypot((XX-X)/R+.4,(YY-Y)/R+.5)*.9);return mul([248,242,228],sh*(.8+.3*cr)*light(XX,YY))})}};
basket(780,1440,.9);
// crumpled balls on the floor near the desk
for(const[X,Y,R]of[]){soft(t=>{t.fillStyle='rgba(30,12,16,.6)';t.beginPath();t.ellipse(X+6,Y+R*.7,R*1.2,R*.35,0,0,7);t.fill()},{op:'multiply',blur:5});fillP(P2(`M${X-R} ${Y} a${R} ${R} 0 1 0 ${2*R} 0 a${R} ${R} 0 1 0 ${-2*R} 0`),[X-R,Y-R,X+R,Y+R],(XX,YY)=>{const cr=fbm((XX-X)/(R*.35),(YY-Y)/(R*.35),3,X);const sh=.5+.65*cl(1-Math.hypot((XX-X)/R+.4,(YY-Y)/R+.5)*.8);return mul([244,236,220],sh*(.7+.55*cr)*light(XX,YY))})}
// tied bundles of today's paper: folded papers stacked (each fold a soft round edge), a printed front page on top, twine crossing
const bundle=(cx,fy,w,n,sd)=>{const r=rng(sd),d=w*.5,dy=d*.32,dx=d*.55;soft(t=>{t.fillStyle='rgba(30,12,16,.75)';t.beginPath();t.ellipse(cx+dx*.5,fy-dy*.3,w*.75,18,0,0,7);t.fill()},{op:'multiply',blur:10});
 let y=fy;const tw=[.3,.7];
 for(let k=0;k<n;k++){const bh=40+r()*8,ox=(r()-.5)*16,x0=cx-w/2+ox,x1=cx+w/2+ox,np=Math.round(bh/4.2),jag=[...Array(np)].map(()=>(r()-.5)*5);
  // front: the folded edges of each paper, rounded, a little ragged
  fillP(null,[x0-4,y-bh,x1+4,y],(X,Y)=>{const v=(y-Y)/bh,pi=Math.min(np-1,Math.floor(v*np)),pv=v*np-pi,jx=jag[pi];if(X<x0+jx||X>x1+jx)return null;const round=Math.sin(pv*Math.PI);let col=mixc([196,186,166],[250,244,228],round*.9);col=mul(col,.9+.1*fbm(X/30,Y/3,2,sd+k));
   for(const q of tw)if(Math.abs(X-(x0+w*q))<3.2){const tv=(Y*1.2+X*.3)%6/6;col=mixc([170,120,60],[96,60,26],tv)}return mul(col,(.8+.25*(1-v*.3))*light(X,Y))});
  // side: the open edges, greyer, in shadow
  fillP(P2(`M${x1} ${y} L${x1} ${y-bh} L${x1+dx} ${y-bh-dy} L${x1+dx} ${y-dy}Z`),[x1,y-bh-dy,x1+dx,y],(X,Y)=>{const s2=(X-x1)/dx,v=(y-s2*dy-Y)/bh,pi=Math.floor(v*np*2);let col=mixc([176,168,150],[214,206,188],(pi%2)*.6+fbm(X/8,Y/2,2,sd)*.4);if(Math.abs(s2-.5)<.04){const tv=(Y*1.2)%6/6;col=mixc([160,112,56],[90,56,24],tv)}return mul(col,.6*light(X,Y))});
  y-=bh}
 // top: a front page with masthead, columns and a picture, the twine crossing over it in a cross
 const x0=cx-w/2,x1=cx+w/2,tp=P2(`M${x0} ${y} L${x1} ${y} L${x1+dx} ${y-dy} L${x0+dx} ${y-dy}Z`),pim=r()<.5;
 fillP(tp,[x0,y-dy,x1+dx,y],(X,Y)=>{const v=(y-Y)/dy,u=(X-x0-v*dx)/w;let col=[248,243,230];const mv=1-v;if(mv>.08&&mv<.24&&u>.06&&u<.94)col=[52,48,52];else if(mv>.3&&mv<.94&&u>.06&&u<.94){const cu=(u-.06)/.88*4,ci=Math.floor(cu),f=cu-ci;if((pim?ci==1:ci==2)&&mv<.66)col=mixc(col,[70,66,66],cl(fbm(X/2,Y/2,2,sd+9)*1.4-.3)*.9);else if(f>.06&&f<.94&&((mv*dy)/3.2)%1<.5)col=mixc(col,[110,106,110],.55)}
  for(const q of tw)if(Math.abs(u-q)<.016)col=mixc([176,126,64],[100,62,28],((X+Y)%5)/5);if(Math.abs(v-.5)<.05)col=mixc([176,126,64],[100,62,28],((X+Y)%5)/5);
  return mul(col,1.06*light(X,Y))});
 // the knot
 soft(t=>{t.fillStyle='#8a5a2a';t.beginPath();t.ellipse(x0+w*.7+dx*.5,y-dy*.5,7,5,0,0,7);t.fill();t.strokeStyle='#8a5a2a';t.lineWidth=3;t.beginPath();t.moveTo(x0+w*.7+dx*.5,y-dy*.5);t.quadraticCurveTo(x0+w*.78+dx*.5,y-dy*.2,x0+w*.74+dx*.5,y+10);t.stroke()})};
bundle(1790,1470,170,4,5);bundle(2560,1500,180,5,8);bundle(2420,1560,170,3,11);
// ================= 11. FINAL LIGHT: warm bloom round the windows, darker top corners, a touch of haze in the air
soft(t=>{for(const[a,b]of WIN){const g=t.createRadialGradient(a,b,60,a,b,620);g.addColorStop(0,'rgba(255,232,190,.55)');g.addColorStop(1,'rgba(255,220,170,0)');t.fillStyle=g;t.fillRect(a-700,b-700,1400,1400)}},{op:'screen'});
soft(t=>{const g=t.createRadialGradient(1300,1000,500,1300,1000,1500);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(150,110,120,1)');t.fillStyle=g;t.fillRect(0,0,W,H)},{op:'multiply'});
soft(t=>{const g=t.createLinearGradient(0,300,0,1400);g.addColorStop(0,'rgba(255,230,200,.12)');g.addColorStop(1,'rgba(255,230,200,0)');t.fillStyle=g;t.fillRect(0,0,W,H)},{op:'screen'});
// sprites for the film: bundles in front of the reporters
function sprite(w,h,fn,file){const sv=[c,x,PW,PH];c=createCanvas(Math.round(w*S),Math.round(h*S));x=c.getContext('2d');PW=c.width;PH=c.height;fn();require('fs').writeFileSync(file,c.toBuffer('image/png'));[c,x,PW,PH]=sv}
// tomorrow's front page held up by the reporters: masthead, columns and a big engraving of the crowned prince
const front=()=>{const w=300,h=400,x0=10,y0=10;fillP(null,[x0,y0,x0+w,y0+h],(X,Y)=>{const u=(X-x0)/w,v=(Y-y0)/h;let col=mul([248,242,228],1-.1*fbm(X/40,Y/40,2,3));
 if(v>.04&&v<.13&&u>.06&&u<.94)col=[44,40,44];else if(v>.145&&v<.152&&u>.06&&u<.94)col=[60,56,60];
 else if(v>.17&&v<.95&&u>.06&&u<.94){const ex=.5,ey=.42,ew=.3,eh=.2,dx=(u-ex)/ew,dy=(v-ey)/eh,inE=dx*dx+dy*dy<1;
  if(inE){// engraving: head and shoulders of the crowned prince, in cross hatching
   const hx0=(u-.5)/.075,hy0=(v-.44)/.07,head=hx0*hx0+hy0*hy0<1;const sh=((u-.5)/.2)**2+((v-.64)/.12)**2<1&&v>.53;const nk=Math.abs(u-.5)<.03&&v>.5&&v<.55;
   const crown=v>.33&&v<.375&&Math.abs(u-.5)<.07&&(v>.355||((Math.abs((u-.5)/.07*2.5)%1)<.45));const band=v>.36&&v<.375&&Math.abs(u-.5)<.072;
   const sash=sh&&Math.abs((u-.5)+(v-.6)*.9)<.025;const must=Math.abs(v-.475)<.007&&Math.abs(u-.5)<.03&&Math.abs(u-.5)>.004;const eye=(Math.hypot(u-.475,v-.43)<.008||Math.hypot(u-.525,v-.43)<.008);
   let tone=.08+.08*cl(dy+1)/2;if(sh)tone=.8;if(sash)tone=.3;if(nk||head)tone=.18+.3*cl((u-.47)/.09);if(crown||band)tone=.55;if(must||eye)tone=1;
   const hatch=((X+Y)%4)/4<tone?1:0,hatch2=((X-Y+400)%5)/5<tone-.45?1:0;col=mixc(col,[44,40,44],Math.max(hatch,hatch2)*.9);if(Math.abs(Math.sqrt(dx*dx+dy*dy)-1)<.03)col=[60,56,60]}
  else{const cu=(u-.06)/.88*3,ci=Math.floor(cu),f=cu-ci,lv=((v*h)/4.6)%1;if(f>.05&&f<.95&&lv<.5&&!(v<.66&&dx*dx+dy*dy<1.35))col=mixc(col,[100,96,100],.6);if(v>.68&&v<.71&&u<.6)col=[60,56,60]}}
 const curl=1-.12*sm(.85,1,u)-.08*sm(.15,0,u);return mul(col,curl)})};
if(process.env.SPR){const A=process.env.SPR;sprite(320,420,front,A+'/paperFront.png');sprite(320,300,()=>bundle(120,270,180,4,21),A+'/bundleA.png');sprite(320,340,()=>bundle(120,310,190,5,22),A+'/bundleB.png');sprite(320,240,()=>bundle(120,210,170,3,23),A+'/bundleC.png')}
const out=process.argv[2]||'/home/claude/hh/news_new.jpg';require('fs').writeFileSync(out,c.toBuffer('image/jpeg',92));console.log('news',c.width,c.height);
