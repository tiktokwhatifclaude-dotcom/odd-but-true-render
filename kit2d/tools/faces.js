const S=require(require('path').resolve(process.argv[2])),fs=require('fs');const {createCanvas}=require('@napi-rs/canvas');
const T=process.argv[3].split(',').map(Number),out=process.argv[4],cols=4,w=540,h=420;const c=createCanvas(cols*w,Math.ceil(T.length/cols)*h),x=c.getContext('2d');x.font='26px sans-serif';
T.forEach((t,i)=>{const f=S.frame(t);x.drawImage(f,0,180,1080,840,(i%cols)*w,Math.floor(i/cols)*h,w,h);x.fillStyle='#ff0';x.fillText(t.toFixed(2),(i%cols)*w+6,Math.floor(i/cols)*h+28)});fs.writeFileSync(out,c.toBuffer('image/jpeg',85));
