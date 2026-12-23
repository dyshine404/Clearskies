# Superheat content format

All course content is plain JSON in `src/content/`. Run `node scripts/validate-content.mjs` after editing.

## Lesson file (`tier1.json` … `tier10.json`)

Each file is a JSON array of lessons:

```jsonc
{
  "id": "t1-heat",              // unique, "t<tier>-<slug>"
  "tier": 1,                    // 1 Foundations, 2 Apprentice, 3 Technician, 4 Diagnostics, 5 Commercial refrigeration, 6 Expert;
                                // deep dives: 7 Compressors, 8 Racks and walk-ins, 9 Rooftop units, 10 Components up close
  "title": "Heat and temperature",
  "summary": "One sentence shown on the lesson list.",
  "minutes": 6,                 // honest estimate, 4–9
  "tags": ["heat"],             // 1–3 from the tag list below
  "why": "Why this matters on the job, in one or two sentences.",
  "objectives": ["After this lesson you can …", "…"],   // 2–4
  "cards": [ /* concept and question cards, interleaved */ ],
  "flashcards": [ { "q": "Short prompt", "a": "Short answer" } ]   // 4–6, each under ~120 characters per side
}
```

### Cards

A lesson has 10–14 cards. Never put more than two concept cards in a row; follow teaching with a question about it.
At least 5 cards are questions, with at least two different question types.

```jsonc
{ "type": "concept", "title": "…", "body": "Two to four short sentences. **Bold** key terms. Use \n\n between paragraphs.",
  "tip": "Optional field tip from the job.", "visual": "cycle" }          // visual optional
{ "type": "mcq", "prompt": "…", "choices": ["…","…","…","…"], "answer": 0, "explain": "Why the right answer is right." }
{ "type": "tf", "prompt": "A statement.", "answer": true, "explain": "…" }
{ "type": "numeric", "prompt": "…", "answer": 12, "tolerance": 0.5, "unit": "°F", "explain": "Show the working." }
{ "type": "order", "prompt": "Put these in order.", "items": ["first","second","third","fourth"], "explain": "…" }   // items in the CORRECT order, 4–6 items
{ "type": "match", "prompt": "Match each term.", "pairs": [["term","meaning"], …], "explain": "…" }                   // 3–5 pairs, each side under 45 characters
```

- `mcq`: 3 or 4 choices; the app shuffles them, so never write "all of the above" or "both A and B". Put the right answer at any index.
- `visual` is one of: `cycle`, `heat-pump`, `heat-flow`, `saturation`, `ohms-law`, `thermostat`, `micron`, `recip` (piston compressor), `scroll` (scroll compressor), `rack` (parallel rack), `rtu` (rooftop unit with economizer), `txv` (expansion valve forces).
- Text is plain text. Only `**bold**` and `\n\n` are understood.
- Units are US field units (°F, psig, CFM, BTU/h, in. w.c., microns).

### Tags

`safety`, `heat`, `pressure`, `cycle`, `tools`, `superheat-subcool`, `electrical`, `components`, `airflow`, `refrigerants`, `epa608`, `charging`, `evacuation`, `brazing`, `controls`, `heat-pumps`, `gas-heat`, `diagnostics`, `psychrometrics`, `motors`, `ducts`, `commercial-refrigeration`, `defrost`, `a2l`, `co2`, `vrf`, `commissioning`, `load-calc`, `chillers`, `compressors`, `rack`, `rtu`, `walk-ins`

## EPA 608 bank (`epa608.json`)

```jsonc
{ "section": "core",   // "core" | "type1" | "type2" | "type3"
  "prompt": "…", "choices": ["…","…","…","…"], "answer": 2, "explain": "…" }
```

## Writing rules

- Write everything in your own words. Do not copy text or questions from any site, book or exam.
- Be accurate. If a number depends on the manufacturer or conditions, say so ("about", "typically", "follow the data plate").
- Speak to a working adult: direct, practical, tied to a real job situation.
