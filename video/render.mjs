// Renders every lesson video to ../app/public/videos/<id>.mp4
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const only = process.argv[2];
const out = path.resolve("../app/public/videos");
fs.mkdirSync(out, { recursive: true });
// Image credits for lesson videos, plus an entry for each primary source used in the source-spotlight videos.
const credits = JSON.parse(fs.readFileSync("../content/image-credits.json", "utf8"));
const sources = JSON.parse(fs.readFileSync("../content/sources.json", "utf8"));
for (const s of Object.values(sources).flat()) {
  credits[`src-${s.id}`] = { file: `images/src-${s.id}.jpg`, caption: `${s.title}, ${s.date}. ${s.source}` };
}
fs.writeFileSync("public/image-credits.json", JSON.stringify(credits));
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const lessons = [
  ...JSON.parse(fs.readFileSync("../content/lessons.json", "utf8")),
  ...Object.values(JSON.parse(fs.readFileSync("../content/source-videos.json", "utf8"))),
];
for (const l of lessons) {
  if (only === "sources" ? !l.id.endsWith("-sources") : only && l.id !== only) continue; // "sources" renders only the source-spotlight videos
  const composition = await selectComposition({ serveUrl, id: l.id, inputProps: { lessonId: l.id } });
  console.log(`Rendering ${l.id} (${(composition.durationInFrames / 30).toFixed(1)}s)…`);
  await renderMedia({
    composition, serveUrl, codec: "h264", crf: 26, x264Preset: "slow", audioBitrate: "96k",
    outputLocation: path.join(out, `${l.id}.mp4`), inputProps: { lessonId: l.id },
    chromiumOptions: { gl: "swangle" }, concurrency: 4,
  });
  // Poster: a frame from the second scene (the first archival image).
  const manifest = JSON.parse(fs.readFileSync("../content/narration-manifest.json", "utf8"));
  const t = manifest[l.id].scenes[0].seconds + 1.6 + 3;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(t), "-i", path.join(out, `${l.id}.mp4`),
    "-frames:v", "1", "-vf", "scale=640:-1", "-q:v", "4", path.join(out, `${l.id}.jpg`)]);
}
console.log("done");
