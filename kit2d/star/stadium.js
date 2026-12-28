// the stadium at golden hour: packed stand, roof trusses, floodlights, boards with pictures, goal, mown pitch. 2600 x 1920
const K=require('../core/lib');const {L,rng,lerp,cl,blob,line,shape,P,strand}=K;const N=require('../core/nature'),G=require('../core/light'),Mt=require('../core/materials');const {layer}=require('../core/stage');const {mix,ramp}=N;
const {grad,SKIN,HAIR}=require('../characters/human');const m=G.MOOD.golden,W=2600,H=1920;
const S=(d,f,o={})=>shape(typeof d=='string'?P(d):d,{fill:f,shade:'rgba(40,14,60,.5)',lite:'rgba(255,236,190,.55)',ol:1.8,olc:'#24121c',sx:8,sy:6,sb:16,lx:4,lb:8,...o});
const lazy=f=>{let v;return()=>v||(v=f())};
const SH=['#157a78','#157a78','#1c8f88','#1a6a6c','#ef8a3a','#ef8a3a','#f6ead2','#f6ead2','#e8c056','#4c5f8c'];
// one supporter, about 100 units tall from the seat, all painted, r decides everything
function fan(x,y,s,r,PL){const c=L.ctx,sk=SKIN[['fair','olive','tan','brown','deep','tan'][r()*6|0]],hr=HAIR[['black','brown','black','auburn','grey','blond'][r()*6|0]],top=(PL||SH)[r()*(PL||SH).length|0],up=r();c.save();c.translate(x,y);c.scale(s,s);
 const arm=(k,hx,hy)=>{line(`M${k*22} -34 Q${k*36} ${(-34+hy)/2+4} ${hx} ${hy}`,'#24121c',13);line(`M${k*22} -34 Q${k*36} ${(-34+hy)/2+4} ${hx} ${hy}`,mix(top,'#1a0c2c',k>0?.3:.08),10);blob(hx,hy,0.1,0.1,'rgba(0,0,0,0)');c.fillStyle=sk[1];c.strokeStyle='#3a1c20';c.lineWidth=1.6;c.beginPath();c.arc(hx,hy-3,6.4,0,7);c.fill();c.stroke()};
 S('M-27 8 C-30 -30 -20 -44 0 -45 C20 -44 30 -30 27 8Z',grad(-26,-40,26,0,mix(top,'#fff0c8',.3),top,mix(top,'#1a0c2c',.42)),{ol:1.7,sx:7,sb:12,lx:2,lb:5,detail(){if(r()<.4)for(let i=-2;i<3;i++)line(`M${i*11} -46 V10`,'#fff3dc',3,.55);crease_(r)}});
 S('M-7 -52 h14 v12 q-7 6 -14 0Z',sk[2],{ol:1.2,sx:2,sb:4});
 S('M-18 -72 C-19 -92 19 -92 18 -72 C18 -56 10 -48 0 -48 C-10 -48 -18 -56 -18 -72Z',grad(-18,-90,18,-50,sk[0],sk[1],sk[2]),{ol:1.6,sx:5,sb:9,lx:2,lb:4});
 const lk=(r()-.5)*3+1;for(const k of[-1,1]){c.fillStyle='#fbf3ea';c.beginPath();c.ellipse(k*7+lk,-70,4,3.1,0,0,7);c.fill();c.fillStyle='#2a1512';c.beginPath();c.arc(k*7+lk*1.5,-69.6,2.1,0,7);c.fill();line(`M${k*7+lk-4.4} -72 q4.4 -3.4 8.8 0`,'#2a1512',1.3);line(`M${k*7+lk-5} -78 q5 -3 10 0`,hr[1],2)}line(`M${lk-1} -66 q3 3 0 4`,sk[3],1.2,.7);
 if(r()<.45){S(`M${lk-6} -58 q6 -1 12 0 q-1 7 -6 7 q-5 0 -6 -7Z`,'#5a1a22',{ol:1,sx:0,sb:2,rim:null,lite:null})}else line(`M${lk-5} -57 q5 4 10 0`,'#6a2a2a',1.6);
 const hk=r();if(hk<.2)S('M-20 -78 C-20 -100 20 -100 20 -78 Q0 -84 -20 -78Z M-4 -81 q18 -4 30 5 q-14 2 -28 -1Z',mix(top,'#fff0c8',.1),{ol:1.6,sx:4,sb:7});else if(hk<.23)S('M-32 -80 C-26 -86 -20 -84 -17 -84 C-16 -102 16 -102 17 -84 C22 -84 28 -86 32 -80 C20 -72 -20 -72 -32 -80Z','#e8cf98',{ol:1.6,sx:4,sb:7});else{S(`M-20 -66 C-24 -100 24 -100 20 -66 C17 -76 14 -81 8 -83 C-2 -80 -12 -82 -20 -66Z`,grad(-20,-96,20,-66,hr[3],hr[1],hr[0]),{ol:1.6,sx:4,sb:7,detail(){for(let i=0;i<12;i++)line(`M${-16+i*3} -96 q-2 14 -3 26`,hr[i%2?0:2],1,.5)}})}
 if(up<.22){arm(-1,-26,-84-r()*14);arm(1,28,-86-r()*14)}else if(up<.36)arm(1,30,-92);else if(up<.5){// scarf held out
  const k=PL?[PL[0],'#fff3dc']:r()<.5?['#157a78','#ef8a3a']:['#ef8a3a','#fff3dc'];arm(-1,-34,-66);arm(1,34,-66);c.save();for(let i=0;i<8;i++)S(`M${-40+i*10} ${-66+Math.sin(i/7*3.14)*9} h10 v13 h-10Z`,k[i%2],{ol:1.1,sx:1,sb:3,lx:1,lb:2,rim:null});c.restore()}
 c.restore()}
const crease_=r=>{for(let i=0;i<3;i++){const x=(r()-.5)*36;strand(x,-6,x+3,-16,x+6,-28,2,'#1c0a2c',.3)}};
// REAL MEASURES. Everything on the ground is placed in metres and seen by one camera: eye 1.45 m up, looking straight at the goal.
// X across (0 = middle of the goal), Y up, Z away from the lens. The goal line is 48 m away.
const F=2176,EYE=1.45,CX=790,HZ=1010,GL=48;const pr=(X,Y,Z)=>[CX+X*F/Z,HZ-(Y-EYE)*F/Z],px=Z=>F/Z;
const poly=q=>'M'+q.map(a=>pr(...a).map(v=>v.toFixed(1)).join(' ')).join(' L')+'Z';
// where a person stands: metres away -> feet y and drawing scale
const at=Z=>({y:HZ+EYE*F/Z,s:3.92/Z});
const SL=-20,SR=44,Z0=56,ROWS=21,rowZ=i=>Z0+1.2+i*1.02,rowY=i=>1.75+i*.74; // the stand behind the goal
const far=lazy(()=>layer(W,H,()=>{G.gradientSky(W,1060,m,[.06,.95]);G.cirrus(W,560,m);G.cumulus(1750,430,900,330,m,{seed:12,peak:.4,alpha:.95});G.cumulus(330,560,620,330,m,{seed:4,peak:.62});N.landscape(W,960,1080,{seed:5,rows:6,treeMax:30,haze:m.haze})}));
function pylon(X,Z,h){const c=L.ctx,k=px(Z),[x,y]=pr(X,0,Z),yt=pr(X,h,Z)[1],n=14,wd=u=>lerp(1.5,.6,u)*k;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,ya=lerp(y,yt,a),yb=lerp(y,yt,b);for(const q of[-1,1]){for(const[co,w]of[['#2a1a28',5.4],['#a898a8',3]]){line(`M${x-q*wd(a)} ${ya} L${x+q*wd(b)} ${yb}`,co,w*.7);line(`M${x+q*wd(a)} ${ya} L${x+q*wd(b)} ${yb}`,co,w)}}}
 const w=3.4*k,hh=4.4*k;S(`M${x-w} ${yt-hh} H${x+w} V${yt} H${x-w}Z`,grad(x-w,yt-hh,x+w,yt,'#8a7c8c','#5c5064','#2c2438'),{ol:2});for(let i=0;i<5;i++)for(let j=0;j<4;j++){const X1=x-w+(i+.5)*w*.4,Y1=yt-hh+(j+.5)*hh/4,r=.42*k;S(`M${X1-r} ${Y1} a${r} ${r} 0 1 0 ${2*r} 0 a${r} ${r} 0 1 0 ${-2*r} 0Z`,'#fff6d2',{ol:1.3,sx:1,sb:3});blob(X1,Y1,r*.8,r*.8,'rgba(255,255,246,.95)')}
 c.save();c.globalCompositeOperation='screen';blob(x,yt-hh/2,w*3.4,hh*2.2,'rgba(255,226,150,.55)');c.restore()}
// boards: only the club's own things. ball, crest, cup, boot
function bBall(x,y,r){ballArt(x,y,r)}
const crest=(x,y,k)=>{S(`M${x-15*k} ${y-16*k} Q${x} ${y-23*k} ${x+15*k} ${y-16*k} V${y+3*k} Q${x+13*k} ${y+15*k} ${x} ${y+21*k} Q${x-13*k} ${y+15*k} ${x-15*k} ${y+3*k}Z`,grad(x-14*k,y-18*k,x+14*k,y+18*k,'#fff6d8','#f0c65a','#9a6420'),{ol:1.4,sx:2,sb:4,lx:1,lb:2});S(`M${x-14*k} ${y-6*k} H${x+14*k} V${y+3*k} H${x-14*k}Z`,'#157a78',{ol:0,rim:null,sb:3})};
const cup=(x,y,k)=>{for(const q of[-1,1])line(`M${x+q*10*k} ${y-13*k} q${q*13*k} 1 ${q*1*k} ${15*k}`,'#24121c',4*k),line(`M${x+q*10*k} ${y-13*k} q${q*13*k} 1 ${q*1*k} ${15*k}`,'#e8b84c',2.2*k);S(`M${x-12*k} ${y-18*k} H${x+12*k} Q${x+11*k} ${y+5*k} ${x+3*k} ${y+7*k} V${y+13*k} H${x+9*k} V${y+18*k} H${x-9*k} V${y+13*k} H${x-3*k} V${y+7*k} Q${x-11*k} ${y+5*k} ${x-12*k} ${y-18*k}Z`,grad(x-12*k,0,x+12*k,0,'#fff2bc','#dca640','#83501c'),{ol:1.4,sx:2,sb:4,lx:1,lb:2})};
const part=k=>lazy(()=>layer(W,H,()=>{const r=rng(21),c=L.ctx,BS=k=='base',TP=k=='top',FN=k=='f0'?0:k=='f1'?1:-1;if(BS){pylon(-14.5,84,31);pylon(26,84,31)}
 const Zt=rowZ(ROWS-1)+1.2,Yt=rowY(ROWS-1)+.6,RY=17.4,RZ=59,BY=19.8;
 // back wall under the roof
 if(BS)S(poly([[SL,Yt-1,Zt],[SL,BY,Zt],[SR,BY,Zt],[SR,Yt-1,Zt]]),grad(0,pr(0,BY,Zt)[1],0,pr(0,Yt,Zt)[1],'#3a2a4c','#6a5470'),{ol:1.4,sb:10});
 // concrete terraces, one real step for each row, back to front
 for(let i=ROWS-1;i>=0;i--){const z=rowZ(i),y=rowY(i),k=px(z);const A=pr(SL,y,z),B=pr(SR,y,z),D=pr(SR,y-.74,z)[1];
  if(BS)S(`M${A[0]} ${A[1]} H${B[0]} V${D+2} H${A[0]}Z`,grad(0,A[1],0,D,'#cdb6ac','#8d7884'),{ol:1,sx:0,sy:3,sb:5,lb:2,lx:0,ly:1});
  for(let X=SL+.6;X<SR-.3;X+=.78){const g=((X-SL)%10.6);if(g<1.35)continue; // aisles
   if(r()<.025)continue;const q=pr(X+(r()-.5)*.12,y+.1,z),sd=r()*1e9|0;if(FN==(Math.round((X-SL)/.78)+i)%2)fan(q[0],q[1]+4,k*.0112*(.94+(sd%100)/830),rng(sd))}
  if(TP){}else{}c.save();c.globalAlpha=FN>=0?0:.015;c.fillStyle='#ffd9a0';c.fillRect(pr(SL,0,z)[0],pr(0,y+1.2,z)[1],2*W,k*1.4);c.restore()}
 // stairs in the aisles
 if(BS)for(let X=SL+.05;X<SR;X+=10.6)for(let i=ROWS-1;i>=0;i--)for(const h of[0,.37]){const z=rowZ(i)-(h?0:.5),y=rowY(i)-h,a=pr(X+.12,y,z),b=pr(X+1.12,y,z),h2=.37*px(z);S(`M${a[0]} ${a[1]} H${b[0]} V${b[1]+h2+1} H${a[0]}Z`,grad(0,a[1],0,a[1]+h2,'#f6e2c4','#a88c8c'),{ol:.9,sx:0,sy:1,sb:2,lb:1,lx:0})}
 if(!TP)return;
 for(let X=SL+5.95;X<SR;X+=10.6){const z=66.8,a=pr(X,rowY(8)+.05,z),b=pr(X,18.4,z);S(`M${a[0]-6} ${a[1]} V${b[1]} H${a[0]+6} V${a[1]}Z`,Mt.metalFill(a[0]-6,0,a[0]+6,0,'steel'),{ol:1.5});S(`M${a[0]-13} ${a[1]-9} h26 v12 h-26Z`,'#b8a4a4',{ol:1.4})}
 // two club flags held up by fans
 if(0)for(const[X,i,k,a]of[[-6.6,12,.62,-.1],[13.4,8,.68,.08],[24.5,11,.6,-.1]]){const q=pr(X,rowY(i)+.8,rowZ(i));c.save();c.translate(...q);c.rotate(a);c.scale(k,k);line('M0 20 V-150','#2a1512',8);line('M-1 20 V-150','#c99a5c',5);const f='M4 -148 C60 -176 110 -116 210 -146 C216 -96 206 -56 212 -14 C120 14 70 -46 4 -18Z';S(f,grad(0,-150,210,0,'#2aa39c','#157a78','#0c4a52'),{ol:2.2,sx:14,sb:30,detail(){S('M0 -106 C60 -134 110 -74 214 -104 V-58 C110 -30 60 -90 0 -62Z','#ef8a3a',{ol:0,rim:null});for(let i=0;i<4;i++)strand(30+i*50,-150,44+i*50,-80,28+i*50,-10,8,'#08282f',.25)}});crest(108,-82,1.5);c.restore()}
 // columns, then the roof seen from below: ribs run from the back wall to the front edge
 S(poly([[SL-1,RY,RZ],[SL-1,BY,Zt],[SR+1,BY,Zt],[SR+1,RY,RZ]]),grad(0,pr(0,RY,RZ)[1],0,pr(0,BY,Zt)[1],'#a8705a','#4c3250'),{ol:1.6,sx:0,sb:10,detail(){for(let X=SL;X<=SR;X+=1.32){const a=pr(X,RY,RZ),b=pr(X,BY,Zt),w=X*10%53<13?4:1.6;line(`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`,'#2a1428',w,.6);line(`M${a[0]-1.5} ${a[1]} L${b[0]-1.5} ${b[1]}`,'#ffdca0',.9,.45)}for(const u of[.35,.7]){const z=lerp(RZ,Zt,u),y=pr(0,lerp(RY,BY,u),z)[1];line(`M0 ${y} H${W}`,'#2a1428',3,.55)}}});
 {const a=pr(SL-1,RY,RZ),b=pr(SR+1,RY+1.5,RZ);S(`M${a[0]} ${a[1]} V${b[1]} H${b[0]} V${a[1]}Z`,grad(0,b[1],0,a[1],'#ffb067','#ef8a3a','#a8522e'),{ol:2,sx:0,sy:7,sb:12,detail(){for(let x=a[0];x<b[0];x+=17)line(`M${x} ${b[1]} V${a[1]}`,'#6a2c26',1.3,.4),line(`M${x+2} ${b[1]} V${a[1]}`,'#ffe6b4',1,.4)}});S(`M${a[0]-3} ${a[1]-3} H${b[0]+3} V${a[1]+6} H${a[0]-3}Z`,'#fff0d2',{ol:1.4,sx:0,sb:3});S(`M${a[0]-3} ${b[1]-5} H${b[0]+3} V${b[1]+4} H${a[0]-3}Z`,'#fff0d2',{ol:1.4,sx:0,sb:3});
  for(let X=SL+1;X<SR;X+=5.3){const p=pr(X,RY+1.6,RZ),q=p[1]-88,k=((X-SL)/5.3|0)%2;line(`M${p[0]} ${p[1]} V${q}`,'#2a1512',4.4);line(`M${p[0]-1} ${p[1]} V${q}`,'#e2c08a',2.2);S(`M${p[0]+2} ${q+2} q20 -9 52 3 q-5 14 1 30 q-28 10 -53 -2Z`,k?'#157a78':'#ef8a3a',{ol:1.5,detail(){line(`M${p[0]} ${q+18} q24 -8 58 4`,'#fff3dc',7,.95)}})}}
 // shade under the roof, sun on the left end
 c.save();c.clip(P(poly([[SL,1,Z0],[SL,BY,Zt],[SR,BY,Zt],[SR,1,Z0]])));{const t=pr(0,BY,Zt)[1],g=c.createLinearGradient(0,t,0,t+260);g.addColorStop(0,'rgba(44,18,66,.6)');g.addColorStop(1,'rgba(44,18,66,0)');c.fillStyle=g;c.fillRect(0,t,W,260);const h=c.createLinearGradient(0,0,1300,0);h.addColorStop(0,'rgba(255,206,120,.3)');h.addColorStop(1,'rgba(255,206,120,0)');c.fillStyle=h;c.fillRect(0,0,1300,1100)}c.restore();
 // front wall of the stand with the fence on top (the one he will jump)
 {const a=pr(SL,0,Z0),b=pr(SR,1.45,Z0),k=px(Z0);S(`M${a[0]} ${a[1]} V${b[1]} H${b[0]} V${a[1]}Z`,grad(0,b[1],0,a[1],'#e8d2b8','#a88c8c'),{ol:1.6,sx:0,sb:8});const t=pr(0,2.5,Z0)[1];for(let X=SL;X<=SR;X+=.55){const x=pr(X,0,Z0)[0];line(`M${x} ${b[1]} V${t}`,'#2a1a28',2.4);line(`M${x-.6} ${b[1]} V${t}`,'#d8ccd4',1)}line(`M${a[0]} ${t} H${b[0]}`,'#2a1a28',5);line(`M${a[0]} ${t-.8} H${b[0]}`,'#efe4e4',2.6)}
}));
const BASE=part('base'),F0=part('f0'),F1=part('f1'),TOP=part('top');
const stand=lazy(()=>layer(W,H,x=>{for(const q of[BASE,F0,F1,TOP])x.drawImage(q(),0,0)}));
// living crowd: two halves bounce against each other. e = excitement 0..1
function crowd(st,g,e=.5){st.draw(BASE(),1);st.draw(F0(),1,0,-Math.abs(Math.sin(g*(4+e*3)))*7*e);st.draw(F1(),1,0,-Math.abs(Math.sin(g*(4.6+e*3)+1.3))*7*e);st.draw(TOP(),1);const c=st.depth(1);for(const[X,i,k,ph]of[[-6.6,12,.62,0],[13.4,8,.68,2],[24.5,11,.6,4]]){const q=pr(X,rowY(i)+.8,rowZ(i));flag(q[0],q[1],k,.16*Math.sin(g*2.1+ph),g+ph)}
 if(e>.3)for(let i=0;i<7;i++){const r=rng(900+i+Math.floor(g*3+i*.37)*13),X=SL+3+r()*40,j=r()*18|0,u=(g*3+i*.37)%1;if(u<.22&&r()<.7){const q=pr(X,rowY(j)+.8,rowZ(j));L.ctx.save();L.ctx.globalCompositeOperation='screen';blob(q[0],q[1],26*(1-u*4),26*(1-u*4),'rgba(255,255,255,.95)');L.ctx.restore()}}}
function flag(x,y,k,a,t){const c=L.ctx;c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);line('M0 20 V-150','#2a1512',8);line('M-1 20 V-150','#c99a5c',5);const w=q=>Math.sin(t*5-q*.02)*q*.07;const top=[],bot=[];for(let q=0;q<=210;q+=15){top.push([4+q,-148+w(q)]);bot.push([4+q,-18+w(q)])}const ln=o=>o.map(v=>v.join(' ')).join(' L');const band=(a0,b0)=>'M'+ln(top.map(v=>[v[0],v[1]+130*a0]))+' L'+ln(top.map(v=>[v[0],v[1]+130*b0]).reverse())+'Z';S(band(0,1),grad(0,-150,210,0,'#2aa39c','#157a78','#0c4a52'),{ol:2.2,sx:14,sb:30,detail(){S(band(.33,.67),'#ef8a3a',{ol:0,rim:null})}});crest(108,-83+w(104),1.5);c.restore()}
const T_cup=(x,y)=>ballArt(x,y,38);
// painted number board on the roof. a,b 0..9, flip 0..1 turns the second plate
function board(a,b,flip=1,prev=1,one=0){const D={3:'M-26 -44 H26 V44 H-26 M-26 0 H26',0:'M-26 -44 H26 V44 H-26Z',2:'M-26 -44 H26 V0 H-26 V44 H26',1:'M0 -44 V44'};const c=L.ctx,[x,y]=pr(7.2,24.4,60);for(const q of[-150,150]){line(`M${x+q} ${y+90} V${y+235}`,'#2a1a28',16);line(`M${x+q-1} ${y+90} V${y+235}`,'#a898a8',10)}Mt.wood(P(`M${x-214} ${y-104} H${x+214} V${y+104} H${x-214}Z`),{planks:4,col:'#157a78',seed:3});S(`M${x-196} ${y-122} H${x+196} V${y-100} H${x-196}Z`,'#ef8a3a',{});crest(x-160,y,2.1);if(!one)S(`M${x+146} ${y-44} H${x+178} V${y+20} Q${x+162} ${y+44} ${x+146} ${y+20}Z`,'#8c2f45',{ol:2});if(one)T_cup(x+162,y);for(const[k,n,f]of one?[[0,b,flip]]:[[-64,a,1],[64,b,flip]]){c.save();c.translate(x+k,y);c.scale(1,Math.max(.04,Math.abs(Math.cos((1-f)*Math.PI))));S('M-52 -74 H52 V74 H-52Z','#fff6e0',{ol:3,sx:4,sb:10});line(D[f<.5?prev:n],'#2a1a28',17);c.restore()}if(!one)for(const q of[-12,12]){c.fillStyle='#fff6e0';c.beginPath();c.arc(x,y+q*1.4,6,0,7);c.fill()}}
const pitch=lazy(()=>layer(W,H,x=>{const c=L.ctx,r=rng(9),yS=pr(0,0,Z0)[1];
 N.grass(W,()=>yS,H,{h0:3,h1:48,n:60000});
 // the mower went across the field: bands of 5.5 m, thinner and thinner towards the goal
 {const b=layer(W,H,q=>{for(let i=0;i<9;i++){const za=6.5+(9-i)*5.5,zb=za-5.5,A=pr(0,0,za)[1],B=pr(0,0,zb)[1];q.fillStyle=i%2?'rgba(20,56,30,.27)':'rgba(255,240,150,.13)';q.fillRect(-40,A,W+80,B-A)}},{blur:4});c.save();c.beginPath();c.rect(0,yS,W,H);c.clip();c.drawImage(b,0,0);c.restore()}
 // field markings, true size: white lines 12 cm wide
 c.save();c.globalAlpha=.9;const bar=q=>{c.fillStyle='#fffaf0';c.fill(P(poly(q)))};const hor=(x0,x1,z,w=.2)=>bar([[x0,0,z+w/2],[x1,0,z+w/2],[x1,0,z-w/2],[x0,0,z-w/2]]),ver=(X,z0,z1,w=.13)=>bar([[X-w/2,0,z0],[X+w/2,0,z0],[X+w/2,0,z1],[X-w/2,0,z1]]);
 hor(-34,34,GL,.4);hor(-9.16,9.16,GL-5.5,.6);for(const q of[-1,1]){ver(q*9.16,GL,GL-5.5);ver(q*20.16,GL,GL-16.5);ver(q*34,GL,2)}hor(-20.16,20.16,GL-16.5,.55);
 {const p=pr(0,0,GL-11);c.beginPath();c.ellipse(p[0],p[1],5,1.6,0,0,7);c.fill();const a=new K.Path2D(),z0=GL-11,al=Math.acos(5.5/9.15);const inn=[],out=[];for(let i=0;i<=40;i++){const t=lerp(-al,al,i/40);out.push(pr(Math.sin(t)*9.4,0,z0-Math.cos(t)*9.4));inn.push(pr(Math.sin(t)*8.9,0,z0-Math.cos(t)*8.9))}out.forEach((v,i)=>i?a.lineTo(...v):a.moveTo(...v));inn.reverse().forEach(v=>a.lineTo(...v));a.closePath();c.fill(a)}
 c.restore();
 // boards of the club, 4 m behind the goal line
 {const z=GL+4,k=px(z);let i=0;for(let X=-22;X<44;X+=5.6,i++){const a=pr(X,0,z),b=pr(X+5.5,1.05,z),q=i%4,col=['#157a78','#f6ead2','#ef8a3a','#157a78'][q],w=b[0]-a[0],my=(a[1]+b[1])/2;S(`M${a[0]} ${a[1]} V${b[1]} H${b[0]} V${a[1]}Z`,grad(a[0],b[1],b[0],a[1],mix(col,'#fff0c8',.25),col,mix(col,'#1a0c2c',.28)),{ol:1.7,sx:3,sb:7});for(let j=0;j<4;j++){const xx=a[0]+w*(j+.5)/4;if(q==0)j%2?ballArt(xx,my,12.5):crest(xx,my,.72);if(q==1)crest(xx,my,.72);if(q==2)ballArt(xx,my,12.5);if(q==3)j%2?crest(xx,my,.72):cup(xx,my,.72)}}blob(CX,pr(0,0,z)[1]+2,2200,5,'rgba(30,20,60,.35)')}
 // the goal: 7.32 x 2.44 m, net box behind it, everything projected
 {const g=GL,b=GL+2.1,l=-3.66,R=3.66,h=2.44,ln=(p,q,w=1,a=.6)=>{const u=pr(...p),v=pr(...q);line(`M${u[0]} ${u[1]} L${v[0]} ${v[1]}`,'#fff',w,a)};for(let i=0;i<=30;i++){const X=lerp(l,R,i/30);ln([X,h-.05,b-.9],[X,0,b],.95,.62);ln([X,h,g],[X,h-.05,b-.9],.9,.6)}for(let i=0;i<=11;i++){const y=h*i/11;ln([l,y,lerp(b,b-.9,i/11)],[R,y,lerp(b,b-.9,i/11)],.95,.6);for(const X of[l,R])ln([X,y,g],[X,y,lerp(b,b-.9,i/11)],.9,.55)}
  const A=pr(l,0,g),B=pr(l,h,g),D=pr(R,h,g),E=pr(R,0,g),d=`M${A[0]} ${A[1]} V${B[1]} H${D[0]} V${E[1]}`;line(d,'#2a1a28',9);line(d,'#d6cad2',6.4);c.save();c.translate(-1,-1);line(d,'#fffdf6',3.2);c.restore();for(const q of[A,E])blob(q[0]+16,q[1]+2,24,3,'rgba(40,30,70,.5)')}
 for(let i=0;i<1100;i++){const X=r()*W,Y=1420+r()*480;strand(X,Y,X+2,Y-7,X+(r()-.5)*8,Y-16,1.5,r()<.5?'#5d8a34':'#8db84c',.6)}
 {const g=c.createLinearGradient(0,0,1500,0);g.addColorStop(0,'rgba(255,214,120,.32)');g.addColorStop(1,'rgba(255,214,120,0)');c.fillStyle=g;c.fillRect(0,yS,W,H)}
}));

function ballArt(x,y,s){ball(x,y,s,.3,1)}
function ball(x,y,s,rot=0,flat=0){const c=L.ctx;if(!flat){c.save();c.globalCompositeOperation='multiply';blob(x+s*.5,y+s*.95,s*1.5,s*.26,'rgba(50,30,80,.6)');c.restore()}c.save();c.translate(x,y);const b=P(`M${-s} 0 a${s} ${s} 0 1 0 ${2*s} 0 a${s} ${s} 0 1 0 ${-2*s} 0Z`);shape(b,{fill:'#fbf5ea',shade:'rgba(60,30,90,.55)',sx:s*.3,sy:s*.24,sb:s*.7,ol:flat?1.1:2,olc:'#22131a',lx:3,lb:6,detail(){c.rotate(rot);const pent=(X,Y,R,a,q=1)=>{let d='';for(let i=0;i<5;i++){const t=a+i*1.2566;d+=(i?'L':'M')+(X+Math.cos(t)*R*q)+' '+(Y+Math.sin(t)*R)}c.fillStyle='#2a2230';c.fill(P(d+'Z'))};pent(0,0,s*.36,-1.57);for(let i=0;i<5;i++){const t=-1.57+i*1.2566;line(`M${Math.cos(t)*s*.36} ${Math.sin(t)*s*.36} L${Math.cos(t)*s*.68} ${Math.sin(t)*s*.68}`,'#4a3a48',Math.min(2,s*.09));pent(Math.cos(t)*s*.96,Math.sin(t)*s*.96,s*.32,t+3.14);const u=t+.628;line(`M${Math.cos(t)*s*.68} ${Math.sin(t)*s*.68} L${Math.cos(u)*s*.78} ${Math.sin(u)*s*.78} L${Math.cos(t+1.2566)*s*.68} ${Math.sin(t+1.2566)*s*.68}`,'#4a3a48',Math.min(1.8,s*.08),.8)}}});c.restore()}
// the physio's case, handle at 0,0
function bag(){line('M-22 14 C-22 -10 22 -10 22 14','#2a1512',9);line('M-22 14 C-22 -10 22 -10 22 14','#8a5a34',5.4);S('M-62 14 H62 Q70 14 70 22 V92 Q70 100 62 100 H-62 Q-70 100 -70 92 V22 Q-70 14 -62 14Z',grad(-70,14,70,100,'#fff8ea','#e8d6b8','#a88a78'),{ol:2.2,sx:10,sb:20,detail(){line('M-70 44 H70','#7a5a4a',2,.7);for(const k of[-40,40])S(`M${k-8} 38 h16 v14 h-16Z`,'#d9a640',{ol:1.3})}});S('M-9 52 h18 v11 h11 v16 h-11 v11 h-18 v-11 h-11 v-16 h11Z','#4c9a62',{ol:1.6,sx:3,sb:6})}
module.exports={crowd,board,flag,crest,cup,fan,at,pr,far,stand,pitch,ball,bag,W,H,m,S};
