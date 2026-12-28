// DEMO, two shots: 1) keeper and vet in a flower meadow at golden hour  2) close-up: the bent wire in his palm
const K=require('../core/lib');const {L,rng,lerp,cl,blob}=K;const N=require('../core/nature'),G=require('../core/light'),M=require('../core/motion');const {Stage,layer,falling}=require('../core/stage');const {human}=require('../characters/human');const cast=require('../characters/cast');const {palm}=require('../characters/closehand');const {wire}=require('../characters/props');
const W=1080,H=1920,WW=1500,HH=2200,CUT=4.6,DUR=7.4,m=G.MOOD.golden,pal=N.PAL.summer,sm=K.sm;
const st=new Stage({W,H,homeX:WW/2,homeY:HH/2,worldW:WW,worldH:HH});
// ---- painted layers, far to near. The sun is low on the left in every one of them
const SKY=layer(WW,HH,()=>{G.gradientSky(WW,1330,m,[.05,.95]);G.cirrus(WW,760,m)});
const CLOUD1=layer(WW,HH,()=>{G.cumulus(1160,1230,760,620,m,{seed:4,peak:.66});G.cumulus(640,1210,330,130,m,{seed:15,alpha:.8})}),CLOUD2=layer(WW,HH,()=>{G.cumulus(150,860,520,270,m,{seed:9,peak:.3});G.cumulus(800,470,420,110,m,{seed:12,alpha:.92})});
const LAND=layer(WW,HH,()=>{N.landscape(WW,1290,1640,{seed:5,rows:7,treeMax:38,haze:m.haze});N.hillTown(300,1345,185,{seed:3,haze:m.haze,fade:.3});G.haze(WW,1300,100,m,.6)});
const MID=layer(WW,HH,()=>{N.bush(1290,1690,560,600,{seed:4});N.bush(1010,1665,230,200,{seed:8,trunk:0});N.bush(40,1680,300,250,{seed:14,trunk:0})});
const GROUND=layer(WW,HH,()=>{N.grass(WW,x=>1600+Math.sin(x/240)*14,HH,{h0:15,h1:62,n:36000});N.meadow(WW,1615,HH,{n:950,s1:16,skip:(x,y)=>y>1850&&y<1960&&x>420&&x<1090})});
const NEAR=layer(WW,500,()=>{const r=rng(8);N.grass(WW,260,500,{h0:90,h1:190,n:900,under:300});for(let i=0;i<46;i++)N.flower(['poppy','daisy','corn','poppy','lupin','butter'][r()*6|0],r()*WW,215+r()*250,24+r()*22,(r()-.5)*.7,1)},{blur:10});
// close-up background: the same meadow, far out of focus
const SOFT=layer(W,H,x=>{G.gradientSky(W,1180,m,[.06,.95]);G.cumulus(860,900,640,560,m,{seed:4,peak:.62});N.bush(990,1330,560,460,{seed:4,trunk:0});N.grass(W,1230,H,{h0:16,h1:70,n:16000});N.meadow(W,1260,H,{n:420,s0:8,s1:34})},{blur:24});
const tufts=[...Array(22)].map((_,i)=>({x:200+i*52,y:1912+((i*37)%5)*5,w:96,h:(i*7)%3?46:66,n:40,seed:40+i}));
const bloom=[...Array(18)].map((_,i)=>{const r=rng(900+i);return{x:330+r()*860,y:1890+r()*70,s:9+r()*7,k:['daisy','poppy','corn','butter','clover'][r()*5|0],p:r()*6}});
// ---- acting: [when, how long, what changes]
const kx=t=>lerp(250,560,sm(cl((t+.7)/2.2)*.5+.5)*2-1);
const keeperKeys=[[-1,.1,{turn:.55,look:[.7,.1],bodyTurn:.4,smile:.1}],[1.25,.6,{turn:.72,look:[.8,.1],brow:.5,smile:.25,armR:{to:[204,-676],pose:'open',rot:0}}],[2.5,.6,{turn:.35,up:-.2,look:[.3,.8],brow:-.2,smile:-.15,headRot:.07,armR:{to:[92,-610],pose:'pinch',rot:-.1},armL:{to:[-20,-600],pose:'flat',rot:.05}}],[3.6,.5,{brow:1,open:.98,look:[.2,.9],mouth:.35,round:1}]];
const vetKeys=[[-1,.1,{turn:-.6,look:[-.75,.05],smile:.6,bodyTurn:-.4}],[.9,.6,{headRot:-.06,smile:.95,mouth:.35,armL:{to:[-30,-628],pose:'flat',rot:0}}],[2.7,.6,{turn:-.72,up:-.15,look:[-.8,.7],smile:.35,mouth:0,brow:.7,headRot:-.09,lean:-.035,bodyTurn:-.5}],[3.8,.45,{brow:1,mouth:.3,smile:.5}]];
function people(t){const c=L.ctx,w=M.walk(t,kx,{stride:225}),u=sm(cl((t-1.0)/.45)),a=M.act(t,keeperKeys),spd=M.follow(q=>M.vel(kx,q),t,.14)/400;
 a.lean+=w.lean*(1-u);a.hipY=w.hipY*(1-u);a.footL=[lerp(w.footL[0],-30,u),w.footL[1]*(1-u),lerp(1,.75,u),w.footL[3]*(1-u)];a.footR=[lerp(w.footR[0],38,u),w.footR[1]*(1-u),1,w.footR[3]*(1-u)];a.kneeL=a.kneeR=-1;
 a.armL={...a.armL,front:1,to:[a.armL.to[0]+w.swingL*(1-u),a.armL.to[1]-Math.abs(w.swingL)*.16*(1-u)]};a.armR={...a.armR,front:1,to:[a.armR.to[0]+w.swingR*(1-u),a.armR.to[1]-Math.abs(w.swingR)*.16*(1-u)]};a.keys=-spd*.5;a.sway=-spd*.4;a.mouth=Math.max(a.mouth,M.chatter(t,1.5,2.4,2)*.75);
 const v=M.act(t,vetKeys);v.sway=M.follow(q=>M.vel(z=>M.act(z,vetKeys).turn,q),t,.2)*-.3;v.armL={...v.armL,front:1};v.armR={to:[112,-450],pose:'relax',rot:0};
 c.save();c.globalCompositeOperation='multiply';for(const x of[kx(t),905])blob(x+130,1914,250,24,'rgba(50,46,90,.55)');c.restore();
 G.lit(()=>human(cast.vet,{x:905,y:1905,s:.8,shadow:0,...M.alive(v,t,7,{wind:.5})}),m);G.lit(()=>human(cast.keeper,{x:kx(t),y:1918,s:.86,shadow:0,...M.alive(a,t,3)}),m)}
function wide(t){const cam={x:M.hk(t,[[0,700],[2,740],[CUT,745]]),y:M.hk(t,[[0,1210],[1.6,1330],[CUT+.3,1400]]),z:M.hk(t,[[0,1.0],[2.2,1.12],[3.6,1.36],[CUT+.3,1.75]])};
 st.begin(cam);st.draw(SKY,.12);st.draw(CLOUD2,.2,t*5);st.draw(CLOUD1,.26,t*2.4);st.depth(.3);G.birds(930,760,8,14,13,t);st.draw(LAND,.5);st.draw(MID,.86);st.draw(GROUND,1);st.depth(1);people(t);N.tufts(tufts,t);for(const b of bloom)N.flower(b.k,b.x+Math.sin(t*1.5+b.p)*3,b.y-26,b.s,Math.sin(t*1.3+b.p)*.12,1);
 st.draw(NEAR,1.35,Math.sin(t*1.1)*7,1880);const x=L.ctx;x.setTransform(1,0,0,1,0,0);G.sparks(W,H,t,m,{n:34});return st.light(t,{rays:.5,soft:.3,dust:24,vignette:.34})}
function close(t){const u=t-CUT;const cam={x:540+Math.sin(t*.8)*8,y:960,z:1.06+.05*u};const cs=new Stage({W,H});cs.begin(cam);cs.draw(SOFT,.6);let x=L.ctx;x.setTransform(1,0,0,1,0,0);G.bokeh(W,H,t,m,{n:16,size:58,alpha:.3});cs.depth(1);x=L.ctx;const op=M.settle(u/.75,.05),br=Math.sin(t*1.9)*3;
 G.lit(()=>{const c=L.ctx;c.save();c.translate(560+(1-op)*60,1370+br+(1-op)*160);c.rotate(-.13+.012*Math.sin(t*1.1));c.scale(2.35,2.35);palm({skin:'rosy',sleeve:'#b99a62',curl:[0,1,2,3].map(i=>lerp(.8,.05+i*.05,M.settle((u-.08*(3-i))/.7,.06))+.015*Math.sin(t*1.6+i)),thumb:lerp(.8,.16,op),spread:lerp(.04,.13,op),hold(){const c=L.ctx;c.save();c.translate(3,-86);c.rotate(.05*Math.sin(t*2)*Math.exp(-u));c.scale(.74,.74);wire({glint:Math.max(0,Math.sin(cl((u-.85)/.9)*Math.PI))});c.restore()}});c.restore()},m,{size:.55});
 x=L.ctx;x.setTransform(1,0,0,1,0,0);G.sparks(W,H,t,m,{n:46,seed:620});return cs.light(t,{rays:.55,soft:.3,dust:16,vignette:.36})}
// the camera dives in and the close-up opens out of the same light: no hard cut
function frame(t){const X=.34,a=(t-CUT+X/2)/X;if(a<=0)return wide(t);if(a>=1)return close(t);const A=wide(t),B=close(t),c=K.createCanvas(W,H),x=c.getContext('2d');x.drawImage(A,0,0);x.globalAlpha=sm(a);x.drawImage(B,0,0);x.globalCompositeOperation='screen';x.globalAlpha=.55*Math.sin(Math.PI*a);x.fillStyle=m.glow;x.fillRect(0,0,W,H);return c}
module.exports={frame,DUR,W,H};
