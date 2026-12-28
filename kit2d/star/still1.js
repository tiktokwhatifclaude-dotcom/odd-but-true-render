const K=require('../core/lib');const {L,createCanvas,blob}=K;const G=require('../core/light'),{Stage,layer}=require('../core/stage'),N=require('../core/nature');const {human}=require('../characters/human'),cast=require('../characters/cast'),T=require('./stadium');
const W=1080,H=1920,m=T.m,st=new Stage({W,H,homeX:1000,homeY:960,worldW:T.W,worldH:T.H,margin:0});const f=p=>({...p,armL:{to:[-116,-446],pose:'relax',...p.armL,front:1},armR:{to:[116,-446],pose:'relax',...p.armR,front:1}});
const sh=(x,y,s)=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';blob(x+90*s,y+2,250*s,20*s,'rgba(50,30,80,.6)');c.restore()};
const who=(k,x,y,s,p,sx=x)=>{sh(sx,y,s);G.lit(()=>human(cast[k],{x,y,s,shadow:0,...f(p)}),m,s<.25?{rim:.35,wide:.2,halo:0,shade:.35,tint:.1}:{})};
const SOFT=o=>layer(T.W,T.H,x=>{x.drawImage(T.far(),0,0);x.drawImage(T.stand(),0,0);x.drawImage(T.pitch(),0,0)},{blur:o});let B;
function shot(g,cam,close){st.begin(cam);if(close){B=B||SOFT(5);st.draw(B,1)}else{st.draw(T.far(),.9);st.draw(T.stand(),1);st.draw(T.pitch(),1)}st.depth(1);
 const P=(k,X,Z,p)=>{if(close)return;const q=T.at(Z);who(k,X,q.y,q.s,p)};
 P('goalie',850,47,{turn:-.1,look:[.2,0],armL:{to:[-140,-520],pose:'open'},armR:{to:[140,-520],pose:'open'},footL:[-60,0,-1],footR:[64,0,1]});
 P('rival',745,24,{turn:.6,look:[.7,0],armL:{to:[-88,-505],pose:'grip'},armR:{to:[88,-505],pose:'grip'}});
 P('mateB',575,9.6,{turn:.6,look:[.75,.05],brow:.8,browR:.2,open:.95,mouth:.3,round:1,smile:-.2,armL:{to:[-88,-505],pose:'grip'},armR:{to:[88,-505],pose:'grip'}});
 {const x=1392,{y,s}=T.at(7);sh(x,y,s);G.lit(()=>human(cast.physio,{x,y,s,shadow:0,...f({turn:-.65,look:[-.8,.1],lean:-.13,brow:.8,open:.98,mouth:.5,smile:-.1,sway:-.3,footL:[-92,-14,-1,-.25],footR:[104,-66,-1,.7],kneeL:1,kneeR:-1,armL:{to:[-128,-560],pose:'relax'},armR:{to:[142,-452],pose:'grip',hold(p){const c=L.ctx;c.save();c.translate(p[0]+4,p[1]+16);c.rotate(.13);T.bag();c.restore()}}})}),m)}
 who('star',1080,1800,.98,{turn:-.3,look:[.85,.05],lean:.06,headRot:-.1,brow:-.1,browR:1.15,open:.7,smile:.7,smirk:2.6,bodyTurn:.25,sway:.2,footL:[-26,0,-1],footR:[92,-112,1,.55],kneeR:-1,armL:{to:[-182,-478],pose:'open',rot:-.15,b:1},armR:{to:[112,-446],pose:'grip',rot:.35}},1060);
 G.lit(()=>T.ball(800,1772,38,.4),m,{halo:.3});
 const tf=[...Array(12)].map((_,i)=>({x:800+i*36,y:1812+((i*37)%5)*3,w:70,h:20,n:26,seed:40+i}));N.tufts(tf,g);
 const x=L.ctx;x.setTransform(1,0,0,1,0,0);if(close)G.bokeh(W,H,g,m,{n:12,size:50,alpha:.24});G.pollen(W,H,g,m,{n:80});G.sparks(W,H,g,m,{n:22});return st.light(g,{rays:.5,soft:.3,vignette:.34})}
module.exports={shot};
const c=createCanvas(2160,1920),x=c.getContext('2d');console.time('s');x.drawImage(shot(1,{x:1000,y:960,z:1}),0,0);x.drawImage(shot(2,{x:1080,y:1010,z:2.1},1),1080,0);console.timeEnd('s');require('fs').writeFileSync('star/still1.jpg',c.toBuffer('image/jpeg',92));
