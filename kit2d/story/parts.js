const K=require('../core/lib');const {L,cl,lerp,sm,rng,P,shape,line,blob,strand,limbPts,ribbon,ik,inner,Path2D,scale}=K;
const C=()=>L.ctx;
const grad=(x0,y0,x1,y1,...s)=>{const g=C().createLinearGradient(x0,y0,x1,y1);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g};
// ---------- eye ----------
// o: x,y,w,h,open(0..1.2),look[x,y],iris[3],lid,lash,tilt,flip,smile(lower lid push)
function eye(o){const c=C(),{w,h}=o;c.save();c.translate(o.x,o.y);c.scale(o.flip?-1:1,1);c.rotate(o.tilt||0);
 const op=o.open,sq=o.smile||0;const top=lerp(h*.34,-h,op),bot=h*lerp(.62,.18,sq);const lw=-w,rw=w; // left = inner corner
 const T=`C${-w*.62} ${top*1.12} ${w*.45} ${top*1.22} ${w} ${-h*.12*op}`;const Bt=`C${w*.55} ${bot*1.15} ${-w*.45} ${bot*1.2} ${-w} ${h*.12}`;
 const p=P(`M${-w} ${h*.12} ${T} ${Bt}Z`);
 // socket shadow and lid
 blob(0,-h*.5,w*1.35,h*1.25,o.socket||'rgba(110,50,60,.35)');
 const lidP=P(`M${-w*1.03} ${h*.12} C${-w*.62} ${-h*1.36} ${w*.5} ${-h*1.5} ${w*1.06} ${-h*.18} L${w} ${-h*.12*op} C${w*.45} ${top*1.22} ${-w*.62} ${top*1.12} ${-w} ${h*.12}Z`);
 c.save();c.fillStyle=o.lid;c.fill(lidP);c.clip(lidP);inner(lidP,'rgba(60,20,40,.5)',0,5,8);inner(lidP,'rgba(255,240,215,.5)',2,-3,6);c.restore();
 line(`M${-w*.98} ${-h*.1} C${-w*.6} ${-h*1.36} ${w*.5} ${-h*1.5} ${w*1.06} ${-h*.18}`,'#4a2028',2.2,.75);
 if(op>.04){c.save();c.fillStyle='#fdf6ee';c.fill(p);c.clip(p);
  const lx=(o.flip?-1:1)*o.look[0]*w*.42,ly=o.look[1]*h*.42-h*.12,r=o.ir||h*.72;
  let g=c.createRadialGradient(lx,ly,r*.1,lx,ly,r);g.addColorStop(0,o.iris[0]);g.addColorStop(.62,o.iris[1]);g.addColorStop(1,o.iris[2]);c.fillStyle=g;c.beginPath();c.arc(lx,ly,r,0,7);c.fill();
  for(let i=0;i<26;i++){const a=i/26*6.283+.1*Math.sin(i*9);c.globalAlpha=.3;c.strokeStyle=i%2?'#fff0b8':'#1c1010';c.lineWidth=1.1;c.beginPath();c.moveTo(lx+Math.cos(a)*r*.45,ly+Math.sin(a)*r*.45);c.lineTo(lx+Math.cos(a)*r*.92,ly+Math.sin(a)*r*.92);c.stroke()}c.globalAlpha=1;
  blob(lx,ly+r*.5,r*.75,r*.45,'rgba(255,225,150,.45)');
  c.strokeStyle='#150c12';c.lineWidth=2.4;c.beginPath();c.arc(lx,ly,r,0,7);c.stroke();c.fillStyle='#0c070b';c.beginPath();c.arc(lx,ly,r*(o.pup||.44),0,7);c.fill();
  inner(p,'rgba(50,20,50,.6)',0,h*.34,h*.42);inner(p,'rgba(190,90,90,.4)',3,0,5);
  const f=o.flip?-1:1;c.fillStyle='#fff';c.beginPath();c.ellipse(lx-f*r*.36,ly-r*.34,r*.24,r*.3,0,0,7);c.fill();c.globalAlpha=.75;c.beginPath();c.arc(lx+f*r*.36,ly+r*.34,r*.1,0,7);c.fill();c.restore()}
 // lash line, thick to the outside
 const lp=t=>{const u=1-t;return[u*u*u*-w+3*u*u*t*-w*.62+3*u*t*t*w*.45+t*t*t*w,u*u*u*h*.12+3*u*u*t*top*1.12+3*u*t*t*top*1.22+t*t*t*-h*.12*op]};
 const th=o.lash||5;c.fillStyle='#120a0f';c.beginPath();c.moveTo(-w-2,h*.12);for(let t=0;t<=1.001;t+=.05)c.lineTo(...lp(t));c.lineTo(w*1.13,-h*.26*op-3);for(let t=1;t>=0;t-=.05){const q=lp(t);c.lineTo(q[0],q[1]-th*(.25+.9*t))}c.closePath();c.fill();
 if(o.lashes)for(let i=0;i<o.lashes;i++){const t=.42+i/(o.lashes-1)*.58,q=lp(t),a=lerp(-1.65,-.45,(t-.42)/.58)+(op<.3?(.3-op)*4.2:0),l=o.lashL||11;strand(q[0],q[1]-2,q[0]+Math.cos(a)*l*.55+1,q[1]+Math.sin(a)*l*.65-1,q[0]+Math.cos(a-.25)*l,q[1]+Math.sin(a-.25)*l,1.6,'#120a0f')}
 line(`M${w} ${-h*.1*op} ${Bt}`,'#5a2430',1.8,.8);line(`M${-w*.7} ${bot*1.35} C${-w*.2} ${bot*1.75} ${w*.4} ${bot*1.65} ${w*.8} ${bot*1.0}`,'#6a3038',1.6,.4);
 c.restore()}
// brow: from inner (x0,y0) over arch to outer, made of hairs
function brow(x0,y0,xm,ym,x1,y1,th,col,seed,n=46){const r=rng(seed),b=t=>{const u=1-t;return[u*u*x0+2*u*t*xm+t*t*x1,u*u*y0+2*u*t*ym+t*t*y1]};const c=C();
 c.fillStyle=col;c.beginPath();const w=t=>th*(t<.18?.55+t*2.5:1.0-Math.pow((t-.18)/.82,1.7)*.93);for(let t=0;t<=1.001;t+=.05){const q=b(t);t?c.lineTo(q[0],q[1]-w(t)):c.moveTo(q[0],q[1]-w(t))}for(let t=1;t>=0;t-=.05){const q=b(t);c.lineTo(q[0],q[1]+w(t)*.75)}c.closePath();c.fill();
 for(let i=0;i<n;i++){const t=r()*.95,q=b(t),q2=b(Math.min(1,t+.13)),s=(r()-.5)*2*w(t);strand(q[0],q[1]+s,(q[0]+q2[0])/2,(q[1]+q2[1])/2+s*1.2-1,q2[0],q2[1]+s*.6-2,1.1,r()<.3?'#7a5236':'#140b0d',.8)}}
// ---------- hand ----------  palm centre at origin, fingers up. f: [baseX,baseY,len,width,a1,a2,a3]
const HANDS={
 stop:{f:[[-31,-34,68,11.5,-.2,-.02,.03],[-11,-41,80,12,-.05,0,.02],[11,-40,75,11.8,.08,.02,0],[31,-31,58,10.5,.27,.03,-.03]],th:[[-34,16],[-62,-2],[-80,-30],[-84,-50]]},
 grab:{f:[[-28,-34,62,12,.0,.5,1.0],[-9,-38,68,12.5,.03,.45,.95],[11,-38,66,12.2,.06,.45,.95],[30,-32,54,11,.1,.5,1.0]],th:[[-32,14],[-56,-8],[-60,-34],[-46,-52]]},
 relax:{f:[[-29,-34,62,11.5,-.05,.12,.3],[-10,-40,72,12,.0,.12,.3],[11,-39,68,11.8,.05,.13,.3],[30,-31,52,10.5,.15,.15,.3]],th:[[-32,16],[-54,0],[-64,-26],[-62,-46]]}};
const mixH=(A,B,t)=>({f:A.f.map((q,i)=>q.map((v,j)=>lerp(v,B.f[i][j],t))),th:A.th.map((q,i)=>q.map((v,j)=>lerp(v,B.th[i][j],t)))});
function hand(x,y,rot,s,pose,st,mir=1){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s*mir,s);
 const o={fill:st.fill,shade:st.shade,lite:st.lite,ol:st.ol,sx:5*mir,sy:4,sb:11,lx:3*mir,ly:3,lb:6,rx:1.8*mir};
 const fing=(p,w)=>{const r=ribbon(p,t=>w*(1.02-.2*t+(t>.42&&t<.58?.05:0)),true,true);shape(r.path,o);return r};
 const cv=(q)=>{let[bx,by,l,w,a1,a2,a3]=q;const pts=[[bx,by+16]];let a=a1,xx=bx,yy=by;const N=12;for(let i=0;i<=N;i++){const t=i/N;pts.push([xx,yy]);const aa=t<.42?a1:t<.72?a1+a2:a1+a2+a3;a+= (aa-a)*.5;const fs=1-(st.fore||0)*t;xx+=Math.sin(a)*l/N;yy-=Math.cos(a)*l/N*fs}return[pts,w,l]};
 // palm
 const palm=P('M-41-30 C-44-46-22-50 0-50 C26-50 43-44 43-26 C45 4 38 36 30 60 L-24 60 C-32 44-40 10-41-30Z');
 const thumb=()=>{const t=pose.th;const pts=[];for(let i=0;i<=14;i++){const u=i/14,v=1-u;pts.push([v*v*v*t[0][0]+3*v*v*u*t[1][0]+3*v*u*u*t[2][0]+u*u*u*t[3][0],v*v*v*t[0][1]+3*v*v*u*t[1][1]+3*v*u*u*t[2][1]+u*u*u*t[3][1]])}fing(pts,14.5)};
 if(!st.palm)thumb();
 pose.f.forEach(q=>{const[p,w,l]=cv(q);fing(p,w);if(st.palm){const a=p[Math.round(p.length*.45)],b=p[Math.round(p.length*.7)];for(const z of[a,b])line(`M${z[0]-w*.65} ${z[1]} Q${z[0]} ${z[1]+2.5} ${z[0]+w*.65} ${z[1]}`,st.crease,1.6,.55)}});
 shape(palm,{...o,ol:0,sb:20,sx:9*mir,rim:null});line('M-41-22 C-41 10-32 44-24 60 M43-22 C45 4 38 36 30 60',st.olc||'#1d1017',st.ol);
 if(st.palm){thumb();blob(-22,20,24,34,st.pad||'rgba(255,190,140,.35)');line('M-24-14 C-6-4 14-8 34-18',st.crease,2,.6);line('M-26 0 C-8 8 14 8 32 4',st.crease,2,.5);line('M-20-16 C-2 4-4 32-10 52',st.crease,2,.55)}
 else if(st.darts)for(const[dx,a]of[[-17,-.08],[1,0],[19,.08]])line(`M${dx} -26 L${dx-a*60} 14`,'#7d7792',2.4,.75);
 c.restore()}
// ---------- the cap ---------- origin = centre of the band
function cap(x,y,rot,s,turn=0,back=false){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);const t=turn*18;
 if(back){shape(P('M-140 6 C-120 34 120 34 140 6 C120-14-120-14-140 6Z'),{fill:'#1c1822',ol:3});c.restore();return}
 shape(P(`M-139 4 C-150-16-186-44-190-70 C-192-92-150-104-96-124 C-50-140 60-142 104-126 C156-108 194-92 192-68 C188-42 150-16 139 4Z`),{fill:grad(-190,-130,190,0,'#5f7a4e','#3f5c40','#25392f'),shade:'rgba(12,16,40,.6)',sx:26,sy:14,sb:50,ol:5.5,lx:12,ly:7,lb:20,detail(){const r=rng(4);for(let i=0;i<330;i++){const a=r()*380-190,b=-r()*140;line(`M${a} ${b} l${7+r()*8} ${-3-r()*3}`,r()<.5?'#a8bb84':'#14211d',1.1,.16)}line('M-186-66 C-120-40 120-40 186-64','#15231d',3,.6);line('M-184-71 C-120-46 120-46 184-69','#9fb27c',1.6,.5);line(`M${t}-136 C${t-8}-100 ${t-6}-70 ${t}-44`,'#15231d',2.4,.45)}});
 shape(P('M-139 4 C-142-14-140-28-137-38 C-70-14 70-14 137-38 C140-28 142-14 139 4 C80 30-80 30-139 4Z'),{fill:grad(-140,0,140,0,'#3a3440','#1d1922','#0e0c12'),ol:4,sx:16,detail(){line('M-138-30 C-70-6 70-6 138-30','#e8bd55',5);line('M-138-28 C-70-4 70-4 138-28','#8a5a1e',1.6);line('M-139-4 C-76 22 76 22 139-4','#e8bd55',4);}});
 // visor
 shape(P(`M-126 10 C-80 30 80 30 126 10 C132 26 ${92+t} 58 ${t*.8} 60 C${-92+t} 58-132 26-126 10Z`),{fill:grad(-120,10,120,60,'#4a4458','#17141d','#08070b'),ol:4.5,sx:12,detail(){line(`M${-98+t*.5} 28 C${-60+t} 44 ${-20+t} 48 ${20+t} 47`,'#fff2d6',7,.55);line(`M${-104+t*.5} 32 C${-70+t} 50 40 54 ${84+t} 38`,'#d9ad4c',2.4,.9)}});
 // badge: plain shield with a star (no real insignia)
 c.save();c.translate(t*1.5,-58);const star=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?6.5:15;star.push(`${i?'L':'M'}${Math.cos(a)*q} ${Math.sin(a)*q+1}`)}
 shape(P('M0-40 C12-30 26-30 34-30 C36-2 26 24 0 40 C-26 24-36-2-34-30 C-26-30-12-30 0-40Z'),{fill:grad(-30,-36,30,40,'#fff0b0','#e3ab3c','#8f571c'),ol:3.4,sx:6,sb:10,detail(){line('M0-31 C10-23 20-23 26-23 C27-2 20 18 0 30 C-20 18-27-2-26-23 C-20-23-10-23 0-31Z','#7a4614',2,.8)}});shape(P(star.join(' ')+'Z'),{fill:'#fff6d2',ol:2,sx:3,sb:5});c.restore();c.restore()}
// whistle, origin at the mouthpiece
function whistle(x,y,rot,s){const c=C();c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);shape(P('M-9-9 L40-12 C62-14 74 0 72 16 C70 36 48 44 32 36 C18 30 18 14 16 9 L-9 9Z'),{fill:grad(0,-14,30,42,'#ffffff','#c3c3d4','#63617c'),ol:3.4,sx:7,sb:10,detail(){line('M4-6 L44-9','#fff',3,.9)}});shape(P('M18-13 h16 v9 h-16Z'),{fill:'#2a2433',ol:1.6,shade:null,lite:null,rim:null});c.fillStyle='#3a3348';c.beginPath();c.arc(47,14,7.5,0,7);c.fill();c.restore()}
// ---------- COP ---------- neck base at 0,0
const SK={fill:'#d08d5f',sh:'rgba(120,34,60,.62)',li:'rgba(255,206,140,.6)'};
function cop(o){const c=C();c.save();c.translate(o.x,o.y);const br=o.breath;
 const uni=(x0,x1)=>grad(x0,0,x1,300,'#8fa06a','#66794f','#3b4d3f');const cloth={shade:'rgba(26,22,66,.62)',lite:'rgba(255,226,150,.5)',ol:5.2,sx:20,sb:40};
 const weave=(pts)=>{const r=rng(11);for(let i=0;i<520;i++){const a=r()*620-310,b=r()*760;line(`M${a} ${b} l${3+r()*5} ${7+r()*8}`,r()<.5?'#c6cf98':'#1f2f2a',1.1,.13)}};
 // his left arm hangs behind the belt side
 {hand(262,622,Math.PI-.06,1.08,HANDS.relax,{fill:'#c98458',shade:'rgba(120,34,60,.6)',lite:SK.li,ol:3.6},1);const a=limbPts([222,86+br],[306,330],[264,570]);const R=ribbon(a,t=>lerp(66,44,t));shape(R.path,{fill:uni(180,330),...cloth,detail(){weave();line('M250 300 C272 318 300 318 322 306','#22322b',3,.6);line('M244 322 C268 344 290 342 316 330','#22322b',2.4,.5)}})}
 // legs
 {const g=grad(-240,700,240,1500,'#4d6346','#33473a','#1f2c2c');for(const q of ['M4 640 L236 640 C246 900 226 1200 214 1560 L40 1560 C36 1250 22 1000 4 860Z','M-236 640 L8 640 L10 860 C-10 1000-30 1250-36 1560 L-214 1560 C-230 1200-246 900-236 640Z'])shape(P(q),{fill:g,...cloth,sx:26,sb:46,detail(){weave();line('M-126 760 C-120 1000-122 1300-124 1560 M126 760 C122 1000 126 1300 128 1560','#1a2624',3,.5)}})}
 // torso
 shape(P(`M-78 ${8+br} C-150 ${20+br}-226 ${44+br}-254 ${96+br} C-272 190-262 330-246 470 C-242 560-248 640-256 716 C-120 748 120 748 262 716 C252 640 246 560 250 470 C268 330 276 190 256 ${96+br} C228 ${44+br} 150 ${20+br} 78 ${8+br}Z`),{fill:uni(-250,250),...cloth,sx:34,sb:70,detail(){weave();
  blob(-90,200,150,190,'rgba(255,236,170,.28)');blob(40,420,230,140,'rgba(20,20,60,.25)');
  line(`M4 ${70+br} C10 240 8 420 4 620`,'#22322b',4,.8);line(`M-6 ${70+br} C0 240-2 420-6 620`,'#c2cc94',2,.5);
  for(const[a,b,d]of[[-190,150,60],[-206,200,44],[196,170,-60],[206,226,-44],[-150,470,90],[150,480,-80]])line(`M${a} ${b} q${d*.5} ${16} ${d} ${6}`,'#22322b',3,.4)}});
 // belly crease and belt
 shape(P('M-250 500 C-120 548 130 548 254 500 L258 566 C130 612-120 612-252 566Z'),{fill:grad(-250,500,250,600,'#fdf6e4','#e3d2c8','#9b86a4'),ol:4.6,sx:18});
 shape(P('M-46 526 h92 v72 h-92Z'),{fill:grad(-46,526,46,598,'#fff0b0','#dfa53a','#8a531c'),ol:3.6,sx:6,sb:10,detail(){line('M-28 542 h56 v40 h-56Z','#7a4614',4,.8)}});
 // white cross strap
 shape(P(`M-214 ${72+br} L-164 ${46+br} C-60 200 90 380 214 498 L176 526 C40 420-110 250-214 ${72+br}Z`),{fill:grad(-200,60,200,520,'#fffaf0','#ecdfd8','#a591b0'),ol:4,sx:9,sb:16,detail(){line(`M-198 ${76+br} C-90 238 56 408 186 512`,'#8d7c98',1.8,.7);line(`M-172 ${60+br} C-64 210 80 380 202 494`,'#8d7c98',1.8,.7)}});
 // pocket, badge, buttons
 shape(P('M74 176 h116 v24 l-58 20 l-58-20Z'),{fill:'#647850',...cloth,ol:3.4,sx:6,sb:12});shape(P('M80 206 l52 18 l52-18 v88 l-10 10 h-84 l-10-10Z'),{fill:'#62754e',...cloth,ol:3,sx:8,sb:16});
 for(const y of[130,330,440])shape(P(`M${-11+4} ${y} a11 11 0 1 0 22 0 a11 11 0 1 0-22 0Z`),{fill:'#f0c257',ol:2.4,sx:3,sb:5});shape(P('M121 212 a10 10 0 1 0 20 0 a10 10 0 1 0-20 0Z'),{fill:'#f0c257',ol:2.4,sx:3,sb:5});
 // epaulettes
 for(const s of[-1,1])shape(P(`M${s*96} ${28+br} L${s*226} ${70+br} L${s*216} ${104+br} L${s*88} ${58+br}Z`),{fill:'#3b4d3a',...cloth,ol:3.6,sx:6,sb:12,detail(){for(const k of[.55,.68])line(`M${s*lerp(96,226,k)} ${lerp(28,70,k)+br} L${s*lerp(88,216,k)} ${lerp(58,104,k)+br}`,'#efc35a',6)}});
 // neck
 const hx=o.hx,hy=o.hy;
 shape(P(`M-84 -70 C-80-20-92 8-104 34 C-50 74 50 74 104 34 C92 8 82-20 86-70Z`),{fill:SK.fill,shade:'rgba(110,30,60,.75)',lite:SK.li,ol:4.6,sx:20,sy:-34,sb:36});
 // collar
 for(const s of[-1,1])shape(P(`M${s*2} ${76+br} L${s*108} ${6+br} C${s*126} ${20+br} ${s*132} ${40+br} ${s*122} ${60+br} L${s*66} ${124+br}Z`),{fill:s<0?'#8a9b66':'#5c6f4b',...cloth,ol:4.4,sx:8,sb:16,detail(){line(`M${s*8} ${84+br} L${s*66} ${112+br} L${s*114} ${56+br}`,'#d5d9a4',1.8,.5)}});
 // lanyard
 const wx=o.w[0],wy=o.w[1];line(`M-70 ${66+br} C-60 ${150+wy*.2} ${wx-50} ${wy+70} ${wx} ${wy}`,'#7a1f2c',6);line(`M-70 ${66+br} C-60 ${150+wy*.2} ${wx-50} ${wy+70} ${wx} ${wy}`,'#d6494f',3);line(`M74 ${66+br} C70 ${150+wy*.2} ${wx+50} ${wy+70} ${wx} ${wy}`,'#7a1f2c',6);line(`M74 ${66+br} C70 ${150+wy*.2} ${wx+50} ${wy+70} ${wx} ${wy}`,'#d6494f',3);
 if(!o.lipw){c.save();c.translate(wx,wy);c.rotate(.9+Math.sin(wy*.05+wx*.2)*.25);whistle(0,0,0,.8);c.restore()}
 // head
 c.save();c.translate(hx,hy);c.rotate(o.rot);c.translate(0,-150);const T=o.turn,f=T*30,pf=o.puff,m=o.mood; // mood 0 angry, 1 shocked
 const ear=(s,d)=>{const X=s*132-T*24;c.save();c.translate(X,8);c.scale(s*d,1);shape(P('M-4-34 C22-52 40-30 34-2 C30 22 16 40-2 34Z'),{fill:'#c57f55',shade:SK.sh,lite:SK.li,ol:4.2,sx:6*s,sb:12,lx:4*s,rx:2*s,detail(){line('M4-20 C20-30 26-12 20 2 C16 12 10 16 6 20','#7a3038',3,.7)}});c.restore()};
 if(T<.35)ear(1,1-T*.6);if(T>-.35)ear(-1,1+Math.min(0,T)*.6);
 // skull + jaw
 const pl=pf*16;const head=P(`M0-150 C76-150 128-110 134-38 C137 6 ${140+pl} 40 ${134+pl*1.2} 82 C${126+pl*.6} 134 78 168 ${f*.3} 170 C-78 168 ${-126-pl*.6} 134 ${-134-pl*1.2} 82 C${-140-pl} 40-137 6-134-38 C-128-110-76-150 0-150Z`);
 shape(head,{fill:grad(-130,-100,130,170,'#e6a676','#cd8759','#a75f4a'),shade:SK.sh,lite:SK.li,ol:6,sx:26,sy:14,sb:52,lx:10,lb:22,detail(){
  // side hair (grey-black, short) follows the skull
  for(const s of[-1,1]){const g=P(`M${s*140} -96 C${s*112} -92 ${s*104-f*.6} -60 ${s*108-f*.6} -22 C${s*110-f*.6} 0 ${s*118-f*.4} 20 ${s*122-f*.4} 40 L${s*150} 40Z`);c.fillStyle='#33252a';c.fill(g);const r=rng(20+s);for(let i=0;i<90;i++){const y=-92+r()*126,x=s*(108+r()*30)-f*.5*(1-r()*.4);strand(x,y,x+s*4,y+9,x+s*3,y+20,1.3,r()<.35?'#8d7f86':'#120b0f',.7)}}
  blob(-60+f,-96,62,34,'rgba(255,240,210,.55)');blob(-62+f*1.1,58,46,34,'rgba(225,80,64,.42)');blob(72+f*1.1,60,44,34,'rgba(205,60,64,.42)');
  if(pf>.05){blob(-92+f*.6,72,34*pf+8,38,'rgba(255,214,160,.5)')}
  // forehead lines
  const wr=lerp(.35,.8,m);line(`M${-52+f} ${-78-m*10} Q${f} ${-90-m*12} ${54+f} ${-78-m*10}`,'#8a4038',2.6,wr);line(`M${-40+f} ${-96-m*9} Q${f} ${-106-m*10} ${42+f} ${-96-m*9}`,'#8a4038',2.2,wr*.75);
  if(m<.6){line(`M${-9+f*1.3} -40 q3 12 0 22`,'#7d3035',3.2,.8*(1-m));line(`M${9+f*1.3} -42 q-2 12 1 23`,'#7d3035',3.2,.8*(1-m))}
  line(`M${-104+f*.7} 26 q-10 16-6 30 M${108+f*.7} 26 q10 16 6 30`,'#8a4038',2.2,.5);
  line(`M${-64+f} 88 C${-84+f} 106 ${-82+f} 126 ${-70+f} 138 M${66+f} 88 C${86+f} 106 ${84+f} 126 ${72+f} 138`,'#8a4038',2.8,.55);
  line(`M-46 158 Q${f*.4} 176 50 158`,'#8a4038',3,.4)}});
 // comb-over (only visible without the cap), springs up when the cap goes
 const cv=o.comb;if(o.bald){const r=rng(31);for(let i=0;i<15;i++){const y0=-52-i*4.6,x0=-128+i*3.2,sp=cv*(26+r()*46);const ex=96-i*4+r()*22,ey=-98-i*2.6-sp*(.6+r()*.5);const q=new Path2D();q.moveTo(x0,y0-10);q.bezierCurveTo(-84,-142-i*2-sp*.35,10,-172-sp*.9,ex,ey);line(q,'#1c1216',5.4-(i%3));if(i%2)line(q,'#8a7276',1.4,.7)}}
 // eyes
 const E=(s)=>eye({x:s*48+f*1.35,y:6,w:29*(1-T*s*.16),h:25,open:o.open*lerp(.74,1.12,m),look:[o.look[0],o.look[1]],iris:['#c98a45','#7c4522','#2e160e'],lid:'#c77d57',lash:5,flip:s<0,tilt:-.03,ir:17,pup:lerp(.5,.36,m),socket:'rgba(130,48,60,.42)'});E(-1);E(1);
 line(`M${-74+f*1.35} 32 q22 14 44 2 M${32+f*1.35} 34 q22 12 44-2`,'#8a4038',2.4,.5);
 // brows
 for(const s of[-1,1]){const a=lerp(1,0,m);brow(s*16+f*1.4,lerp(-18,-58,m)+0,s*48+f*1.35,lerp(-44,-84,m),s*88+f*1.1,lerp(-44,-50,m),lerp(12,10.5,m),'#1f1418',40+s,60)}
 // mouth area under the moustache
 const my=92;if(o.mouth>.02){const w=22,h=30*o.mouth;shape(P(`M${-w+f*1.2} ${my+16} C${-w+f*1.2} ${my+8+h*.0} ${w+f*1.2} ${my+8} ${w+f*1.2} ${my+16} C${w+f*1.2} ${my+18+h} ${-w+f*1.2} ${my+18+h} ${-w+f*1.2} ${my+16}Z`),{fill:'#5a1620',ol:3.4,lite:null,rim:null,detail(){blob(f*1.2,my+22+h*.7,16,8,'rgba(222,96,96,.9)');}});}
 if(o.lipw)whistle(6+f*1.4,my+20,.12+o.wr,.92);
 // moustache
 {const mx=f*1.45,ms=P(`M${mx} 74 C${mx-20} 60 ${mx-58} 68 ${mx-82} 100 C${mx-86} 112 ${mx-80} 118 ${mx-72} 112 C${mx-50} 116 ${mx-18} 116 ${mx} 102 C${mx+18} 116 ${mx+50} 116 ${mx+74} 112 C${mx+82} 118 ${mx+88} 112 ${mx+84} 100 C${mx+60} 68 ${mx+22} 60 ${mx} 74Z`);
 shape(ms,{fill:'#2b1c20',shade:'rgba(5,0,12,.6)',lite:'rgba(255,190,130,.45)',ol:4,sx:8,sb:14,detail(){const r=rng(8);for(let i=0;i<150;i++){const s=r()<.5?-1:1,u=r();const x0=mx+s*(2+u*42),y0=70+u*8+r()*14;strand(x0,y0,x0+s*16,y0+10,x0+s*(24+u*16),y0+26+u*6,1.5,r()<.3?'#8f6a58':'#0e0709',.8)}}})}
 // nose: round and broad
 {const nx=f*1.75;blob(nx+22,54,26,30,'rgba(120,30,50,.42)');shape(P(`M${nx-17} 34 C${nx-34} 42 ${nx-36} 66 ${nx-20} 71 C${nx-8} 84 ${nx+14} 84 ${nx+24} 71 C${nx+40} 64 ${nx+36} 42 ${nx+19} 34`),{fill:grad(nx-30,30,nx+30,84,'#e9a37a','#d07a58','#a8504a'),shade:SK.sh,lite:null,rim:null,ol:0,sx:9,sb:16});line(`M${nx-26} 48 C${nx-36} 58 ${nx-32} 70 ${nx-20} 72 C${nx-8} 84 ${nx+14} 84 ${nx+24} 72 C${nx+36} 70 ${nx+40} 58 ${nx+30} 48`,'#5a2028',3.4,.9);blob(nx-9,52,10,9,'rgba(255,244,222,.85)')}
 if(o.capOn)cap(-f*.1,-88,0,1.02,T);
 c.restore();
 // raised "stop" arm on the left
 const s0=[-206,120+br],h0=o.hand;const eb=ik(s0,h0,250,235,-1);const arm=limbPts(s0,eb,h0);const R=ribbon(arm,t=>lerp(68,42,t));shape(R.path,{fill:uni(-520,-150),...cloth,detail(){weave();const q=arm[16];for(let i=-1;i<2;i++)line(`M${q[0]-34} ${q[1]+i*18} q30 ${14} 62 ${-4}`,'#22322b',3,.45)}});
 {const n=arm.length-1,a=Math.atan2(arm[n][1]-arm[n-3][1],arm[n][0]-arm[n-3][0]);c.save();c.translate(h0[0],h0[1]);c.rotate(a+Math.PI/2);
 hand(0,-62,o.hrot||0,1.13,HANDS.stop,{fill:'#dc9a6b',shade:'rgba(140,40,60,.5)',lite:SK.li,ol:3.6,palm:1,crease:'#8a4038'},-1);
 shape(P('M-50-14 C-20-4 20-4 50-14 L46 24 C20 34-20 34-46 24Z'),{fill:'#4a5d42',...cloth,ol:4.2,sx:8,sb:12,detail(){line('M-48-4 C-20 6 20 6 48-4','#efc35a',4)}});c.restore()}
 c.restore()}
// ---------- MIME ----------
const GL={fill:'#fbf7f4',shade:'rgba(98,84,150,.55)',lite:'rgba(255,224,160,.55)',ol:3,darts:1};
function mimeBody(o){const c=C();c.save();c.translate(o.x,o.y);c.rotate(o.lean);const br=o.breath;
 const stripes=(f)=>{for(let y=40;y<620;y+=58){const q=new Path2D();q.moveTo(-320,y+f*10);q.bezierCurveTo(-120,y+26,120,y+26,320,y+f*-10);line(q,'#23202e',26)}};
 const knit=()=>{const r=rng(6);for(let i=0;i<420;i++){const a=r()*440-220,b=r()*620;line(`M${a} ${b} v${6+r()*8}`,r()<.5?'#ffffff':'#3d3557',1,.14)}};
 const sh={shade:'rgba(74,58,132,.6)',lite:'rgba(255,220,150,.55)',ol:3.4,sx:18,sb:38};
 // far arm (his left, screen right) on the hip
 {const s0=[142,74+br],h0=[92,452],e=[312,286];const a=limbPts(s0,e,h0),R=ribbon(a,t=>lerp(41,27,t));shape(R.path,{fill:'#fbf5ee',...sh,detail(){for(let i=2;i<a.length-1;i+=4){const p=a[i],n=a[i+1],d=Math.atan2(n[1]-p[1],n[0]-p[0]);line(`M${p[0]+Math.sin(d)*46} ${p[1]-Math.cos(d)*46} L${p[0]-Math.sin(d)*46} ${p[1]+Math.cos(d)*46}`,'#23202e',17)}}})}
 // trousers
 {const g=grad(-150,440,150,1200,'#4a4260','#2c2740','#18152a');for(const q of ['M0 440 L134 440 C156 620 150 900 136 1560 L26 1560 C30 1200 20 900 2 700Z','M-134 440 L4 440 L6 700 C-12 900-24 1200-22 1560 L-132 1560 C-150 900-156 620-134 440Z'])shape(P(q),{fill:g,shade:'rgba(6,2,26,.7)',lite:'rgba(255,205,140,.45)',ol:3.8,sx:22,sb:42,detail(){line('M-78 540 C-72 800-76 1200-78 1560 M80 540 C78 800 82 1200 82 1560','#8d83a8',2,.35);line('M-120 520 q34 22 66 18 M118 530 q-30 22-60 16','#100c1e',2.6,.5)}})}
 shape(P(`M-62 ${6+br} C-104 ${16+br}-150 ${30+br}-174 ${66+br} C-184 130-160 220-150 300 C-142 360-140 420-138 462 C-60 484 60 484 138 462 C140 420 144 360 152 300 C164 220 186 130 176 ${66+br} C152 ${30+br} 106 ${16+br} 62 ${6+br} C30 ${44+br}-30 ${44+br}-62 ${6+br}Z`),{fill:'#fdf7f0',...sh,sx:30,sb:62,detail(){stripes(1);knit();blob(-70,160,90,160,'rgba(255,226,160,.25)');line('M-140 400 q40 14 80 4 M136 380 q-34 20-70 12 M-150 200 q22 14 46 10','#2b2440',2.6,.4)}});
 // red braces
 for(const s of[-1,1])shape(P(`M${s*92} ${20+br} C${s*104} 160 ${s*96} 320 ${s*88} 462 L${s*60} 466 C${s*68} 320 ${s*74} 160 ${s*62} ${24+br}Z`),{fill:grad(0,20,0,470,'#e2483f','#c42f35','#84203a'),shade:'rgba(60,6,50,.6)',ol:3,sx:6,sb:10,detail(){line(`M${s*84} ${30+br} C${s*96} 160 ${s*88} 320 ${s*80} 460`,'#ff9a80',1.8,.6)}});
 for(const s of[-1,1])shape(P(`M${s*74-15} 430 h30 v26 h-30Z`),{fill:'#f0c257',ol:2.6,sx:4,sb:6});
 shape(P('M-140 452 C-60 474 60 474 140 452 L142 482 C60 504-60 504-142 482Z'),{fill:'#1b1828',ol:3,sx:10});
 c.restore()}
const PT='#fdfaf7';
function mimeHead(o){const c=C();c.save();c.translate(o.x,o.y);c.rotate(o.lean);const br=o.breath,T=o.turn,f=T*26;
 // neck, white paint stops at the jaw so real skin shows on the neck
 c.save();c.translate(0,br);shape(P(`M-44-120 C-42-50-46-14-66 10 C-30 46 30 46 66 10 C46-14 42-50 46-120Z`),{fill:'#d9a27c',shade:'rgba(120,34,84,.78)',lite:SK.li,ol:3.4,sx:14,sy:-34,sb:34,detail(){line('M-16-40 C-14-10-8 14-4 26 M20-40 C18-12 12 14 8 26','#a05a50',2.6,.45)}});
 line('M-64 8 C-30 44 30 44 64 8','#1d1017',4.2);line('M-66 13 C-30 50 30 50 66 13','#fff',3,.8);c.restore();
 c.translate(o.hx,o.hy+br);c.rotate(o.rot);c.translate(0,-165);
 // hair behind
 shape(P('M-112-60 C-126 10-120 60-100 84 L-70 40 L74 40 L102 84 C122 60 128 10 114-60Z'),{fill:'#201820',ol:3.4,shade:'rgba(0,0,10,.6)'});
 for(const s of[-1,1]){if(s*T>.4)continue;c.save();c.translate(s*108-T*20,6);c.scale(s*(1-Math.abs(T)*.25),1);shape(P('M-4-28 C16-42 31-24 26 0 C22 20 12 32-3 28Z'),{fill:'#e8b38f',shade:SK.sh,lite:SK.li,ol:3,sx:5*s,sb:9,lx:3*s,rx:2*s,detail(){line('M3-15 C14-22 19-8 14 4 C11 11 7 13 4 16','#8a4048',2.4,.7)}});c.restore()}
 const head=P(`M0-150 C64-150 106-112 111-44 C114 8 108 56 88 98 C70 134 40 164 ${f*.35} 166 C-40 164-70 134-88 98 C-108 56-114 8-111-44 C-106-112-64-150 0-150Z`);
 shape(head,{fill:grad(-110,-120,110,160,'#fffdf8','#f7f0f3','#d9cde2'),shade:'rgba(104,84,160,.58)',lite:'rgba(255,220,156,.6)',ol:3.8,sx:24,sy:13,sb:50,lx:9,lb:18,detail(){
  blob(-54+f*1.1,64,32,24,'rgba(255,120,120,.30)');blob(58+f*1.1,64,32,24,'rgba(240,96,120,.30)');
  blob(f*1.5,-60,46,30,'rgba(255,255,255,.7)');blob(f*.9,140,34,14,'rgba(255,255,255,.6)');
  line(`M${-22+f*1.1} 128 Q${f*1.1} 135 ${24+f*1.1} 128`,'#8c7ba6',2.4,.5);
  // brush marks in the greasepaint
  const r=rng(15);for(let i=0;i<70;i++){const a=r()*200-100,b=r()*290-140;line(`M${a} ${b} q${8+r()*14} ${-3+r()*6} ${22+r()*20} ${r()*8}`,r()<.5?'#ffffff':'#b9a8cc',2,.18)}
  // smile folds
  const s=o.smile;line(`M${-50+f*1.2} ${72-s*4} C${-60+f*1.2} 86 ${-60+f*1.2} 98 ${-54+f*1.2} 108 M${52+f*1.2} ${72-s*4} C${62+f*1.2} 86 ${62+f*1.2} 98 ${56+f*1.2} 108`,'#8c6c96',2.4,.25+.45*s)}});
 // painted black diamonds through the eyes
 const q=t=>grad(0,-60,0,80,'#2a2130','#0f0a14');
 for(const s of[-1,1]){const x=s*47+f*1.35,w=(1-T*s*.18);const up=o.brow*10;const d=P(`M${x} ${-66-up} C${x+4*w} -40 ${x+9*w} -28 ${x+13*w} -16 L${x-13*w} -16 C${x-9*w} -28 ${x-4*w} -40 ${x} ${-66-up}Z M${x-12*w} 24 L${x+12*w} 24 C${x+8*w} 44 ${x+3*w} 56 ${x} 76 C${x-3*w} 56 ${x-8*w} 44 ${x-12*w} 24Z`);c.fillStyle='#15101a';c.fill(d);line(`M${x-5*w} 30 C${x-4*w} 44 ${x-2*w} 52 ${x-1} 62`,'#8b7ca8',2.2,.6)}
 // eyes
 for(const s of[-1,1])eye({x:s*47+f*1.35,y:2,w:31*(1-T*s*.17),h:25,open:(s<0?o.openL:o.openR)*1.02,look:o.look,iris:['#a7d3c0','#3f8f86','#123a44'],lid:'#e9dcea',lash:6.5,lashes:8,lashL:13,flip:s<0,tilt:-.07,smile:o.cheek,ir:18.5,socket:'rgba(96,60,120,.34)'});
 // thin painted brows, high and round
 for(const s of[-1,1]){const u=o.brow*20+(s>0?o.browR*16:0);const x=f*1.35;const p=P(`M${s*20+x} ${-40-u*.8} C${s*34+x} ${-66-u*1.25} ${s*64+x} ${-68-u*1.2} ${s*84+x} ${-38-u*.7} C${s*64+x} ${-60-u*1.15} ${s*36+x} ${-57-u*1.15} ${s*20+x} ${-34-u*.8}Z`);c.fillStyle='#17101a';c.fill(p);line(p,'#17101a',2)}
 // nose
 {const nx=f*1.75;blob(nx+15,36,14,30,'rgba(112,84,150,.38)');line(`M${nx+9+T*4} -8 C${nx+12+T*5} 14 ${nx+15+T*5} 28 ${nx+16+T*6} 38`,'#9a86b0',2.4,.5);line(`M${nx-15} 45 C${nx-20} 52 ${nx-14} 59 ${nx-8} 55 C${nx-3} 61 ${nx+5} 61 ${nx+10} 55 C${nx+16} 59 ${nx+22} 52 ${nx+17} 44`,'#4a3050',2.8,.85);blob(nx-2,42,8,8,'rgba(255,255,255,1)')}
 // mouth
 {const mx=f*1.3,s=o.smile,op=o.mouth,my=94,w=lerp(25,43,s),cy=my-s*13;const lift=o.smirk*6;
 const ul=`M${mx-w} ${cy} C${mx-w*.5} ${my-9+s*3} ${mx-9} ${my-13+s*3} ${mx} ${my-7+s*3} C${mx+9} ${my-13+s*3} ${mx+w*.5} ${my-9+s*3} ${mx+w} ${cy-lift}`;const seamU=`C${mx+w*.45} ${my+3+s*7} ${mx-w*.45} ${my+3+s*7} ${mx-w} ${cy}`;
 const lowIn=op*24;
 if(op>.03){const mo=P(`M${mx-w} ${cy} C${mx-w*.45} ${my+3+s*7} ${mx+w*.45} ${my+3+s*7} ${mx+w} ${cy-lift} C${mx+w*.6} ${my+6+s*8+lowIn} ${mx-w*.6} ${my+6+s*8+lowIn} ${mx-w} ${cy}Z`);c.save();c.fillStyle='#4a0f1c';c.fill(mo);c.clip(mo);c.fillStyle='#fffaf0';c.fill(P(`M${mx-w} ${cy-6} L${mx+w} ${cy-6} L${mx+w*.9} ${my+4+s*6} C${mx+w*.4} ${my+13+s*7} ${mx-w*.4} ${my+13+s*7} ${mx-w*.9} ${my+4+s*6}Z`));blob(mx,my+12+s*8+lowIn*.8,w*.5,7,'rgba(230,100,110,.9)');inner(mo,'rgba(30,0,20,.7)',0,4,6);c.restore()}
 const low=P(`M${mx-w} ${cy} C${mx-w*.6} ${my+6+s*8+lowIn} ${mx+w*.6} ${my+6+s*8+lowIn} ${mx+w} ${cy-lift} C${mx+w*.55} ${my+21+s*9+lowIn} ${mx-w*.55} ${my+21+s*9+lowIn} ${mx-w} ${cy}Z`);
 shape(low,{fill:'#d2303f',shade:'rgba(90,0,50,.55)',lite:'rgba(255,170,150,.7)',ol:2.4,sx:4,sb:7,rim:null,detail(){blob(mx-6,my+12+s*8+lowIn,13,4,'rgba(255,220,214,.85)')}});
 shape(P(ul+seamU+'Z'),{fill:'#b82236',shade:'rgba(80,0,50,.6)',lite:'rgba(255,150,140,.5)',ol:2.4,sx:3,sb:6,rim:null});}
 // hair on top: slick, parted, with a loose curl
 shape(P(`M-115-20 C-130-96-96-164-14-176 C60-186 118-140 117-60 C117-44 116-30 114-16 C106-44 98-72 78-92 C40-86-14-94-44-116 C-66-100-96-68-115-20Z`),{fill:grad(-110,-170,110,-20,'#4c3a42','#241a22','#0e0a12'),shade:'rgba(2,0,14,.6)',lite:'rgba(255,190,130,.4)',ol:3.8,sx:18,sb:30,detail(){const r=rng(3);for(let i=0;i<150;i++){const u=r(),x0=-46+r()*10,y0=-118-r()*50;const x1=lerp(20,116,u),y1=lerp(-96,-24,u*u)-r()*50;strand(x0,y0,lerp(x0,x1,.6),Math.min(y0,y1)-20*r(),x1,y1,1.8,['#8a6a62','#0a060a','#5c4650'][r()*3|0],.55)}for(let i=0;i<60;i++){const x0=-46-r()*8,y0=-116-r()*46;strand(x0,y0,-88-r()*10,-120+r()*20,-114+r()*8,-30-r()*30,1.8,r()<.4?'#8a6a62':'#0a060a',.55)}line('M-44-118 C-42-140-34-160-22-174','#0a060a',2.6,.8)}});
 line('M-44-112 C-30-86-2-92-6-72 C-10-60-24-66-18-76','#120c12',4.6);line('M-44-112 C-30-86-2-92-6-72','#6a5058',1.6,.7);
 if(o.capOn>0)cap(o.capd[0]-f*.1,-102+o.capd[1],o.capd[2],.93,T);
 c.restore()}
function mimeArm(o,h0,pose,A,held){const c=C();c.save();c.translate(o.x,o.y);c.rotate(o.lean);const br=o.breath;const cs=Math.cos(-o.lean),sn=Math.sin(-o.lean);const dx=h0[0]-o.x,dy=h0[1]-o.y;const H=[dx*cs-dy*sn,dx*sn+dy*cs];
 const s0=[-140,76+br],l=294;const e=ik(s0,H,l,l,-1);const a=limbPts(s0,e,H),R=ribbon(a,t=>lerp(41,26,t));
 shape(R.path,{fill:'#fdf7f0',shade:'rgba(74,58,132,.6)',lite:'rgba(255,220,150,.6)',ol:3.4,sx:12,sb:24,detail(){for(let i=2;i<a.length-1;i+=4){const p=a[i],n=a[i+1],d=Math.atan2(n[1]-p[1],n[0]-p[0]);line(`M${p[0]+Math.sin(d)*46} ${p[1]-Math.cos(d)*46} Q${p[0]+Math.cos(d)*9} ${p[1]+Math.sin(d)*9} ${p[0]-Math.sin(d)*46} ${p[1]+Math.cos(d)*46}`,'#23202e',17)}}});
 const n=a.length-1,an=Math.atan2(a[n][1]-a[n-4][1],a[n][0]-a[n-4][0])+Math.PI/2;let dA=A-o.lean-an;dA=Math.atan2(Math.sin(dA),Math.cos(dA));c.translate(H[0],H[1]);c.rotate(an+dA*held);
 hand(0,-52,0,1.08,pose,GL,1);shape(P('M-33-8 C-14 0 14 0 33-8 L31 20 C12 28-12 28-31 20Z'),{...GL,ol:3,sx:6,sb:10,detail(){line('M-32 2 C-12 10 12 10 32 2','#8d86a6',2,.7)}});c.restore()}
module.exports={eye,brow,grad,cop,mimeBody,mimeHead,mimeArm,cap,whistle,hand,HANDS,mixH};
