// the cast of the Swiss invasion: every person has their own silhouette (head, body, legs, outline weight)
import type { Outfit } from "./toon";
/** Swiss TAZ 90 camouflage: olive base with brown, dark-green and black blobs */
const CAMO = ["#6e5a3a", "#34402a", "#262622"], OLIVE = "#5f6b40", PACK = "#4a5233";
const kit = (o: Partial<Outfit>): Outfit => ({ jacket: OLIVE, camo: CAMO, pants: "#4a5236", boots: "#1c1a18", hat: "helmet", cap: "#56603a", pack: PACK, sling: true, ...o });
/** the column: young conscripts, each with their own head and body */
export const SOLDIERS: Outfit[] = [
  kit({ skin: "#f0c8a8", shape: { hw: 0.95, hh: 1.1, egg: 0.1, tw: 0.9, tl: 1.08, ll: 1.1, ink: 1.0 } }),
  kit({ skin: "#d8a47a", shape: { hw: 1.12, hh: 0.92, sq: 2.8, tw: 1.3, tl: 0.92, ll: 0.88, be: 0.3, ink: 1.35 } }),
  kit({ skin: "#f4d6bc", glasses: true, shape: { hw: 0.86, hh: 1.16, egg: -0.08, tw: 0.82, tl: 1.12, ll: 1.15, ink: 0.85 } }),
  kit({ skin: "#b8845a", shape: { hw: 1.02, hh: 1.0, sq: 2.4, tw: 1.1, tl: 1.0, ll: 1.0, ink: 1.15 } }),
  kit({ skin: "#e8b896", moustache: "#5a3a24", shape: { hw: 1.06, hh: 0.98, egg: 0.16, tw: 1.18, tl: 0.98, ll: 0.95, be: 0.2, ink: 1.25 } }),
  kit({ skin: "#f0c8a8", shape: { hw: 0.9, hh: 1.05, egg: -0.12, tw: 0.88, tl: 1.15, ll: 1.12, ink: 0.95 } }),
];
/** the commander with the soggy map; the soldier who notices ("Hey… this isn't Switzerland.") */
export const CAPTAIN: Outfit = kit({ skin: "#e8b896", moustache: "#3a2a20", sling: false, shape: { hw: 1.05, hh: 1.08, sq: 3.0, tw: 1.2, tl: 1.05, ll: 1.0, bs: 2.4, ink: 1.4 } });
export const NOTICER: Outfit = kit({ skin: "#f4d0b4", shape: { hw: 0.92, hh: 1.18, egg: 0.06, tw: 0.86, tl: 1.1, ll: 1.12, ink: 1.05 } });
/** the Liechtenstein farmer in his doorway: striped pyjamas, slippers, a mug */
export const FARMER: Outfit = { jacket: "#8fb0d0", stripes: "#5a7fa8", pants: "#7a9cc0", boots: "#7a4a2a", hat: "hair", hair: "#b8b0a8", beard: "#c8c0b8", beardK: 0.45, skin: "#f0c0a0", shape: { hw: 1.12, hh: 0.96, sq: 2.6, tw: 1.4, tl: 0.98, ll: 0.82, be: 0.45, lw: 1.3, ink: 1.3 } };
/** the Liechtenstein official at his desk the next morning */
export const OFFICIAL: Outfit = { jacket: "#2e3a52", pants: "#2a3040", boots: "#141414", hat: "hair", hair: "#6a5440", skin: "#f2cdb0", glasses: true, tie: "#c8282a", buttons: "#2e3a52", shape: { hw: 0.9, hh: 1.12, egg: 0.12, tw: 0.95, tl: 1.08, ll: 1.05, ink: 1.1 } };
