// height-field painting: a surface is a height map; light it from the sun with real normals
const K=require('../core/lib');const {cl}=K;const {fbm,noise}=require('../core/noise');
const sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const hx=s=>{const n=parseInt(s.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
const ridge=(x,y,o,s)=>1-Math.abs(fbm(x,y,o,s)*2-1);
const turb=(x,y,o,s)=>{let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=a*Math.abs(noise(x*f+i*13.1,y*f+i*7.7,s)*2-1);t+=a;a*=.5;f*=2.07}return v/t};
// paint a region of ctx (pixel coords = world*S). H(X,Y) -> {h, a} height in world px and coverage 0..1. col(X,Y,n,diff,h) -> rgb
function shade(ctx,S,box,H,col,o={}){const x0=Math.floor(box[0]*S),y0=Math.floor(box[1]*S),x1=Math.ceil(box[2]*S),y1=Math.ceil(box[3]*S),q=o.q||1,w=Math.ceil((x1-x0)/q),h=Math.ceil((y1-y0)/q);
 const L=o.L||[-.6,-.55,.6],ll=Math.hypot(...L),Lx=L[0]/ll,Ly=L[1]/ll,Lz=L[2]/ll,e=o.e||1.2;
 const out=ctx.createImageData(w,h),D=out.data;
 for(let j=0;j<h;j++){const Y=(y0+j*q)/S;for(let i=0;i<w;i++){const X=(x0+i*q)/S,c0=H(X,Y);if(c0.a<=0)continue;
   const hx1=H(X+e,Y).h,hx0=H(X-e,Y).h,hy1=H(X,Y+e).h,hy0=H(X,Y-e).h;let nx=-(hx1-hx0)/(2*e),ny=-(hy1-hy0)/(2*e),nz=1;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
   let lx=Lx,ly=Ly,lz=Lz;if(o.Lpt){const dx=o.Lpt[0]-X,dy=o.Lpt[1]-Y,dz=o.Lpt[2]||400,l=Math.hypot(dx,dy,dz);lx=dx/l;ly=dy/l;lz=dz/l}
   const diff=nx*lx+ny*ly+nz*lz;const cc=col(X,Y,[nx,ny,nz],diff,c0.h,c0);const k=(j*w+i)*4;D[k]=cc[0];D[k+1]=cc[1];D[k+2]=cc[2];D[k+3]=255*cl(c0.a)}}
 const t=K.createCanvas(w,h);t.getContext('2d').putImageData(out,0,0);ctx.save();ctx.imageSmoothingQuality='high';if(o.blur)ctx.filter=`blur(${o.blur}px)`;ctx.drawImage(t,x0,y0,w*q,h*q);ctx.restore()}
module.exports={shade,ridge,turb,sm,mixc,hx};
