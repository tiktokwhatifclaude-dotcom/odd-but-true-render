const fs=require('fs');const K=require('../core/lib');const {L,cl,lerp,rng,createCanvas,shape,P,line,blob,strand,limbPts,ribbon,Path2D}=K;const A=require('./apes');const {hand,grad,HANDS}=require('./parts');const D=require('./decor');const {mix,ramp,leaf,FALL,GRN,rivet}=D;
const N=require('../core/nature'),G=require('../core/light'),M=require('../core/motion');const m=G.MOOD.golden;const W=1080,H=1920;L.W=W;L.H=H;L.olK=.62;let c=createCanvas(W,H),x=c.getContext('2d');L.ctx=x;const use=k=>{c=k;x=k.getContext('2d');L.ctx=x;return k};const r=rng(21);
G.gradientSky(W,700,m,[.04,.9]);G.cirrus(W,420,m,{seed:6});G.cumulus(880,470,560,300,m,{seed:4,peak:.6});G.cumulus(150,300,420,190,m,{seed:9});
// ===== the elephant house: a grand old zoo building, seen from below, its base hidden by the wall =====
{x.save();x.translate(505,600);const q=(d,f,o={})=>shape(P(d),{fill:f,shade:'rgba(70,30,90,.45)',lite:'rgba(255,240,200,.65)',ol:2.4,olc:'#4a2c3e',sx:9,sb:16,lx:4,lb:7,...o});
 const bricks=(X0,Y0,X1,Y1,bw=24,bh=11)=>{let j=0;for(let Y=Y0;Y<Y1;Y+=bh,j++)for(let X=X0-(j%2)*bw/2;X<X1;X+=bw){x.fillStyle=ramp(['#b5674a','#cf8560','#e2a478','#efbf92','#d08a78'],r());x.fillRect(X+.8,Y+.8,bw-1.6,bh-1.6);x.fillStyle='rgba(255,236,200,.35)';x.fillRect(X+.8,Y+.8,bw-1.6,1.6)}};
 // side wings
 for(const s of[-1,1]){const A0=s<0?-300:170,A1=s<0?-170:300;q(`M${A0} 0 V-176 H${A1} V0Z`,'#8f5a50',{detail(){bricks(A0,-176,A1,0)}});
  q(`M${A0-10} -170 L${A0+8} -226 H${A1-8} L${A1+10} -170Z`,'#a34a38',{detail(){for(let j=0;j<5;j++)for(let X=A0-14;X<A1+14;X+=11){const Y=-226+j*12;q(`M${X+(j%2)*5.5} ${Y} h11 v8 q-5.5 7 -11 0Z`,ramp(['#7d3230','#b0503a','#d4744c','#e8975f'],r()),{ol:1,sx:2,sb:3,lx:1,lb:2,rim:null})}}});
  q(`M${A0-14} -174 H${A1+14} v12 H${A0-14}Z`,'#f2dcb8',{ol:2});const m=(A0+A1)/2;
  for(const k of[-32,32]){q(`M${m+k-19} -40 V-112 C${m+k-19} -140 ${m+k+19} -140 ${m+k+19} -112 V-40Z`,'#f4dfbc');q(`M${m+k-13} -44 V-111 C${m+k-13} -131 ${m+k+13} -131 ${m+k+13} -111 V-44Z`,grad(m+k-13,-130,m+k+13,-44,'#d8ecf6','#6f8fb2','#3c4a74'),{ol:1.8,detail(){line(`M${m+k-12} -50 L${m+k+8} -120 M${m+k-4} -44 L${m+k+14} -106`,'#fff',5,.35)}});line(`M${m+k} -130 V-44 M${m+k-13} -92 H${m+k+13} M${m+k-13} -68 H${m+k+13}`,'#f4dfbc',2.6);q(`M${m+k-23} -42 h46 v8 h-46Z`,'#e6c9a2',{ol:1.8})}}
 // central block with quoins
 q('M-176 0 V-236 H176 V0Z','#8f5a50',{detail(){bricks(-176,-236,176,0,26,12)}});
 for(const s of[-1,1])for(let j=0;j<9;j++){const w=j%2?22:32,X=s<0?-178:178-w;q(`M${X} ${-236+j*27} h${w} v25 h${-w}Z`,ramp(['#e3c8a4','#fbe9c9'],r()),{ol:1.7,sx:3,sb:5,lx:2,lb:3})}
 // great arched window with stained panes
 q('M-74 0 V-124 C-74 -214 74 -214 74 -124 V0Z','#f0d8b2',{sx:12});for(let i=0;i<11;i++){const t=Math.PI+(i+.5)/11*Math.PI,cx=Math.cos(t)*69,cy=-128+Math.sin(t)*58;x.save();x.translate(cx,cy);x.rotate(t+Math.PI/2);q('M-9-13 h18 l-2 25 h-14Z',ramp(['#dcbc94','#fff0d2'],r()),{ol:1.6,sx:2,sb:4,lx:1,lb:2});x.restore()}
 const win=q('M-54 0 V-122 C-54 -186 54 -186 54 -122 V0Z',grad(-54,-180,54,0,'#ffe9b2','#e79a54','#8a4a52'),{ol:2.4,detail(){const cs=['#8fc6d8','#f6cf6a','#e78a5a','#a8cf9a','#f3ead0'];for(let j=0;j<8;j++)for(let i=0;i<6;i++){x.fillStyle=cs[(i*3+j*2+(r()*2|0))%5];x.globalAlpha=.55;x.fillRect(-54+i*18,-180+j*23,18,23);x.globalAlpha=1}line('M-60 -10 L20 -190 M-20 0 L64 -170','#fff',9,.25)}});
 for(let i=-2;i<=2;i++)line(`M${i*18} ${-168+Math.abs(i)*14} V0`,'#5a3440',2.6);for(let j=0;j<5;j++)line(`M-53 ${-122+j*26} H53`,'#5a3440',2.4);line('M0-122 L-40-160 M0-122 L40-160','#5a3440',2.2);
 // carved stone elephant heads on both sides of the window
 for(const s of[-1,1]){x.save();x.translate(s*122,-120);x.scale(s*1.0,1.0);const e=(d,o={})=>q(d,grad(-34,-40,34,60,'#fff3d8','#e2c7a4','#a98a86'),{ol:2.2,sx:6,sb:10,...o});blob(4,8,50,56,'rgba(60,20,60,.45)');q('M-40 48 h80 l-8 16 h-64Z','#ecd2aa');e('M-20-24 C-52-36 -52 18 -26 22 C-14 18 -12 0 -16-12Z');e('M20-24 C52-36 52 18 26 22 C14 18 12 0 16-12Z');e('M-22-20 C-20-42 20-42 22-20 C24 0 14 8 12 18 C11 34 14 44 22 48 C16 58 0 56 -4 40 C-8 24 -8 16 -14 6 C-20 0 -24-8 -22-20Z');for(const k of[-10,10]){x.fillStyle='#4a2c3e';x.beginPath();x.arc(k,-12,2.6,0,7);x.fill()}for(let j=0;j<5;j++)line(`M-6 ${8+j*8} q8 4 16 0`,'#8a6a6a',1.5,.7);line('M-14 8 q-6 12 -2 22 M14 10 q12 8 12 18','#fffaf0',4.5);x.restore()}
 // cornice with teeth, balustrade
 q('M-192 -236 H192 V-250 H-192Z','#f6e2bf');for(let X=-186;X<186;X+=15)q(`M${X} -236 h8 v9 h-8Z`,'#e9cda6',{ol:1.3,sx:2,sb:3,rim:null});q('M-200 -250 H200 V-259 H-200Z','#fff0d2');
 for(let X=-184;X<=180;X+=20)q(`M${X-3} -259 C${X-9} -270 ${X-3} -276 ${X-3} -284 h8 C${X+5} -276 ${X+11} -270 ${X+5} -259Z`,'#f3dcb6',{ol:1.5,sx:3,sb:4,lx:1,lb:2});q('M-196 -284 H196 V-292 H-196Z','#fff0d2');for(const X of[-190,190]){q(`M${X-13} -259 v-46 h26 v46Z`,'#eed5ae');q(`M${X-15} -305 h30 v-7 h-30Z`,'#fff0d2',{ol:1.8});q(`M${X-11} -323 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0Z`,'#e8cda6')}
 // drum and copper dome with green patina
 q('M-92 -292 V-346 H92 V-292Z','#f0d7b0',{sx:16});for(const k of[-66,-33,0,33,66]){q(`M${k-10} -298 V-326 C${k-10} -340 ${k+10} -340 ${k+10} -326 V-298Z`,grad(k,-338,k,-298,'#9cc4dc','#44567f'),{ol:1.8});line(`M${k} -336 V-298`,'#f4dfbc',1.8)}q('M-102 -346 H102 V-357 H-102Z','#fff0d2');
 const dome=q('M-98 -357 C-98 -476 98 -476 98 -357Z',grad(-98,-450,98,-357,'#b8ead2','#62a893','#2d6064'),{sx:24,sb:42,lx:10,lb:18,ol:3,detail(){for(const k of[-74,-44,-14,14,44,74]){line(`M${k*.12} -448 Q${k*.95} -424 ${k} -357`,'#244f56',2.6,.7);line(`M${k*.12-2.5} -448 Q${k*.95-2.5} -424 ${k-2.5} -357`,'#d6f8e2',1.4,.7)}for(const Y of[-430,-404,-380])line(`M-98 ${Y+8} Q0 ${Y-8} 98 ${Y+8}`,'#244f56',1.4,.45);for(let i=0;i<34;i++){const X=-90+r()*180,Y=-440+r()*70;const s=x.createLinearGradient(0,Y,0,Y+36);s.addColorStop(0,'rgba(190,110,60,.4)');s.addColorStop(1,'rgba(190,110,60,0)');x.fillStyle=s;x.fillRect(X,Y,2+r()*4,36)}}});
 q('M-17 -444 V-472 H17 V-444Z','#f3dcb6',{ol:2});for(const k of[-8,2])q(`M${k} -446 v-20 h7 v20Z`,'#4c5c84',{ol:1.2});q('M-22 -472 C-20 -494 20 -494 22 -472Z','#6fb39c',{ol:2.2});line('M0 -488 V-528','#3a2436',3.4);q('M-5 -496 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0Z','#ffd873',{ol:1.6});line('M-15 -508 H15','#3a2436',2.4);
 // weather vane: a little elephant
 q('M-15 -528 C-16 -540 4 -542 10 -536 C18 -538 20 -528 24 -522 L20 -520 C17 -524 15 -526 12 -524 L12 -516 h-6 v-6 h-10 v6 h-6 v-8Z','#3a2436',{ol:1,shade:null,lite:null,rim:null});
 // ivy creeping up the brick, a crack of shadow at the wall
 x.restore();D.ivy([[[318,600],[330,500],[352,400]],[[690,600],[676,520],[668,440]],[[214,600],[224,520],[240,470]]],{seed:19,n:70,size:17,spread:22,pal:['#4a1a1c','#7a2a22','#b84a28','#e07a30','#f6b24a']})}
for(const[X,sd,q]of[[20,4,-1],[1060,9,1]]){N.foliage(X+q*-40,150,250,190,{seed:sd,pal:N.PAL.autumn.leaf,leaf:N.TOOTH,size:19,bias:-.18});N.bark([{p:[[X,720],[X-q*8,420],[X-q*30,-20]],w:[46,26]},{p:[[X-q*8,360],[X-q*90,240],[X-q*210,170]],w:[22,8]}],{seed:sd,moss:.2,scale:.6});for(const[a,b,c,d]of[[-150,120,110,60],[-60,60,170,90],[-210,190,80,40],[20,210,110,90],[-90,300,70,36]])N.foliage(X-q*-a*-1*-1,b,c,d,{seed:sd+b,pal:N.PAL.autumn.leaf,leaf:N.TOOTH,size:18,bias:.1})}
const SKYL=c;use(createCanvas(W,H));
// iron railing on top of the wall: visitors lean on it to look down
{const Y0=452,Y1=575;for(let X=12;X<W+20;X+=27){line(`M${X} ${Y1} V${Y0+14}`,'#1c1226',6.4);line(`M${X-1.4} ${Y1} V${Y0+14}`,'#8a7c9c',1.6);shape(P(`M${X} ${Y0-14} C${X+7} ${Y0-2} ${X+8} ${Y0+6} ${X} ${Y0+16} C${X-8} ${Y0+6} ${X-7} ${Y0-2} ${X} ${Y0-14}Z`),{fill:'#d9a441',ol:1.8,sx:2,sb:3,lx:1,lb:2})}
 for(const Y of[Y0+22,Y1-26]){line(`M0 ${Y} H1080`,'#1c1226',9);line(`M0 ${Y-2} H1080`,'#8a7c9c',2)}for(let X=25.5;X<W;X+=54)line(`M${X-10} ${Y0+48} a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0`,'#1c1226',4);
 for(const X of[80,404,728,1052]){shape(P(`M${X-11} ${Y1+4} V${Y0-6} h22 V${Y1+4}Z`),{fill:grad(X-11,0,X+11,0,'#8b7da0','#3c3050','#1a1226'),ol:3,sx:5,sb:8});shape(P(`M${X-14} ${Y0-20} a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0Z`),{fill:grad(X-14,Y0-34,X+14,Y0-6,'#ffe7a0','#d9a441','#7c4a1c'),ol:2.8,sx:5,sb:7})}}
// ===== the wall of the dry moat =====
const wy=600,gy=1690;D.stones(-10,wy,W+10,gy+20,{seed:8,moss:.24});
// dappled shade of the trees on the wall
{const q=createCanvas(W,H),y=q.getContext('2d');const s=rng(41);y.filter='blur(7px)';y.fillStyle='#2a0c46';for(let i=0;i<260;i++){const X=s()*W,Y=wy+s()*1050;if(Math.sin(X/160+Y/210)+Math.sin(Y/130-X/300)<.35)continue;y.beginPath();y.ellipse(X,Y,14+s()*40,10+s()*22,s()*3,0,7);y.fill()}x.save();x.globalCompositeOperation='multiply';x.globalAlpha=.32;x.drawImage(q,0,0);x.restore()}
// coping
{let X=-20;while(X<W){const w=150+r()*70;shape(P(`M${X+3} ${wy-34} H${X+w-3} V${wy+16} H${X+3}Z`),{fill:grad(X,wy-34,X+40,wy+18,'#fbe8c8','#dcc3a6','#a58c92'),shade:'rgba(50,20,70,.45)',ol:3,sx:8,sy:10,sb:16,detail(){for(let i=0;i<8;i++)blob(X+r()*w,wy-30+r()*40,4+r()*14,3+r()*6,'rgba(90,60,70,.18)')}});X+=w}
 const s=x.createLinearGradient(0,wy+16,0,wy+110);s.addColorStop(0,'rgba(40,12,60,.55)');s.addColorStop(1,'rgba(40,12,60,0)');x.fillStyle=s;x.fillRect(0,wy+16,W,100)}
// leaves lying on the coping
for(let i=0;i<150;i++)leaf(D.ELM,r()*W,wy-34-r()*12+(r()<.2?18:0),22+r()*14,r()*6.3,ramp(FALL,.25+r()*.75),.5+r()*.5);
// ===== ground =====
{shape(P(`M-10 ${gy} H1090 V1930 H-10Z`),{fill:grad(0,gy,0,1920,'#c99b72','#a3755f','#6a4756'),shade:'rgba(40,10,50,.5)',ol:0,sx:0,sy:-20,sb:60,rim:null,detail(){for(let i=0;i<500;i++)blob(r()*W,gy+r()*230,6+r()*40,2+r()*9,r()<.5?'rgba(255,226,170,.16)':'rgba(60,24,50,.16)');for(let i=0;i<70;i++){const X=r()*W,Y=gy+14+r()*210,s=4+r()*11;blob(X+4,Y+4,s*1.4,s*.8,'rgba(40,14,40,.5)');shape(P(`M${X-s} ${Y} q${s*.2} ${-s*.9} ${s} ${-s*.8} q${s} 0 ${s} ${s*.7} q${-s*.2} ${s*.6} ${-s} ${s*.5} q${-s} 0 ${-s} ${-s*.4}Z`),{fill:ramp(['#8d7a80','#cbb39a','#efdcb8'],r()),ol:1.5,sx:3,sb:4,lx:1,lb:2})}}});
 const s=x.createLinearGradient(0,gy-60,0,gy+70);s.addColorStop(0,'rgba(36,10,54,0)');s.addColorStop(.46,'rgba(36,10,54,.6)');s.addColorStop(1,'rgba(36,10,54,0)');x.fillStyle=s;x.fillRect(0,gy-60,W,130)}
// ===== steel door in its frame =====
{const X0=58,X1=420,Y0=742,Y1=gy+4;blob(X1+30,1240,70,520,'rgba(30,8,50,.55)');
 shape(P(`M${X0-34} ${Y0-36} H${X1+34} V${Y1} H${X1} V${Y0} H${X0} V${Y1} H${X0-34}Z`),{fill:grad(X0,Y0-36,X1,Y0+60,'#b7aebb','#80748c','#54486a'),ol:4,sx:7,sb:12,lx:4,lb:7,detail(){for(let i=0;i<40;i++)blob(X0-34+r()*430,Y0-36+r()*980,4+r()*16,3+r()*20,'rgba(168,84,44,.35)')}});
 for(let i=0;i<11;i++){rivet(X0-18,Y0+i*92,5.5,'#a59bb0');rivet(X1+18,Y0+i*92,5.5,'#a59bb0')}
 const paint=grad(X0,Y0,X1,Y1,'#79c0a4','#3f8a7c','#265a5f','#183b48');
 shape(P(`M${X0+3} ${Y0+3} H${X1-3} V${Y1} H${X0+3}Z`),{fill:paint,shade:'rgba(8,12,46,.65)',ol:4,sx:18,sy:16,sb:44,lx:8,lb:16,detail(){for(let i=0;i<420;i++)line(`M${X0+r()*362} ${Y0+r()*950} v${10+r()*70}`,r()<.5?'#c4ecd0':'#0d2a34',1.1,.12)}});
 // pressed panels with real bevels
 const panel=(a,b,d,e)=>{shape(P(`M${a} ${b} H${d} V${e} H${a}Z`),{fill:grad(a,b,d,e,'#2a6266','#4f9c8a'),shade:'rgba(170,240,205,.5)',lite:'rgba(6,14,40,.75)',rim:'rgba(4,10,34,.8)',ol:2.4,sx:6,sy:6,sb:8,lx:7,ly:7,lb:12});shape(P(`M${a+16} ${b+16} H${d-16} V${e-16} H${a+16}Z`),{fill:grad(a,b,d,e,'#7fc8aa','#46917f','#2a6468'),shade:'rgba(8,12,46,.55)',ol:2,sx:10,sy:10,sb:22,lx:5,lb:9,detail(){for(let i=0;i<70;i++)line(`M${a+r()*(d-a)} ${b+r()*(e-b)} v${8+r()*50}`,r()<.5?'#d2f5da':'#0d2a34',1.2,.14)}})};
 panel(X0+34,Y0+230,X1-34,Y0+372);panel(X0+34,Y0+620,X1-34,Y0+888);
 // louvred vent
 shape(P(`M${X0+34} ${Y0+36} H${X1-34} V${Y0+194} H${X0+34}Z`),{fill:'#0e1a2a',ol:3,shade:null,lite:null});for(let i=0;i<7;i++)shape(P(`M${X0+40} ${Y0+44+i*21} H${X1-40} L${X1-46} ${Y0+60+i*21} H${X0+46}Z`),{fill:grad(0,Y0+44+i*21,0,Y0+60+i*21,'#a5dcc0','#4d9685','#1d4a52'),ol:1.8,sx:0,sy:4,sb:6,lx:0,ly:2,lb:3});
 // rust: bleeding from every edge and rivet, chipped paint
 for(let i=0;i<30;i++){const X=X0+10+r()*340,Y=Y0+[200,376,892,30,610][i%5]+r()*10,h=26+r()*90;const q=x.createLinearGradient(0,Y,0,Y+h);q.addColorStop(0,'rgba(150,66,28,.75)');q.addColorStop(1,'rgba(150,66,28,0)');x.fillStyle=q;x.fillRect(X,Y,2+r()*7,h)}
 for(let i=0;i<34;i++){const X=X0+8+r()*346,Y=Y0+r()*940,s=3+r()*9;shape(P(`M${X-s} ${Y} l${s*.7} ${-s*.8} l${s} ${s*.2} l${s*.5} ${s} l${-s} ${s*.6}Z`),{fill:ramp(['#6b2f1f','#a8552c','#c98a5a'],r()),ol:1,olc:'#d6f2dc',shade:null,lite:null,rim:null})}
 for(let i=0;i<9;i++)for(const X of[X0+18,X1-18])rivet(X,Y0+22+i*112,6.5,'#6cb39b');
 // strap hinges
 for(const Y of[Y0+212,Y0+596]){blob(X0+80,Y+16,110,16,'rgba(6,6,30,.5)');shape(P(`M${X0-18} ${Y-17} H${X0+120} L${X0+156} ${Y} L${X0+120} ${Y+17} H${X0-18}Z`),{fill:grad(0,Y-17,0,Y+17,'#8f88a0','#4a4460','#231f38'),ol:3,sx:4,sy:6,sb:10});for(const k of[14,58,104])rivet(X0+k,Y,5.5,'#9c94ae');shape(P(`M${X0-24} ${Y-30} h22 v60 h-22Z`),{fill:grad(X0-24,0,X0-2,0,'#b8b0c4','#4a4460'),ol:3,sx:4,sb:6})}
 // lever handle
 shape(P('M316 1106 h64 q10 0 10 10 v52 q0 10-10 10 h-64 q-10 0-10-10 v-52 q0-10 10-10Z'),{fill:grad(306,1106,390,1178,'#d8d2e2','#8a829c','#47405c'),ol:3.4,sx:6,sb:10});blob(300,1158,70,14,'rgba(6,6,30,.5)');shape(P('M350 1132 L246 1130 C230 1130 230 1154 246 1154 L350 1154Z'),{fill:grad(0,1130,0,1154,'#ffffff','#a29ab4','#4a425e'),ol:3.4,sx:3,sy:6,sb:8});rivet(350,1143,13,'#cfc8da');
 // brass lock
 blob(352,1262,70,78,'rgba(6,6,30,.6)');shape(P('M298 1190 h96 q10 0 10 10 v124 q0 10-10 10 h-96 q-10 0-10-10 v-124 q0-10 10-10Z'),{fill:grad(288,1190,404,1334,'#fff0b4','#e0a540','#a86820','#6a3614'),shade:'rgba(70,16,30,.6)',ol:4,sx:9,sb:18,detail(){for(let i=0;i<90;i++)line(`M${290+r()*110} ${1192+r()*140} l${8+r()*22} ${-5+r()*10}`,r()<.5?'#fff8d4':'#5a2c10',1.1,.4);line('M298 1200 H394 V1324 H298Z','#7a4614',2,.7)}});for(const[X,Y]of[[307,1209],[385,1209],[307,1315],[385,1315]]){rivet(X,Y,6,'#f3cb70');line(`M${X-3} ${Y-3} l6 6`,'#4a240c',1.8)}
 shape(P('M333 1254 a14 14 0 1 1 20 0 l7 40 h-34Z'),{fill:'#12080c',ol:2.4,shade:null,lite:null,rim:null});line('M331 1240 a14 14 0 0 1 24 4','#fff4c4',2,.8);
 // step
 shape(P(`M${X0-50} ${Y1-4} H${X1+50} L${X1+66} ${Y1+34} H${X0-66}Z`),{fill:grad(0,Y1,0,Y1+34,'#efd9b8','#b99c94','#7a6278'),ol:3.4,sx:6,sy:10,sb:16})}
// ===== enamel lamp over the door =====
{line('M150 640 C150 610 238 606 240 664','#1a1020',13);line('M150 640 C150 610 238 606 240 664','#4c6a62',8);line('M146 636 C148 608 230 604 236 650','#b9e0cc',2);shape(P('M132 632 h36 v34 h-36Z'),{fill:'#5a7a70',ol:3,sx:5,sb:8});x.save();x.globalCompositeOperation='screen';blob(240,716,230,190,'rgba(255,206,110,.55)');x.restore();shape(P('M226 654 h28 l8 20 C296 680 312 700 314 716 H166 C168 700 184 680 218 674Z'),{fill:grad(170,660,310,716,'#8fd0b4','#3f7d70','#1d4048'),ol:3.6,sx:10,sb:18,lx:6,lb:9});shape(P('M206 716 h68 C272 742 208 742 206 716Z'),{fill:'#fff6cf',ol:2.6,shade:'rgba(255,170,60,.6)',lite:null});}
// ===== pipe with a red valve on the right =====
{for(const X of[1012]){blob(X+26,1140,40,560,'rgba(30,8,50,.4)');shape(P(`M${X} ${wy+16} h30 V${gy+6} h-30Z`),{fill:grad(X,0,X+30,0,'#f0b58a','#b2643f','#54243a'),ol:3.2,sx:8,sb:12,detail(){for(let i=0;i<50;i++)blob(X+r()*30,wy+r()*1080,3+r()*9,5+r()*22,r()<.4?'rgba(90,170,140,.4)':'rgba(70,24,30,.3)')}});for(const Y of[760,1090,1420])shape(P(`M${X-8} ${Y} h46 v24 h-46Z`),{fill:grad(X-8,0,X+38,0,'#ffd0a4','#a8583c','#4a2034'),ol:3,sx:5,sb:8})}}
// ===== ivy =====
D.ivy([[[1085,590],[960,700],[900,880]],[[1085,640],[1010,860],[985,1120]],[[1060,580],[1075,900],[1046,1330]],[[960,585],[880,650],[846,760]]],{seed:6,n:120,size:38,spread:40});
D.ivy([[[-6,590],[30,660],[8,820]],[[-6,700],[16,900],[4,1090]]],{seed:12,n:60,size:32,spread:22});
D.grass(430,1080,()=>gy+10,260,56,31);D.grass(-10,30,()=>gy+10,40,60,33);
// ===== props =====
// tin bucket with a brush
{const X=436,Y=1640;blob(X+58,Y+112,92,22,'rgba(30,8,40,.6)');shape(P(`M${X+74} ${Y+20} L${X+126} ${Y-206} l15 4 L${X+92} ${Y+24}Z`),{fill:grad(X+74,0,X+141,0,'#ecb878','#9a5e36'),ol:3,sx:5,sb:7});
 shape(P(`M${X} ${Y} L${X+16} ${Y+112} H${X+100} L${X+116} ${Y}Z`),{fill:grad(X,0,X+116,0,'#f4f0f8','#aaa3ba','#d5cfe0','#5e5674'),ol:3.6,sx:14,sb:22,detail(){for(const k of[24,84])line(`M${X} ${Y+k} H${X+116}`,'#4a4260',3,.6),line(`M${X} ${Y+k+4} H${X+116}`,'#fff',1.6,.7);for(let i=0;i<14;i++)blob(X+r()*116,Y+60+r()*56,4+r()*9,4+r()*8,'rgba(160,80,40,.35)')}});shape(P(`M${X-4} ${Y} a62 13 0 1 0 124 0 a62 13 0 1 0-124 0Z`),{fill:'#2a2238',ol:3.4,lite:null,shade:null});line(`M${X+2} ${Y-2} C${X+10} ${Y-74} ${X+30} ${Y-84} ${X+44} ${Y-78}`,'#2a2238',5);}
const BG=c;
use(createCanvas(W,H));
// leaves on the ground, with their shadows
for(let i=0;i<95;i++){const X=r()*W,Y=gy+44+r()*190,s=26+r()*22,a=r()*6.3;if(X>420&&Y<1888)continue;x.save();x.globalAlpha=.4;leaf(D.ELM,X+6,Y+7,s,a,'#200a2a',.8,0);x.restore();leaf(r()<.5?D.OAK:D.ELM,X,Y,s,a,ramp(FALL,.25+r()*.75),.6+r()*.4)}
// crate of fruit
{const X=-96,Y=1776;blob(X+110,Y+122,190,34,'rgba(30,8,40,.6)');
 for(let i=0;i<9;i++){const a=X+24+i*22+r()*8,b=Y-4-(i%3)*18;shape(P(`M${a-24} ${b} a24 24 0 1 0 48 0 a24 24 0 1 0-48 0Z`),{fill:ramp(['#f07a1e','#ff9d2e','#d9432c'],r()),ol:3,sx:10,sb:14,lx:4,lb:7,detail(){for(let k=0;k<12;k++){x.fillStyle='rgba(120,40,10,.4)';x.beginPath();x.arc(a-20+r()*40,b-20+r()*40,1.2,0,7);x.fill()}}});line(`M${a} ${b-22} l3 -8`,'#4a2a18',3)}
 for(const k of[0,1,2,3])shape(P(`M${X+128+k*8} ${Y-62+k*3} C${X+160+k*14} ${Y-44+k*10} ${X+176+k*14} ${Y-8+k*4} ${X+168+k*15} ${Y+22} C${X+150+k*13} ${Y+10} ${X+120+k*10} ${Y-20+k*4} ${X+118+k*7} ${Y-54+k*3}Z`),{fill:grad(X+120,Y-60,X+200,Y+20,'#fff08a','#f6c02e','#b8761c'),ol:3,sx:8,sb:12,detail(){line(`M${X+126+k*8} ${Y-50} C${X+150+k*12} ${Y-30} ${X+162+k*13} ${Y-4} ${X+162+k*14} ${Y+14}`,'#a8701c',2,.5)}});
 for(let j=0;j<3;j++){const y0=Y+8+j*38;shape(P(`M${X-8} ${y0} H${X+232} V${y0+32} H${X-8}Z`),{fill:grad(X,y0,X+232,y0+32,'#e3ae6c','#bd7d48','#80492f'),ol:3.2,sx:7,sy:6,sb:12,detail(){for(let k=0;k<16;k++){const a=X+r()*220,b=y0+r()*32;line(`M${a} ${b} q${20+r()*30} ${-3+r()*6} ${50+r()*50} 0`,r()<.6?'#6a3820':'#ffdca0',1.4,.5)}blob(X+60+j*50,y0+16,6,5,'rgba(70,30,16,.7)')}})}
 for(const a of[X-2,X+206]){shape(P(`M${a} ${Y+2} h26 v118 h-26Z`),{fill:grad(a,Y,a+26,Y+118,'#f0c07c','#a86a3c'),ol:3.2,sx:6,sb:9});for(const k of[24,62,100])rivet(a+13,Y+k,3.6,'#8a8298')}}

const FG=c;
use(createCanvas(W,H));
// out-of-focus branch close to the camera
{const q=createCanvas(W,700),k=L.ctx;L.ctx=q.getContext('2d');const s=rng(61);for(const[a,b,d,e]of[[0,40,120,80],[120,0,120,70],[1000,20,130,80],[1080,130,90,80]])D.clump(a,b,d,e,{r:s,pal:FALL,leaf:D.OAK,size:74,n:46,sh:0,bias:.05});L.ctx=k;x.save();x.filter='blur(6px)';x.drawImage(q,0,0);x.restore();
}
const BR=c;
const {kf,hk,sm}=K;
const blink=(t,...ts)=>{let v=1;for(const b of ts){const d=t-b;if(d>-.07&&d<.17)v=Math.min(v,d<0?1-sm((d+.07)/.07):sm(d/.17))}return v};
const CL=1.32,DUR=3.6; // the lock clicks
const lv=[...Array(15)].map((_,i)=>{const k=rng(700+i);return{x:k()*W,y:k()*H,v:90+k()*90,s:28+k()*18,p:k()*6,c:k(),w:1.2+k()*1.4}});
function fu(t){A.setFur(['#f29a45','#d96f27','#b8501c','#8e3714','#ffc27a'],['#e88435','#bd561e']);A.setSkin('#8b6253');A.setCenter(780);
 const br=Math.sin(t*2.1)*4;                                  // breathing
 const work=1-sm((t-CL)/.12);                                  // busy with the lock until it clicks
 const tw=work*(Math.sin(t*15)*.11+Math.sin(t*6.3)*.07)+kf(t,[[CL-.1,0],[CL,-.26],[CL+.22,.02]]);   // twist of the wrist, then the decisive turn
 const wx=522+work*Math.sin(t*7.5)*5+kf(t,[[CL-.06,0],[CL+.04,-7],[CL+.35,0],[2.1,0],[2.5,16],[3.6,18]]),wy=1330+work*Math.cos(t*9.2)*4+kf(t,[[2.1,0],[2.5,10]]);
 const lean=kf(t,[[0,-16],[CL,-20],[CL+.16,-6],[1.75,0],[2.5,6]]);                 // weight shifts towards the door, then back
 const dip=kf(t,[[0,10],[CL,13],[CL+.14,-7],[1.8,0]]);
 const sh=(t>CL+.55&&t<2.6)?Math.sin((t-CL-.55)*22)*3*(1-sm((t-2.0)/.6)):0;        // a little chuckle in the shoulders
 blob(772,1832,330,44,'rgba(26,4,36,.75)');
 x.save();x.translate(lean*.55,br*.5+dip*.45);
 A.fur({sh:A.spl([[640,1150],[560,1230],[522,1370],[520,1500],[560,1640],[660,1716],[790,1732],[910,1708],[1000,1630],[1030,1490],[1016,1350],[972,1220],[890,1150],[770,1126]]),seed:3,len:86,n:2400,g:.75,flow:X=>(X-775)*.0012,sx:44,sb:90});
 x.save();x.globalCompositeOperation='multiply';blob(780,1720,150,90,'rgba(90,20,30,.85)');blob(790,1560,190,60,'rgba(150,60,40,.3)');x.restore();x.restore();
 const kl=lean*.18;
 A.foot(946,1772,.95,1);A.limb([1016+kl,1606],[1000,1690],[950,1768],52,46,30,31,44,620);A.limb([870+lean*.4,1610+br*.3],[946,1572],[1024+kl,1606],80,74,60,37,46,760);
 A.foot(622,1774,.97,-1);A.limb([552+kl,1612],[566,1696],[618,1770],54,47,31,33,44,620);A.limb([700+lean*.4,1622+br*.3],[622,1580],[546+kl,1612],84,76,62,39,46,760);
 const sR=[936+lean*.9,1240+br+dip*.8+sh],eR=[1040+lean*.4,1414+br*.4];const tap=[0,1,2].map(i=>Math.max(0,Math.sin(t*9-i*.9))*work*.8);
 A.limb(sR,[lerp(sR[0],eR[0],.55)+8,lerp(sR[1],eR[1],.5)],eR,74,66,50,35,56,760);A.restHand(1004,1580,.1,.84,-1,tap);A.limb([eR[0]+2,eR[1]-10],[eR[0]-2,1490],[1006,1566],50,44,27,43,42,620);
 const hx=716+lean+kf(t,[[0,-14],[CL+.1,-14],[1.8,4]]),hy=985+br*1.1+dip+sh*1.3;
 A.fuHead({x:hx,y:hy,s:.92,rot:kf(t,[[0,-.13],[.7,-.1],[CL,-.14],[CL+.18,-.02],[1.95,.05],[2.7,.02],[3.2,.07]]),turn:kf(t,[[0,-.95],[CL+.1,-.95],[1.95,-.12],[3.6,-.08]]),
  look:[kf(t,[[0,-.75],[CL+.12,-.75],[CL+.32,.35],[1.9,0]]),kf(t,[[0,.75],[CL+.1,.75],[CL+.32,0]])],open:blink(t,.55,CL+.28,2.95)*kf(t,[[0,.72],[CL,.7],[CL+.14,1.18],[2.1,1.05]]),
  grin:kf(t,[[0,.08],[CL,.05],[CL+.16,.3],[1.8,.4],[2.15,1]]),teeth:kf(t,[[1.85,0],[2.2,.9]]),brow:kf(t,[[0,-.35],[CL,-.45],[CL+.13,1.1],[1.9,.9],[2.4,.7],[3.0,1.0]]),browR:kf(t,[[2.6,0],[2.9,1.1]]),smirk:1});
 const ha=.62+tw,ca=Math.cos(ha),sa=Math.sin(ha),tip=[wx-2+(-168*ca+14*sa)*.98,wy-4+(-168*sa-14*ca)*.98];
 {const k0=[343,1246],w=`M${k0[0]} ${k0[1]} Q${(k0[0]+tip[0])/2} ${Math.min(k0[1],tip[1])-9} ${tip[0]} ${tip[1]}`;line(w,'#1c1424',8);line(w,'#cdc8de',4.8);x.save();x.translate(0,-2);line(w,'#fff',1.8);x.restore()}
 const sL=[640+lean*.95,1236+br+dip*.8+sh],eL=[584+lean*.15,1500+br*.2];
 A.limb(sL,[lerp(sL[0],eL[0],.5)-14,lerp(sL[1],eL[1],.5)],eL,78,68,52,23,58,820);A.pinchHand(wx-2,wy-4,ha,.98,true);A.limb([eL[0]+6,eL[1]+20],[lerp(eL[0],wx,.45)-8,lerp(eL[1],wy,.45)],[wx,wy],56,48,29,51,40,760);
}

// the door on its own, so it can swing open
const DX=58,DY=742,DW=364,DH=950,DOOR=createCanvas(DW,DH);DOOR.getContext('2d').drawImage(BG,DX,DY,DW,DH,0,0,DW,DH);
const {Stage,falling}=require('../core/stage');const st=new Stage({W,H,homeX:W/2,homeY:H/2,worldW:W,worldH:H,margin:0});
// o: t = Fu's clock (the lock clicks at 1.32), g = running time for wind and light, cam, open 0..1, people(): drawn behind the railing
function draw(o){L.olK=.62;const{t,g}=o;st.begin(o.cam);x=L.ctx;c=st.c;st.draw(SKYL,.9);st.depth(1);if(o.people){L.olK=1;o.people();L.olK=.62}st.draw(BG,1);st.depth(1);
 const op=o.open||0;if(op>.001){x.fillStyle=grad(DX,DY,DX+DW,DY+DH,'#fff0c0','#ffd98c','#d99a5a');x.fillRect(DX+2,DY+2,DW-4,DH);blob(DX+DW*.7,DY+DH*.5,260,620,'rgba(255,250,220,.7)');for(let i=0;i<46;i++){const r=rng(i+70);K.strand(DX+20+r()*330,DY+DH,DX+30+r()*330,DY+DH-60,DX+20+r()*330,DY+DH-60-r()*110,5,ramp(N.PAL.autumn.grass,.4+r()*.5))}const k=1-op*.42;x.save();x.beginPath();x.rect(DX,DY,DW,DH+4);x.clip();x.translate(DX,DY);x.transform(k,op*.035,0,1,0,0);x.drawImage(DOOR,0,0);x.fillStyle=`rgba(30,10,60,${.3*op})`;x.fillRect(0,0,DW,DH);x.fillStyle='#173842';x.fillRect(DW-1,0,16*op/k,DH);x.restore()}
 x.save();x.globalCompositeOperation='screen';blob(240,716,230,190,`rgba(255,206,110,${.2+.08*Math.sin(g*23)*Math.sin(g*7)})`);x.restore();
 if(!o.noFu)G.lit(()=>{const pc=x;x=L.ctx;fu(t);x=pc},m,{shade:.3,wide:.3,rim:.85,tint:.04,halo:.45,size:.9});x=L.ctx;
 const gl=.35+.3*Math.max(0,Math.sin(t*15))*(t<CL?1:0),fl=t>CL?Math.exp(-(t-CL)*5):0;if(!o.noFu&&op<.02){x.save();x.globalCompositeOperation='screen';blob(343,1246,40+fl*110,40+fl*110,`rgba(255,240,190,${Math.min(1,gl+fl)})`);x.restore();const R0=16+gl*20+fl*70;for(let k=0;k<4;k++){const a=k*Math.PI/4+.3+t*.4,R=k%2?R0*.55:R0;line(`M${343-Math.cos(a)*R} ${1246-Math.sin(a)*R} L${343+Math.cos(a)*R} ${1246+Math.sin(a)*R}`,'#fff',2.2,Math.min(1,.5+fl))}}
 st.draw(FG,1);st.depth(1);falling(W,H,g+4,{n:16,wind:.25,size:26,pal:N.PAL.autumn.leaf});L.olK=1;x.setTransform(1,0,0,1,0,0);G.pollen(W,H,g,m,{n:120,camX:o.cam.x,camY:o.cam.y});G.sparks(W,H,g,m,{n:18});return st.light(g,{rays:.6,soft:.3,dust:20,vignette:.36})}
const cam1=t=>{const zm=hk(t,[[0,1.2],[CL,1.24],[2.2,1.12],[DUR,1.17]]);return{x:hk(t,[[0,455],[CL,470],[2.2,585],[DUR,610]]),y:hk(t,[[0,1230],[CL,1235],[2.2,1120],[DUR,1110]]),z:zm}};
module.exports={draw,cam1,CL,W,H};
