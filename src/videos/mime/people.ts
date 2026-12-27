// the cast of the mime video: every person has their own silhouette (head, body, legs, outline weight)
import type { Outfit } from "./toon";
const W = "#f7f5f0", BK = "#1e1c22";
/** the mimes: white face paint, beret, striped shirt, braces, white gloves */
export const MIME: Outfit = { jacket: W, stripes: BK, braces: "#c8282a", pants: BK, boots: BK, hat: "beret", cap: BK, skin: "#fbfaf6", gloves: "#ffffff", shape: { hw: 0.95, hh: 1.12, egg: -0.08, tw: 0.78, tl: 1.12, ll: 1.15, lw: 0.9, ink: 1.05 } };
export const MIME2: Outfit = { jacket: W, stripes: "#2a3e8a", braces: BK, pants: BK, boots: BK, hat: "beret", cap: "#c8282a", skin: "#fbfaf6", gloves: "#ffffff", shape: { hw: 1.08, hh: 0.94, sq: 2.6, tw: 1.15, tl: 0.92, ll: 0.9, be: 0.25, ink: 1.35 } };
export const MIME3: Outfit = { jacket: BK, braces: "#e8c020", pants: BK, boots: BK, hat: "beret", cap: BK, skin: "#fbfaf6", gloves: "#ffffff", shape: { hw: 0.86, hh: 1.05, egg: 0.15, tw: 0.9, tl: 1.05, ll: 1.05, ink: 0.85 } };
/** the mayor, Antanas Mockus: chin-curtain beard, no moustache, dark suit */
export const MAYOR: Outfit = { jacket: "#2e3440", pants: "#2a2e38", boots: "#141414", hat: "hair", hair: "#3a3530", beard: "#4a4540", beardK: 0.2, skin: "#f0c8a8", tie: "#c8282a", buttons: "#2e3440", shape: { hw: 1.0, hh: 1.12, egg: 0.12, tw: 1.0, tl: 1.08, ll: 1.05, bs: 2.4, ink: 1.2 } };
/** the corrupt traffic cop: olive uniform, white cap, a bribe in hand */
export const COP: Outfit = { jacket: "#5a6a3a", pants: "#3a4228", boots: "#141414", hat: "cap", cap: "#f2f2ee", skin: "#c8946a", moustache: "#2a2020", buttons: "#d8c870", shape: { hw: 1.1, hh: 0.95, sq: 3.0, tw: 1.35, tl: 0.95, ll: 0.85, be: 0.35, lw: 1.3, ink: 1.4 } };
/** the angry driver (red shirt), the honker (cap), a taxi driver, pedestrians */
export const DRIVER: Outfit = { jacket: "#c83a2a", pants: "#2a3a5a", boots: "#2a2420", hat: "hair", hair: "#1e1a18", skin: "#d8a47a", moustache: "#1e1a18", shape: { hw: 1.12, hh: 0.92, sq: 2.8, tw: 1.3, tl: 0.9, ll: 0.9, be: 0.3, ink: 1.3 } };
export const HONKER: Outfit = { jacket: "#3a7a5a", pants: "#3a3a40", boots: "#2a2420", hat: "cap", cap: "#e8a020", skin: "#c89068", shape: { hw: 0.84, hh: 1.15, egg: 0.1, tw: 0.85, tl: 1.1, ll: 1.1, ink: 0.9 } };
export const TAXI: Outfit = { jacket: "#e8d8a0", pants: "#4a3a2a", boots: "#2a2420", hat: "hair", hair: "#5a4a3a", skin: "#e0b088", glasses: true, shape: { hw: 1.0, hh: 1.0, egg: -0.1, tw: 1.1, tl: 1.0, ll: 0.95, ink: 1.1 } };
export const PED: Outfit[] = [
  { jacket: "#e85a8a", pants: "#3a3a5a", boots: "#3a2018", hat: "bun", hair: "#2a1a14", dress: "#e85a8a", skin: "#d8a47a", shape: { hw: 0.9, hh: 0.95, be: 0.4, ink: 1.0 } },
  { jacket: "#4a8ac8", pants: "#3a3a40", boots: "#2a2420", hat: "hair", hair: "#a8a8a8", skin: "#f0c8a8", glasses: true, shape: { hw: 1.05, hh: 1.0, sq: 2.6, tw: 1.2, tl: 0.95, ll: 0.9, ink: 1.25 } },
  { jacket: "#f2b81a", pants: "#3a5a9a", boots: "#f2f2f2", hat: "hair", hair: "#3a2a1a", skin: "#b8845a", build: "kid", shape: { hw: 1.08, hh: 1.0, ink: 1.0 } },
  { jacket: "#8a4ac8", pants: "#2a2a30", boots: "#1a1a1a", hat: "straw", skin: "#c89068", shape: { hw: 0.86, hh: 1.1, egg: 0.08, tw: 0.82, tl: 1.12, ll: 1.12, ink: 0.85 } },
  { jacket: "#e8742a", pants: "#4a3a2a", boots: "#2a1a10", hat: "bun", hair: "#c89a4a", dress: "#2a8a7a", skin: "#f4d0b4", shape: { hw: 1.0, hh: 0.9, be: 0.5, ink: 1.2 } },
];
