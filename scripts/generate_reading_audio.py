"""Generate a 'Listen to this reading' MP3 for each lesson with Kokoro-82M.

Usage: python scripts/generate_reading_audio.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin
Writes app/public/audio/reading-<lesson>.mp3 (requires ffmpeg).
"""
import argparse, json, os, re, subprocess, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from generate_narration import ROOT, VOICES, spoken

EXTRA = {
    "Ph.D.": "P H D", "c. ": "circa ", "(hajj)": "", "\"20. and odd Negroes\"": "\"twenty and odd Negroes\"",
    "Warr": "War", "1235": "twelve thirty-five", "1662": "sixteen sixty-two", "1910": "nineteen ten",
    "1968–1969": "1968 to 1969", "1927 to 1931": "1927 to 1931", "A&T": "A and T", "SNCC": "S N C C",
}

def prep(text):
    for k, v in EXTRA.items():
        text = text.replace(k, v)
    text = re.sub(r"\((\d{4})\)", r", in \1,", text)
    return spoken(text)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--only", default=None)
    a = ap.parse_args()
    k = Kokoro(a.model, a.voices)
    out = os.path.join(ROOT, "app/public/audio")
    os.makedirs(out, exist_ok=True)
    for li, lesson in enumerate(json.load(open(os.path.join(ROOT, "content/lessons.json")))):
        if a.only and lesson["id"] != a.only:
            continue
        voice = VOICES[li % 2]
        parts = []
        sr = 24000
        for text in [f"Lesson {lesson['number']}. {lesson['title']}."] + [p for r in lesson["reading"] for p in (r["heading"] + ".", r["body"])]:
            s, sr = k.create(prep(text), voice=voice, speed=1.0, lang="en-us")
            parts += [s, np.zeros(int(sr * 0.5), dtype=s.dtype)]
        with tempfile.NamedTemporaryFile(suffix=".wav") as t:
            sf.write(t.name, np.concatenate(parts), sr)
            dst = os.path.join(out, f"reading-{lesson['id']}.mp3")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", t.name, "-ac", "1", "-b:a", "64k", dst], check=True)
        print(lesson["id"], "ok")

if __name__ == "__main__":
    main()
