// Checks public/phrases.js: every frame, with every subject and every verb option, must give a
// form in each accepted tense. Prints counts per step, and with --show N, N random sentences per
// step with their answers filled in (to read through).
//   node scripts/check_phrases.js [--show 5]
const path = require('path');
const pub = path.join(__dirname, '..', 'public');
const E = require(path.join(pub, 'engine.js'));
E.init(require(path.join(pub, 'verbs.json')));
const PH = require(path.join(pub, 'phrases.js'));

const show = +(process.argv[process.argv.indexOf('--show') + 1] || 0) * (process.argv.includes('--show') ? 1 : 0);
let errors = 0;
const err = (m) => { errors++; console.log('✗ ' + m); };
const ids = new Set();

for (const st of PH.STEPS) {
  let variants = 0;
  for (const f of st.frames) {
    if (ids.has(f.id)) err(`${f.id}: duplicate frame`);
    ids.add(f.id);
    const subs = PH.subjects(f.S);
    if (!subs.length) err(`${f.id}: no subjects (${f.S})`);
    for (const s of subs) if (!PH.SUBJ[s]) err(`${f.id}: unknown subject ${s}`);
    const blanks = f.parts.filter((p) => p.k === 'b');
    if (!blanks.length) err(`${f.id}: no blank`);
    for (const t of f.tuples) if (t.length !== blanks.length) err(`${f.id}: "or" has ${t.length} specs for ${blanks.length} blanks`);
    for (const b of blanks) {
      if (b.at && !PH.SUBJ[b.at]) err(`${f.id}: unknown @${b.at}`);
      for (const o of b.opts) if (!E.verb(o.v)) err(`${f.id}: unknown verb ${o.v}`);
      // the infinitive of a se-verb changes with the subject (me lever, te lever): not supported
      if (f.tuples.some((t) => t[blanks.indexOf(b)].includes('inf'))) for (const o of b.opts) if (E.verb(o.v)?.s) err(`${f.id}: inf blank with se-verb ${o.v}`);
    }
    // ne … pas around a compound tense would put pas after the participle (n’aurait vu pas)
    f.parts.forEach((p, k) => {
      if (p.k !== 'b' || !f.tuples.some((t) => t[blanks.indexOf(p)].some((x) => E.COMPOUND[x]))) return;
      const pv = f.parts[k - 1], nx = f.parts[k + 1];
      // short adverbs go between the auxiliary and the participle (j’ai déjà fini), not after
      if (nx && nx.k === 't' && /^\s*\*?(déjà|jamais|encore|souvent|bien|mieux|toujours|trop(?! tard)|vite|tout(?! de suite))\b/.test(nx.s)) err(`${f.id}: adverb after a compound blank: "${nx.s.trim().slice(0, 20)}"`);
      if (pv && pv.k === 't' && /\bn(e |’|')$/.test(pv.s) && nx && nx.k === 't' && /^\s*(pas|jamais|rien|plus|guère)\b/.test(nx.s)) err(`${f.id}: negation around a compound blank`);
    });
    if (errors) continue;
    // every subject × every combination of verb options
    const combos = blanks.reduce((acc, b) => acc.flatMap((c) => b.opts.map((_, i) => [...c, i])), [[]]);
    for (const subj of subs) for (const opts of combos) {
      const inst = PH.instantiate(f, Math.random, { subj, opts });
      variants++;
      inst.blanks.forEach((b, i) => b.tuples.forEach((tu, j) => {
        if (!tu.acc.length) err(`${f.id} [${subj}] blank ${i + 1} (${b.v}, ${tu.ts.join('+')}, tuple ${j}): no form`);
        for (const a of tu.acc) if (!a || /\s$|\s\s|^\s/.test(a)) err(`${f.id} [${subj}] ${b.v}: odd form "${a}"`);
      }));
      if (f.mc) inst.blanks.forEach((b, i) => {
        if (!b.choices || b.choices.length < 3) err(`${f.id} [${subj}] ${b.v}: only ${b.choices?.length || 0} choices`);
        if (!b.tuples.some((tu) => tu.acc.some((a) => b.choices.includes(a)))) err(`${f.id} [${subj}] ${b.v}: the answer is not among the choices`);
      });
    }
  }
  console.log(`${st.id.padEnd(12)} ${String(st.frames.length).padStart(3)} frames  ${String(variants).padStart(5)} sentences`);
  for (let k = 0; k < show; k++) {
    const f = st.frames[Math.floor(Math.random() * st.frames.length)];
    const inst = PH.instantiate(f);
    console.log('   ' + PH.plain(PH.segments(inst, inst.blanks.map((b) => b.tuples[0].acc[0]))));
  }
}
console.log(errors ? `\n${errors} problem(s)` : '\nAll frames OK.');
process.exit(errors ? 1 : 0);
