const K=require('../core/lib');const {L,cl,lerp,rng,shape,P,line,blob}=K;const {grad}=require('./parts');const {ramp}=require('../core/nature');
function house(x,r,X0,Y0,S){x.save();x.translate(X0,Y0);x.scale(S,S);const q=(d,f,o={})=>shape(P(d),{fill:f,shade:'rgba(70,30,90,.45)',lite:'rgba(255,240,200,.65)',ol:2.4,olc:'#4a2c3e',sx:9,sb:16,lx:4,lb:7,...o});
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
 x.restore();}

module.exports={house};
