// outdoor sets painted with the ledge method
const K=require('../core/lib');const {L,rng,lerp,cl,createCanvas}=K;const {fbm,noise}=require('../core/noise');const O=require('./outdoor');const {sm,mixc,hx}=O;const I=require('./isle');
const S=+(process.env.LS||1.6),W=2600,H=1920;
const mk=()=>{const c=createCanvas(Math.round(W*S),Math.round(H*S));return[c,c.getContext('2d')]};
// ---------- the whole island, a speck in the ocean
function wide(){const[c,x]=mk(),HZ=780,SUN=[560,380];
 O.sky(x,S,{W,HZ,SUN,sd:11,clouds:[[1900,740,1200,520,18],[2400,520,520,260,8],[1350,770,520,160,8],[330,740,760,180,12],[120,470,480,180,9],[900,780,520,110,8],[820,330,400,100,7]]});
 O.islets(x,S,HZ,[[300,90,30],[2200,120,40]]);
 O.sea(x,S,{W,HZ,y1:H,SUN,sd:9,scale:2.2,rough:.7,fov:1200});
 // the island: a flat grassy shelf on the left, a twin spire on the right, all standing in the swell
 const WL=930,topY=X=>{if(X<1040||X>1560)return 1e9;let t=WL;const sh=862+(noise(X/14,1,3)-.5)*6;if(X<1250)t=Math.min(t,X<1080?lerp(WL,sh,(X-1040)/40):sh);const sp=(cx,w,tp)=>{const u=Math.abs(X-cx)/w;return u<1?tp+(WL-tp)*Math.pow(u,1.4)+(noise(X/8,cx,4)-.5)*18:1e9};t=Math.min(t,sp(1330,120,610),sp(1440,90,720),sp(1520,60,850),sp(1235,40,820));if(X>1250&&X<1560)t=Math.min(t,880);return t};
 O.rock(x,S,[1020,580,1580,WL+4],(X,Y)=>({d:Math.min(Y-topY(X),(WL+2-Y)*4),fade:.18}),{cw:.35,round:60,relief:60,moss:1.6,sd:80});
 // grass on the shelf
 x.save();x.scale(S,S);{const r=rng(3);for(let i=0;i<900;i++){const X=1060+r()*190,Y=topY(X)+r()*8;x.fillStyle=['#4e7a26','#7aa038','#a8c050'][i%3];x.fillRect(X,Y-2-r()*4,.8,3+r()*4)}}x.restore();
 // white water all round the foot
 {const pc=L.ctx;L.ctx=x;x.save();x.scale(S,S);I.surf(960,1640,X=>WL+4+6*Math.sin(X/30),{s:.35,sd:5});x.restore();L.ctx=pc}
 O.horizonHaze(x,S,W,HZ);O.rays(x,S,{W,H,SUN,HZ});
 return c}
// ---------- the cove: cliffs close it on both sides, pale sand, a slice of sea between
function cove(){const[c,x]=mk(),HZ=820,SUN=[1180,360];
 O.sky(x,S,{W,HZ,SUN,sd:13,clouds:[[800,790,900,300,14],[1900,780,800,260,12],[1300,560,500,140,8],[500,420,420,140,7]]});
 O.sea(x,S,{W,HZ,y1:1440,SUN,sd:12,scale:2.2,rough:.7});
 const shore=X=>1400+22*Math.sin(X/260)+10*Math.sin(X/90);
 // sand: big soft patches, ripples shrinking with distance, wet shine near the water
 {x.save();x.scale(S,S);x.fillStyle='#d8bf98';x.beginPath();x.moveTo(0,H);for(let X=0;X<=W;X+=8)x.lineTo(X,shore(X));x.lineTo(W,H);x.fill();x.restore();
  const y0=Math.floor(1360*S),h=Math.round(H*S)-y0,PW=Math.round(W*S),img=x.getImageData(0,y0,PW,h),D=img.data,r=rng(61),far=hx('#d4bc98'),near=hx('#c8a47c'),wet=hx('#8a8c8c');
  for(let j=0;j<h;j++){const Y=(y0+j)/S,t=cl((Y-1400)/520);for(let i=0;i<PW;i++){const X=i/S,sh=shore(X);if(Y<sh)continue;const k=(j*PW+i)*4,big=fbm(X/420,Y/160,3,7)-.5,wp=fbm(X/260,Y/90,2,9)*60,rip=Math.sin((Y*1.6+wp+X*.08)/(2.2+t*7))*(.5+.5*t),gr=(r()-.5)*(10+t*24);let cc=mixc(far,near,t);const wt=cl(1-(Y-sh)/(60+18*Math.sin(X/140)));cc=mixc(cc,wet,wt*.55);const f=1+big*.16+rip*.04;for(let q=0;q<3;q++)D[k+q]=cl((cc[q]*f+gr)/255)*255}}x.putImageData(img,0,y0)}
 // sky shine on the wet band
 x.save();x.scale(S,S);x.globalCompositeOperation='screen';x.filter='blur(6px)';x.fillStyle='rgba(170,200,230,.35)';x.beginPath();for(let X=0;X<=W;X+=10)x.lineTo(X,shore(X));for(let X=W;X>=0;X-=10)x.lineTo(X,shore(X)+50+16*Math.sin(X/140));x.fill();x.restore();
 {const pc=L.ctx;L.ctx=x;x.save();x.scale(S,S);I.surf(0,W,X=>shore(X)+4,{s:1.2,sd:63});x.restore();L.ctx=pc}
 // sand detail: pebbles, small dune-grass tufts at the sides, turtle tracks
 L.ctx=x;x.save();x.scale(S,S);{const r=rng(71);for(let i=0;i<900;i++){const X=r()*W,Y=lerp(1440,H,Math.pow(r(),.8)),k=.4+(Y-1400)/520*1.6;x.fillStyle=['rgba(120,96,80,.55)','rgba(240,226,200,.7)','rgba(90,80,76,.5)'][i%3];x.beginPath();x.ellipse(X,Y,(2+r()*4)*k,(1.2+r()*2)*k,0,0,7);x.fill()}
  for(const[X0,X1]of[[760,900],[1500,1420]])for(let k=0;k<34;k++){const u=k/34,X=lerp(X0,X1,u),Y=lerp(1470,1900,u);for(const sg of[-1,1]){x.fillStyle='rgba(110,80,60,.28)';x.beginPath();x.ellipse(X+sg*26*(.5+u),Y,6+u*9,3+u*3,0,0,7);x.fill()}}}x.restore();
 // cliffs
 const lTop=Y=>820-560*sm(1600,300,Y)+(fbm(Y/50,1,3,91)-.5)*60,lEdge=Y=>{const u=cl((Y-300)/1300);return 220+640*Math.pow(u,.8)+(fbm(Y/70,2,3,92)-.5)*70};
 O.rock(x,S,[0,260,980,1620],(X,Y)=>({d:Math.min(lEdge(Y)-X,Y-300-(fbm(X/40,3,3,93)-.5)*60,(1560+40*fbm(X/60,1,3,97)-Y)*2),shadow:.75+.35*cl((lEdge(Y)-X)/500)}),{sd:90,round:360,relief:240});
 const rEdge=Y=>{const u=cl((Y-260)/1340);return 2380-620*Math.pow(u,.8)+(fbm(Y/70,5,3,94)-.5)*70};
 O.rock(x,S,[1620,220,2600,1620],(X,Y)=>({d:Math.min(X-rEdge(Y),Y-260-(fbm(X/40,6,3,95)-.5)*60,(1570+40*fbm(X/60,2,3,98)-Y)*2),shadow:1}),{sd:96,round:360,relief:240});
 // contact shadows where cliffs and boulders meet the sand
 x.save();x.scale(S,S);x.globalCompositeOperation='multiply';for(const[X,Y,w,h]of[[930,1622,260,30],[1760,1664,280,34],[1330,1452,110,14],[600,1560,520,40],[2000,1560,560,40]]){const g=x.createRadialGradient(X,Y,0,X,Y,w);g.addColorStop(0,'rgba(80,60,70,.7)');g.addColorStop(1,'rgba(80,60,70,0)');x.fillStyle=g;x.beginPath();x.ellipse(X,Y,w,h,0,0,7);x.fill()}x.restore();
 // boulders on the sand (the birds stand on the left one)
 O.boulders(x,S,[650,1380,2050,1780],[[930,1620,210,150],[1760,1660,230,170],[1330,1450,90,50]],{moss:.5});
 // seaweed and shells
 L.ctx=x;x.save();x.scale(S,S);{const r=rng(67);for(let i=0;i<16;i++){const X=r()*W,Y=shore(X)+70+r()*40,k=.6+((Y-1380)/540);for(let q=0;q<12;q++)K.strand(X,Y,X+(r()-.5)*60*k,Y-4,X+(r()-.5)*110*k,Y+(r()-.5)*10,3*k,['#1a2a18','#3a5a26','#6a7a30'][q%3],.9)}for(let i=0;i<50;i++){const X=r()*W,Y=lerp(shore(X)+90,1900,r()),k=.5+((Y-1380)/540)*1.5;x.fillStyle=['#fff4ec','#f4c8b8','#e8dcc8'][i%3];x.beginPath();x.moveTo(X-6*k,Y);x.quadraticCurveTo(X,Y-12*k,X+6*k,Y);x.fill()}}x.restore();
 O.horizonHaze(x,S,W,HZ,Y=>0);O.rays(x,S,{W,H,SUN,HZ,a0:.9,cut:[[0,0,900,H],[1700,0,W,H]]});
 return c}
// ---------- the Paris garden: the approved formal garden and chateau at the back, a lush lawn for the duel in front
function park(){const[c,x]=mk(),Ocar=require('../caraboo/outside'),D=require('../caraboo/dense'),src=Ocar.park();
 x.save();x.scale(S,S);x.filter='blur(10px)';x.drawImage(src,0,0,450,2880,0,0,300,1920);x.drawImage(src,2550,0,450,2880,2300,0,300,1920);x.filter='none';x.drawImage(src,0,0,3000,2880,300,0,2000,1920);
 L.ctx=x;for(const[X,Y,k]of[[470,1220,1],[1530,1220,-1]])D.put(X+300,Y,()=>D.column(()=>D.bust(k>0)),1);x.restore();
 // tone the chateau and garden down into the warm morning haze so it sits behind the lawn
 x.save();x.scale(S,S);x.globalCompositeOperation='multiply';{const g=x.createLinearGradient(0,0,0,1300);g.addColorStop(0,'rgba(236,214,206,1)');g.addColorStop(1,'rgba(214,196,176,1)');x.fillStyle=g;x.fillRect(0,0,W,1300)}x.restore();
 const edgeY=X=>1165+30*Math.sin(X/170)+16*Math.sin(X/61)+14*noise(X/20,3,5);
 O.grass(x,S,{W,H,y0:1150,edgeY,n:300000,nf:2600,far:'#9ab848',midg:'#58862a',near:'#2a4e18',avoid:(X,Y)=>Math.abs(X-1300)<320&&Y>1500});
 // morning light: warm from the upper left, a soft glow over the lawn
 x.save();x.scale(S,S);x.globalCompositeOperation='screen';const g=x.createRadialGradient(500,300,0,500,300,1800);g.addColorStop(0,'rgba(255,214,150,.35)');g.addColorStop(1,'rgba(255,214,150,0)');x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();
 return c}
module.exports={wide,cove,park,S};
if(require.main===module){const n=process.argv[2];const c=module.exports[n]();require('fs').writeFileSync(process.argv[3],c.toBuffer('image/jpeg',92));console.log(n,c.width,c.height)}
