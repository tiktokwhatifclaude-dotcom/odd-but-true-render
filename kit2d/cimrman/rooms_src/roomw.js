const K0='/home/claude/cal/kit2d';process.chdir(K0);const K=require(K0+'/core/lib');const {L,createCanvas}=K;L.W=1080;L.H=1920;
const R=require(K0+'/calment/czrooms');const [n,out]=process.argv.slice(2);const v=R[n]();const o=createCanvas(2600,1920);o.getContext('2d').drawImage(v,0,0,2600,1920);require('fs').writeFileSync(out,o.toBuffer('image/jpeg',92));console.log(n,'ok')
