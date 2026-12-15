"""Build content/source-videos.json: one short 'source spotlight' video script per lesson,
made from the lesson's primary sources (content/sources.json).

Usage: python scripts/build_source_videos.py
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = {"newspaper": "newspaper", "document": "document", "photograph": "photograph", "map": "map", "print": "print", "manuscript": "manuscript"}

def main():
    lessons = json.load(open(os.path.join(ROOT, "content/lessons.json")))
    sources = json.load(open(os.path.join(ROOT, "content/sources.json")))
    out = {}
    for l in lessons:
        scenes = [{
            "kind": "title", "heading": "From the Archive",
            "narration": f"From the archive. {l['title']}. Here are three real pieces of history. Historians call them primary sources.",
        }]
        for s in sources[l["id"]]:
            scenes.append({"kind": "image", "heading": s["title"], "image": "src-" + s["id"], "narration": s["what"]})
        scenes.append({
            "kind": "fact", "heading": "Your turn", "fact": "Who made it? When? Why?",
            "narration": "Now it's your turn. Open each source, look closely, and ask: who made this, when, and why?",
        })
        out[l["id"]] = {"id": l["id"] + "-sources", "number": l["number"], "title": "From the Archive", "era": l["title"], "color": l["color"], "video": {"scenes": scenes}}
    json.dump(out, open(os.path.join(ROOT, "content/source-videos.json"), "w"), indent=2, ensure_ascii=False)
    print("wrote", len(out), "source video scripts")

if __name__ == "__main__":
    main()
