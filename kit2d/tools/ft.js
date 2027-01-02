const F=require('/home/claude/odd-but-true-render/kit2d/harden/film.js');const K=require('/home/claude/odd-but-true-render/kit2d/core/lib');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const P=[{},{smile:1},{smile:1,smirk:1,brow:1.3},{anger:1,brow:-.6,smile:-.8},{open:1.25,mouth:.75,round:1,brow:1.5,smile:-.4},{smile:1,mouth:.7,open:1},{smile:-.6,brow:-.2},{look:[.7,0]},{look:[-.6,.4]}];
const c=createCanvas(P.length*300,420),x=c.getContext('2d');x.fillStyle='#ddd';x.fillRect(0,0,c.width,c.height);K.L.ctx=x;K.L.W=c.width;K.L.H=c.height;
P.forEach((p,i)=>{x.save();x.translate(i*300+150,0);F.who(F.T.princeC,0,1500,1.3,{armL:{to:[-116,-446],pose:'relax',rot:0,b:0,front:1},armR:{to:[116,-446],pose:'relax',rot:0,b:0,front:1},...p},1,1,{amt:0});x.restore()});
fs.writeFileSync('/home/claude/hh/seq/ft.jpg',c.toBuffer('image/jpeg',90));
