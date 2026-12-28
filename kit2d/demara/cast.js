// NAVY SURGEON: people. Demara keeps one face (heavy build, round face, dark hair) through every costume
const C=require('../characters/cast');const D={skin:'fair',hair:'slick',hairCol:'black',iris:'brown',browT:6,faceW:1.12,jaw:1.12,bulk:1.26,waist:1.24,noseS:1.3,blush:.3,mouthW:26,age:.7,jowl:.55};
const navy={type:'coat',top:'#243260',sleeve:'long',lapel:1,db:1,hem:-440,collar:'shirt',collarCol:'#fffdf8',tie:'#141828',trim:'#d9a640',metal:'#f0c65a',pants:'#1e2a50',shoe:'#14121a'},rig={type:'shirt',top:'#2f4274',sleeve:'long',collar:'band',trim:'#f0f2f8',metal:'#dfe6f0',belt:'#1a1c2c',pants:'#26345e',shoe:'#17141c'};
const m={demara:D,
 monk:{...D,outfit:{type:'dress',top:'#7a5238',sleeve:'long',front:'none',robe:1,collar:'cowl',trim:'#5a3826',metal:'#c8a06a',rope:'#e8d8b0',shoe:'#5a3826'}},
 teacher:{...D,outfit:{type:'coat',lapel:1,hem:-430,top:'#8a6a44',pattern:'check',sleeve:'long',collar:'shirt',collarCol:'#fffaf0',bow:'#b8383c',trim:'#5c4430',metal:'#e8c890',pants:'#4a4048',shoe:'#3a2420'}},
 civil:{...D,outfit:{type:'coat',lapel:1,hem:-430,top:'#5a6a58',sleeve:'long',collar:'shirt',collarCol:'#fffaf0',tie:'#c88a3c',metal:'#d8b878',pants:'#4a4448',shoe:'#3a2420'}},
 surgeon:{...D,hat:'officer',hatCol:'#f6f4f0',outfit:navy},
 gown:{...D,hat:'surgeon',hatCol:'#e8f0ee',outfit:{type:'dress',top:'#e4eeea',sleeve:'long',front:'none',robe:1,collar:'band',trim:'#ffffff',metal:'#dfe8e8',shoe:'#3a3a44'}},
 old:{...D,hairCol:'grey',age:1.5,bulk:1.3,faceW:1.14,outfit:{type:'coat',lapel:1,hem:-430,top:'#6a4a5a',sleeve:'long',collar:'shirt',collarCol:'#fffaf0',bow:'#c89a3c',metal:'#d8b878',pants:'#3c3844',shoe:'#2a1c1e'}},
 captain:{skin:'rosy',hair:'short',hairCol:'auburn',iris:'blue',beard:'full',browT:5.6,faceW:1.02,jaw:1.04,bulk:1.16,age:1,noseS:1.2,hat:'officer',hatCol:'#f6f4f0',outfit:navy},
 captainOld:{skin:'rosy',hair:'bald',hairCol:'grey',iris:'blue',beard:'full',browT:5.6,faceW:1.02,jaw:1.04,bulk:1.14,age:1.8,noseS:1.2,outfit:{type:'coat',top:'#26345c',sleeve:'long',lapel:1,db:1,hem:-430,collar:'shirt',collarCol:'#fffdf8',tie:'#8a2c3c',badge:1,metal:'#f0c65a',pants:'#6a6a78',shoe:'#1c1418'}},
 doctor:{skin:'olive',hair:'fringe',hairCol:'brown',iris:'green',browT:3.6,faceW:.88,jaw:.84,bulk:.86,age:.6,glasses:'#d8a848',outfit:{type:'coat',top:'#f4f2ec',sleeve:'long',collar:'shirt',collarCol:'#dce8f4',tie:'#3c6a5c',pen:1,pockets:1,metal:'#e0e0e8',pants:'#4a4a58',shoe:'#3a2420'}},
 recruiter:{skin:'tan',hair:'slick',hairCol:'grey',iris:'grey',beard:'moustache',browT:5.4,faceW:.96,jaw:.96,bulk:1.02,age:1.1,glasses:'#2a2438',outfit:{...navy,top:'#2a3a6a',trim:'#c0c8d8'}},
 sailorA:{skin:'fair',hair:'short',hairCol:'copper',iris:'green',freckles:1,browT:3.8,faceW:.93,jaw:.9,bulk:.94,hat:'sailor',hatCol:'#f8f6f2',outfit:rig},
 sailorB:{skin:'deep',hair:'short',hairCol:'black',iris:'brown',browT:4.6,faceW:1.04,jaw:1.03,bulk:1.2,lipFull:1.3,hat:'sailor',hatCol:'#f8f6f2',outfit:rig},
 sailorC:{skin:'olive',hair:'short',hairCol:'brown',iris:'hazel',beard:'moustache',browT:5,faceW:1.0,jaw:.94,bulk:1.05,age:.7,hat:'sailor',hatCol:'#f8f6f2',outfit:{...rig,sleeve:'rolled'}},
 sailorD:{skin:'tan',hair:'short',hairCol:'blond',iris:'blue',beard:'stubble',browT:4,faceW:.98,jaw:1.02,bulk:1.1,hat:'sailor',hatCol:'#f8f6f2',outfit:rig},
 medic:{skin:'brown',hair:'curly',hairCol:'black',iris:'brown',browT:4,faceW:.95,jaw:.94,bulk:.96,glasses:'#e8e0d0',outfit:{type:'shirt',top:'#eef2f0',sleeve:'rolled',collar:'band',trim:'#c8d8d8',metal:'#dfe6f0',belt:'#3a3444',pants:'#26345e',shoe:'#17141c'}},
 woundA:{skin:'olive',hair:'short',hairCol:'black',iris:'brown',browT:3.8,faceW:.96,jaw:.92,bulk:1,hat:'bandage',outfit:{type:'shirt',top:'#7a8a5c',sleeve:'long',collar:'band',metal:'#c8c090',pants:'#5a6444',shoe:'#3a2c20'}},
 woundB:{skin:'fair',hair:'short',hairCol:'black',iris:'brown',browT:3.4,faceW:1.04,jaw:.98,bulk:1.05,beard:'stubble',outfit:{type:'shirt',top:'#8a8460',sleeve:'long',collar:'band',metal:'#c8c090',pants:'#5a6444',shoe:'#3a2c20'}},
 woundC:{skin:'brown',hair:'curly',hairCol:'black',iris:'brown',beard:'moustache',browT:4.4,faceW:.94,jaw:.95,bulk:1.1,outfit:{type:'shirt',top:'#dfe6e4',sleeve:'long',collar:'band',metal:'#c8c090',pants:'#5a6444',shoe:'#3a2c20'}},
 mother:{shape:'f',skin:'rosy',hair:'bun',hairCol:'grey',iris:'green',lash:1,lips:'#b8504a',faceW:1.04,jaw:.94,browT:3,noseS:.9,mouthW:21,handS:.88,blush:.36,age:1.3,bulk:1.12,glasses:'#b8484a',outfit:{type:'dress',top:'#6a8ab4',pattern:'flowers',trim:'#fff6e4',sleeve:'puff',collar:'round',collarCol:'#fffaf0',metal:'#fff0d0',sash:'#f4ece0',legs:'bare',shoe:'#4a3440'}}};
const age=(k,o)=>({...m[k],hat:null,hairCol:'grey',age:1.4,outfit:{type:'coat',lapel:1,hem:-430,sleeve:'long',collar:'shirt',collarCol:'#fffaf0',metal:'#e0bc68',badge:1,shoe:'#2a1c1e',...o}});
m.oldA=age('sailorA',{top:'#4c6a5c',tie:'#c8883c',pants:'#4a4448'});m.oldA.hair='slick';m.oldA.beard='sideburns';m.oldB=age('sailorB',{top:'#7a3a44',bow:'#e0bc68',pants:'#3a3444'});m.oldC=age('sailorC',{top:'#8a6e48',tie:'#34588a',pants:'#4c4038'});m.oldD={...age('sailorD',{top:'#4a4a78',tie:'#c8443c',pants:'#4a4a58'}),hair:'bald',beard:'moustache',glasses:'#3a2a38'};
m.oldM={...age('medic',{top:'#5a5a50',bow:'#5a9ab0',pants:'#3c3844'}),hair:'curly',beard:'moustache'};
for(const k in m)if(m[k].shape!='f'&&!m[k].waist)m[k].waist=k=='doctor'||k=='sailorA'?1.06:1.14;
module.exports=m;
