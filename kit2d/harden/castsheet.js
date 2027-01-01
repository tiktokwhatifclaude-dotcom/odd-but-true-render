// cast side by side on a plain warm backdrop: node harden/castsheet.js out.jpg
const F=require('./film.js');const {createCanvas}=require('@napi-rs/canvas');const K=require('../golf/kit');const {L}=K;
const names=process.argv.slice(3).length?process.argv.slice(3):['prince','princeC','princeS','duelist','buyer','marA','marB','captain','official','rep1','rep2','rep3','rep4','father','mother','wife','sailA','sailB'];
const T=require('../rig2/harden');const cw=360,c=createCanvas(cw*names.length,1100),x=c.getContext('2d');x.fillStyle='#e8dccb';x.fillRect(0,0,c.width,c.height);
names.forEach((n,i)=>{const sub=createCanvas(1080,1920);L.ctx=sub.getContext('2d');L.W=1080;L.H=1920;F.who(T[n],540,1700,.95,{turn:.2*(i%2?1:-1),look:[.1,0],smile:.5,armL:{to:[-116,-446],pose:'relax',rot:0,b:0,front:1},armR:{to:[116,-446],pose:'relax',rot:0,b:0,front:1}},1,i+1);x.drawImage(sub,270,480,540,1260,i*cw,0,cw,840)});
require('fs').writeFileSync(process.argv[2],c.toBuffer('image/jpeg',90));
