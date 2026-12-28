// MOTION: what makes it fluid. Every function depends only on t, so any frame can be drawn on its own and nothing jumps.
const {cl,lerp,sm,rng,kf,hk}=require('./lib');const {HAND}=require('../characters/human');
const isN=v=>typeof v=='number',num=(a,b,u)=>a+(b-a)*u;
// deep blend of two poses (numbers, arrays, objects). Hand names morph finger by finger.
function blend(a,b,u){if(b===undefined)return a;if(a===undefined)return b;if(isN(a)&&isN(b))return num(a,b,u);if(typeof a=='string'&&HAND[a]&&typeof b=='string'&&HAND[b])return a==b?a:blend(HAND[a],HAND[b],u);if(typeof a=='string'&&HAND[a]&&typeof b=='object')return blend(HAND[a],b,u);if(typeof b=='string'&&HAND[b]&&a&&typeof a=='object')return blend(a,HAND[b],u);
 if(Array.isArray(a)&&Array.isArray(b))return a.map((v,i)=>blend(v,b[i],u));if(a&&b&&typeof a=='object'&&typeof b=='object'){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=blend(a[k],b[k],u);return o}return u<.5?a:b}
// ease with a small overshoot that settles: weight, not a machine
const settle=(u,amt=.06)=>{if(u<=0)return 0;const e=sm(Math.min(1,u));return e+(u>.55?amt*Math.sin((u-.55)*5.2)*Math.exp(-(u-.55)*3.4)*sm((u-.55)/.3):0)};
// overlapping action: eyes go first, then the head, then the body, then the hands
const DELAY={look:0,open:0,brow:.02,browR:.02,anger:.04,smile:.05,smirk:.05,mouth:0,turn:.08,up:.08,headRot:.1,hatRot:.13,lean:.13,bodyTurn:.15,yaw:.1,bend:.12,hipY:.12,armL:.17,armR:.12,flush:.1};
const REST={lean:0,bodyTurn:0,headRot:0,turn:0,up:0,look:[0,0],open:.84,smile:.12,smirk:0,mouth:0,brow:0,browR:0,anger:0,flush:0,hatRot:0,hipY:0,armL:{to:[-116,-446],pose:'relax',rot:0,b:0},armR:{to:[116,-446],pose:'relax',rot:0,b:0}};
// act(t,[[start,duration,{pose...}],...]) : pose to pose animation. Hands travel on arcs.
function act(t,keys,base=REST){const o={};const names=new Set([...Object.keys(base),...keys.flatMap(k=>Object.keys(k[2]))]);
 for(const n of names){let v=base[n]??REST[n];for(const[t0,d,p]of keys){if(p[n]===undefined)continue;const du=n=='look'?Math.min(d,.22):n=='open'||n=='brow'||n=='browR'?Math.min(d,.3):d,u=(t-t0-(DELAY[n]||0))/du;if(u<=0)continue;const e=settle(u,n=='look'||n=='open'||n=='mouth'?0:.055);let w=blend(v,p[n].to&&p[n].b===undefined?{...p[n],b:0}:p[n],e);if(p[n].to&&v.to&&u<1.2){const a=v.to,b=p[n].to,k=Math.sin(Math.PI*cl(sm(cl(u))))*(p[n].arc??.16);w={...w,to:[w.to[0]-(b[1]-a[1])*k*(n=='armL'?1:-1)*Math.sign(b[1]-a[1]||1)*-1*.6,w.to[1]+Math.abs(b[0]-a[0])*k*.35]}}v=w}o[n]=v}return o}
// blinking every 2-4 seconds, never regular
function blink(t,seed=1){const r=rng(seed*97+5);let b=.4+r()*1.6,v=1;for(let i=0;i<80&&b<t+1;i++){for(const d0 of r()<.16?[0,.24]:[0]){const d=t-b-d0;if(d>-.07&&d<.16)v=Math.min(v,d<0?1-sm((d+.07)/.07):sm(d/.16))}b+=1.9+r()*2.3}return v}
// life at rest: breathing, weight shifting, tiny head drift
const drift=(t,s,f=1)=>(Math.sin(t*.73*f+s*2.1)+.6*Math.sin(t*1.31*f+s*4.7)+.35*Math.sin(t*2.17*f+s*1.3))/1.95;
function alive(p,t,seed=1,o={}){const k=o.amount??1,br=Math.sin(t*1.9+seed);const q={...p};q.breath=(p.breath||0)+2.6*br*k;q.lean=(p.lean||0)+.006*drift(t,seed)*k;q.headRot=(p.headRot||0)+.014*drift(t,seed+3,1.2)*k;q.turn=(p.turn||0)+.03*drift(t,seed+5)*k;q.sway=(p.sway||0)+(.22*drift(t,seed+9,1.5)+(o.wind||0)*(.5+.5*Math.sin(t*1.3+seed)))*k;q.keys=(p.keys||0)+.05*drift(t,seed+2,2)*k;q.open=(p.open??.84)*blink(t,seed);
 for(const s of['armL','armR'])if(p[s])q[s]={...p[s],to:[p[s].to[0]+2.2*drift(t,seed+(s=='armL'?11:13))*k,p[s].to[1]+(1.6*br*-.6+1.4*drift(t,seed+17))*k]};return q}
// a value that trails behind another one (hair, coat, keys, a tail): follow(f,t,.12)
const follow=(f,t,lag=.12,n=8)=>{let v=0,w=0;for(let i=0;i<n;i++){const k=Math.exp(-i*2.4/n);v+=f(t-lag*2.2*i/n)*k;w+=k}return v/w};
// speed of anything, used to push hair, coat and keys the other way
const vel=(f,t,d=.03)=>(f(t+d)-f(t-d))/(2*d);
// walking: feet planted on the ground while they carry weight. x(t) drives the steps, so feet never slide
function walk(t,x,o={}){const S=o.stride||150,dir=o.dir||1,k=o.k??1,ph=x(t)/S*dir;const foot=off=>{const p=ph+off,c=p-Math.floor(p),st=.56;let fx,fy=0,rot=0;if(c<st){fx=lerp(.5,-.5,c/st)*S*st;rot=c>.44?(c-.44)*2.6:0}else{const u=(c-st)/(1-st),e=u*u*(3-2*u);fx=lerp(-.5,.5,e)*S*st;fy=-Math.sin(u*Math.PI)*(o.lift||34);rot=Math.sin(u*Math.PI*1.15)*.34*(1-u)-.18*Math.sin(u*Math.PI)*u}return[fx*dir*k,fy*k,dir,rot*dir*k]};
 const a=foot(0),b=foot(.5),w=ph*Math.PI*2;return{footL:[a[0]-14,a[1],k>.4?dir:-1,a[3]],footR:[b[0]+16,b[1],k>.4?dir:1,b[3]],hipY:(-5+7*Math.abs(Math.sin(w+.6)))*k,kneeL:-dir,kneeR:-dir,lean:.03*dir*k,swingL:-Math.sin(w+.4)*62*k*dir,swingR:Math.sin(w+.4)*62*k*dir,headBob:Math.sin(w*2)*.012*k}}
// ---- side-on cycles. ph counts strides; the foot on the ground moves back exactly as fast as the body goes forward, so it never slides.
const loop=(K,u)=>{u-=Math.floor(u);const n=K.length;let i=n-1;while(i>0&&u<K[i][0])i--;const g=j=>{const w=Math.floor(j/n),k=K[((j%n)+n)%n];return[k[0]+w,...k.slice(1)]},a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),h=c[0]-b[0],t=(u-b[0])/h,t2=t*t,t3=t2*t;return b.slice(1).map((v,k)=>{const y=c[k+1],m0=(y-a[k+1])/(c[0]-a[0])*h,m1=(d[k+1]-v)/(d[0]-b[0])*h;return(2*t3-3*t2+1)*v+(t3-2*t2+t)*m0+(-2*t3+3*t2)*y+(t3-t2)*m1})};
const RUN=[[0,92,0,-.12],[.09,42,0,0],[.18,-8,0,0],[.27,-58,0,.1],[.35,-104,-8,.55],[.48,-158,-128,1.25],[.62,-84,-212,1.15],[.76,52,-172,.5],[.88,132,-74,-.05],[.95,122,-22,-.2]],RS=555;
const WALK=[[0,86,0,-.22],[.12,44,0,0],[.3,-20,0,0],[.48,-84,0,.12],[.6,-122,-10,.6],[.7,-96,-56,.75],[.82,12,-46,.2],[.93,92,-18,-.25]],WS=355;
// run(ph,k): k = size of the stride. One stride covers RS*k body units
function runSide(ph,k=1,o={}){const a=loop(RUN,ph),b=loop(RUN,ph+.5),w=-Math.cos((ph+.04)*6.283),w2=-w,L=o.lift??1;const hnd=q=>[22+98*q*(.6+.4*k),-560-(q>0?84*q:18*-q)];return{footL:[a[0]*k,a[1]*L,1,a[2]*(.5+.5*k)],footR:[b[0]*k+8,b[1]*L,1,b[2]*(.5+.5*k)],kneeL:-1,kneeR:-1,hipY:12+15*Math.cos(12.566*(ph-.15)),lean:.10+.05*k,bend:.10+.03*Math.sin(12.566*ph),yaw:1.38+.13*w,turn:1.25,armL:{to:hnd(w),pose:'grip',rot:0,b:0},armR:{to:hnd(w2),pose:'grip',rot:0,b:0},sway:-.55+.2*Math.sin(12.566*ph)}}
function walkSide(ph,k=1){const a=loop(WALK,ph),b=loop(WALK,ph+.5),w=-Math.cos((ph+.03)*6.283),h=q=>[16+72*q*k,-450-20*Math.abs(q)];return{footL:[a[0]*k,a[1],1,a[2]*k],footR:[b[0]*k+8,b[1],1,b[2]*k],kneeL:-1,kneeR:-1,hipY:8+6*Math.cos(12.566*(ph-.02)),lean:.03,bend:.03,yaw:1.3+.08*w,turn:1.2,armL:{to:h(w),pose:'relax',rot:0,b:0},armR:{to:h(-w),pose:'relax',rot:0,b:0},sway:.06*Math.sin(12.566*ph)}}
// the ball at a runner's feet: touched once per stride, runs ahead, and he catches up with it
const dribble=(ph,k=1)=>{const u=ph+.12-Math.floor(ph+.12);return 128*k+150*k*(1-Math.pow(1-u,2.2))*(1-u)*1.9};
// at rest, body turned (use as the base of act)
const SIDE={lean:0,bend:0,yaw:1.1,bodyTurn:0,headRot:0,turn:1.15,up:0,look:[.4,0],open:.84,smile:.12,smirk:0,mouth:0,brow:0,browR:0,anger:0,flush:0,hatRot:0,hipY:0,footL:[-26,0,1,0],footR:[34,0,1,0],armL:{to:[-26,-446],pose:'relax',rot:0,b:0},armR:{to:[52,-450],pose:'relax',rot:0,b:0}};
// mouth from the loudness of the voice. env = array at 60 values/s from tools/envelope.py
const talk=(env,t)=>{const i=t*60,g=j=>env[cl(Math.round(j),0,env.length-1)]||0;return cl((g(i-1)+2*g(i)+2*g(i+1)+g(i+2))/6)};
// talking without audio, for tests
const chatter=(t,a,b,seed=1)=>t<a||t>b?0:sm(cl((t-a)/.08))*sm(cl((b-t)/.1))*cl(.38+.42*Math.sin(t*23+seed)*Math.sin(t*9.1+seed*2)+.2*Math.sin(t*37));
// skating: glide on one blade, push off to the back with the other, bring it home low over the ice
const SKATE=[[0,112,0,0],[.16,100,0,0],[.34,52,0,0],[.48,-50,0,.08],[.58,-176,-8,.42],[.66,-212,-46,.66],[.78,-120,-64,.42],[.9,36,-26,.06]];
function skateSide(ph,k=1){const a=loop(SKATE,ph),b=loop(SKATE,ph+.5),w=Math.sin((ph+.1)*6.283);return{footL:[a[0]*k,a[1]*k,1,a[2]*k],footR:[b[0]*k+10,b[1]*k,1,b[2]*k],kneeL:-1,kneeR:-1,hipY:lerp(24,82,k)+7*Math.cos(12.566*ph),lean:.06+.13*k,bend:.16+.36*k+.03*Math.sin(12.566*ph),yaw:1.0+.13*w,turn:1.1,sway:-.5*k+.2*Math.sin(12.566*ph),headRot:-.28*k,st:[66,-566,372+16*w,-10],g:[.08,.35]}}
module.exports={skateSide,runSide,walkSide,dribble,SIDE,RS,WS,act,blend,settle,blink,alive,drift,follow,vel,walk,talk,chatter,REST,kf,hk,sm,lerp,cl};
