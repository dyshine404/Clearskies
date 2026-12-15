import React from "react";
import {
  AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig, Easing,
} from "remotion";
import { loadFont } from "@remotion/fonts";
import { LESSONS, MANIFEST, FPS, INTRO, sceneFrames, Scene, Lesson } from "./data";

const serif = "Playfair Display";
const sans = "Inter";
for (const w of ["700", "800"]) loadFont({ family: serif, url: staticFile(`fonts/playfair-display-latin-${w}-normal.woff2`), weight: w });
for (const w of ["500", "700", "800"]) loadFont({ family: sans, url: staticFile(`fonts/inter-latin-${w}-normal.woff2`), weight: w });

type Credits = Record<string, { file: string; caption: string }>;
const INK = "#16110D";
const CREAM = "#F6EBD9";
const GOLD = "#E2B04A";

// Kente-inspired stripe band used as a recurring brand motif.
const Kente: React.FC<{ height?: number }> = ({ height = 10 }) => (
  <div style={{ display: "flex", height, width: "100%" }}>
    {["#C8892B", "#1F6F78", "#B5462F", "#E2B04A", "#2F6B3A", "#16110D", "#C8892B", "#B5462F"].map((c, i) => (
      <div key={i} style={{ flex: 1, background: c }} />
    ))}
  </div>
);

// Captions: split narration into short chunks and time them by word count.
const Captions: React.FC<{ text: string; frames: number; offset: number }> = ({ text, frames, offset }) => {
  const frame = useCurrentFrame() - offset;
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 9 || /[.,;:?!]$/.test(w) && cur.length >= 5) { chunks.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) chunks.push(cur.join(" "));
  const total = words.length;
  let acc = 0;
  let active = chunks[0];
  for (const c of chunks) {
    const start = (acc / total) * frames;
    if (frame >= start) active = c;
    acc += c.split(/\s+/).length;
  }
  if (frame < 0) return null;
  return (
    <div style={{ position: "absolute", bottom: 46, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{
        background: "rgba(10,8,6,0.78)", color: "white", fontFamily: sans, fontSize: 30, fontWeight: 500,
        padding: "10px 22px", borderRadius: 10, maxWidth: 1040, textAlign: "center", lineHeight: 1.3,
      }}>{active}</div>
    </div>
  );
};

const Heading: React.FC<{ text: string; color: string }> = ({ text, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  return (
    <div style={{
      position: "absolute", top: 40, left: 48, transform: `translateX(${interpolate(s, [0, 1], [-40, 0])}px)`, opacity: s,
      display: "flex", alignItems: "stretch",
    }}>
      <div style={{ width: 8, background: color }} />
      {/* maxWidth keeps long titles clear of the image credit in the top-right corner */}
      <div style={{ background: "rgba(246,235,217,0.95)", color: INK, fontFamily: serif, fontWeight: 700, fontSize: 40, lineHeight: 1.15, padding: "10px 22px", maxWidth: 720 }}>
        {text}
      </div>
    </div>
  );
};

const TitleScene: React.FC<{ lesson: Lesson; scene: Scene }> = ({ lesson }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame, fps, config: { damping: 200 } });
  const b = spring({ frame: frame - 12, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 30% 30%, ${lesson.color} 0%, ${INK} 75%)`, justifyContent: "center", padding: 90 }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}><Kente height={14} /></div>
      <div style={{ color: GOLD, fontFamily: sans, fontSize: 28, letterSpacing: 6, fontWeight: 700, opacity: a }}>
        LESSON {lesson.number} · {lesson.era.toUpperCase()}
      </div>
      <div style={{
        color: CREAM, fontFamily: serif, fontSize: 84, fontWeight: 800, lineHeight: 1.05, marginTop: 20, maxWidth: 1050,
        opacity: b, transform: `translateY(${interpolate(b, [0, 1], [30, 0])}px)`,
      }}>{lesson.title}</div>
      <div style={{ color: CREAM, opacity: 0.7 * b, fontFamily: sans, fontSize: 24, marginTop: 28 }}>Roots Rising · African American Studies</div>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}><Kente height={14} /></div>
    </AbsoluteFill>
  );
};

const ImageScene: React.FC<{ lesson: Lesson; scene: Scene; credits: Credits; frames: number; index: number }> = ({ lesson, scene, credits, frames, index }) => {
  const frame = useCurrentFrame();
  const credit = scene.image ? credits[scene.image] : undefined;
  if (!credit) return <FactScene lesson={lesson} scene={{ ...scene, fact: scene.heading }} label={lesson.title} />;
  const p = frame / frames;
  const zoomIn = index % 2 === 0;
  const scale = interpolate(p, [0, 1], zoomIn ? [1.0, 1.12] : [1.12, 1.0], { easing: Easing.inOut(Easing.ease) });
  const x = interpolate(p, [0, 1], zoomIn ? [0, -2] : [-2, 1]);
  return (
    <AbsoluteFill style={{ background: INK }}>
      {/* blurred fill so portraits of any aspect ratio fill the frame */}
      <Img src={staticFile(credit.file)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", filter: "blur(28px) brightness(0.45)", transform: "scale(1.2)" }} />
      <AbsoluteFill style={{ transform: `scale(${scale}) translateX(${x}%)` }}>
        <Img src={staticFile(credit.file)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 65%, rgba(0,0,0,0.55) 100%)" }} />
      <Heading text={scene.heading} color={lesson.color} />
      <div style={{ position: "absolute", top: 48, right: 40, maxWidth: 420, textAlign: "right", color: "rgba(255,255,255,0.92)", fontFamily: sans, fontSize: 15, background: "rgba(10,8,6,0.62)", padding: "6px 10px", borderRadius: 6 }}>
        {credit.caption}
      </div>
    </AbsoluteFill>
  );
};

const FactScene: React.FC<{ lesson: Lesson; scene: Scene; label?: string }> = ({ lesson, scene, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 6, fps, config: { damping: 14, mass: 0.8 } });
  return (
    <AbsoluteFill style={{ background: CREAM, justifyContent: "center", alignItems: "center", padding: 100 }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}><Kente /></div>
      <div style={{ color: lesson.color, fontFamily: sans, fontWeight: 800, letterSpacing: 6, fontSize: 26, marginBottom: 26 }}>
        {(label ?? scene.heading).toUpperCase()}
      </div>
      <div style={{
        color: INK, fontFamily: serif, fontWeight: 800, fontSize: 70, textAlign: "center", lineHeight: 1.15, maxWidth: 1080,
        transform: `scale(${interpolate(s, [0, 1], [0.85, 1])})`, opacity: Math.min(1, s * 1.5),
      }}>{scene.fact}</div>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}><Kente /></div>
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: INK, justifyContent: "center", alignItems: "center", opacity: o }}>
      <div style={{ color: GOLD, fontFamily: sans, letterSpacing: 6, fontSize: 24, fontWeight: 700 }}>UP NEXT</div>
      <div style={{ color: CREAM, fontFamily: serif, fontSize: 60, fontWeight: 800, marginTop: 16 }}>Take the Lesson {lesson.number} Quiz</div>
      <div style={{ color: CREAM, opacity: 0.6, fontFamily: sans, fontSize: 20, marginTop: 30 }}>Images: Library of Congress · Narration: Kokoro open-source voice</div>
    </AbsoluteFill>
  );
};

export const LessonVideo: React.FC<{ lessonId: string; credits: Credits }> = ({ lessonId, credits }) => {
  const lesson = LESSONS.find((l) => l.id === lessonId)!;
  const audio = MANIFEST[lessonId].scenes;
  const frames = sceneFrames(lessonId);
  let start = 0;
  const seqs = lesson.video.scenes.map((scene, i) => {
    const from = start;
    start += frames[i];
    const audioOffset = i === 0 ? Math.round(INTRO * FPS) : 0;
    const narrFrames = Math.round(audio[i].seconds * FPS);
    return (
      <Sequence key={i} from={from} durationInFrames={frames[i]}>
        {scene.kind === "title" && <TitleScene lesson={lesson} scene={scene} />}
        {scene.kind === "image" && <ImageScene lesson={lesson} scene={scene} credits={credits} frames={frames[i]} index={i} />}
        {scene.kind === "fact" && <FactScene lesson={lesson} scene={scene} />}
        <Sequence from={audioOffset}><Audio src={staticFile(audio[i].file)} /></Sequence>
        <Captions text={scene.narration} frames={narrFrames} offset={audioOffset} />
      </Sequence>
    );
  });
  return (
    <AbsoluteFill style={{ background: INK }}>
      {seqs}
      <Sequence from={start}><Outro lesson={lesson} /></Sequence>
    </AbsoluteFill>
  );
};
