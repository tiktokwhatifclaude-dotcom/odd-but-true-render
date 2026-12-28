const K=require('../core/lib');const {L,createCanvas,blob}=K;const G=require('../core/light'),{Stage,layer}=require('../core/stage'),N=require('../core/nature');const {human}=require('../characters/human'),cast=require('../characters/cast'),T=require('./stadium'),Q=require('./places');
const W=1080,H=1920;const f=p=>({...p,armL:{to:[-116,-446],pose:'relax',...p.armL,front:1},armR:{to:[116,-446],pose:'relax',...p.armR,front:1}});
const kit=(k,o)=>({...cast[k],outfit:{...cast[k].outfit,...o}});const BLUE={jersey:0,stripes:'#f6ead2',top:'#3a62a8',collarCol:'#f6ead2',trim:'#f6ead2',pants:'#f6efe2',sock:'#3a62a8'},TRAIN={jersey:0,top:'#e8b83c',collarCol:'#fff6e0',trim:'#3f8f6a',pants:'#3f8f6a',sock:'#fff6e0'};
const sh=(x,y,s,d=1)=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';blob(x+60*s*d,y+2,220*s,20*s,'rgba(50,30,80,.6)');c.restore()};
const SM=process.env.PHONE=='smart';let m;const who=(ch,x,q,p,o={})=>{sh(x,q.y,q.s);G.lit(()=>human(ch,{x,y:q.y,s:q.s,shadow:0,...f(p)}),m,o)};
const end=(st,g,o={})=>{const x=L.ctx;x.setTransform(1,0,0,1,0,0);G.pollen(W,H,g,m,{n:46});G.sparks(W,H,g,m,{n:18});return st.light(g,{rays:.5,soft:.3,vignette:.36,...o})};
const mk=()=>new Stage({W,H,homeX:1300,homeY:960,worldW:2600,worldH:1920,margin:0});
function lockerShot(g){m=G.MOOD.golden;const st=mk();st.begin({x:1330,y:1090,z:1.22});st.draw(Q.locker(),1);st.depth(1);
 who(kit('mate',BLUE),1010,Q.at(4.75),{turn:.55,look:[.8,-.1],brow:.9,open:1,mouth:.35,round:1,smile:.1,armL:{to:[-60,-560],pose:'flat'}});
 who(kit('mateB',BLUE),1640,Q.at(4.6),{turn:-.6,look:[-.8,-.05],brow:.8,browR:.3,open:.98,smile:.5,mouth:.15,armR:{to:[34,-650],pose:'flat',rot:0}});
 who(kit('star',BLUE),1320,Q.at(3.75),{turn:-.25,look:[-.6,-.25],headRot:.07,brow:.6,browR:.5,open:.8,smile:.7,mouth:.75,armL:{to:[-212,-560],pose:'open',rot:-.1,b:1},armR:{to:[112,-884],pose:'grip',b:1,hold(p){const c=L.ctx;c.save();c.translate(p[0]-16,p[1]-22);c.rotate(-.12);(SM?Q.smart(.86,{side:'back'}):Q.phone(.66,{side:'back'}));c.restore()}}});
 return end(st,g)}
const soft=(()=>{let v;return()=>v||(v=layer(2600,1920,x=>x.drawImage(Q.locker(),0,0),{blur:15}))})();
function phoneClose(g,peel=1,glow=1){m=G.MOOD.golden;const {hand,SKIN,grad}=require('../characters/human');const st=mk();st.begin({x:1330,y:1000,z:1.5});st.draw(soft(),1);const y=L.ctx;y.setTransform(1,0,0,1,0,0);G.bokeh(W,H,g,m,{n:12,size:56,alpha:.26});
 G.lit(()=>{const c=L.ctx;c.save();c.translate(560,900);c.rotate(.06);
  // fingers behind, phone, thumb in front
  const p=SKIN.tan,sk={shade:'rgba(84,44,38,.5)',ol:4,olc:'#3a1c20',sx:26,sb:60,lx:10,lb:26};
  // forearm, wrist and palm are one shape, going up behind the phone
  K.shape(K.P('M-330 1200 C-270 960 -190 760 -118 610 C-150 540 -196 430 -186 300 L-100 180 H190 L214 330 C214 470 150 560 92 640 C40 800 -20 980 -60 1200Z'),{...sk,fill:grad(-260,0,170,0,p[0],p[1],p[2]),detail(){K.strand(-100,628,-20,664,74,636,5,p[3],.35);K.strand(-92,650,-20,684,62,662,4,p[3],.25);blob(-40,520,130,90,'rgba(84,44,38,.28)')}});
  SM?Q.smart(4.3,{peel,glow}):Q.phone(4.3,{peel,glow});
  // the thumb lies along the near side
  K.shape(K.P('M-186 470 C-214 380 -212 280 -190 200 C-180 166 -138 164 -128 200 C-120 260 -124 320 -128 380 C-130 420 -140 470 -150 500Z'),{...sk,fill:grad(-210,0,-120,0,p[0],p[1],p[2]),sx:10,sb:26,detail(){K.strand(-196,330,-168,342,-134,330,3.4,p[3],.35)}});K.shape(K.P('M-180 210 C-178 184 -146 182 -142 208 C-140 228 -144 246 -148 252 Q-162 258 -174 252 C-180 240 -182 226 -180 210Z'),{fill:'#ffd9c4',ol:1.6,olc:'#7a4038',sx:2,sb:5,rim:null});
  // four finger tips come round the far side
  for(let i=0;i<4;i++){const Y=40+i*82,x=212-i*3;K.shape(K.P(`M${x} ${Y-34} C${x-44} ${Y-38} ${x-84} ${Y-26} ${x-84} ${Y} C${x-84} ${Y+28} ${x-44} ${Y+38} ${x} ${Y+36} Q${x+16} ${Y} ${x} ${Y-34}Z`),{fill:grad(x-80,Y-30,x+10,Y+36,p[0],p[1],p[2]),shade:'rgba(84,44,38,.5)',ol:3.6,olc:'#3a1c20',sx:6,sy:8,sb:22,lx:4,lb:10});K.shape(K.P(`M${x-80} ${Y-13} q-4 14 2 27 q20 3 27 -3 q5 -10 0 -23 q-10 -6 -29 -1Z`),{fill:'#ffd9c4',ol:1.6,olc:'#7a4038',sx:2,sb:5,rim:null})}
  c.restore()},m,{size:.9});
 return end(st,g)}
function dressShot(g){m=G.MOOD.dusk;m={...m,rim:'#ffe0b0'};const st=mk();st.begin({x:1265,y:1090,z:1.2});st.draw(Q.dressing(),1);st.depth(1);
 who(cast.boss,985,Q.at(4.15),{turn:.5,look:[.8,.05],anger:1,brow:-.7,open:.85,smile:-.8,mouth:.6,grit:1,flush:.8,lean:.05,armL:{to:[-104,-520],pose:'grip'},armR:{to:[330,-690],pose:'point',rot:-.12}});
 who(cast.star,1540,Q.at(3.95),{turn:-.5,look:[-.75,-.35],up:.2,headRot:-.1,brow:1.1,anger:-.8,open:1,smile:-.15,armL:{to:[-20,-640],pose:'flat',rot:0},armR:{to:[118,-450],pose:'relax'}});
 return end(st,g,{rays:.3})}
function trainShot(g){m=G.MOOD.morning;const st=mk();st.begin({x:1180,y:960,z:1});st.draw(Q.trainFar(),.9);st.draw(Q.train(),1);st.depth(1);
 who(kit('mateB',TRAIN),790,T.at(15),{turn:.4,look:[.5,0],footL:[-60,-8,-1,.1],footR:[60,-60,1,.5],armL:{to:[-100,-600],pose:'grip'},armR:{to:[90,-560],pose:'grip'}},{halo:.2});
 who(kit('rival',{...TRAIN,front:'none'}),1010,T.at(9.5),{turn:.4,look:[.7,.2],smile:.6,mouth:.2,lean:-.05,footL:[-34,0,-1],footR:[86,-34,1,.2],armL:{to:[-150,-456],pose:'relax',b:1},armR:{to:[236,-600],pose:'open',rot:-.1}});
 G.lit(()=>T.ball(1105,1500,24,.8),m,{halo:.2});
 who(kit('star',TRAIN),1370,{y:1790,s:.95},{turn:-.55,look:[-.75,.5],brow:1,open:1.05,smile:-.55,mouth:.25,lean:.07,headRot:.05,footL:[-46,0,-1],footR:[60,0,1],armL:{to:[-164,-462],pose:'open',b:1},armR:{to:[-6,-630],pose:'flat',rot:0}});
 N.tufts([...Array(12)].map((_,i)=>({x:1200+i*32,y:1800+((i*37)%5)*3,w:70,h:20,n:26,seed:40+i})),g);
 return end(st,g,{warm:.12})}
module.exports={phoneClose,lockerShot,dressShot,trainShot};
if(require.main===module){const c=createCanvas(3240,1920),x=c.getContext('2d');[lockerShot,q=>phoneClose(q,0,0),q=>phoneClose(q,1,1)].forEach((q,i)=>x.drawImage(q(1+i),i*1080,0));require('fs').writeFileSync('star/still'+(SM?4:3)+'.jpg',c.toBuffer('image/jpeg',92))}
