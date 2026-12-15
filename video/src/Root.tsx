import React from "react";
import { Composition, staticFile } from "remotion";
import { LessonVideo } from "./LessonVideo";
import { LESSONS, FPS, totalFrames } from "./data";

export const RemotionRoot: React.FC = () => (
  <>
    {LESSONS.map((l) => (
      <Composition
        key={l.id}
        id={l.id}
        component={LessonVideo}
        durationInFrames={totalFrames(l.id)}
        fps={FPS}
        width={1280}
        height={720}
        defaultProps={{ lessonId: l.id, credits: {} as Record<string, { file: string; caption: string }> }}
        calculateMetadata={async ({ props }) => {
          try {
            const res = await fetch(staticFile("image-credits.json"));
            const credits = await res.json();
            return { props: { ...props, credits } };
          } catch {
            return { props };
          }
        }}
      />
    ))}
  </>
);
