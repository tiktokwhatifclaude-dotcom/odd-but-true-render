// per-pixel sea: a real wave height field seen in perspective, lit by the sky (fresnel) and the sun
const K=require('../core/lib');const {L}=K;
const hx=s=>{const n=parseInt(s.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
function sea(x0,x1,y0,y1,o={}){const X=L.ctx,w=Math.ceil(x1-x0),h=Math.ceil(y1-y0),img=X.createImageData(w,h),D=img.data,cx=o.cx??(x0+x1)/2,
 deep=hx(o.deep||'#0a3566'),mid=hx(o.mid||'#14568e'),skyH=hx(o.skyH||'#e6eef2'),skyZ=hx(o.skyZ||'#5d96c8'),sunC=hx(o.sunC||'#fff4d6'),
 sx=o.sunX??cx,sunDir=(()=>{const a=[(sx-cx)/(x1-x0)*1.1,o.sunUp??.22,1];const l=Math.hypot(...a);return a.map(v=>v/l)})(),sd=o.sd||1,g=o.g||0,eye=o.eye??1,fov=o.fov??900;
 const W=[];const R=(i)=>{const s=Math.sin(i*127.1+sd*311.7)*43758.5453;return s-Math.floor(s)};
 for(let i=0;i<30;i++){const ang=(R(i)-.5)*2.2+(o.wind??.2),lam=.9*Math.pow(.79,i)*(o.scale??1)*9,k=2*Math.PI/lam;W.push([Math.sin(ang)*k,Math.cos(ang)*k,lam*.045*(o.rough??1),R(i+40)*6.28,Math.sqrt(9.8*k)])}
 for(let j=0;j<h;j++){const t=(j+.5)/h,yy=(y0+j-o.hz)/fov;if(yy<=0)continue;const z=eye/yy; // distance along the ground
  for(let i=0;i<w;i++){const xx=(x0+i-cx)/fov,Xw=xx*z,Zw=z;let dx=0,dz=0;
   for(const[kx,kz,a,p,om]of W){const lamS=(2*Math.PI/Math.hypot(kx,kz))/z*fov;const f=lamS<2?0:lamS<8?(lamS-2)/6:1;if(f<=0)continue;const c=Math.cos(kx*Xw+kz*Zw+p+om*g)*a*f;dx+=kx*c;dz+=kz*c}
   let nx=-dx,ny=1,nz=-dz;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
   let vx=xx,vy=-yy,vz=1;const vl=Math.hypot(vx,vy,vz);vx/=vl;vy/=vl;vz/=vl;const dn=vx*nx+vy*ny+vz*nz;
   let rx=vx-2*dn*nx,ry=vy-2*dn*ny,rz=vz-2*dn*nz;if(ry<0)ry=-ry*.3;
   const cs=Math.max(0,-dn),F=.02+.98*Math.pow(1-cs,5);
   const sk=Math.min(1,Math.pow(Math.max(0,ry),.55)*1.6),S=[skyH[0]+(skyZ[0]-skyH[0])*sk,skyH[1]+(skyZ[1]-skyH[1])*sk,skyH[2]+(skyZ[2]-skyH[2])*sk];
   const dep=Math.min(1,t*1.2),B=[mid[0]+(deep[0]-mid[0])*dep,mid[1]+(deep[1]-mid[1])*dep,mid[2]+(deep[2]-mid[2])*dep];
   const up=Math.max(0,ny-.9)*6,sub=.12*Math.max(0,1-cs)*(1-dep*.5); // light through wave crests
   const spec=Math.pow(Math.max(0,rx*sunDir[0]+ry*sunDir[1]+rz*sunDir[2]),o.shine??260)*(o.sunAmt??2.2);
   const hz2=Math.exp(-t*(o.haze??9))*.75,k=(j*w+i)*4;for(let c=0;c<3;c++){let v=B[c]*(1-F)+S[c]*F+sub*[40,150,150][c]+spec*sunC[c];v=v*(1-hz2)+skyH[c]*hz2;D[k+c]=v>255?255:v}D[k+3]=255}}
 const cv=K.createCanvas(w,h);cv.getContext('2d').putImageData(img,0,0);X.drawImage(cv,x0,y0)}
module.exports={sea};
