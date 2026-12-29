// node --expose-gc golf/build.js <file> <name> : paints one layer once and keeps it in golf/art
const fs=require('fs'),path=require('path');const[f,n]=process.argv.slice(2),c=require('./'+f)[n](),png=process.argv[4]=='png';fs.writeFileSync(path.join(__dirname,'art',n+(png?'.png':'.jpg')),c.toBuffer(png?'image/png':'image/jpeg',png?undefined:96));console.log(n,c.width,c.height);
