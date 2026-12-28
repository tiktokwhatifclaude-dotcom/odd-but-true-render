// value noise, fbm and stretched voronoi, all seeded so nothing flickers between frames
const {rng,cl,lerp}=require('./lib');const N=256;const tabs={};
const tab=s=>tabs[s]||(tabs[s]=(()=>{const r=rng(s*7919+13),a=new Float32Array(N*N);for(let i=0;i<N*N;i++)a[i]=r();return a})());
const noise=(x,y,s=1)=>{const T=tab(s),X=Math.floor(x),Y=Math.floor(y);let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=X&255,b=(X+1)&255,c=(Y&255)<<8,d=((Y+1)&255)<<8;const p=T[c|a],q=T[c|b],m=T[d|a],n=T[d|b];return p+(q-p)*u+(m-p)*v+(p-q-m+n)*u*v};
const fbm=(x,y,o=4,s=1)=>{let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=a*noise(x*f+i*17.3,y*f+i*9.1,s);t+=a;a*=.5;f*=2.03}return v/t};
// distance to the two closest cell centres + id of the closest
const vor=(x,y,s=1)=>{const T=tab(s),U=tab(s+50),X=Math.floor(x),Y=Math.floor(y);let a=9,b=9,id=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const k=(((Y+j)&255)<<8)|((X+i)&255);const dx=X+i+.1+.8*T[k]-x,dy=Y+j+.1+.8*U[k]-y,d=dx*dx+dy*dy;if(d<a){b=a;a=d;id=T[(k*31+7)&65535]}else if(d<b)b=d}return[Math.sqrt(a),Math.sqrt(b),id]};
const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
module.exports={noise,fbm,vor,ss};
