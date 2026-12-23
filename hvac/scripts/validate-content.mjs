// Checks every content file against the format in CONTENT.md.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');
const TAGS = ['safety', 'heat', 'pressure', 'cycle', 'tools', 'superheat-subcool', 'electrical', 'components', 'airflow', 'refrigerants', 'epa608', 'charging', 'evacuation', 'brazing', 'controls', 'heat-pumps', 'gas-heat', 'diagnostics', 'psychrometrics', 'motors', 'ducts', 'commercial-refrigeration', 'defrost', 'a2l', 'co2', 'vrf', 'commissioning', 'load-calc', 'chillers', 'compressors', 'rack', 'rtu', 'walk-ins'];
const VISUALS = ['cycle', 'heat-pump', 'heat-flow', 'saturation', 'ohms-law', 'thermostat', 'micron', 'recip', 'scroll', 'rack', 'rtu', 'txv'];
const errors = [];
const ids = new Set();
const str = (v) => typeof v === 'string' && v.trim().length > 0;

function checkQuestion(c, where) {
  const err = (m) => errors.push(`${where}: ${m}`);
  if (!str(c.explain)) err('missing explain');
  if (c.type !== 'order' && c.type !== 'match' && !str(c.prompt)) err('missing prompt');
  if (c.type === 'mcq') {
    if (!Array.isArray(c.choices) || c.choices.length < 3 || c.choices.length > 4 || !c.choices.every(str)) err('mcq needs 3–4 choices');
    else if (!Number.isInteger(c.answer) || c.answer < 0 || c.answer >= c.choices.length) err('mcq answer out of range');
    else if (new Set(c.choices).size !== c.choices.length) err('duplicate choices');
    if ((c.choices || []).some((x) => /all of the above|none of the above|both a/i.test(x))) err('position-dependent choice');
  } else if (c.type === 'tf') {
    if (typeof c.answer !== 'boolean') err('tf answer must be boolean');
  } else if (c.type === 'numeric') {
    if (typeof c.answer !== 'number' || typeof c.tolerance !== 'number' || c.tolerance < 0) err('numeric needs answer and tolerance');
    if (typeof c.unit !== 'string') err('numeric needs unit');
  } else if (c.type === 'order') {
    if (!str(c.prompt) || !Array.isArray(c.items) || c.items.length < 4 || c.items.length > 6 || !c.items.every(str)) err('order needs prompt and 4–6 items');
  } else if (c.type === 'match') {
    if (!str(c.prompt) || !Array.isArray(c.pairs) || c.pairs.length < 3 || c.pairs.length > 5 || !c.pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every(str))) err('match needs prompt and 3–5 pairs');
    else if (c.pairs.some((p) => p.some((s) => s.length > 45))) err('match side over 45 characters');
  } else err(`unknown card type ${c.type}`);
}

let lessons = 0, questions = 0, flash = 0;
for (let t = 1; t <= 10; t++) {
  const f = join(dir, `tier${t}.json`);
  if (!existsSync(f)) { errors.push(`tier${t}.json missing`); continue; }
  const list = JSON.parse(readFileSync(f, 'utf8'));
  for (const l of list) {
    const w = `tier${t}/${l.id}`;
    const err = (m) => errors.push(`${w}: ${m}`);
    lessons++;
    if (!str(l.id) || ids.has(l.id)) err('missing or duplicate id');
    ids.add(l.id);
    if (l.tier !== t) err('tier mismatch');
    for (const k of ['title', 'summary', 'why']) if (!str(l[k])) err(`missing ${k}`);
    if (!(l.minutes >= 3 && l.minutes <= 10)) err('minutes out of range');
    if (!Array.isArray(l.tags) || !l.tags.length || !l.tags.every((x) => TAGS.includes(x))) err(`bad tags ${JSON.stringify(l.tags)}`);
    if (!Array.isArray(l.objectives) || l.objectives.length < 2 || !l.objectives.every(str)) err('needs 2+ objectives');
    if (!Array.isArray(l.cards) || l.cards.length < 8) { err('needs 8+ cards'); continue; }
    let run = 0, q = 0; const types = new Set();
    l.cards.forEach((c, i) => {
      if (c.type === 'concept') {
        if (!str(c.title) || !str(c.body)) err(`card ${i}: concept needs title and body`);
        if (c.visual && !VISUALS.includes(c.visual)) err(`card ${i}: unknown visual ${c.visual}`);
        if (++run > 2) err(`card ${i}: more than two concept cards in a row`);
      } else { run = 0; q++; types.add(c.type); checkQuestion(c, `${w} card ${i}`); }
    });
    questions += q;
    if (q < 5) err(`only ${q} questions`);
    if (types.size < 2) err('needs two question types');
    if (!Array.isArray(l.flashcards) || l.flashcards.length < 3 || !l.flashcards.every((x) => str(x.q) && str(x.a))) err('needs 3+ flashcards');
    else flash += l.flashcards.length;
  }
}

const epaFile = join(dir, 'epa608.json');
let epa = 0;
if (existsSync(epaFile)) {
  const bank = JSON.parse(readFileSync(epaFile, 'utf8'));
  bank.forEach((q, i) => {
    epa++;
    if (!['core', 'type1', 'type2', 'type3'].includes(q.section)) errors.push(`epa608 ${i}: bad section`);
    checkQuestion({ ...q, type: 'mcq' }, `epa608 ${i}`);
  });
} else errors.push('epa608.json missing');

console.log(`${lessons} lessons, ${questions} lesson questions, ${flash} flashcards, ${epa} EPA 608 questions`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Content OK');
