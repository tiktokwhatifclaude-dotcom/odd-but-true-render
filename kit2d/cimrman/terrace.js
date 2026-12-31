// THE TERRACE above the old town, golden hour. Composed for the upright frame (x 760..1840):
// far: golden sky, hills and fields; across the valley an old town climbing its hill to a cathedral and a long palace;
// a river with a stone bridge; near: the stone terrace with its balustrade, lamps, urns and two big trees.
const A=require('../golf/kit');const {L,rng,lerp,cl,blob,line,P,strand,createCanvas,N,G,Mt,fbm,layer,mix,grad,S,lt,dk,ao,scr,mul,pr,put,R0,circ,ell,two,lazy,TR,W,H,GO,px}=A;
const V2=require('../golf/v2'),S1=require('./sets');const C=()=>L.ctx;
const GOLD={...GO,sky:['#3a6aa8','#7aa4cc','#e8c8a8','#ffcf94','#ffc27a'],haze:'#ffd8a8'};
const HZ='#f6d2a4';
// one house of the far town: wall, hipped or gabled roof, little windows, maybe a chimney. a = haze 0..1
function house(x,y,w,h,r,a,lit){const c=C(),wall=mix(['#f4e2c4','#ecd0b0','#f0d8c0','#e8c4a4','#f6e8d0','#e4c8b8'][r()*6|0],HZ,a),roof=mix(['#c0583e','#b04a3a','#cc6a46','#a8503e','#9a4a40'][r()*5|0],HZ,a*.9),rh=h*(.45+r()*.35);
 c.fillStyle=grad(x,0,x+w,0,lt(wall,.25),wall,dk(wall,.22));c.fillRect(x,y-h,w,h);
 c.fillStyle=mix('#5a3a4a',HZ,a);for(let j=0;j<2;j++)for(let i=0;i<Math.max(1,Math.round(w/7));i++){const wx=x+w*(i+.3)/Math.max(1,Math.round(w/7)),wy=y-h+h*(.22+j*.38);if(wy>y-2)continue;c.fillStyle=lit&&r()<.15?mix('#ffd890',HZ,a*.5):mix('#5a3a4a',HZ,a+.1);c.fillRect(wx,wy,Math.max(1,w*.09),Math.max(1.4,h*.16))}
 c.fillStyle=grad(x,y-h-rh,x+w,y-h,lt(roof,.3),roof,dk(roof,.3));c.beginPath();if(r()<.5){c.moveTo(x-1,y-h);c.lineTo(x+w*.5,y-h-rh);c.lineTo(x+w+1,y-h)}else{c.moveTo(x-1,y-h);c.lineTo(x+w*.22,y-h-rh*.8);c.lineTo(x+w*.78,y-h-rh*.8);c.lineTo(x+w+1,y-h)}c.fill();
 c.fillStyle=mix('#3a2030',HZ,a+.1);c.globalAlpha=.3;c.fillRect(x+w*.62,y-h,w*.38,h);c.globalAlpha=1;
 if(r()<.4){c.fillStyle=mix('#8a4a3a',HZ,a);c.fillRect(x+w*(.2+r()*.5),y-h-rh*.9,Math.max(1.5,w*.08),rh*.5)}}
// a cathedral with two tall spires and a rose window, then a long palace along the crest (original designs)
function cathedral(x,y,k,a){const c=C(),st=[mix('#f4e0c4',HZ,a),mix('#d4b49c',HZ,a),mix('#9a7a84',HZ,a)],dark=mix('#4a3448',HZ,a);c.save();c.translate(x,y);c.scale(k,k);
 S('M-170 0 V-260 L0 -330 L170 -260 V0Z',grad(-170,0,170,0,...st),{ol:0,rim:null,sb:4,detail(){for(let i=0;i<6;i++){const X=-140+i*56;S(`M${X} -40 V-170 C${X} -210 ${X+30} -210 ${X+30} -170 V-40Z`,grad(0,-210,0,-40,mix('#ffd890',HZ,a*.6),dark),{ol:0,rim:null})}}});
 for(const s of[-1,1]){const tx=s*120;S(`M${tx-46} 0 V-420 H${tx+46} V0Z`,grad(tx-46,0,tx+46,0,...st),{ol:0,rim:null,sb:4,detail(){for(let j=0;j<4;j++)S(`M${tx-12} ${-90-j*80} V${-130-j*80} C${tx-12} ${-148-j*80} ${tx+12} ${-148-j*80} ${tx+12} ${-130-j*80} V${-90-j*80}Z`,dark,{ol:0,rim:null})}});
  S(`M${tx-52} -420 L${tx} -760 L${tx+52} -420Z`,grad(tx-52,0,tx+52,0,mix('#7a6a80',HZ,a),mix('#3a2c40',HZ,a)),{ol:0,rim:null,sb:4,detail(){for(let j=0;j<12;j++){const yy=-430-j*26,hw=52*(1-(j*26)/340);line(`M${tx-hw} ${yy} H${tx+hw}`,mix('#9a8aa0',HZ,a),1.2,.4)}}});for(const q of[-1,1])S(`M${tx+q*44-8} -420 L${tx+q*44} -500 L${tx+q*44+8} -420Z`,mix('#3a2c40',HZ,a),{ol:0,rim:null});S(circ(tx,-770,8),Mt.metalFill(tx-8,0,tx+8,0,'gold'),{ol:0})}
 S(circ(0,-240,40),mix('#3a2a48',HZ,a),{ol:0,rim:null});for(let i=0;i<12;i++){const t=i*.5236;line(`M0 -240 L${Math.cos(t)*38} ${-240+Math.sin(t)*38}`,mix('#ffc880',HZ,a*.6),3)}
 S('M-24 0 V-90 C-24 -120 24 -120 24 -90 V0Z',dark,{ol:0,rim:null});c.restore()}
function palace(x0,x1,y,k,a){const c=C(),r=rng(4),wall=mix('#f2e0c4',HZ,a),roof=mix('#5a6a7a',HZ,a);S(`M${x0} ${y} V${y-60*k} H${x1} V${y}Z`,grad(0,y-60*k,0,y,lt(wall,.3),wall,dk(wall,.2)),{ol:0,rim:null,sb:3,detail(){for(let fl=0;fl<3;fl++)for(let X=x0+6;X<x1-6;X+=11*k)C().fillRect.call(C(),0,0,0,0);const cc=C();for(let fl=0;fl<3;fl++)for(let X=x0+6*k;X<x1-6*k;X+=11*k){cc.fillStyle=mix(r()<.12?'#ffd890':'#5a4a5a',HZ,a);cc.fillRect(X,y-52*k+fl*17*k,4*k,8*k)}}});
 S(`M${x0-4} ${y-60*k} L${x0+10*k} ${y-80*k} H${x1-10*k} L${x1+4} ${y-60*k}Z`,grad(0,y-80*k,0,y-60*k,lt(roof,.3),roof),{ol:0,rim:null});for(let X=x0+40*k;X<x1-20*k;X+=90*k){S(R0(X,y-96*k,7*k,18*k),mix('#8a5a4a',HZ,a),{ol:0,rim:null})}
 // a square tower at one end
 const tx=x1-60*k;S(R0(tx,y-150*k,44*k,150*k),grad(tx,0,tx+44*k,0,lt(wall,.3),wall,dk(wall,.25)),{ol:0,rim:null});S(`M${tx-4*k} ${y-150*k} L${tx+22*k} ${y-200*k} L${tx+48*k} ${y-150*k}Z`,mix('#4a7a6a',HZ,a),{ol:0,rim:null})}
// the stone balustrade along the terrace edge, Z depth, X from..to
function balustrade(X0,X1,Z,k=1){const top=pr(0,1.05,Z)[1],bot=pr(0,0,Z)[1],a=pr(X0,0,Z)[0],b=pr(X1,0,Z)[0],f=px(Z),st=['#fff0dc','#e0c4ac','#a88a8a'];
 S(R0(a,bot-f*.18,b-a,f*.18),grad(0,bot-f*.18,0,bot,...st),{ol:0,rim:null,sb:6});
 for(let x=a+f*.1;x<b;x+=f*.19){const w=f*.12,y0=bot-f*.18,y1=top+f*.12;S(`M${x-w*.5} ${y0} C${x-w*.7} ${y0-(y0-y1)*.2} ${x-w*.25} ${y0-(y0-y1)*.4} ${x-w*.3} ${y0-(y0-y1)*.55} C${x-w*.6} ${y0-(y0-y1)*.75} ${x-w*.35} ${y1} ${x-w*.4} ${y1} H${x+w*.4} C${x+w*.35} ${y1} ${x+w*.6} ${y0-(y0-y1)*.75} ${x+w*.3} ${y0-(y0-y1)*.55} C${x+w*.25} ${y0-(y0-y1)*.4} ${x+w*.7} ${y0-(y0-y1)*.2} ${x+w*.5} ${y0}Z`,grad(x-w,0,x+w,0,st[0],st[1],st[2]),{ol:0,rim:null,sb:3})}
 S(R0(a-f*.05,top,b-a+f*.1,f*.13),grad(0,top,0,top+f*.13,'#fff6e8','#d8bca4','#9a7e80'),{ol:0,rim:null,sb:8});
 // square posts with urns of flowers
 for(let X=X0;X<=X1+.01;X+=2.6){const q=pr(X,0,Z),w=f*.32;S(R0(q[0]-w/2,top-f*.06,w,bot-top+f*.06),grad(q[0]-w/2,0,q[0]+w/2,0,...st),{ol:0,rim:null,sb:8});S(R0(q[0]-w*.62,top-f*.12,w*1.24,f*.08),'#fff2e0',{ol:0,rim:null});
  const u=top-f*.12;S(`M${q[0]-w*.4} ${u} C${q[0]-w*.6} ${u-f*.2} ${q[0]-w*.5} ${u-f*.32} ${q[0]-w*.6} ${u-f*.36} H${q[0]+w*.6} C${q[0]+w*.5} ${u-f*.32} ${q[0]+w*.6} ${u-f*.2} ${q[0]+w*.4} ${u}Z`,grad(q[0]-w,0,q[0]+w,0,'#f4dcc4','#c8a48c','#8a6a6a'),{ol:0,rim:null,sb:5});N.foliage(q[0],u-f*.42,w*.95,f*.2,{seed:(X*7+40)|0,size:Math.max(5,f*.05),leaf:N.LOBE});const r=rng((X*13+7)|0);for(let i=0;i<14;i++)S(circ(q[0]+(r()-.5)*w*1.5,u-f*.4-(r()-.3)*f*.18,f*.03+r()*f*.02),['#e8384a','#f0607a','#fffaf0','#ff9a5a'][i%4],{ol:0,rim:null,sb:2})}}
// big worn stone slabs of the terrace floor
function paving(Z0,Z1){const c=C(),r=rng(17),cs=['#ecd8c0','#e0c8b0','#d6bca4','#f2e2cc','#cdb09c'];const y0=pr(0,0,Z1)[1];S(R0(-20,y0,W+40,H-y0+20),grad(0,y0,0,H,'#dcc4ac','#c4a690'),{ol:0,rim:null});
 const rows=[];for(let z=Z1;z>Z0;){const d=.62+r()*.25;rows.push([z,Math.max(Z0,z-d)]);z-=d}
 for(const[za,zb]of rows){let X=-14+r()*.6;while(X<14){const w=.7+r()*.9,q=[[X,0,za],[X+w,0,za],[X+w,0,zb],[X,0,zb]],p=P('M'+q.map(v=>pr(...v).map(n=>n.toFixed(1)).join(' ')).join(' L')+'Z'),b=p.getBounds();X+=w;if(b[2]<-30||b[0]>W+30)continue;const t=mix(cs[r()*cs.length|0],r()<.5?'#fff4dc':'#6a4a5a',r()*.16);c.fillStyle=grad(b[0],b[1],b[2],b[3],lt(t,.12),t,dk(t,.1));c.fill(p);c.save();c.clip(p);
   for(let i=0;i<6;i++){const e=pr(X-w*r(),0,lerp(za,zb,r()));blob(e[0],e[1],4+r()*(b[2]-b[0])*.18,1.4+r()*(b[3]-b[1])*.12,r()<.5?'rgba(255,246,222,.16)':'rgba(90,60,70,.12)')}
   if(r()<.25){const e=pr(X-w*r(),0,lerp(za,zb,r())),k=px((za+zb)/2)*.004;let d=`M${e[0]} ${e[1]}`,cx=e[0],cy=e[1];for(let j=0;j<5;j++){cx+=(r()-.5)*60*k*10;cy+=(r()-.3)*8*k*10;d+=` L${cx} ${cy}`}line(d,'rgba(80,50,60,.45)',1)}c.restore();
   c.save();c.strokeStyle='rgba(90,64,70,.55)';c.lineWidth=Math.max(1,px((za+zb)/2)*.012);c.stroke(p);c.restore();
   // moss and grass in the joints near the edge
   if(r()<.3){const e=pr(X-w,0,za);for(let i=0;i<5;i++)strand(e[0]+i*3,e[1],e[0]+i*3+1,e[1]-4,e[0]+i*3+(r()-.5)*6,e[1]-8-r()*8,1.6,['#6a8a3a','#8aa84a'][i%2],.8)}}}}
const terrace=lazy(()=>layer(W,H,()=>{const c=C(),r=rng(5);
 // sky with a low sun at the left, clouds lit from below
 G.gradientSky(W,1060,GOLD,[.24,.62]);G.cirrus(W,520,GO,{seed:12});
 for(const[x,y,w,h,sd,pk]of[[1900,420,900,360,14,.45],[600,300,760,260,5,.5],[1450,640,1000,380,9,.55],[2400,700,700,300,21,.4],[300,640,600,240,25,.4]])G.cumulus(x,y,w,h,{...GO,lit:'#fff0cc',mid:'#ffcfa8',dark:'#b08ab0'},{seed:sd,peak:pk});G.birds(1100,520,12,12,7);
 scr(()=>{blob(560,820,620,340,'rgba(255,214,150,.55)');blob(560,820,200,160,'rgba(255,246,214,.9)');blob(560,820,80,80,'rgba(255,255,240,1)')});
 // far hills and patchwork fields, fading into the warm air
 for(let k=0;k<3;k++){const Y=830+k*26;let d=`M-10 1100 L-10 ${Y}`;for(let x=0;x<=W+10;x+=10)d+=` L${x} ${Y-60*fbm(x/500+k*4,k,4,6)-30*Math.sin(x/700+k)}`;S(d+` L${W+10} 1100Z`,mix('#9a8ab4',HZ,.55-k*.12),{ol:0,rim:null})}
 N.landscape(W,880,1010,{seed:8,rows:6,treeMax:20,haze:HZ,village:[.08,.3]});G.haze(W,900,90,{...GO,haze:HZ},.6);
 // the river in the valley at the left, mirroring the sky, and a stone bridge across it
 {const y0=992,y1=1050;S(`M-10 ${y0+8} C300 ${y0} 700 ${y0+10} 1180 ${y0+20} L1180 ${y1} C700 ${y1} 300 ${y1-10} -10 ${y1}Z`,grad(0,y0,0,y1,'#ffe2b0','#e8b890','#9aa8c8'),{ol:0,rim:null});for(let i=0;i<260;i++){const x=r()*1180,y=y0+8+r()*(y1-y0-10);line(`M${x} ${y} h${4+r()*22}`,r()<.6?'rgba(255,246,214,.75)':'rgba(120,120,170,.35)',1.2)}
  scr(()=>blob(560,1012,260,22,'rgba(255,236,180,.5)'));
  const bx0=180,bx1=1060,by=1000;S(R0(bx0,by-26,bx1-bx0,14),grad(0,by-26,0,by-12,mix('#f0d8bc',HZ,.3),mix('#b89a90',HZ,.3)),{ol:0,rim:null});for(let i=0;i<9;i++){const ax=bx0+i*(bx1-bx0)/9,aw=(bx1-bx0)/9;S(`M${ax} ${by-12} H${ax+aw} V${by+30} C${ax+aw*.9} ${by+2} ${ax+aw*.1} ${by+2} ${ax} ${by+30}Z`,mix('#d8bca4',HZ,.35),{ol:0,rim:null});S(R0(ax+aw*.42,by-40,aw*.16,14),mix('#8a7080',HZ,.35),{ol:0,rim:null});mul(()=>blob(ax+aw/2,by+26,aw*.3,6,'rgba(80,60,90,.35)'))}
  for(const tx of[bx0-24,bx1-6]){S(R0(tx,by-120,30,108),grad(tx,0,tx+30,0,mix('#f4dcc0',HZ,.3),mix('#a08080',HZ,.3)),{ol:0,rim:null});S(`M${tx-4} ${by-120} L${tx+15} ${by-170} L${tx+34} ${by-120}Z`,mix('#4a3a50',HZ,.3),{ol:0,rim:null})}}
 // across the valley: the old town climbs its hill to the cathedral and the palace
 const sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},top=x=>1004-(370*sm(880,1420,x)*(1-.12*sm(2150,2600,x))+16*Math.sin(x/130))*1-30*sm(860,1000,x);
 {let d=`M840 1080 L840 ${top(840)}`;for(let x=840;x<=W+10;x+=8)d+=` L${x} ${top(x)}`;S(d+` L${W+10} 1080Z`,grad(0,600,0,1080,mix('#a8ac6a',HZ,.5),mix('#6a7a44',HZ,.3)),{ol:0,rim:null})}
 // the old town in rows along the slope: real houses with side walls, tiled roofs, dormers and chimneys, gardens and leafy trees between them
 const LEAF=N.PAL.summer.leaf,tree=(x,y,tr,a,sd)=>{const pal=LEAF.map(q=>mix(q,HZ,a*.9));mul(()=>blob(x+tr*.4,y,tr*1.1,tr*.25,`rgba(70,50,90,${.25*(1-a)})`));N.foliage(x,y-tr*.9,tr*1.1,tr*.9,{pal,leaf:N.TOOTH,size:Math.max(2.4,tr*.16),seed:sd})};
 const house2=(x,y,w,h,a,rr)=>{const c=C(),wall=mix(['#f4e2c4','#f2c890','#e8b4a0','#dcd4a0','#c8d8b8','#f0d088','#e8c0c4','#cad4dc','#f6e8d0','#e4a888','#d8c8e0'][rr()*11|0],HZ,a),roof=mix(['#b85a44','#a8503e','#c46a4a','#9a4a3a','#c8704c','#8a5a52'][rr()*6|0],HZ,a*.9),dp=w*.28;
   c.fillStyle=grad(x+w,0,x+w+dp,0,dk(wall,.25),dk(wall,.38));c.beginPath();c.moveTo(x+w,y);c.lineTo(x+w+dp,y-dp*.35);c.lineTo(x+w+dp,y-h-dp*.35);c.lineTo(x+w,y-h);c.fill();
   c.fillStyle=grad(x,0,x+w,0,lt(wall,.22),wall,dk(wall,.08));c.fillRect(x,y-h,w,h);
   const nf=Math.max(1,Math.round(h/(w*.42))),nw=Math.max(1,Math.round(w/14));for(let f=0;f<nf;f++)for(let q=0;q<nw;q++){const wx=x+w*(q+.28)/nw,wy=y-h+h*(f+.22)/nf,ww=Math.max(1,w*.4/nw),wh=Math.max(1.5,h*.5/nf);c.fillStyle=mix('#f8f0e0',HZ,a);c.fillRect(wx-ww*.18,wy-wh*.1,ww*1.36,wh*1.2);c.fillStyle=rr()<.12?mix('#ffd890',HZ,a*.4):mix('#4a3a50',HZ,a+.05);c.fillRect(wx,wy,ww,wh);if(rr()<.3){c.fillStyle=mix(['#4a7a5a','#6a4a3a','#4a6a8a'][rr()*3|0],HZ,a);c.fillRect(wx-ww*.45,wy,ww*.4,wh);c.fillRect(wx+ww*1.05,wy,ww*.4,wh)}if(f==nf-1&&rr()<.25){for(let k=0;k<5;k++)blob(wx+ww*k/4,wy+wh*1.15,ww*.18,ww*.14,mix(['#e84a5a','#ffffff','#f8c848','#d84a9a'][k%4],HZ,a))}}
   if(rr()<.5){c.fillStyle=mix('#6a3a2a',HZ,a);c.fillRect(x+w*.42,y-h*.28,w*.16,h*.28)}
   const rh=w*(.32+rr()*.28),ov=w*.06;c.fillStyle=grad(0,y-h-rh,0,y-h,lt(roof,.28),roof,dk(roof,.25));c.beginPath();c.moveTo(x-ov,y-h+1);c.lineTo(x+w*.5,y-h-rh);c.lineTo(x+w+dp,y-h-rh-dp*.35);c.lineTo(x+w+dp+ov,y-h-dp*.35+1);c.closePath();c.fill();
   c.fillStyle=dk(roof,.32);c.beginPath();c.moveTo(x+w*.5,y-h-rh);c.lineTo(x+w+dp,y-h-rh-dp*.35);c.lineTo(x+w+dp+ov,y-h-dp*.35+1);c.lineTo(x+w,y-h+1);c.closePath();c.fill();
   c.fillStyle=grad(x,0,x+w,0,lt(wall,.25),dk(wall,.1));c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w*.5,y-h-rh*.92);c.lineTo(x+w,y-h);c.fill();
   c.strokeStyle=mix('rgba(80,30,30,.5)',HZ,0);c.lineWidth=Math.max(.6,w*.012);for(let k=1;k<5;k++){const t=k/5;c.beginPath();c.moveTo(x+w*.5+(w*.5+dp)*t*0,y-h-rh+rh*t);c.lineTo(x+w+dp,y-h-rh-dp*.35+rh*t);c.stroke()}
   c.fillStyle=mix('rgba(40,20,40,.35)',HZ,0);c.fillRect(x,y-h,w,h*.06);
   if(rr()<.5){const cx=x+w*.5+(w*.5+dp)*(.4+rr()*.3);c.fillStyle=mix('#9a5a44',HZ,a);c.fillRect(cx,y-h-rh*1.05,w*.09,rh*.55);c.fillStyle=mix('#5a3a30',HZ,a);c.fillRect(cx-w*.01,y-h-rh*1.05,w*.11,w*.03)}
   if(rr()<.35){const dx0=x+w*.5+(w*.5+dp)*.45,dw=w*.18;c.fillStyle=mix('#f8ecd8',HZ,a);c.fillRect(dx0,y-h-rh*.62,dw,rh*.34);c.fillStyle=mix('#4a3a50',HZ,a);c.fillRect(dx0+dw*.25,y-h-rh*.56,dw*.5,rh*.22);c.fillStyle=dk(roof,.1);c.beginPath();c.moveTo(dx0-dw*.15,y-h-rh*.62);c.lineTo(dx0+dw*.5,y-h-rh*.86);c.lineTo(dx0+dw*1.15,y-h-rh*.62);c.fill()}
   mul(()=>{c.fillStyle=`rgba(70,40,80,${.22*(1-a)})`;c.fillRect(x-ov,y-2,w+dp+ov*2,4)})};
 // the hill itself: green slopes with grass, rocks and vineyards under the town
 {const c=C(),hr=rng(41);for(let i=0;i<2600;i++){const x=840+hr()*(W-840),y=top(x)+hr()*(1080-top(x));if(y>1078)continue;const a=lerp(.45,.05,cl((y-630)/450));c.fillStyle=hr()<.5?mix('#8aa04a',HZ,a):mix('#5a7a3a',HZ,a);c.fillRect(x,y,2+hr()*4,1.2+hr()*2)}}
 // the palace and cathedral stand on a stone base that reaches down to the hillside
 {const c=C(),y0=top(1500)+40;for(let x=1170;x<=2010;x+=6){const yb=top(x)+26;if(yb>y0){c.fillStyle=grad(0,y0,0,yb,mix('#d8c0a0',HZ,.38),mix('#a89078',HZ,.38));c.fillRect(x,y0-2,6.5,yb-y0+2)}}for(let x=1180;x<2000;x+=24){const yb=top(x)+26;if(yb>y0+6){c.fillStyle=mix('rgba(90,70,80,.35)',HZ,0);c.fillRect(x,y0,1.4,yb-y0)}}c.fillStyle=mix('#e8d4b8',HZ,.38);c.fillRect(1170,y0-6,840,8)}
 palace(1180,2000,top(1500)+40,1.25,.38);cathedral(1480,top(1480)+60,.56,.34);
 {const rr=rng(31);let y=top(1500)+96;while(y<1076){const t=cl((y-630)/450),a=lerp(.42,.06,t),s=lerp(16,44,t);let x=850+rr()*s;while(x<W+30){const gy=top(x),gy2=top(x+s*1.6);if(y<Math.max(gy,gy2)+s*1.1||(Math.abs(x-1590)<430&&y<top(1500)+150)){x+=s*.6;continue}if(rr()<.3){const n=1+rr()*3|0;for(let k=0;k<n;k++)tree(x+k*s*.8+s*.4,y+s*.15,s*(.7+rr()*.5),a,(x*7+y+k)|0);x+=n*s*.8+s*.3;continue}const w=s*(.9+rr()*1.1),h=s*(.9+rr()*1.2);house2(x,y,w,h,a,rr);x+=w*(1.22+rr()*.3)}
   for(let x=870;x<W;x+=s*(.9+rr()*1.4))if(rr()<.4&&y+s*.4>top(x)+s*1.2)tree(x,y+s*.45,s*(.4+rr()*.3),a,(x*3+y*5)|0);y+=s*(1.05+rr()*.3)}}
 // a second church half way down the hill
 cathedral(2260,960,.36,.22);G.haze(W,1000,70,{...GO,haze:HZ},.45);
 // the terrace: balustrade at the edge, stone floor, lamps, a few pigeons
 paving(1.2,13);balustrade(-14,14,13);
 for(const s of[-1,1])for(const Z of[8,12])S1.post(s*(Z<10?2.9:4.2),Z);
 S1.bunting(pr(-2.9,4.2,8),pr(2.9,4.2,8),70,18,1.3,2);
 // big trees framing the picture, flowers round their feet
 V2.oldTree(500,1720,1560,1,4,[[-40,.82,360,170,3],[200,.93,280,130,5],[60,1.0,320,140,11],[-180,.90,280,200,15]],{w:92,limbs:[{p:[[0,.55],[210,.72],[380,.86]],w:[48,16]},{p:[[10,.62],[-120,.74],[-240,.82]],w:[44,14]}]});
 V2.oldTree(2140,1760,1600,-1,9,[[150,.84,300,150,3],[300,.95,240,120,5],[-80,.76,300,200,7],[60,1.0,300,140,11]],{w:100,limbs:[{p:[[0,.55],[180,.72],[320,.86]],w:[52,18]},{p:[[40,.70],[220,.86],[330,.96]],w:[32,11]}]});
 V2.border(t=>[lerp(340,860,t),1720+t*16],1,22,5,{k0:.8,k1:1});V2.border(t=>[lerp(2300,1800,t),1760+t*16],-1,22,6,{k0:.8,k1:1});
 // golden light: sunlit patches and long shadows on the stones, shafts from the low sun
 V2.sun(pr(0,0,13)[1],{amb:['#ffffff','#f6e6d6','#e6d0c4','#c8aab4'],n:50,warm:.3,veil:.03,spots:[[1300,1450,520,150,'255,232,176',.9],[1300,1250,420,60,'255,238,190',.8]],shadows:[[`M560 1720 C900 1740 1300 1790 1700 1850 C1720 1880 1650 1900 1580 1890 C1200 1840 800 1780 560 1760Z`,.3],[`M2060 1760 L${W+20} 1800 V1880 L2100 1790Z`,.34]],shafts:[[260,170,.24],[560,240,.26],[960,140,.16]]});
 {const rr=rng(57);mul(()=>{c.save();c.filter='blur(14px)';for(let i=0;i<50;i++){const y=1480+rr()*440,x=rr()*W;c.fillStyle='rgba(90,70,120,.26)';c.beginPath();c.ellipse(x,y,60+rr()*160,14+rr()*30,0,0,7);c.fill()}c.restore()})}
 // deepen the colours a touch, keep the far distance soft
 {const cp=createCanvas(W,H);cp.getContext('2d').drawImage(c.canvas,0,0);c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.3;c.drawImage(cp,0,0);c.restore()}
 {const cp=createCanvas(W,H),x=cp.getContext('2d');x.filter='blur(1.6px)';x.drawImage(c.canvas,0,0);const m2=createCanvas(W,H),y=m2.getContext('2d');const g=y.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,.0)');g.addColorStop(.36,'rgba(0,0,0,1)');g.addColorStop(.54,'rgba(0,0,0,1)');g.addColorStop(.58,'rgba(0,0,0,0)');y.fillStyle=g;y.fillRect(0,0,W,H);y.globalCompositeOperation='source-in';y.drawImage(cp,0,0);c.drawImage(m2,0,0)}}));
const townView=lazy(()=>layer(W,H,()=>{const c=C(),r=rng(5);
 // sky with a low sun at the left, clouds lit from below
 G.gradientSky(W,1060,GOLD,[.24,.62]);G.cirrus(W,520,GO,{seed:12});
 for(const[x,y,w,h,sd,pk]of[[1900,420,900,360,14,.45],[600,300,760,260,5,.5],[1450,640,1000,380,9,.55],[2400,700,700,300,21,.4],[300,640,600,240,25,.4]])G.cumulus(x,y,w,h,{...GO,lit:'#fff0cc',mid:'#ffcfa8',dark:'#b08ab0'},{seed:sd,peak:pk});G.birds(1100,520,12,12,7);
 scr(()=>{blob(560,820,620,340,'rgba(255,214,150,.55)');blob(560,820,200,160,'rgba(255,246,214,.9)');blob(560,820,80,80,'rgba(255,255,240,1)')});
 // far hills and patchwork fields, fading into the warm air
 for(let k=0;k<3;k++){const Y=830+k*26;let d=`M-10 1100 L-10 ${Y}`;for(let x=0;x<=W+10;x+=10)d+=` L${x} ${Y-60*fbm(x/500+k*4,k,4,6)-30*Math.sin(x/700+k)}`;S(d+` L${W+10} 1100Z`,mix('#9a8ab4',HZ,.55-k*.12),{ol:0,rim:null})}
 N.landscape(W,880,1010,{seed:8,rows:6,treeMax:20,haze:HZ,village:[.08,.3]});G.haze(W,900,90,{...GO,haze:HZ},.6);
 // the river in the valley at the left, mirroring the sky, and a stone bridge across it
 {const y0=992,y1=1050;S(`M-10 ${y0+8} C300 ${y0} 700 ${y0+10} 1180 ${y0+20} L1180 ${y1} C700 ${y1} 300 ${y1-10} -10 ${y1}Z`,grad(0,y0,0,y1,'#ffe2b0','#e8b890','#9aa8c8'),{ol:0,rim:null});for(let i=0;i<260;i++){const x=r()*1180,y=y0+8+r()*(y1-y0-10);line(`M${x} ${y} h${4+r()*22}`,r()<.6?'rgba(255,246,214,.75)':'rgba(120,120,170,.35)',1.2)}
  scr(()=>blob(560,1012,260,22,'rgba(255,236,180,.5)'));
  const bx0=180,bx1=1060,by=1000;S(R0(bx0,by-26,bx1-bx0,14),grad(0,by-26,0,by-12,mix('#f0d8bc',HZ,.3),mix('#b89a90',HZ,.3)),{ol:0,rim:null});for(let i=0;i<9;i++){const ax=bx0+i*(bx1-bx0)/9,aw=(bx1-bx0)/9;S(`M${ax} ${by-12} H${ax+aw} V${by+30} C${ax+aw*.9} ${by+2} ${ax+aw*.1} ${by+2} ${ax} ${by+30}Z`,mix('#d8bca4',HZ,.35),{ol:0,rim:null});S(R0(ax+aw*.42,by-40,aw*.16,14),mix('#8a7080',HZ,.35),{ol:0,rim:null});mul(()=>blob(ax+aw/2,by+26,aw*.3,6,'rgba(80,60,90,.35)'))}
  for(const tx of[bx0-24,bx1-6]){S(R0(tx,by-120,30,108),grad(tx,0,tx+30,0,mix('#f4dcc0',HZ,.3),mix('#a08080',HZ,.3)),{ol:0,rim:null});S(`M${tx-4} ${by-120} L${tx+15} ${by-170} L${tx+34} ${by-120}Z`,mix('#4a3a50',HZ,.3),{ol:0,rim:null})}}
 // across the valley: the old town climbs its hill to the cathedral and the palace
 const sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},top=x=>1004-(370*sm(880,1420,x)*(1-.12*sm(2150,2600,x))+16*Math.sin(x/130))*1-30*sm(860,1000,x);
 {let d=`M840 1080 L840 ${top(840)}`;for(let x=840;x<=W+10;x+=8)d+=` L${x} ${top(x)}`;S(d+` L${W+10} 1080Z`,grad(0,600,0,1080,mix('#a8ac6a',HZ,.5),mix('#6a7a44',HZ,.3)),{ol:0,rim:null})}
 // the old town in rows along the slope: real houses with side walls, tiled roofs, dormers and chimneys, gardens and leafy trees between them
 const LEAF=N.PAL.summer.leaf,tree=(x,y,tr,a,sd)=>{const pal=LEAF.map(q=>mix(q,HZ,a*.9));mul(()=>blob(x+tr*.4,y,tr*1.1,tr*.25,`rgba(70,50,90,${.25*(1-a)})`));N.foliage(x,y-tr*.9,tr*1.1,tr*.9,{pal,leaf:N.TOOTH,size:Math.max(2.4,tr*.16),seed:sd})};
 const house2=(x,y,w,h,a,rr)=>{const c=C(),wall=mix(['#f4e2c4','#f2c890','#e8b4a0','#dcd4a0','#c8d8b8','#f0d088','#e8c0c4','#cad4dc','#f6e8d0','#e4a888','#d8c8e0'][rr()*11|0],HZ,a),roof=mix(['#b85a44','#a8503e','#c46a4a','#9a4a3a','#c8704c','#8a5a52'][rr()*6|0],HZ,a*.9),dp=w*.28;
   c.fillStyle=grad(x+w,0,x+w+dp,0,dk(wall,.25),dk(wall,.38));c.beginPath();c.moveTo(x+w,y);c.lineTo(x+w+dp,y-dp*.35);c.lineTo(x+w+dp,y-h-dp*.35);c.lineTo(x+w,y-h);c.fill();
   c.fillStyle=grad(x,0,x+w,0,lt(wall,.22),wall,dk(wall,.08));c.fillRect(x,y-h,w,h);
   const nf=Math.max(1,Math.round(h/(w*.42))),nw=Math.max(1,Math.round(w/14));for(let f=0;f<nf;f++)for(let q=0;q<nw;q++){const wx=x+w*(q+.28)/nw,wy=y-h+h*(f+.22)/nf,ww=Math.max(1,w*.4/nw),wh=Math.max(1.5,h*.5/nf);c.fillStyle=mix('#f8f0e0',HZ,a);c.fillRect(wx-ww*.18,wy-wh*.1,ww*1.36,wh*1.2);c.fillStyle=rr()<.12?mix('#ffd890',HZ,a*.4):mix('#4a3a50',HZ,a+.05);c.fillRect(wx,wy,ww,wh);if(rr()<.3){c.fillStyle=mix(['#4a7a5a','#6a4a3a','#4a6a8a'][rr()*3|0],HZ,a);c.fillRect(wx-ww*.45,wy,ww*.4,wh);c.fillRect(wx+ww*1.05,wy,ww*.4,wh)}if(f==nf-1&&rr()<.25){for(let k=0;k<5;k++)blob(wx+ww*k/4,wy+wh*1.15,ww*.18,ww*.14,mix(['#e84a5a','#ffffff','#f8c848','#d84a9a'][k%4],HZ,a))}}
   if(rr()<.5){c.fillStyle=mix('#6a3a2a',HZ,a);c.fillRect(x+w*.42,y-h*.28,w*.16,h*.28)}
   const rh=w*(.32+rr()*.28),ov=w*.06;c.fillStyle=grad(0,y-h-rh,0,y-h,lt(roof,.28),roof,dk(roof,.25));c.beginPath();c.moveTo(x-ov,y-h+1);c.lineTo(x+w*.5,y-h-rh);c.lineTo(x+w+dp,y-h-rh-dp*.35);c.lineTo(x+w+dp+ov,y-h-dp*.35+1);c.closePath();c.fill();
   c.fillStyle=dk(roof,.32);c.beginPath();c.moveTo(x+w*.5,y-h-rh);c.lineTo(x+w+dp,y-h-rh-dp*.35);c.lineTo(x+w+dp+ov,y-h-dp*.35+1);c.lineTo(x+w,y-h+1);c.closePath();c.fill();
   c.fillStyle=grad(x,0,x+w,0,lt(wall,.25),dk(wall,.1));c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w*.5,y-h-rh*.92);c.lineTo(x+w,y-h);c.fill();
   c.strokeStyle=mix('rgba(80,30,30,.5)',HZ,0);c.lineWidth=Math.max(.6,w*.012);for(let k=1;k<5;k++){const t=k/5;c.beginPath();c.moveTo(x+w*.5+(w*.5+dp)*t*0,y-h-rh+rh*t);c.lineTo(x+w+dp,y-h-rh-dp*.35+rh*t);c.stroke()}
   c.fillStyle=mix('rgba(40,20,40,.35)',HZ,0);c.fillRect(x,y-h,w,h*.06);
   if(rr()<.5){const cx=x+w*.5+(w*.5+dp)*(.4+rr()*.3);c.fillStyle=mix('#9a5a44',HZ,a);c.fillRect(cx,y-h-rh*1.05,w*.09,rh*.55);c.fillStyle=mix('#5a3a30',HZ,a);c.fillRect(cx-w*.01,y-h-rh*1.05,w*.11,w*.03)}
   if(rr()<.35){const dx0=x+w*.5+(w*.5+dp)*.45,dw=w*.18;c.fillStyle=mix('#f8ecd8',HZ,a);c.fillRect(dx0,y-h-rh*.62,dw,rh*.34);c.fillStyle=mix('#4a3a50',HZ,a);c.fillRect(dx0+dw*.25,y-h-rh*.56,dw*.5,rh*.22);c.fillStyle=dk(roof,.1);c.beginPath();c.moveTo(dx0-dw*.15,y-h-rh*.62);c.lineTo(dx0+dw*.5,y-h-rh*.86);c.lineTo(dx0+dw*1.15,y-h-rh*.62);c.fill()}
   mul(()=>{c.fillStyle=`rgba(70,40,80,${.22*(1-a)})`;c.fillRect(x-ov,y-2,w+dp+ov*2,4)})};
 // the hill itself: green slopes with grass, rocks and vineyards under the town
 {const c=C(),hr=rng(41);for(let i=0;i<2600;i++){const x=840+hr()*(W-840),y=top(x)+hr()*(1080-top(x));if(y>1078)continue;const a=lerp(.45,.05,cl((y-630)/450));c.fillStyle=hr()<.5?mix('#8aa04a',HZ,a):mix('#5a7a3a',HZ,a);c.fillRect(x,y,2+hr()*4,1.2+hr()*2)}}
 // the palace and cathedral stand on a stone base that reaches down to the hillside
 {const c=C(),y0=top(1500)+40;for(let x=1170;x<=2010;x+=6){const yb=top(x)+26;if(yb>y0){c.fillStyle=grad(0,y0,0,yb,mix('#d8c0a0',HZ,.38),mix('#a89078',HZ,.38));c.fillRect(x,y0-2,6.5,yb-y0+2)}}for(let x=1180;x<2000;x+=24){const yb=top(x)+26;if(yb>y0+6){c.fillStyle=mix('rgba(90,70,80,.35)',HZ,0);c.fillRect(x,y0,1.4,yb-y0)}}c.fillStyle=mix('#e8d4b8',HZ,.38);c.fillRect(1170,y0-6,840,8)}
 palace(1180,2000,top(1500)+40,1.25,.38);cathedral(1480,top(1480)+60,.56,.34);
 {const rr=rng(31);let y=top(1500)+96;while(y<1076){const t=cl((y-630)/450),a=lerp(.42,.06,t),s=lerp(16,44,t);let x=850+rr()*s;while(x<W+30){const gy=top(x),gy2=top(x+s*1.6);if(y<Math.max(gy,gy2)+s*1.1||(Math.abs(x-1590)<430&&y<top(1500)+150)){x+=s*.6;continue}if(rr()<.3){const n=1+rr()*3|0;for(let k=0;k<n;k++)tree(x+k*s*.8+s*.4,y+s*.15,s*(.7+rr()*.5),a,(x*7+y+k)|0);x+=n*s*.8+s*.3;continue}const w=s*(.9+rr()*1.1),h=s*(.9+rr()*1.2);house2(x,y,w,h,a,rr);x+=w*(1.22+rr()*.3)}
   for(let x=870;x<W;x+=s*(.9+rr()*1.4))if(rr()<.4&&y+s*.4>top(x)+s*1.2)tree(x,y+s*.45,s*(.4+rr()*.3),a,(x*3+y*5)|0);y+=s*(1.05+rr()*.3)}}
 // a second church half way down the hill
 cathedral(2260,960,.36,.22);G.haze(W,1000,70,{...GO,haze:HZ},.45);
}));
module.exports={terrace,townView};
