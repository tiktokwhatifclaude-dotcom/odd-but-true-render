const K=require('../core/lib');const {L,createCanvas,blob,line,P,strand}=K;const G=require('../core/light'),{Stage,layer}=require('../core/stage'),M=require('../core/motion');const {human}=require('../characters/human'),cast=require('../characters/cast'),R=require('./rink');
const W=1080,H=1920,m=R.m,st=new Stage({W,H,homeX:1300,homeY:960,worldW:2600,worldH:1920,margin:0});
const HOME={type:'shirt',hockey:1,front:'none',top:R.RED,trim:R.CREAM,band:R.ICE,sleeve:'long',collar:'band',legs:'hockey',pants:'#2c3354',sock:R.RED,shoe:'#2a2228',glove:'#5a3428',lid:R.RED,metal:'#f0dcc0',emblem:()=>R.comet(1.35)},AWAY={...HOME,top:'#f4ecdc',trim:'#2f6a4c',band:'#d9a84c',sock:'#f4ecdc',pants:'#234a38',glove:'#3a2a24',emblem:null};
const kit=(k,o)=>({...cast[k],outfit:o});const ghost=kit('ghostHk',HOME);
const shd=(x,y,s,f=1)=>{const c=L.ctx;c.save();c.globalCompositeOperation='multiply';blob(x+10*s,y+2,230*s,17*s,'rgba(40,70,130,.5)');c.restore()};
// every skater is mirrored in the ice under his blades
// both gloves close round the stick, wherever the body leans. g1,g2 = how far down the stick each hand is
function gripped(p){if(!p.st)return p;const[x0,y0,x1,y1]=p.st,H=p.hipY||0,a=-(p.lean||0),[g1,g2]=p.g||[.09,.36];const q=t=>{const X=K.lerp(x0,x1,t),Y=K.lerp(y0,y1,t)+470-H;return[X*Math.cos(a)-Y*Math.sin(a),X*Math.sin(a)+Y*Math.cos(a)-470]};return{...p,armL:{to:q(g1),rot:0,b:0},armR:{to:q(g2),rot:0,b:0}}}
function skater(ch,x,y,s,p,o={}){p=gripped(p);const draw=()=>{human(ch,{x,y,s,shadow:0,...p});if(p.st){const c=L.ctx;c.save();c.translate(x,y);c.scale(s*(p.flip||1),s);R.stick(...p.st);c.restore();human(ch,{x,y,s,shadow:0,...p,onlyArms:1})}};
 {const c=L.ctx;c.save();c.translate(0,2*y);c.scale(1,-1);const lay=createCanvas(L.W,L.H),q=lay.getContext('2d');q.setTransform(c.getTransform());L.ctx=q;draw();L.ctx=c;c.restore();c.save();const T=c.getTransform();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.2;c.filter='blur(5px)';c.drawImage(lay,0,0);c.restore()}
 shd(x,y,s);G.lit(draw,m,s<.25?{rim:.4,halo:0,shade:.3}:{sun:-1,shade:.34,...o})}
const SK={...M.SIDE,kneeL:-1,kneeR:-1};
function shot(cam,close){st.begin(cam);if(close){close=close===1?(close=[layer(2600,1920,x=>{x.drawImage(R.bowl(),0,0);x.drawImage(R.ice(),0,0)},{blur:6})])[0]:close;st.draw(close,1)}else{st.draw(R.bowl(),1);st.draw(R.ice(),1)}st.depth(1);
 const P2=(k,o,x,z,p)=>{const q=R.at(z);skater(kit(k,o),x,q.y,q.s,{...SK,...p})};
 if(!close){P2('darkHk',AWAY,1296,28.5,{yaw:.05,turn:0,hipY:50,bend:.2,footL:[-70,0,1,0],footR:[76,0,1,0],armL:{to:[-130,-520],rot:0,b:0},armR:{to:[90,-500],rot:0,b:0},st:[60,-560,150,-12],g:[.1,.4]});
  P2('kidHk',AWAY,1560,13.5,{flip:-1,yaw:1,turn:.9,look:[.5,0],hipY:40,bend:.35,lean:.12,brow:1,open:1.05,mouth:.5,round:1,footL:[-90,-20,1,.3],footR:[90,0,1,0],armL:{to:[80,-560],rot:0,b:0},armR:{to:[180,-430],rot:0,b:0},st:[60,-590,330,-10]})}
 P2('vetHk',HOME,1005,7.4,{yaw:.75,turn:1.0,look:[.55,0],hipY:26,bend:.16,brow:1.1,open:1.08,mouth:.7,round:1,smile:-.2,footL:[-46,0,1,0],footR:[70,0,1,0],armL:{to:[20,-560],rot:0,b:0},armR:{to:[150,-440],rot:0,b:0},st:[-4,-590,310,-10]});
 P2('kidHk',HOME,1672,6.6,{flip:-1,yaw:.8,turn:1.0,look:[.55,-.05],hipY:22,bend:.12,brow:1.2,open:1.1,mouth:.35,round:1,smile:-.3,footL:[-50,0,1,0],footR:[64,0,1,0],armL:{to:[10,-560],rot:0,b:0},armR:{to:[140,-430],rot:0,b:0},st:[-14,-590,300,-10]});
 // nobody, skating at full speed
 skater(ghost,1300,1800,.93,{...SK,yaw:.92,turn:1,hipY:92,bend:.62,lean:.2,sway:-.5,footL:[-205,-34,1,.5],footR:[118,0,1,0],armL:{to:[92,-520],rot:0,b:0},armR:{to:[212,-420],rot:0,b:0},st:[70,-560,392,-10],g:[.08,.34],headRot:-.42});
 const c=st.depth(1);for(let i=0;i<60;i++){const r=K.rng(70+i),a=-2.9+r()*1.0,d=r();c.save();const x=1300-196+Math.cos(a)*d*230,y=1786+Math.sin(a)*d*150;blob(x,y,3+r()*9,3+r()*8,'rgba(255,255,255,.9)');c.restore()}
 const x=L.ctx;x.setTransform(1,0,0,1,0,0);if(close)G.bokeh(W,H,2,m,{n:12,size:50,alpha:.22});G.sparks(W,H,2,m,{n:26});return st.light(2,{rays:.35,soft:.28,warm:.06,dust:24,vignette:.42})}
module.exports={shot,HOME,AWAY,skater};
if(require.main===module){const c=createCanvas(2160,1920),x=c.getContext('2d');x.drawImage(shot({x:1320,y:960,z:1}),0,0);x.drawImage(shot({x:1390,y:1130,z:1.95},1),1080,0);require('fs').writeFileSync('hockey/still1.jpg',c.toBuffer('image/jpeg',92))}
