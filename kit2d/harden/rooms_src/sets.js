// HARDEN-HICKEY sets. Outside: 2600 x 1920, horizon 820, sun upper left. Saved as art/*.jpg for the film.
require("../core/lib").L.noOl=true;
const K=require('../core/lib');const {L,rng,lerp,cl,blob,line,P,strand}=K;const N=require('../core/nature'),G=require('../core/light'),Mt=require('../core/materials');const {fbm,noise,ss}=require('../core/noise');const {mix,ramp}=N;const {S,grad}=require('../norton/sets');
const I=require('./isle');const {W,HZ,M,terrain,ocean,surf,ridged,mul,scr,lt,dk}=I;const V=require('../demara/views');
const lay=(fn,w=W,h=1920)=>I.layer(w,h,fn,1);
const skyDay=(o={})=>{G.gradientSky(W,HZ+40,M,o.sun||[.18,.42]);G.cirrus(W,520,M,{seed:o.seed||4,alpha:.55});for(const[x0,y,w,h,s,p]of o.cl||[[560,HZ+14,980,400,5,.45],[1500,HZ+8,760,250,9,.5],[2250,HZ+10,900,330,13,.5],[1150,400,520,150,21,.5]])G.cumulus(x0,y,w,h,M,{seed:s,peak:p,res:1.5})};
// tufts of tough green grass and little succulents that grow on the rock
const tufts=(pts,s,sd)=>{const r=rng(sd),pal=['#1e3a22','#2e5a2c','#4f8038','#86ac48','#c8d47a'];for(const[x,y,k]of pts){const n=Math.round(14*(k||1));mul(()=>blob(x+6*s,y+2,30*s*(k||1),5*s,'rgba(30,20,50,.45)'));for(let i=0;i<n;i++){const a=-1.57+(r()-.5)*1.9,l=(22+r()*34)*s*(k||1);strand(x+(r()-.5)*16*s,y,x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.55,x+Math.cos(a)*l,y+Math.sin(a)*l+l*.12,2.4*s,ramp(pal,.25+r()*.7),.95)}}};
const pebbles=(x0,x1,yf,n,s,sd)=>{const r=rng(sd);for(let i=0;i<n;i++){const x=lerp(x0,x1,r()),y=yf(x)+r()*40*s,w=(4+r()*12)*s;mul(()=>blob(x+w*.4,y+w*.25,w,w*.35,'rgba(30,20,50,.5)'));S(`M${x-w} ${y} C${x-w} ${y-w*.9} ${x+w} ${y-w*.9} ${x+w} ${y} C${x+w*.6} ${y+w*.3} ${x-w*.6} ${y+w*.3} ${x-w} ${y}Z`,grad(x-w,y-w,x+w,y,'#a88a78','#5a4444','#2a2026'),{ol:.9,sb:2,rim:null})}};
// ================= the rock top: the ledge he claims, the sea far below, a great spire behind
const rockTop=(noShip)=>lay(x=>{skyDay({cl:[[560,HZ+14,980,400,5,.45],[1380,HZ+8,900,360,9,.55],[2250,HZ+10,900,330,13,.5],[1250,300,700,220,21,.5]]});
 // a far stack on the horizon and the hazy rest of the island on the right
 terrain(80,520,X=>HZ+2-150*Math.exp(-Math.pow((X-300)/120,2))*(.8+.3*ridged(X/90,2,3,5)),HZ+2,{sd:21,hf:.62,scale:.45,vegAmt:.3});
 terrain(1500,2600,X=>HZ+2+I.sky([[1800,240,170],[2150,360,130],[2480,300,200]],3,16)(X),HZ+2,{sd:3,hf:.45,scale:.6,vegAmt:.75,haze:'#c8dcec'});
 ocean(HZ,1920,{sun:620});
 // rocks breaking the water at the foot of the cliffs, with white water
 for(const[a,b,h,sd]of[[420,640,120,31],[760,900,70,33]]){terrain(a,b,X=>1250-h*Math.exp(-Math.pow((X-(a+b)/2)/((b-a)*.32),2))*(.7+.4*ridged(X/40,1,3,sd)),1262,{sd,scale:.5,vegAmt:0});surf(a-20,b+20,X=>1258+4*Math.sin(X/30),{s:.8,sd})}
 // his schooner at anchor below the cliffs
 if(!noShip){const {at}=require('../norton/places');mul(()=>blob(1060,1150,120,8,'rgba(10,30,80,.35)'));at(1060,1150,.3,()=>I.schooner(0));for(let i=0;i<30;i++)blob(1060-140-i*7,1152+Math.sin(i)*2,12,2,'rgba(230,245,255,.45)')}
 // the great spire on the right
 const sp=X=>{const s=I.sky([[2050,1500,230],[1760,640,110]],7,22)(X);return 1760+s};terrain(1560,2600,sp,1920,{sd:7,scale:1.25,vegAmt:.6,cell:2.2});
 // the ledge: a grassy shoulder of rock high above the sea. Its left end breaks off into a cliff
 const rim=X=>1430+24*Math.sin(X/210)+26*ridged(X/260,1,3,4)+(X<620?Math.pow((620-X)/70,2)*5:0);
 terrain(0,900,X=>rim(X)-6,1920,{sd:12,scale:1.1,vegAmt:.15,cell:1.8});
 surf(0,300,X=>1860+40*((300-X)/300)+12*Math.sin(X/60),{s:1.3,sd:9});
 const gt=X=>X<300?3000:rim(X)+8;x.save();const gp=new K.Path2D();gp.moveTo(250,1920);for(let j=0;j<=20;j++){const u=j/20,X=lerp(250,640,u)+30*Math.sin(u*9),Y=lerp(1920,rim(640)+8,u);gp.lineTo(X,Y)}for(let X=640;X<=2000;X+=8)gp.lineTo(X,rim(X)+6);gp.lineTo(2000,1920);gp.closePath();x.clip(gp);x.fillStyle=grad(0,1430,0,1920,'#4a5a2c','#3a4a26','#2a3820');x.fillRect(500,1400,1600,520);
 N.grass(2100,gt,1920,{seed:16,n:26000,pal:['#1c2c1a','#2e4a22','#4e6e2c','#7e9440','#b8b45a','#e8d890'],h0:10,h1:70});x.restore();
 // the rim is bare rock where the grass stops
 for(let X=640;X<1990;X+=3){const y=rim(X);line(`M${X} ${y-4} l0 ${10+8*noise(X/20,1,3)}`,ramp(['#3a2c2c','#7a5c4a','#c8a27c'],.4+.5*noise(X/14,2,4)),4,.9)}
 const LD=require('../castaway/land'),VP=['#1a1218','#2e2228','#4e3c3c','#7e6456','#c0a282'];
 for(const[X,Y,w,h,sd]of[[690,1560,300,170,41],[1880,1520,260,150,43],[1560,1500,120,70,45],[860,1470,90,50,47]])LD.boulder(X,Y,w,h,sd,{pal:VP,moss:.15});
 tufts([[760,1590,1.6],[950,1470],[1640,1508,1.2],[1990,1540,1.6],[600,1880,2.6],[2000,1860,2.8]],1.3,8);
 LD.boulder(430,1990,620,300,49,{pal:VP,moss:.1});{const r=rng(3);for(let j=0;j<60;j++){const u=j/60,X=lerp(250,640,u)+30*Math.sin(u*9),Y=lerp(1920,rim(640)+8,u);strand(X,Y,X-14,Y-10,X-24+r()*8,Y-26-r()*14,4,ramp(['#2e4a22','#6e8a38','#c8c060'],r()),.95)}}
});

// ================= far out: the whole island, a speck in an endless ocean (seen from high up)
const wide=()=>lay(x=>{const hz=520;G.gradientSky(W,hz+30,M,[.2,.6]);G.cirrus(W,400,M,{seed:8,alpha:.6});
 ocean(hz,1920,{sun:700,n:5200,cols:['#1a4a8e','#1c58a6','#2268b4','#2a7abc','#3a8cc4']});
 // big soft clouds drifting below us cast shadows on the sea
 for(const[X,Y,w,h,sd]of[[380,760,600,200,31],[2240,700,700,220,33],[1900,1560,560,160,35]]){mul(()=>{x.save();x.filter='blur(30px)';blob(X+160,Y+260,w*.55,h*.35,'rgba(10,30,70,.35)');x.restore()})}
 // the island: jagged peaks, green slopes, white surf all round
 const cx=1300,cy=1120,iw=560;const top=X=>{const u=(X-cx)/iw;if(Math.abs(u)>1)return 3000;return cy-Math.pow(1-u*u,.7)*150*(.55+.6*ridged(X/55,3,4,9))-260*Math.exp(-Math.pow((X-cx+120)/70,2))-190*Math.exp(-Math.pow((X-cx-170)/60,2))};
 mul(()=>{blob(cx+30,cy+24,iw*1.02,60,'rgba(12,40,90,.5)')});
 scr(()=>{x.save();x.filter='blur(6px)';blob(cx,cy+6,iw*1.08,46,'rgba(150,220,235,.55)');x.restore()});
 terrain(cx-iw,cx+iw,top,cy+14,{sd:19,scale:.5,vegAmt:.9,cell:1.2});
 surf(cx-iw-10,cx+iw+10,X=>cy+12+8*Math.sin(X/40),{s:.9,sd:23});
 for(const[X,Y,w,h,sd]of[[380,760,600,200,31],[2240,700,700,220,33]])G.cumulus(X,Y,w,h,M,{seed:sd,peak:.4,res:1.5});
});
// ================= the cove: black volcanic sand, boulders for the birds, turtles crawling up the beach
const cove=()=>lay(x=>{skyDay({sun:[.2,.3],cl:[[700,HZ+10,900,300,5,.4],[1900,HZ+8,800,260,9,.5]]});ocean(HZ,1400,{sun:560});
 // cliffs on both sides close the cove, sloping down to the sand
 terrain(0,1250,X=>420+Math.pow(Math.max(0,X-300)/950,1.5)*1050+I.sky([[700,300,220],[980,120,120]],5,26)(X),1560,{sd:51,scale:1.1,vegAmt:.7,cell:1.6});
 terrain(1400,2600,X=>300+Math.pow(Math.max(0,2300-X)/900,1.5)*1150+I.sky([[1900,320,240],[1640,140,120]],6,26)(X),1560,{sd:53,scale:1.1,vegAmt:.7,cell:1.6});
 // the beach: wet shining sand at the water, pale dry sand higher up, ripples, seaweed, shells
 const sh=X=>1400+26*Math.sin(X/260)+12*Math.sin(X/90);x.fillStyle=grad(0,1380,0,1920,'#8a7c70','#b8a088','#d0b896','#dcc4a0');x.beginPath();x.moveTo(0,1920);for(let X=0;X<=W;X+=10)x.lineTo(X,sh(X));x.lineTo(W,1920);x.fill();
 // sand as a surface: large soft patches, wind ripples that shrink with distance, fine grain
 {const y0=1360,h=560,img=x.getImageData(0,y0,W,h),D=img.data,r=rng(61);for(let j=0;j<h;j++){const Y=y0+j,t=Math.max(0,(Y-1380)/540);for(let i=0;i<W;i++){if(Y<sh(i))continue;const k=(j*W+i)*4,big=fbm(i/420,Y/160,3,7)-.5,wp=fbm(i/260,Y/90,2,9)*60,rip=Math.sin((Y*1.6+wp+i*.08)/(2.2+t*7))*(.5+.5*t),gr=(r()-.5)*(10+t*22);const f=1+big*.16+rip*.035;for(let c=0;c<3;c++){let v=D[k+c]*f+gr;D[k+c]=v<0?0:v>255?255:v}}}x.putImageData(img,0,y0);}
 // wet band reflects the sky
 scr(()=>{x.save();x.filter='blur(6px)';x.fillStyle='rgba(170,210,240,.5)';x.beginPath();x.moveTo(0,1440);for(let X=0;X<=W;X+=10)x.lineTo(X,sh(X)+60+18*Math.sin(X/140));for(let X=W;X>=0;X-=10)x.lineTo(X,sh(X));x.fill();x.restore()});
 mul(()=>{x.save();x.filter='blur(4px)';for(let X=0;X<=W;X+=10)blob(X,sh(X)+62+18*Math.sin(X/140),14,3,'rgba(120,90,80,.35)');x.restore()});
 surf(0,W,X=>sh(X)+4,{s:1.4,sd:63});
 // turtle tracks up the sand
 {for(const[X0,X1]of[[760,900],[1500,1420]])for(let k=0;k<30;k++){const u=k/30,X=lerp(X0,X1,u),Y=lerp(1470,1880,u);for(const s of[-1,1])blob(X+s*26*(.5+u),Y,6+u*8,3+u*3,'rgba(90,60,50,.3)')}}
 // seaweed washed up, a few shells
 {const r=rng(67);for(let i=0;i<14;i++){const X=r()*W,Y=sh(X)+70+r()*40,k=.6+((Y-1380)/540);for(let q=0;q<12;q++)strand(X,Y,X+(r()-.5)*60*k,Y-4,X+(r()-.5)*110*k,Y+(r()-.5)*10,3*k,ramp(['#1a2a18','#3a5a26','#6a7a30'],r()),.9)}for(let i=0;i<40;i++){const X=r()*W,Y=lerp(sh(X)+90,1900,r()),k=.5+((Y-1380)/540)*1.5;S(`M${X-6*k} ${Y} q${6*k} ${-12*k} ${12*k} 0Z`,['#fff4ec','#f4c8b8','#e8dcc8'][i%3],{ol:.8,sb:2,rim:null})}}
 const LD=require('../castaway/land'),VP=['#1a1218','#2e2228','#4e3c3c','#7e6456','#c0a282'];
 for(const[X,Y,w,h,sd]of[[930,1620,420,300,71],[1760,1660,460,340,73],[1330,1450,180,100,75]])LD.boulder(X,Y,w,h,sd,{pal:VP,moss:.25});
 tufts([[80,1560,1.8],[2540,1540,1.8],[640,1520,1.4]],1.3,9);
});


// ================= a Paris park at dawn, mist between the trees: where the duels were fought
const DAWN={...G.MOOD.golden,sky:['#5a6aa8','#9a8cbc','#e0b0b4','#fbcfa4','#ffe6b4'],haze:'#f4d4b4'};
const eiffel=(X,Y,h,c)=>{const x=L.ctx;x.fillStyle=c;const leg=s=>{x.beginPath();x.moveTo(X+s*h*.24,Y);x.quadraticCurveTo(X+s*h*.1,Y-h*.4,X+s*h*.025,Y-h*.95);x.lineTo(X+s*h*.005,Y-h*.95);x.quadraticCurveTo(X+s*h*.06,Y-h*.4,X+s*h*.15,Y);x.closePath();x.fill()};leg(-1);leg(1);x.beginPath();x.moveTo(X-h*.16,Y-h*.02);x.quadraticCurveTo(X,Y-h*.2,X+h*.16,Y-h*.02);x.lineTo(X+h*.13,Y-h*.02);x.quadraticCurveTo(X,Y-h*.15,X-h*.13,Y-h*.02);x.fill();x.fillRect(X-h*.15,Y-h*.32,h*.3,h*.025);x.fillRect(X-h*.08,Y-h*.62,h*.16,h*.02);x.fillRect(X-h*.025,Y-h*1.0,h*.05,h*.08);x.fillRect(X-1.5,Y-h*1.1,3,h*.12)};
const park=()=>lay(x=>{const m=DAWN,hz=930;G.gradientSky(W,hz+40,m,[.28,.9]);G.cirrus(W,560,m,{seed:12,alpha:.5});G.cumulus(700,760,900,260,m,{seed:7,peak:.4,res:1.5});G.cumulus(2000,700,700,200,m,{seed:11,res:1.5});
 // the city far away in the haze, the new tower above the roofs
 {const r=rng(8),c=mix('#7a6a8c',m.haze,.55);x.fillStyle=c;for(let X=0;X<W;X+=40+r()*50){const h=30+r()*60;x.fillRect(X,hz-h,40+r()*40,h+30)}for(const[X,R]of[[620,60],[1950,46]]){x.beginPath();x.arc(X,hz-70,R,Math.PI,0);x.fill();x.fillRect(X-R,hz-70,2*R,70)}eiffel(1380,hz+20,360,mix('#6a5a80',m.haze,.45))}
 G.haze(W,hz-40,140,m,.55);
 // rows of park trees fading into the haze
 for(let k=0;k<4;k++){const y=hz+40+k*60,hf=.62-k*.16;for(let i=0;i<18;i++){const X=i*150+(k%2)*75+30;N.foliage(X,y-60-k*16,70+k*16,60+k*12,{seed:100+k*20+i,pal:N.PAL.summer.leaf.map(c=>mix(c,m.haze,hf)),leaf:N.LOBE,size:8+k*3})}}
 G.haze(W,hz+60,180,m,.4);
 // lawn and a gravel clearing
 x.fillStyle=grad(0,1150,0,1920,'#a8b86c','#6a9a4a','#3e7236','#2a5a30');x.fillRect(0,1160,W,760);N.grass(W,1165,1920,{seed:31,n:30000,pal:N.PAL.summer.grass});
 {const p=new K.Path2D();p.moveTo(1180,1170);p.lineTo(1420,1170);p.bezierCurveTo(1700,1400,2300,1700,2500,1930);p.lineTo(100,1930);p.bezierCurveTo(300,1700,900,1400,1180,1170);p.closePath();x.save();x.clip(p);x.fillStyle=grad(0,1320,0,1920,'#e8d4b0','#d4b890','#b8987c');x.fillRect(0,1160,W,770);const r=rng(5);for(let i=0;i<7000;i++)blob(r()*W,1170+Math.pow(r(),.7)*760,1+r()*2.5,.6+r()*1.2,['rgba(255,248,230,.8)','rgba(140,110,100,.6)','rgba(210,180,150,.8)'][i%3]);x.restore();mul(()=>{x.save();x.filter='blur(14px)';x.strokeStyle='rgba(60,60,30,.35)';x.lineWidth=30;x.stroke(p);x.restore()});N.grass(W,1165,1920,{seed:33,n:4000,pal:N.PAL.summer.grass,base:0,skip:(X,Y)=>Math.abs(X-1300)<(Y-1170)*1.6+140})}
 // great chestnut trees framing the clearing, trunks lit from the low sun
 const trunk=(X,Y,w,h)=>{S(`M${X-w} ${Y} C${X-w*.7} ${Y-h*.4} ${X-w*.5} ${Y-h*.8} ${X-w*.4} ${Y-h} L${X+w*.4} ${Y-h} C${X+w*.5} ${Y-h*.8} ${X+w*.7} ${Y-h*.4} ${X+w} ${Y}Z`,grad(X-w,0,X+w,0,'#e8b890','#8a5a48','#3a2430'),{ol:2,sx:w*.3,sb:w*.6,detail(){for(let i=0;i<30;i++){const u=(i%10)/10;line(`M${X-w*.8+u*w*1.6} ${Y-5-i*h/34} q${w*.2} ${-h*.06} 0 ${-h*.12}`,'#2a1820',2,.35)}}})};
 for(const[X,Y,w,h,sd,fx,fy,fw,fh]of[[300,1500,70,900,41,300,480,520,420],[2300,1480,80,950,43,2300,460,560,440],[760,1260,30,420,45,760,880,240,200],[1880,1250,34,440,47,1880,860,260,210]]){mul(()=>blob(X+w*3,Y+4,w*5,w*.6,'rgba(50,30,80,.5)'));trunk(X,Y,w,h);N.foliage(fx,fy,fw,fh,{seed:sd,pal:N.PAL.summer.leaf,leaf:N.LOBE,size:w<50?18:30})}
 // gas lamps along the path and a bench
 const {at}=require('../norton/places'),NS=require('../norton/sets');for(const[X,Y,k]of[[900,1330,.9],[1700,1330,.9]])at(X,Y,k,()=>{mul(()=>blob(20,4,60,8,'rgba(40,30,70,.5)'));S('M-22 0 h44 l-8 -40 h-28Z','#1c1c26',{ol:1.6});S('M-8 -40 L-5 -560 h10 L8 -40Z',Mt.metalFill(-8,0,8,0,'dark'),{ol:1.6});for(const s of[-1,1])line(`M0 -520 q${s*30} 0 ${s*34} 30`,'#1c1c26',5);S('M-40 -560 h80 l-12 -90 h-56Z','rgba(255,236,180,.9)',{ol:2,olc:'#1c1c26',rim:null});S('M-50 -650 h100 l-50 -40Z','#1c1c26',{ol:1.6});scr(()=>blob(0,-610,160,140,'rgba(255,220,150,.45)'))});
 G.haze(W,1300,220,m,.3);scr(()=>{x.save();x.filter='blur(40px)';x.fillStyle='rgba(255,220,170,.35)';x.fillRect(0,1240,W,140);x.restore()});
 I.layer;require('../demara/views').rays(W,1500);
});

// a finer Eiffel Tower: four curved legs with cross bracing, the big arch, two platforms, the spire. origin foot middle
const eiffel2=(X,Y,h,c,c2)=>{const x=L.ctx;x.save();x.translate(X,Y);const wAt=t=>h*(.26*Math.pow(1-t,2.2)+.012),leg=(s)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<=40;i++){const t=i/40*.93;x.lineTo(s*wAt(t),-t*h)}for(let i=40;i>=0;i--){const t=i/40*.93;x.lineTo(s*(wAt(t)-h*(.05*(1-t)+.006)),-t*h)}x.closePath();x.fill()};leg(-1);leg(1);
 x.strokeStyle=c;x.lineWidth=Math.max(1,h*.004);for(let i=0;i<34;i++){const t0=i/34*.9,t1=(i+1)/34*.9;for(const s of[-1,1]){const a=s*wAt(t0),b=s*(wAt(t1)-h*(.05*(1-t1)+.006));x.beginPath();x.moveTo(a,-t0*h);x.lineTo(b,-t1*h);x.stroke()}x.beginPath();x.moveTo(-wAt(t0)+h*.05*(1-t0),-t0*h);x.lineTo(wAt(t1)-h*.05*(1-t1),-t1*h);x.globalAlpha=t0<.3?.5:.25;x.stroke();x.globalAlpha=1}
 x.fillStyle=c;x.beginPath();x.moveTo(-h*.2,-h*.2);x.quadraticCurveTo(0,-h*.32,h*.2,-h*.2);x.lineTo(h*.2,-h*.22);x.quadraticCurveTo(0,-h*.34,-h*.2,-h*.22);x.fill();for(const[t,w]of[[.27,.2],[.5,.1],[.87,.035]]){x.fillRect(-h*w,-t*h-h*.018,h*w*2,h*.018);if(c2){x.fillStyle=c2;x.fillRect(-h*w,-t*h-h*.018,h*w*2,h*.005);x.fillStyle=c}}x.fillRect(-h*.006,-h*1.02,h*.012,h*.12);x.restore()};
// the Paris garden for the duels: the approved formal garden, a château at the end, the tower over its roof, in early morning light
const park2=()=>lay(x=>{const O=require('../caraboo/outside'),D=require('../caraboo/dense'),src=O.park();
 x.save();x.filter='blur(10px)';x.drawImage(src,0,0,450,2880,0,0,300,1920);x.drawImage(src,2550,0,450,2880,2300,0,300,1920);x.restore();x.drawImage(src,0,0,3000,2880,300,0,2000,1920);
 x.save();x.translate(300,0);for(const[X,Y,k]of[[470,1220,1],[1530,1220,-1]])D.put(X,Y,()=>D.column(()=>D.bust(k>0)),1);for(const[X,Y]of[[300,1400],[1700,1400]])D.put(X,Y,()=>D.vase(['#fffaf4','#ecdcc8','#a89498'],X,1.1),1.25);x.restore();
 mul(()=>{const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'rgba(255,236,220,1)');g.addColorStop(.6,'rgba(236,226,226,1)');g.addColorStop(1,'rgba(200,196,210,1)');x.fillStyle=g;x.fillRect(0,0,W,1920)});
 scr(()=>{x.save();x.filter='blur(40px)';x.fillStyle='rgba(255,226,190,.3)';x.fillRect(0,1040,W,160);x.restore()});require('../demara/views').rays(W,1500);
});
const rockTopB=()=>rockTop(1);
module.exports={park2,rockTopB,wide,cove,rockTop,skyDay,tufts,pebbles,lay};
if(require.main===module){const n=process.argv[2];const c=module.exports[n]();require('fs').writeFileSync(process.argv[3],c.toBuffer('image/jpeg',90));console.log(n,c.width,c.height)}
