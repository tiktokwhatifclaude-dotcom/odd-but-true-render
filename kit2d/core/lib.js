const {createCanvas,Path2D,GlobalFonts}=require('@napi-rs/canvas');
const L={ctx:null,W:1080,H:1920};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, sm=t=>{t=cl(t);return t*t*t*(t*(6*t-15)+10)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// keyframes with smooth easing
const kf=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0])return lerp(k[i-1][1],k[i][1],sm((t-k[i-1][0])/(k[i][0]-k[i-1][0])));return k[k.length-1][1]};
// hermite keyframes (never stops at a key): for the camera
const hk=(t,k)=>{const n=k.length;if(t<=k[0][0])return k[0][1];if(t>=k[n-1][0])return k[n-1][1];let i=1;while(t>k[i][0])i++;
 const m=j=>{if(j==0)return (k[1][1]-k[0][1])/(k[1][0]-k[0][0]);if(j==n-1)return 0;const a=(k[j][1]-k[j-1][1])/(k[j][0]-k[j-1][0]),b=(k[j+1][1]-k[j][1])/(k[j+1][0]-k[j][0]);return a*b<=0?0:2*a*b/(a+b)};
 const h=k[i][0]-k[i-1][0],u=(t-k[i-1][0])/h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*k[i-1][1]+(u3-2*u2+u)*h*m(i-1)+(-2*u3+3*u2)*k[i][1]+(u3-u2)*h*m(i)};
const P=(d)=>new Path2D(d);
const scale=()=>{const m=L.ctx.getTransform();return Math.hypot(m.a,m.b)};
const BIG=9000;
const pool={};
// scratch canvases that are used again and again: far less memory, faster
const scratch=(id,w,h)=>{const e=v=>{let q=32;while(q<v+2)q*=2;return Math.min(q,Math.max(v+2,3072))},W=e(w),H=e(h),k=id+W+'x'+H;let p=pool[k];if(!p){const c=createCanvas(W,H);p=pool[k]={c,x:c.getContext('2d')}}const x=p.x;x.setTransform(1,0,0,1,0,0);x.filter='none';x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);tick(W*H*4/33000);return p};
function inner(path,color,dx,dy,blur){const c=L.ctx,s=scale();const inv=new Path2D();const bb=path.getBounds();
 const px=blur*s; // blur in screen pixels
 if(px<3.2){inv.rect(bb[0]-60,bb[1]-60,bb[2]-bb[0]+120,bb[3]-bb[1]+120);inv.addPath(path);c.save();c.translate(dx,dy);c.fillStyle=color;c.globalAlpha*=.8;c.fill(inv,'evenodd');c.restore();return}
 // only the part that is on screen, at a resolution that suits the blur
 const m=c.getTransform(),im=m.inverse();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[X,Y]of[[0,0],[L.W,0],[0,L.H],[L.W,L.H]]){const u=im.a*X+im.c*Y+im.e,v=im.b*X+im.d*Y+im.f;x0=Math.min(x0,u);y0=Math.min(y0,v);x1=Math.max(x1,u);y1=Math.max(y1,v)}
 x0=Math.max(x0,bb[0])-4;y0=Math.max(y0,bb[1])-4;x1=Math.min(x1,bb[2])+4;y1=Math.min(y1,bb[3])+4;if(x1<=x0||y1<=y0)return;
 const f=s*Math.min(1,3.2/px);const pad=blur*1.6;const w=Math.ceil((x1-x0+2*pad)*f),h=Math.ceil((y1-y0+2*pad)*f);if(w<2||h<2)return;
 const SA=scratch('a',w,h),A=SA.c,q=SA.x;q.save();q.beginPath();q.rect(0,0,w,h);q.clip();q.fillStyle=color;q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-out';q.fillStyle='#000';q.setTransform(f,0,0,f,(-x0+pad+dx)*f,(-y0+pad+dy)*f);q.fill(path);q.restore();
 const SB=scratch('b',w,h),Bc=SB.c,r=SB.x;r.save();r.beginPath();r.rect(0,0,w,h);r.clip();r.filter=`blur(${blur*f*.5}px)`;r.drawImage(A,0,0,w,h,0,0,w,h);r.restore();
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.drawImage(Bc,0,0,w,h,x0-pad,y0-pad,w/f,h/f);c.restore()}
// painted shape: flat colour + soft shade from the right/below + warm rim from the left + outline
// pending strokes are painted now and then, or memory fills up on big pictures
var ops=0;var tick=(n=1)=>{ops+=n;if(ops>6000){ops=0;L.ctx.getImageData(0,0,1,1)}};
function shape(path,o){const c=L.ctx;tick(4);c.save();c.fillStyle=o.fill;c.fill(path);c.clip(path);
 if(o.under)o.under();
 if(o.shade!==null)inner(path,o.shade||'rgba(50,20,70,.55)',-(o.sx??14),-(o.sy??10),o.sb??34);
 if(o.detail)o.detail();
 if(o.lite!==null)inner(path,o.lite||'rgba(255,214,140,.55)',o.lx??7,o.ly??4,o.lb??12);
 if(o.rim!==null)inner(path,o.rim||'rgba(255,238,190,.95)',o.rx??2.6,o.ry??1.4,2.2);
 c.restore();
 if(o.ol!==0){const w=(o.ol??3.2)*(L.olK||1);c.save();c.lineJoin='round';c.lineCap='round';c.strokeStyle=o.olc||'#1d1017';c.lineWidth=w;c.stroke(path);c.translate(w*.28,w*.33);c.globalAlpha*=.8;c.lineWidth=w*.8;c.stroke(path);c.restore();}}
function line(d,col,w,a=1){const c=L.ctx;tick();c.save();c.globalAlpha*=a;c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(typeof d==='string'?P(d):d);c.restore();}
function blob(x,y,rx,ry,col,rot=0){const c=L.ctx;tick();c.save();c.translate(x,y);c.rotate(rot);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.replace(/[^,]+\)$/,'0)'));c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore();}
// tapered hair-like stroke
function strand(x0,y0,x1,y1,x2,y2,w,col,a=1){const c=L.ctx;tick();const nx=-(y2-y0),ny=x2-x0,l=Math.hypot(nx,ny)||1;c.save();c.globalAlpha*=a;c.fillStyle=col;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x1+nx/l*w,y1+ny/l*w,x2,y2);c.quadraticCurveTo(x1-nx/l*w,y1-ny/l*w,x0,y0);c.fill();c.restore();}
// limb as offset polyline around a->b->c with a rounded elbow
function limbPts(a,b,c,n=22){const k=.5;const p=[];const m1=[lerp(a[0],b[0],k),lerp(a[1],b[1],k)],m2=[lerp(c[0],b[0],k),lerp(c[1],b[1],k)];
 for(let i=0;i<8;i++)p.push([lerp(a[0],m1[0],i/8),lerp(a[1],m1[1],i/8)]);
 for(let i=0;i<=n;i++){const t=i/n,u=1-t;p.push([u*u*m1[0]+2*u*t*b[0]+t*t*m2[0],u*u*m1[1]+2*u*t*b[1]+t*t*m2[1]]);}
 for(let i=1;i<=8;i++)p.push([lerp(m2[0],c[0],i/8),lerp(m2[1],c[1],i/8)]);// even spacing along the limb
 const q=[p[0]];let tot=0;const d=[0];for(let i=1;i<p.length;i++){tot+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);d.push(tot)}const M=36;let j=1;for(let i=1;i<=M;i++){const T=tot*i/M;while(j<d.length-1&&d[j]<T)j++;const u=(T-d[j-1])/((d[j]-d[j-1])||1);q.push([lerp(p[j-1][0],p[j][0],u),lerp(p[j-1][1],p[j][1],u)])}return q}
function ribbon(p,wf,cap0=true,cap1=false){const n=p.length,Lf=[],R=[];for(let i=0;i<n;i++){const q=p[Math.max(0,i-1)],r=p[Math.min(n-1,i+1)];const dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy)||1,w=wf(i/(n-1));Lf.push([p[i][0]-dy/l*w,p[i][1]+dx/l*w]);R.push([p[i][0]+dy/l*w,p[i][1]-dx/l*w]);}
 const o=new Path2D();o.moveTo(...Lf[0]);Lf.forEach(q=>o.lineTo(...q));
 if(cap1){const a=Math.atan2(Lf[n-1][1]-p[n-1][1],Lf[n-1][0]-p[n-1][0]);o.arc(p[n-1][0],p[n-1][1],wf(1),a,a-Math.PI,true)}
 for(let i=n-1;i>=0;i--)o.lineTo(...R[i]);
 if(cap0){const a=Math.atan2(R[0][1]-p[0][1],R[0][0]-p[0][0]);o.arc(p[0][0],p[0][1],wf(0),a,a-Math.PI,true)}
 o.closePath();o.setFillType(require('@napi-rs/canvas').FillType.Winding);o.simplify();{const k=o.toSVGString().split(/(?=M)/).filter(d=>{const b=new Path2D(d).getBounds();return (b[2]-b[0])*(b[3]-b[1])>3000});if(k.length)return {path:new Path2D(k.join(' ')),L:Lf,R}}return {path:o,L:Lf,R}}
function ik(s,h,l1,l2,bend){let dx=h[0]-s[0],dy=h[1]-s[1],d=Math.hypot(dx,dy);const m=(l1+l2)*.998;const dd=Math.min(d,m);const a=Math.acos(cl((l1*l1+dd*dd-l2*l2)/(2*l1*dd),-1,1));const b=Math.atan2(dy,dx)+a*bend;return [s[0]+Math.cos(b)*l1,s[1]+Math.sin(b)*l1]}
module.exports={tick,scratch,L,cl,lerp,sm,rng,kf,hk,P,scale,inner,shape,line,blob,strand,limbPts,ribbon,ik,createCanvas,Path2D,GlobalFonts};
