const K0='/home/claude/cal/kit2d';process.chdir(K0);const K=require(K0+'/core/lib');const {L,createCanvas}=K;L.W=1080;L.H=1920;
const R=require(K0+'/calment/czrooms');const a=R.workA(),b=R.workB();const o=createCanvas(3600,1920),x=o.getContext('2d');x.drawImage(a,0,0,a.width,a.height,0,0,2000,1920);x.drawImage(b,b.width*.2,0,b.width*.8,b.height,2000,0,1600,1920);
require('fs').writeFileSync('/home/claude/work/obt/kit2d/cimrman/art/lab.jpg',o.toBuffer('image/jpeg',92));
const s=createCanvas(1600,1920);s.getContext('2d').drawImage(b,b.width*.35,0,b.width*.65*1.0,b.height,0,0,1300,1920);
