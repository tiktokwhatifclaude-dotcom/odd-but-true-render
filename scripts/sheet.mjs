// usage: node scripts/sheet.mjs <compId> <outDir> <from> <to> [scale] [props-json]  -> renders frames as jpgs via renderFrames (one browser)
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [comp, out, from, to, scale = "0.4", props = "{}"] = process.argv.slice(2);
const chromiumOptions = { gl: "swiftshader" }, browserExecutable = "/usr/bin/google-chrome";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = JSON.parse(props);
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, browserExecutable, inputProps });
const t0 = Date.now();
await renderFrames({ composition, serveUrl, outputDir: out, imageFormat: "jpeg", jpegQuality: 88, frameRange: [Number(from), Number(to)], scale: Number(scale), inputProps,
  chromiumOptions, browserExecutable, concurrency: 1, timeoutInMilliseconds: 600000, onStart: () => {}, onFrameUpdate: () => {},
  ...(process.env.EVERY ? { everyNthFrame: Number(process.env.EVERY) } : {}),
  onBrowserLog: (l) => { if (l.type === "error") console.log("[err]", l.text.slice(0, 600)); } });
console.log("done", ((Date.now() - t0) / 1000).toFixed(0) + "s");
