const K0='/home/claude/cal/kit2d';process.chdir(K0);const K=require(K0+'/core/lib');const {L}=K;L.W=1080;L.H=1920;
const R=require(K0+'/calment/czrooms');for(const n of process.argv.slice(2)){require('fs').writeFileSync('/home/claude/work/obt/kit2d/cimrman/art/'+n+'.png',R[n]().toBuffer('image/png'));console.log(n,'ok')}
