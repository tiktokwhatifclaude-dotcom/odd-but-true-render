// painterly post pass for the rooms: floor reflection, Kuwahara brush smoothing, surface grain, window light and corner shade
const K=require('../core/lib');const {createCanvas,cl,rng}=K;const {fbm}=require('../core/noise');
function kuwahara(c,r){const w=c.width,h=c.height,x=c.getContext('2d'),im=x.getImageData(0,0,w,h),D=im.data,N=(w+1)*(h+1);
 const S=[new Float64Array(N),new Float64Array(N),new Float64Array(N)],Q=new Float64Array(N);
 for(let j=0;j<h;j++){let a=0,b=0,cc=0,q=0;for(let i=0;i<w;i++){const k=(j*w+i)*4,R=D[k],G=D[k+1],B=D[k+2],l=.3*R+.59*G+.11*B;a+=R;b+=G;cc+=B;q+=l*l;const o=(j+1)*(w+1)+i+1,u=j*(w+1)+i+1;S[0][o]=S[0][u]+a;S[1][o]=S[1][u]+b;S[2][o]=S[2][u]+cc;Q[o]=Q[u]+q}}
 const L2=new Float64Array(N);for(let j=0;j<h;j++){let l=0;for(let i=0;i<w;i++){const k=(j*w+i)*4;l+=.3*D[k]+.59*D[k+1]+.11*D[k+2];L2[(j+1)*(w+1)+i+1]=L2[j*(w+1)+i+1]+l}}
 const box=(A,x0,y0,x1,y1)=>A[y1*(w+1)+x1]-A[y0*(w+1)+x1]-A[y1*(w+1)+x0]+A[y0*(w+1)+x0];const out=x.createImageData(w,h),O=out.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){let best=1e18,br=0,bg=0,bb=0;for(const[dx,dy]of[[-1,-1],[0,-1],[-1,0],[0,0]]){const x0=Math.max(0,i+dx*r),y0=Math.max(0,j+dy*r),x1=Math.min(w,i+(dx+1)*r+1),y1=Math.min(h,j+(dy+1)*r+1),n=(x1-x0)*(y1-y0),m=box(L2,x0,y0,x1,y1)/n,v=box(Q,x0,y0,x1,y1)/n-m*m;if(v<best){best=v;br=box(S[0],x0,y0,x1,y1)/n;bg=box(S[1],x0,y0,x1,y1)/n;bb=box(S[2],x0,y0,x1,y1)/n}}const k=(j*w+i)*4;O[k]=br;O[k+1]=bg;O[k+2]=bb;O[k+3]=255}
 x.putImageData(out,0,0);return c}
function room(src,o={}){const w=src.width,h=src.height,c=createCanvas(w,h),x=c.getContext('2d');x.drawImage(src,0,0);const sc=h/1920,fl=(o.floor||1330)*sc;
 // polished floor: a soft, darkened reflection of the wall foot
 {const rh=Math.min(fl,h-fl),t=createCanvas(w,rh),y=t.getContext('2d');y.translate(0,rh);y.scale(1,-1);y.drawImage(src,0,fl-rh,w,rh,0,0,w,rh);const b=createCanvas(w,rh),z=b.getContext('2d');z.filter=`blur(${6*sc}px)`;z.drawImage(t,0,0);z.filter='none';z.globalCompositeOperation='destination-in';const g=z.createLinearGradient(0,0,0,rh*.6);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');z.fillStyle=g;z.fillRect(0,0,w,rh);x.save();x.globalAlpha=o.refl??.22;x.globalCompositeOperation='screen';x.drawImage(b,0,fl);x.restore()}
 kuwahara(c,o.r||Math.round(3*sc));
 // grain: fine paper and brush texture, larger mottling of the paint
 {const im=x.getImageData(0,0,w,h),D=im.data,r=rng(3);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,m=fbm(i/(60*sc),j/(60*sc),3,5)-.5,g=(r()-.5)*7;const f=1+m*.08;D[k]=cl((D[k]*f+g)/255)*255;D[k+1]=cl((D[k+1]*f+g)/255)*255;D[k+2]=cl((D[k+2]*f+g)/255)*255}x.putImageData(im,0,0)}
 // light: a warm pool from the windows, cool shade in the corners and the ceiling
 x.save();x.globalCompositeOperation='multiply';let g=x.createRadialGradient(w*(o.lx??.5),h*(o.ly??.45),h*.15,w*(o.lx??.5),h*(o.ly??.45),h*.95);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.6,'rgba(236,222,230,1)');g.addColorStop(1,'rgba(120,100,140,1)');x.fillStyle=g;x.fillRect(0,0,w,h);x.restore();
 x.save();x.globalCompositeOperation='soft-light';x.globalAlpha=.35;x.fillStyle='#ffb860';x.fillRect(0,0,w,h);x.restore();
 return c}
module.exports={room,kuwahara};
