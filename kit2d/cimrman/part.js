// re-render of one stretch only: frames A..B of film.js (indoor scenes without pollen, slower North Pole walk)
const F=require('./film.js');const A=315,B=2900;
module.exports={W:F.W,H:F.H,DUR:(B-A)/60,frame:g=>F.frame(g+A/60)};
