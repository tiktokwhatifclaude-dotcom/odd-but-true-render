// usage: node scripts/render.mjs <compId> <out.mp4> <from> <to> [scale] [concurrency]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [comp, out, from, to, scale = "0.5", conc = "1"] = process.argv.slice(2);
const chromiumOptions = { gl: "swangle" }, browserExecutable = "/tmp/chromium";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve(process.env.PUB || "public") });
const inputProps = { ...(process.env.DPR ? { post: { dpr: Number(process.env.DPR) } } : {}), ...(process.env.LO ? { lo: true } : {}), ...(process.env.ACT ? { act: true } : {}) };
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, browserExecutable, inputProps });
const t0 = Date.now(); let last = 0;
await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, frameRange: [Number(from), Number(to)], scale: Number(scale),
  ...(process.env.EVERY ? { everyNthFrame: Number(process.env.EVERY) } : {}), inputProps, chromiumOptions, browserExecutable, concurrency: Number(conc), timeoutInMilliseconds: 600000, muted: true,
  onBrowserLog: (l) => { if (l.type === "error") console.log("[err]", l.text.slice(0, 1500)); },
  onProgress: ({ renderedFrames }) => { if (renderedFrames - last >= 10) { last = renderedFrames; console.log("frames", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } } });
// the narration is muxed afterwards (Remotion's audio breaks with everyNthFrame): exact frame-range slice of voice.wav
const { execFileSync } = await import("node:child_process");
const a = Number(from) / 30, d = (Number(to) - Number(from) + 1) / 30, tmp = out.replace(/\.mp4$/, "_v.mp4");
execFileSync("mv", [out, tmp]);
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", tmp, "-ss", String(a), "-t", String(d), "-i", "public/plane/mix.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", out]);
execFileSync("rm", [tmp]);
console.log("done", ((Date.now() - t0) / 1000).toFixed(0) + "s");
