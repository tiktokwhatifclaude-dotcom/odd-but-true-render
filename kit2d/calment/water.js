// Real water: every drop adds to one liquid surface, then each pixel of that surface bends the picture behind it,
// darkens at its rim and catches the sun. Everything is a function of time.
const {createCanvas}=require('@napi-rs/canvas');
const W=1080,H=1920,FW=540,FH=960,F=new Float32Array(FW*FH);let box;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const reset=()=>{F.fill(0);box=[FW,FH,0,0]};
// one drop, screen pixels, stretched along its speed
const add=(x,y,r,vx=0,vy=0,s=1)=>{x/=2;y/=2;r/=2;const v=Math.hypot(vx,vy),L=r*(1+Math.min(2.6,v/900)),ca=v?vx/v:1,sa=v?vy/v:0,R=L*1.9,q=r*1.9;const x0=Math.max(0,Math.floor(x-R)),x1=Math.min(FW-1,Math.ceil(x+R)),y0=Math.max(0,Math.floor(y-R)),y1=Math.min(FH-1,Math.ceil(y+R));if(x0>x1||y0>y1)return;box[0]=Math.min(box[0],x0);box[1]=Math.min(box[1],y0);box[2]=Math.max(box[2],x1);box[3]=Math.max(box[3],y1);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const dx=i-x,dy=j-y,a=(dx*ca+dy*sa)/R,b=(-dx*sa+dy*ca)/q,d=1-a*a-b*b;if(d>0)F[j*FW+i]+=d*d*s}};
const fs=(x,y)=>{x=cl(x/2,0,FW-1.01);y=cl(y/2,0,FH-1.01);const i=x|0,j=y|0,u=x-i,v=y-j,k=j*FW+i;return(F[k]*(1-u)+F[k+1]*u)*(1-v)+(F[k+FW]*(1-u)+F[k+FW+1]*u)*v};
const shade=(c,o={})=>{if(box[2]<box[0])return;const X0=Math.max(0,box[0]*2-2),Y0=Math.max(0,box[1]*2-2),X1=Math.min(W,box[2]*2+3),Y1=Math.min(H,box[3]*2+3),w=X1-X0,h=Y1-Y0;if(w<2||h<2)return;const P=60,sx=Math.max(0,X0-P),sy=Math.max(0,Y0-P),sw=Math.min(W,X1+P)-sx,sh=Math.min(H,Y1+P)-sy,src=c.getImageData(sx,sy,sw,sh).data,out=c.getImageData(X0,Y0,w,h),D=out.data,T=.30;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const px=X0+x,py=Y0+y;if(F[(py>>1)*FW+(px>>1)]<=0&&fs(px,py)<=.2)continue;const f=fs(px,py);const al=sm(T-.07,T+.07,f);if(al<=0)continue;
  // smooth dome from the field
  const gx=(fs(px+2,py)-fs(px-2,py)),gy=(fs(px,py+2)-fs(px,py-2)),e=sm(T,T+.55,f),k=(1-e*.72)*3.4;let nx=-gx*k,ny=-gy*k;const l=Math.hypot(nx,ny);if(l>.96){nx*=.96/l;ny*=.96/l}const nz=Math.sqrt(1-nx*nx-ny*ny);
  // a drop is a lens: what is behind comes through displaced
  const rx=cl(Math.round(px-nx*30-sx),0,sw-1),ry=cl(Math.round(py-ny*30-sy),0,sh-1),m=(ry*sw+rx)*4;let r=src[m],g=src[m+1],b=src[m+2];
  const edge=1-nz,sh1=1-.50*sm(.18,.85,edge)*(ny>-.2?1:.55);{const lu=(r*.3+g*.59+b*.11);r=(r*.62+lu*.22+22)*sh1;g=(g*.66+lu*.24+34)*sh1;b=(b*.62+lu*.30+48)*sh1}
  // sky on the upper faces, warm bounce below, and the sun as a tight glint
  const sky=(sm(.05,.8,-ny)*.46+sm(.25,.75,-nx)*.26);r+=(214-r)*sky;g+=(236-g)*sky;b+=(255-b)*sky;const hx=-.42,hy=-.50,hz=.757,s=Math.max(0,nx*hx+ny*hy+nz*hz),sp=Math.pow(s,40)*1.25+Math.pow(s,8)*.18,back=Math.pow(Math.max(0,nx*.5+ny*.55+nz*.67),22)*.34;
  r+=255*sp+240*back;g+=253*sp+246*back;b+=246*sp+255*back;const q=(y*w+x)*4,a=al*.97;D[q]=cl(D[q]*(1-a)+r*a,0,255);D[q+1]=cl(D[q+1]*(1-a)+g*a,0,255);D[q+2]=cl(D[q+2]*(1-a)+b*a,0,255)}
 c.putImageData(out,X0,Y0)};
// a puddle that mirrors what stands in it. man = the character's own layer, so his shoes stay in front
const puddle=(c,cx,cy,R,man,rings,g)=>{if(R<6)return;const ry=R*.19,X0=Math.max(0,Math.floor(cx-R*1.25)),X1=Math.min(W,Math.ceil(cx+R*1.25)),Y0=Math.max(0,Math.floor(cy-ry*1.4)),Y1=Math.min(H,Math.ceil(cy+ry*1.4)),w=X1-X0,h=Y1-Y0;if(w<2||h<2)return;const up=Math.max(0,Math.floor(cy-ry*1.4-(Y1-Y0)*3.4)),sH=Y1-up,sr=c.getImageData(X0,up,w,sH).data,out=c.getImageData(X0,Y0,w,h),D=out.data,mn=man.getContext('2d').getImageData(X0,Y0,w,h).data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const px=X0+x,py=Y0+y,dx=(px-cx)/R,dy=(py-cy)/ry,an=Math.atan2(dy,dx),rim=1+.09*Math.sin(an*3+1.1)+.06*Math.sin(an*5+.4)+.035*Math.sin(an*9),d=Math.hypot(dx,dy)/rim;if(d>1)continue;const ma=mn[(y*w+x)*4+3]/255;if(ma>.95)continue;let nx=0,ny=0;for(const[a,b,rr,am]of rings){const ex=px-a,ey=(py-b)/.19,q=Math.hypot(ex,ey)||1,wv=Math.exp(-Math.pow((q-rr)/(9+rr*.10),2))*Math.cos((q-rr)*.32)*am;nx+=ex/q*wv;ny+=ey/q*wv}
  const base=cy-ry*.25,yy=cl(Math.round(base-(py-base)*2.6+ny*16-up),0,sH-1),xx=cl(Math.round(x+nx*16),0,w-1),m=(yy*w+xx)*4,q=(y*w+x)*4,al=sm(1,.93,d)*(1-ma);const fr=.62;let r=D[q]*.46*(1-fr)+sr[m]*fr*.92,gg=D[q+1]*.5*(1-fr)+sr[m+1]*fr*.97,b=D[q+2]*.6*(1-fr)+sr[m+2]*fr*1.02+7;const lip=sm(.88,.95,d)*(1-sm(.96,1,d));const gl=Math.max(0,-ny-.25)*1.5+lip*(dy<0?.10:.38);r+=230*gl;gg+=242*gl;b+=255*gl;D[q]=cl(D[q]*(1-al)+r*al,0,255);D[q+1]=cl(D[q+1]*(1-al)+gg*al,0,255);D[q+2]=cl(D[q+2]*(1-al)+b*al,0,255)}
 c.putImageData(out,X0,Y0)};
module.exports={reset,add,shade,puddle};
