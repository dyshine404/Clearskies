"""Narrates every teaching card with Kokoro-82M (Apache-2.0, free and open source).

  pip install kokoro-onnx soundfile        (ffmpeg must be on the PATH)
  python scripts/gen_voice.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin [--only t1-heat] [--part 0/3]

Writes public/voice/<lesson>/<card>.mp3 ("why.mp3" for the lesson intro) and src/data/voice.json.
Existing clips are kept unless the card text changed, so it is safe to re-run after editing content.
"""
import argparse, glob, hashlib, json, os, re, subprocess, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
VOICES = ["am_michael", "af_heart"]  # two narrators alternate between lessons

# Spoken forms: the display text keeps its symbols, the narrator reads them the way a tech says them.
RULES = [
    (r"\*\*", ""), (r"\n+", " "),
    (r"\bR-(\d+)([A-Za-z]*)", lambda m: f"R {refnum(m.group(1))} {' '.join(m.group(2).upper())}".strip()),
    (r"\b(\d+)-(\d)/(\d)\b", lambda m: f"{m.group(1)} and {FRAC.get(m.group(2) + '/' + m.group(3), m.group(2) + ' over ' + m.group(3))}"),
    (r"\b(\d)/(\d)\b", lambda m: FRAC.get(m.group(0), m.group(1) + ' over ' + m.group(2))), (r"(\d)/(\d)", r"\1 \2"),
    (r"\b(half|quarters?|eighths?) in\.", r"\1 inch"),
    (r"\b(EEV|ECM|POE|VAV|EPR|ACR|ODP|MOCP|MCA|BAS|LED|EVI|IPR|ACCA|EER|OD|OL|EPA|TESP|TXV|RTU|VFD|HFC|HCFC|CFC|HFO)(s?)\b", lambda m: " ".join(m.group(1)) + ("'s" if m.group(2) else "")),
    (r"\b([Dd])esuperheat", r"\1ee-superheat"),
    (r"\bA2Ls?\b", "A two L"), (r"\bASHRAE\b", "ash ray"), (r"\bCOP\b", "C O P"), (r"\b(RAT|MAT|OAT)\b", lambda m: " ".join(m.group(1))),
    (r"\bNO\b", "N O"), (r"\bCO\b", "C O"), (r"\bLOTO\b", "lockout tagout"), (r"\bHERM\b", "herm"), (r"\bFAN\b", "fan"),
    (r"(\d)\s*°F\b", r"\1 degrees"), (r"°F", "degrees Fahrenheit"), (r"(\d)\s*°C\b", r"\1 degrees Celsius"), (r"°", " degrees"),
    (r"\bin\. ?w\.c\.", "inches of water column"), (r"\bin\. ?Hg\b", "inches of mercury"), (r"\bmm Hg\b", "millimeters of mercury"),
    (r"\bBTU/h\b", "B T U per hour"), (r"\bBTU/lb\b", "B T U per pound"), (r"\bBTUs?\b", "B T U"), (r"\blb/min\b", "pounds per minute"),
    (r"\bpsig\b", "P S I G"), (r"\bpsia\b", "P S I A"), (r"\bpsi\b", "P S I"), (r"\bCFM\b", "C F M"), (r"\bGPM\b", "gallons per minute"), (r"\bRPM\b", "R P M"),
    (r"µF", "microfarads"), (r"µA", "microamps"), (r"kΩ", "kilohms"), (r"MΩ", "megohms"), (r"Ω", "ohms"), (r"\bVA\b", "V A"), (r"\bkW\b", "kilowatts"),
    (r"(\d) ?V\b", r"\1 volts"), (r"(\d) ?A\b", r"\1 amps"), (r"(\d) ?W\b", r"\1 watts"), (r"(\d) ?HP\b", r"\1 horsepower"),
    (r"(\d) ?lb\b", r"\1 pounds"), (r"(\d) ?oz\b", r"\1 ounces"), (r"(\d) ?ft\b", r"\1 feet"), (r"(\d) ?in\.", r"\1 inch"), (r"\bsq ft\b", "square feet"),
    (r"ΔT", "delta T"), (r"Δh", "delta H"), (r"Δ", "delta "), 
    (r"\bO/B\b", "O B"), (r"\bSEER2\b", "seer two"), (r"\bHSPF2\b", "H S P F two"), (r"\bCO2\b", "C O two"), (r"\bO2\b", "O two"),
    (r"(\d)–(\d)", r"\1 to \2"), (r"−", "minus "), (r" - ", ", "), (r"×", " times "), (r"÷", " divided by "), (r"=", " equals "), (r"±", "plus or minus "),
    (r"≈", " about "), (r"∝", " is proportional to "), (r"²", " squared"), (r"³", " cubed"), (r"%", " percent"), (r"→", ", then "), (r"&", " and "), (r"\s+", " "),
]

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()
FRAC = {"1/2": "one half", "1/4": "one quarter", "3/4": "three quarters", "1/8": "one eighth", "3/8": "three eighths", "5/8": "five eighths", "7/8": "seven eighths"}

def two(n, oh=False):
    if n < 10: return ("oh " if oh else "") + ONES[n]
    if n < 20: return ONES[n]
    return TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")

def refnum(d):  # 410 -> four ten, 404 -> four oh four, 1234 -> twelve thirty-four
    if len(d) <= 2: return two(int(d))
    head, tail = d[:-2], int(d[-2:])
    return two(int(head)) + " " + ("hundred" if tail == 0 else two(tail, oh=True))

def spoken(text):
    for pat, rep in RULES:
        text = re.sub(pat, rep, text)
    return text.strip()

def clips(lesson):
    yield "why", f"{lesson['title']}. {lesson['why']}"
    for i, c in enumerate(lesson["cards"]):
        if c["type"] == "concept":
            yield str(i), f"{c['title']}. {c['body']}" + (f" Field tip. {c['tip']}" if c.get("tip") else "")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True); ap.add_argument("--voices", required=True)
    ap.add_argument("--only"); ap.add_argument("--part", default="0/1", help="i/n: do every n-th lesson starting at i, to run several copies at once")
    a = ap.parse_args()
    part, parts = map(int, a.part.split("/"))
    k = Kokoro(a.model, a.voices)
    lessons = [l for f in sorted(glob.glob(os.path.join(ROOT, "src/content/tier*.json")), key=lambda p: int(re.findall(r"\d+", os.path.basename(p))[0])) for l in json.load(open(f))]
    hpath = os.path.join(ROOT, "scripts/voice-hashes.json")
    hashes = json.load(open(hpath)) if os.path.exists(hpath) else {}
    for old in glob.glob(os.path.join(ROOT, "public/voice/*/*.sha")):  # from earlier versions of this script
        hashes[os.path.relpath(old, os.path.join(ROOT, "public/voice"))[:-4]] = open(old).read(); os.remove(old)
    for li, lesson in enumerate(lessons):
        if (a.only and lesson["id"] != a.only) or li % parts != part:
            continue
        out = os.path.join(ROOT, "public/voice", lesson["id"]); os.makedirs(out, exist_ok=True)
        for name, text in clips(lesson):
            say = spoken(text); digest = hashlib.sha1((VOICES[li % 2] + say).encode()).hexdigest()[:12]
            mp3, key = os.path.join(out, name + ".mp3"), f"{lesson['id']}/{name}"
            if os.path.exists(mp3) and hashes.get(key) == digest:
                continue
            samples, sr = k.create(say, voice=VOICES[li % 2], speed=1.0, lang="en-us")
            with tempfile.NamedTemporaryFile(suffix=".wav") as w:
                sf.write(w.name, samples, sr)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", w.name, "-ac", "1", "-ar", "24000", "-b:a", "24k", mp3], check=True)
            hashes[key] = digest
            json.dump(hashes, open(hpath, "w"), indent=0, sort_keys=True)
            print(lesson["id"], name, f"{len(samples) / sr:.1f}s", flush=True)
    # manifest of what exists, so the app only offers narration where there is a clip
    man = {}
    for l in lessons:
        got = sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(ROOT, "public/voice", l["id"], "*.mp3")))
        if got: man[l["id"]] = got
    json.dump(man, open(os.path.join(ROOT, "src/data/voice.json"), "w"), separators=(",", ":"))

if __name__ == "__main__":
    main()
