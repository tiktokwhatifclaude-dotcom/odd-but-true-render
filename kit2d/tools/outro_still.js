const F=require('../harden/film.js'),fs=require('fs');const {createCanvas}=require('@napi-rs/canvas');
const T=process.argv[2].split(',').map(Number),k=+process.argv[4]||.5,cols=+process.env.COLS||T.length;const c=createCanvas(1080*k*cols,1920*k*Math.ceil(T.length/cols)),x=c.getContext('2d');x.font='30px sans-serif';
T.forEach((t,i)=>{const X=(i%cols)*1080*k,Y=Math.floor(i/cols)*1920*k;x.drawImage(F.frame(t),X,Y,1080*k,1920*k);x.fillStyle='#ff0';x.fillText(t.toFixed(2),X+8,Y+34)});fs.writeFileSync(process.argv[3],c.toBuffer('image/jpeg',88));
