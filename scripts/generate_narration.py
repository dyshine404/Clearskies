"""Generate narration audio for every video scene with Kokoro-82M (Apache-2.0, free & open).

Usage: python scripts/generate_narration.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin
Writes video/public/audio/<lesson>/<scene>.wav and content/narration-manifest.json
"""
import argparse, json, os, re
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Spoken-form fixes so the voice pronounces names correctly (display text is unchanged).
PRONOUNCE = {
    "Du Bois": "Doo Boyce",
    "Combahee": "Cum-bee",
    "W. E. B.": "W. E. B.",
    "Juneteenth": "June-teenth",
    "Sundiata Keita": "Soon-diata Kay-ta",
    "griots": "gree-ohs",
    "Mansa Musa": "Mahn-sa Moo-sa",
    "Pettus": "Pettis",
    "Chisholm": "Chizzum",
    "1235": "twelve thirty-five",
    "1662": "sixteen sixty-two",
    "1910": "nineteen ten",
}
# Two narrators alternate between lessons.
VOICES = ["af_heart", "am_michael"]

def spoken(text):
    for k, v in PRONOUNCE.items():
        text = text.replace(k, v)
    return text

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--only", default=None)
    a = ap.parse_args()
    k = Kokoro(a.model, a.voices)
    lessons = json.load(open(os.path.join(ROOT, "content/lessons.json")))
    mpath = os.path.join(ROOT, "content/narration-manifest.json")
    manifest = json.load(open(mpath)) if os.path.exists(mpath) else {}
    # Source-spotlight videos (content/source-videos.json) are narrated the same way as lesson videos.
    spath = os.path.join(ROOT, "content/source-videos.json")
    spot = json.load(open(spath)) if os.path.exists(spath) else {}
    jobs = [(li, l) for li, l in enumerate(lessons)] + [(li + 1, spot[l["id"]]) for li, l in enumerate(lessons) if l["id"] in spot]
    for li, lesson in jobs:
        if a.only and lesson["id"] != a.only:
            continue
        voice = VOICES[li % 2]
        outdir = os.path.join(ROOT, "video/public/audio", lesson["id"])
        os.makedirs(outdir, exist_ok=True)
        scenes = []
        for si, scene in enumerate(lesson["video"]["scenes"]):
            samples, sr = k.create(spoken(scene["narration"]), voice=voice, speed=0.95, lang="en-us")
            path = os.path.join(outdir, f"{si}.wav")
            sf.write(path, samples, sr)
            scenes.append({"file": f"audio/{lesson['id']}/{si}.wav", "seconds": round(len(samples) / sr, 3)})
            print(lesson["id"], si, scenes[-1]["seconds"])
        manifest[lesson["id"]] = {"voice": voice, "scenes": scenes}
    json.dump(manifest, open(mpath, "w"), indent=2)

if __name__ == "__main__":
    main()
