// paint a 2000-wide room and save it as a 2600 x 1920 background, room centred, edges stretched
const K0='/home/claude/cal/kit2d';process.chdir(K0);const K=require(K0+'/core/lib');const {L,createCanvas}=K;L.W=1080;L.H=1920;
const R=require(K0+'/calment/czrooms');const [n,out]=process.argv.slice(2);const v=R[n]();const o=createCanvas(2600,1920),x=o.getContext('2d');
x.drawImage(v,0,0,60,v.height,0,0,300,1920);x.drawImage(v,v.width-60,0,60,v.height,2300,0,300,1920);x.filter='blur(6px)';x.drawImage(o,0,0);x.filter='none';x.drawImage(v,0,0,v.width,v.height,300,0,2000,1920);
require('fs').writeFileSync(out,o.toBuffer('image/jpeg',92));console.log(n,'saved')
