"""Generate a short 'Listen' MP3 for every primary source with Kokoro-82M.

Usage: python scripts/generate_source_audio.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin
Writes app/public/audio/source-<id>.mp3 (description, plus the excerpt when there is one)
and source-<id>-explorer.mp3 (the simpler description for the youngest learners). Requires ffmpeg.
"""
import argparse, json, os, subprocess, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from generate_narration import ROOT, VOICES
from generate_reading_audio import prep

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--only", default=None)
    a = ap.parse_args()
    sources = json.load(open(os.path.join(ROOT, "content/sources.json")))
    acts = json.load(open(os.path.join(ROOT, "content/source-activities.json")))
    k = Kokoro(a.model, a.voices)
    out = os.path.join(ROOT, "app/public/audio")
    for li, (lesson_id, items) in enumerate(sources.items()):
        voice = VOICES[(li + 1) % 2]  # the other narrator from the lesson video, for variety
        for s in items:
            if a.only and s["id"] != a.only:
                continue
            full = [f"{s['title']}. {s['date']}.", s["what"]]
            if s.get("excerpt"):
                full += ["The source says:", s["excerpt"]]
            for suffix, texts, speed in (("", full, 0.97), ("-explorer", [acts[s["id"]]["whatYoung"]], 0.88)):
                parts, sr = [], 24000
                for t in texts:
                    samples, sr = k.create(prep(t), voice=voice, speed=speed, lang="en-us")
                    parts += [samples, np.zeros(int(sr * 0.4), dtype=samples.dtype)]
                with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                    sf.write(tmp.name, np.concatenate(parts), sr)
                    dst = os.path.join(out, f"source-{s['id']}{suffix}.mp3")
                    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-ac", "1", "-b:a", "64k", dst], check=True)
            print(s["id"], "ok")

if __name__ == "__main__":
    main()
