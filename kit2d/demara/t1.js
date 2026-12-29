const K=require('../core/lib'),{L,GlobalFonts}=K;const {Stage}=require('../core/stage');const s=require('./ship'),T=require('../norton/places');
const W=1080,H=1920;const mk=()=>new Stage({W,H,homeX:1000,homeY:960,worldW:2000,worldH:1920,margin:0});
const list=[()=>s.sickbay(),()=>s.cabin(),()=>s.bunkroom(),()=>s.sea()];
exports.frame=t=>{const st=mk();st.begin({x:1000,y:960,z:1});const i=t|0;st.draw(list[i](),1);const c=st.c;if(i==3){st.depth(1);s.aft(1);st.draw(s.deck(),1)}return c};
