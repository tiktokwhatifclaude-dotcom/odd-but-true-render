const F=require('../harden/film.js');const K=require('../core/lib');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const L3=['host','hostB','hostC'];const c=createCanvas(L3.length*600,1300),x=c.getContext('2d');x.fillStyle='#d8d0c4';x.fillRect(0,0,c.width,c.height);K.L.ctx=x;K.L.W=c.width;K.L.H=c.height;
L3.forEach((n,i)=>{x.save();x.translate(i*600+300,0);F.who(F.T[n],0,1260,1.05,{smile:.8,mouth:.3,armL:{to:[-116,-446],pose:'relax',rot:0,b:0,front:1},armR:{to:[230,-700],pose:'open',rot:-.3,b:0,front:1}},1,1,{amt:0});x.restore()});
fs.writeFileSync('/home/claude/hh/seq/host.jpg',c.toBuffer('image/jpeg',90));
