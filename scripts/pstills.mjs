// usage: node scripts/stills.mjs <compId> <outPrefix> <frame,frame,...> [scale]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [comp, prefix, frames, scale = "0.5"] = process.argv.slice(2);
const chromiumOptions = { gl: "swangle" }; const browserExecutable = "/tmp/chromium";
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve(process.env.PUB || "public") });
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, browserExecutable });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 96, scale: Number(scale), inputProps: { ...(process.env.POST ? { post: JSON.parse(process.env.POST) } : {}), ...(process.env.BG ? { bg: JSON.parse(process.env.BG) } : {}), ...(process.env.ROT ? { rot: Number(process.env.ROT) } : {}), ...(process.env.T3D ? { t3d: process.env.T3D } : {}) }, chromiumOptions, browserExecutable, timeoutInMilliseconds: 600000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
