// usage: node scripts/shots.mjs <outDir> <frame,frame,...> [scale]   (env LO=1 low-res models)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [out, frames, scale = "0.35"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const chromiumOptions = { gl: "swiftshader" }, browserExecutable = "/usr/bin/google-chrome";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = { ...(process.env.LO ? { lo: true } : {}), ...(process.env.POST ? { post: JSON.parse(process.env.POST) } : {}), ...(process.env.XP ? JSON.parse(process.env.XP) : {}) };
const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id: "LawnShort", chromiumOptions, browserExecutable, inputProps, puppeteerInstance });
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  try {
    await renderStill({ composition, serveUrl, frame: f, output: `${out}/f${String(f).padStart(4, "0")}.jpg`, imageFormat: "jpeg", jpegQuality: 90, scale: Number(scale), inputProps, chromiumOptions, browserExecutable, puppeteerInstance, timeoutInMilliseconds: 600000,
      onBrowserLog: (l) => { if (l.type === "error") console.log("[err]", f, l.text.slice(0, 400)); } });
    console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
  } catch (e) { console.log("FAIL", f, String(e).slice(0, 600)); }
}
await puppeteerInstance.close({ silent: true });
