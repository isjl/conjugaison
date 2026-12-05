(async () => {
  const E = Engine;
  const LS_P = 'conj.progress.v1', LS_S = 'conj.settings.v2';
  const MAX_BOX = 5;
  const KEY13 = ['avoir', 'être', 'faire', 'aller', 'pouvoir', 'vouloir', 'devoir', 'savoir', 'venir', 'prendre', 'dire', 'voir', 'mettre'];
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const key = (v, t, p) => `${v}|${t}|${p}`;
  const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

  // ---------- data ----------
  let data;
  try { data = E.init(await (await fetch('verbs.json')).json()); }
  catch { $('#loading').textContent = 'Could not load the verb list. Please reload the page.'; return; }
  $('#loading').remove();
  const VERBS = data.verbs;                       // sorted by frequency rank
  $('#verb-names').innerHTML = VERBS.map((v) => `<option value="${esc(v.i)}">`).join('');

  let P = load(LS_P, {}); P.items ||= {}; P.days ||= {};
  const S = Object.assign({
    mode: 'roadmap', step: Roadmap.STEPS[0].id, review: true, levels: [0], cats: Object.keys(E.CATS), pron: true,
    list: [...KEY13], tenses: E.TENSES.filter((t) => !t.lit).map((t) => t.id), strict: true,
    revealOnEmpty: true, autoAccept: true, accentPicker: true, accentButtons: false, showTip: true, showUse: true, showTable: true, nextDelay: 0,
    autoSpeak: true, voice: '', rate: 0.9, phStep: Phrases.STEPS[0].id, phLesson: true,
  }, load(LS_S, {}));
  const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const MOD = IS_MAC ? '⌥' : 'Alt+';
  document.querySelectorAll('kbd[data-k]').forEach((k) => { k.textContent = MOD + k.dataset.k; });
  document.querySelectorAll('.modkey').forEach((k) => { k.textContent = MOD; });
  // Custom mode keeps several named lists (older versions had a single S.list).
  if (!Array.isArray(S.lists) || !S.lists.length) S.lists = [{ name: 'My verbs', verbs: S.list || [...KEY13] }];
  delete S.list;
  for (const l of S.lists) l.verbs = l.verbs.filter((i) => E.verb(i));
  S.li = Math.min(Math.max(0, S.li | 0), S.lists.length - 1);
  const myList = () => S.lists[S.li];
  if ((S.rev || 0) < 3) { S.nextDelay = 0; S.rev = 3; }   // 2026-12: the default delay became 0 s
  if (S.rev < 4) {                                       // 2026-12: four more everyday tenses; add them if all the old ones were on
    if (['present', 'pc', 'imp', 'pqp', 'fp', 'fs', 'subj', 'imper'].every((t) => S.tenses.includes(t))) S.tenses = [...new Set([...S.tenses, 'fa', 'cond', 'condp', 'subjp'])];
    S.rev = 4;
    localStorage.setItem(LS_S, JSON.stringify(S));
  }
  const saveP = () => localStorage.setItem(LS_P, JSON.stringify(P));
  const saveS = () => localStorage.setItem(LS_S, JSON.stringify(S));

  // ---------- grading ----------
  const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  function norm(s) {
    s = s.toLowerCase().replace(/[’`´]/g, "'").replace(/-/g, ' ').replace(/\s*'\s*/g, "'").replace(/[!.]/g, '').replace(/\s+/g, ' ').trim();
    return s.replace(/^(que |qu')/, '').replace(/^j'/, '');
  }
  // Strip a leading subject pronoun only when the expected answer does not itself start with it.
  function grade(input, acc) {
    const subj = /^(ils\/elles|il\/elle|je|tu|il|elle|on|nous|vous|ils|elles) /;
    const forms = acc.map(norm);
    let n = norm(input);
    if (!n) return 'empty';
    const cands = [n];
    if (subj.test(n)) cands.push(n.replace(subj, ''));
    // The app's own agreement shorthand, arrivé(e)s, counts when every spelling it stands for is right.
    const all = (c, fs) => expand(c).every((x) => fs.includes(x));
    if (cands.some((c) => all(c, forms))) return 'ok';
    const sf = forms.map(strip);
    if (cands.some((c) => all(strip(c), sf))) return 'accent';
    return 'no';
  }
  function expand(s) {
    const m = s.match(/\(([^()]*)\)/);
    if (!m) return [s];
    return [...expand(s.replace(m[0], '')), ...expand(s.replace(m[0], m[1]))];
  }

  // ---------- progress ----------
  function record(k, ok) {
    const prev = P.items[k] ? { ...P.items[k] } : null;
    const it = prev ? { ...prev } : { b: 0, c: 0, w: 0, t: 0 };
    if (ok) { it.c++; it.b = Math.min(MAX_BOX, it.b + 1); } else { it.w++; it.b = 0; }
    it.t = Date.now();
    P.items[k] = it;
    const d = dayStr();
    P.days[d] ||= { n: 0, c: 0 };
    P.days[d].n++; if (ok) P.days[d].c++;
    P.days[d].m = countMastered();
    saveP();
    return { k, prev, d, ok };
  }
  // Take back what record() did (for Undo).
  function unrecord(r) {
    if (r.prev) P.items[r.k] = r.prev; else delete P.items[r.k];
    const dd = P.days[r.d];
    if (dd) { dd.n--; if (r.ok) dd.c--; if (dd.n <= 0) delete P.days[r.d]; else dd.m = countMastered(); }
  }
  const countMastered = () => { let m = 0; for (const k in P.items) if (P.items[k].b >= MAX_BOX) m++; return m; };
  function cellMastery(vi, t) {
    const v = E.verb(vi), ps = E.persons(v, t);
    if (!ps.length) return null;
    let seen = false, sum = 0;
    for (const p of ps) { const it = P.items[key(vi, t, p)]; if (it) { seen = true; sum += it.b; } }
    return seen ? sum / (ps.length * MAX_BOX) : null;
  }
  function weightedPick(arr, w) {
    const total = w.reduce((a, b) => a + b, 0);
    if (!total) return arr[Math.floor(Math.random() * arr.length)];
    let r = Math.random() * total;
    for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; }
    return arr[arr.length - 1];
  }
  const rand = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------- roadmap ----------
  const RM = Roadmap.STEPS, SOLID = Roadmap.SOLID;
  const stepOf = (id) => RM.find((s) => s.id === id) || RM[0];
  const stepIdx = (s) => RM.indexOf(s);
  const stepPersons = (s, v) => E.persons(v, s.t).filter((p) => !s.persons || s.persons.includes(p));
  const stepKeys = (s) => s.verbs.flatMap((vi) => stepPersons(s, E.verb(vi)).map((p) => key(vi, s.t, p)));
  // Persons to drill: all of them, except in a roadmap step limited to some (literary tenses: il, ils).
  function drillPersons(v, t) {
    if (S.mode !== 'roadmap') return E.persons(v, t);
    const s = stepOf(S.step);
    return s.t === t ? stepPersons(s, v) : E.persons(v, t);
  }
  function stepProgress(s) {
    const ks = stepKeys(s); let pts = 0, solid = 0;
    for (const k of ks) { const b = P.items[k]?.b || 0; pts += Math.min(b, SOLID); if (b >= SOLID) solid++; }
    return { frac: pts / (ks.length * SOLID), solid, n: ks.length, done: solid === ks.length };
  }
  // First unfinished step, looking from index `from` onwards (wrapping round).
  function openStep(from = 0) {
    for (let i = 0; i < RM.length; i++) { const s = RM[(from + i) % RM.length]; if (!stepProgress(s).done) return s; }
    return null;
  }
  // Other verbs with the same conjugation pattern as the step's verbs ("learn one, get these free").
  function sameAs(s) {
    const inStep = new Set(s.verbs), out = [];
    for (const vi of s.verbs) {
      const v = E.verb(vi);
      out.push(...VERBS.filter((w) => w.t === v.t && !w.s && !inStep.has(w.i) && !out.includes(w.i)).slice(0, 2).map((w) => w.i));
    }
    return out.slice(0, 8);
  }
  const announced = new Set();   // steps already celebrated (or done when picked)
  function selectStep(id) { S.step = id; if (stepProgress(stepOf(id)).done) announced.add(id); }
  // A form from an earlier step that is not mastered yet, weakest first (spaced review).
  function reviewItem() {
    const cur = stepIdx(stepOf(S.step)), items = [], w = [];
    for (const s of RM.slice(0, cur)) for (const k of stepKeys(s)) {
      const it = P.items[k];
      if (!it || it.b >= MAX_BOX || recent.includes(k)) continue;
      const [vi, t, p] = k.split('|'); items.push({ v: E.verb(vi), t, p: +p, k }); w.push((MAX_BOX + 1 - it.b) ** 2);
    }
    return items.length ? weightedPick(items, w) : null;
  }
  function checkStep() {
    if (S.mode !== 'roadmap') return;
    const s = stepOf(S.step);
    if (announced.has(s.id) || !stepProgress(s).done) { renderBanner(); return; }
    announced.add(s.id);
    const next = openStep(stepIdx(s) + 1);
    if (next) selectStep(next.id);
    saveS(); renderSettings();
    toast(next ? `🎉 Step ${stepIdx(s) + 1} done: ${s.title}. Next: ${E.TENSE[next.t].name} · ${next.title}.`
      : '🎉 You finished the whole roadmap! Keep forms fresh with “By level”, or pick any step to review it.');
  }
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
  }
  const stepLvl = (s) => `<span class="lvl-badge l${E.LEVELS.indexOf(s.lvl)}" title="Roughly CEFR ${s.lvl}">${s.lvl}</span>`;
  function renderBanner() {
    const b = $('#road-banner');
    b.hidden = S.mode !== 'roadmap' || !(current === 'drill' || current === 'table');
    if (b.hidden) return;
    const s = stepOf(S.step), pr = stepProgress(s), like = sameAs(s);
    b.innerHTML = `<div class="rb-top"><span class="muted small">Step ${stepIdx(s) + 1} of ${RM.length}</span>
        <span class="badge t-${s.t}">${E.TENSE[s.t].name}</span> <b>${esc(s.title)}</b> ${stepLvl(s)}
        <span class="pbar" title="${pr.solid} of ${pr.n} forms solid"><i style="width:${Math.round(100 * pr.frac)}%"></i></span>
        <span class="small muted">${pr.solid}/${pr.n} solid${pr.done ? ' ✓' : ''}</span>
        <button type="button" class="tip-toggle" id="tip-toggle" aria-expanded="${!!S.showTip}">${S.showTip ? 'Hide tip' : 'Show tip'}</button></div>
      ${S.showTip ? `<div class="small rb-tip">${esc(s.tip)}${like.length ? ` <span class="muted">Same pattern: ${like.map(esc).join(', ')}…</span>` : ''}</div>` : ''}`;
  }

  // ---------- selection ----------
  function poolVerbs() {
    if (S.mode === 'roadmap') return stepOf(S.step).verbs.map(E.verb);
    if (S.mode === 'list') return myList().verbs.map(E.verb).filter(Boolean).sort((a, b) => a.r - b.r);
    const lv = new Set(S.levels), cats = new Set(S.cats);
    return VERBS.filter((v) => lv.has(v.l) && cats.has(v.c) && (S.pron || !v.s));
  }
  const tenseList = () => S.mode === 'roadmap' ? [stepOf(S.step).t] : E.TENSES.map((t) => t.id).filter((t) => S.tenses.includes(t));

  // ---------- settings UI ----------
  function renderSettings() {
    document.querySelectorAll('#mode button').forEach((b) => b.classList.toggle('on', b.dataset.mode === S.mode));
    $('#by-level').hidden = S.mode !== 'level';
    $('#by-roadmap').hidden = S.mode !== 'roadmap';
    $('#tense-row').hidden = S.mode === 'roadmap';
    $('#road-review').checked = !!S.review;
    $('#road-list').innerHTML = RM.map((st, i) => {
      const pr = stepProgress(st), on = st.id === S.step;
      return `<li class="${on ? 'cur' : ''} ${pr.done ? 'done' : ''}"><button type="button" data-step="${st.id}">
        <span class="n">${pr.done ? '✓' : i + 1}</span><span class="badge t-${st.t}">${E.TENSE[st.t].short}</span>
        <span class="tt"><b>${esc(st.title)}</b> ${stepLvl(st)} <span class="muted small">${st.verbs.map(esc).join(', ')}</span></span>
        <span class="pbar"><i style="width:${Math.round(100 * pr.frac)}%"></i></span></button></li>`;
    }).join('');
    $('#by-list').hidden = S.mode !== 'list';
    $('#list-select').innerHTML = S.lists.map((l, i) => `<option value="${i}" ${i === S.li ? 'selected' : ''}>${esc(l.name)} (${l.verbs.length})</option>`).join('');
    $('#list-name').value = myList().name;
    $('#list-delete').disabled = S.lists.length < 2;
    $('#list-n').textContent = `${myList().verbs.length} verb${myList().verbs.length === 1 ? '' : 's'}`;
    const cats = new Set(S.cats);
    const count = (l) => VERBS.filter((v) => v.l === l && cats.has(v.c) && (S.pron || !v.s)).length;
    $('#level-chips').innerHTML = E.LEVELS.map((L, l) =>
      `<button class="chip ${S.levels.includes(l) ? 'on' : ''}" data-level="${l}">${L} <small>${count(l)}</small></button>`).join('');
    $('#cat-chips').innerHTML = Object.entries(E.CATS).map(([c, name]) =>
      `<button class="chip ${S.cats.includes(c) ? 'on' : ''}" data-cat="${c}">${name}</button>`).join('')
      + `<button class="chip ${S.pron ? 'on' : ''}" data-pron="1">se + verb (pronominal)</button>`;
    $('#list-chips').innerHTML = myList().verbs.length
      ? myList().verbs.map((i) => `<span class="chip on removable">${esc(i)}<button data-remove="${esc(i)}" aria-label="Remove ${esc(i)}">×</button></span>`).join('')
      : '<span class="muted small">Empty. Add verbs below.</span>';
    $('#tense-chips').innerHTML = E.TENSES.map((t, i) => (t.lit && !E.TENSES[i - 1].lit ? '<span class="chip-sep">Literary, for reading:</span>' : '')
      + `<button class="chip ${S.tenses.includes(t.id) ? 'on' : ''}" data-tense="${t.id}">${t.name}</button>`).join('');
    const n = poolVerbs().length;
    renderBanner();
    if (S.mode === 'roadmap') { const st = stepOf(S.step); $('#settings-summary').textContent = `· Roadmap step ${stepIdx(st) + 1} of ${RM.length}: ${st.title}`; return; }
    if (S.mode === 'list') { $('#settings-summary').textContent = `· ${myList().name}: ${n} verb${n === 1 ? '' : 's'} × ${S.tenses.length} tense${S.tenses.length === 1 ? '' : 's'}`; return; }
    $('#settings-summary').textContent = `· ${n.toLocaleString()} verb${n === 1 ? '' : 's'} × ${S.tenses.length} tense${S.tenses.length === 1 ? '' : 's'}`;
  }
  function settingsChanged() {
    saveS(); renderSettings();
    if (current === 'drill') nextQ();
    if (current === 'table') newTableau();
  }
  const toggle = (arr, x) => arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x];
  $('#settings').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.mode) S.mode = d.mode;
    else if (d.step) selectStep(d.step);
    else if (d.level) { const n = toggle(S.levels, +d.level); if (n.length) S.levels = n; }
    else if (d.cat) { const n = toggle(S.cats, d.cat); if (n.length) S.cats = n; }
    else if (d.pron) S.pron = !S.pron;
    else if (d.tense) { const n = toggle(S.tenses, d.tense); if (n.length) S.tenses = n; }
    else if (d.remove) myList().verbs = myList().verbs.filter((i) => i !== d.remove);
    else if (d.addSuggest) { addVerbs(d.addSuggest); return; }
    else if (b.id === 'preset-13') { addVerbs(KEY13.join(',')); return; }
    else if (b.id === 'list-clear') { if (myList().verbs.length && !confirm(`Remove all ${myList().verbs.length} verbs from “${myList().name}”?`)) return; myList().verbs = []; }
    else if (b.id === 'list-new') { S.lists.push({ name: `List ${S.lists.length + 1}`, verbs: [] }); S.li = S.lists.length - 1; S.mode = 'list'; $('#list-msg').innerHTML = ''; settingsChanged(); $('#list-name').select(); return; }
    else if (b.id === 'list-delete') {
      if (S.lists.length < 2 || !confirm(`Delete the list “${myList().name}” (${myList().verbs.length} verbs)? Your progress on these verbs is kept.`)) return;
      S.lists.splice(S.li, 1); S.li = Math.max(0, S.li - 1); $('#list-msg').innerHTML = '';
    }
    else if (b.id === 'list-add-btn') { addVerbs($('#list-add').value); return; }
    else return;
    e.preventDefault();
    settingsChanged();
  });
  // ----- adding verbs to a custom list: one or many, separated by commas, semicolons or new lines -----
  const fold = (x) => strip(x.toLowerCase()).replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
  const FOLDED = new Map(); for (const v of VERBS) if (!FOLDED.has(fold(v.i))) FOLDED.set(fold(v.i), v.i);
  function findVerb(w) {
    const t = w.toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/^s' +/, "s'").trim();
    const alts = [t, t.replace(/^se ([aeiouyéèêâîôh])/, "s'$1"), t.replace(/^s'(?=[^aeiouyéèêâîôh])/, 'se ')];
    for (const a of alts) if (E.verb(a)) return a;
    for (const a of alts) if (FOLDED.has(fold(a))) return FOLDED.get(fold(a));   // missing accents: preferer → préférer
    return null;
  }
  function editDist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) { row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, row[j]); }
      if (best > max) return max + 1;
      prev = row;
    }
    return prev[b.length];
  }
  function suggest(w) {
    const f = fold(w); let best = null, bd = 3;
    for (const v of VERBS) { const d = editDist(f, fold(v.i), 2); if (d < bd) { bd = d; best = v.i; } }
    return best;
  }
  function addVerbs(text) {
    const words = text.split(/[,;\n]+/).map((w) => w.trim()).filter(Boolean);
    if (!words.length) return;
    const added = [], had = [], missing = [], fixed = [];
    const list = myList();
    for (const w of words) {
      const id = findVerb(w);
      if (!id) { missing.push(w); continue; }
      if (id !== w.toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ')) fixed.push(`${w} → ${id}`);   // e.g. preferer → préférer
      if (list.verbs.includes(id) || added.includes(id)) had.push(id); else added.push(id);
    }
    list.verbs.push(...added);
    S.mode = 'list';
    $('#list-add').value = missing.join(', ');
    const parts = [];
    if (added.length) parts.push(`<span class="ok">Added ${added.length} verb${added.length === 1 ? '' : 's'}${added.length <= 6 ? ': ' + added.map(esc).join(', ') : ''}.</span>`);
    if (fixed.length) parts.push(`<span class="muted">Read as ${fixed.map(esc).join(', ')}.</span>`);
    if (had.length) parts.push(`<span class="muted">Already in the list: ${[...new Set(had)].map(esc).join(', ')}.</span>`);
    if (missing.length) parts.push(`<span class="bad">Not found: ${missing.map((w) => { const sg = suggest(w);
      return esc(w) + (sg ? ` (did you mean <button type="button" class="linkish" data-add-suggest="${esc(sg)}">${esc(sg)}</button>?)` : ''); }).join(', ')}.</span>
      <span class="muted">Only the ${VERBS.length.toLocaleString()} most frequent verbs are included; type them as infinitives.</span>`);
    $('#list-msg').innerHTML = parts.join(' ');
    settingsChanged();
  }
  $('#list-add').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addVerbs(e.target.value); } });
  // picking a single verb from the autocomplete adds it straight away
  $('#list-add').addEventListener('input', (e) => { if (!e.inputType || e.inputType === 'insertReplacementText') { const v = e.target.value.trim(); if (E.verb(v)) addVerbs(v); } });
  $('#list-select').addEventListener('change', (e) => { S.li = +e.target.value; $('#list-msg').innerHTML = ''; settingsChanged(); });
  $('#list-name').addEventListener('change', (e) => { myList().name = e.target.value.trim() || `List ${S.li + 1}`; saveS(); renderSettings(); });
  $('#list-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  $('#road-banner').addEventListener('click', (e) => {
    if (!e.target.closest('#tip-toggle')) return;
    S.showTip = !S.showTip; saveS(); renderBanner();
    (current === 'drill' ? $('#d-input') : $('#t-form input'))?.focus();
  });
  $('#road-review').addEventListener('change', (e) => { S.review = e.target.checked; saveS(); });

  // ---------- accent keys (buttons + Alt/⌥ + 1…0) ----------
  const ACC = ['é', 'è', 'ê', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û'];
  const DIGIT = (i) => String((i + 1) % 10);
  let lastInput = null;
  function insertAccent(ch, inp = lastInput) {
    if (!inp || inp.readOnly || !document.body.contains(inp)) return;
    const s0 = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? s0;
    inp.value = inp.value.slice(0, s0) + ch + inp.value.slice(en);
    inp.setSelectionRange(s0 + 1, s0 + 1); inp.focus();
    inp.dispatchEvent(new Event('input', { bubbles: true }));   // lets auto-accept see it
  }
  document.querySelectorAll('.accents').forEach((el) => {
    el.innerHTML = ACC.map((c, i) => `<button type="button" data-ch="${c}" tabindex="-1" title="${MOD}${DIGIT(i)}">${c}<kbd>${MOD}${DIGIT(i)}</kbd></button>`).join('');
    el.addEventListener('mousedown', (e) => e.preventDefault());
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-ch]'); if (b) insertAccent(b.dataset.ch); });
  });
  document.addEventListener('focusin', (e) => { if (e.target.classList?.contains('answer')) lastInput = e.target; });
  const applyAccentButtons = () => document.querySelectorAll('.accents').forEach((el) => { el.hidden = !S.accentButtons; });
  applyAccentButtons();

  // ---------- accent picker: type a base letter, then ↓/↑ (or a digit) turns it into an accented one ----------
  // Digits never occur in answers, so 1…4 right after a vowel can safely pick an accent.
  const VARIANTS = { a: ['à', 'â'], c: ['ç'], e: ['é', 'è', 'ê', 'ë'], i: ['î', 'ï'], o: ['ô'], u: ['ù', 'û', 'ü'] };
  const BASE = {}; for (const [b, vs] of Object.entries(VARIANTS)) for (const v of vs) BASE[v] = b;
  const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const pk = { inp: null, base: '', sel: -1 };          // sel -1 = plain letter
  const pickEl = document.createElement('div'); pickEl.className = 'picker'; pickEl.hidden = true; document.body.append(pickEl);
  const measure = document.createElement('canvas').getContext('2d');
  function pickerClose() { pk.inp = null; pickEl.hidden = true; pickEl.classList.remove('shown'); }
  function pickerOpen(inp, base, sel) {
    pk.inp = inp; pk.base = base; pk.sel = sel;
    const opts = [base, ...VARIANTS[base]];
    pickEl.innerHTML = opts.map((c, i) => `<button type="button" tabindex="-1" data-pi="${i - 1}" class="${i - 1 === sel ? 'on' : ''}">${c}<small>${i ? i : ''}</small></button>`).join('')
      + `<span class="pk-hint">↓↑ or 1–${opts.length - 1}</span>`;
    // place it under the caret
    const cs = getComputedStyle(inp), r = inp.getBoundingClientRect();
    measure.font = `${cs.fontSize} ${cs.fontFamily}`;
    const x = r.left + parseFloat(cs.paddingLeft) + measure.measureText(inp.value.slice(0, inp.selectionStart)).width - inp.scrollLeft;
    pickEl.style.left = Math.max(4, Math.min(window.innerWidth - 220, x - 18)) + window.scrollX + 'px';
    pickEl.style.top = r.bottom + window.scrollY + 6 + 'px';
    if (pickEl.hidden) { pickEl.hidden = false; requestAnimationFrame(() => pickEl.classList.add('shown')); }
  }
  // Replace the letter before the caret by variant `sel` (-1 = the plain letter).
  function pickerSet(sel) {
    const inp = pk.inp, at = inp.selectionStart;
    const ch = sel < 0 ? pk.base : VARIANTS[pk.base][sel];
    inp.value = inp.value.slice(0, at - 1) + ch + inp.value.slice(at);
    inp.setSelectionRange(at, at);
    pk.sel = sel;
    inp.dispatchEvent(new Event('input', { bubbles: true }));   // lets auto-accept see it
  }
  document.addEventListener('input', (e) => {
    const inp = e.target;
    if (!inp.classList?.contains('answer')) return;
    if (pk.inp === inp && !e.inputType) { if (!inp.readOnly && document.activeElement === inp) pickerOpen(inp, pk.base, pk.sel); else pickerClose(); return; }
    const ch = (e.data || '').toLowerCase();
    if (S.accentPicker && !TOUCH && e.inputType === 'insertText' && ch.length === 1 && VARIANTS[ch] && inp.selectionStart === inp.selectionEnd) pickerOpen(inp, ch, -1);
    else pickerClose();
  });
  document.addEventListener('keydown', (e) => {
    if (!pk.inp || e.target !== pk.inp) return;
    if (pk.inp.readOnly) { pickerClose(); return; }
    const n = VARIANTS[pk.base].length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (pk.sel + 2) % (n + 1) - 1 : (pk.sel + n + 1) % (n + 1) - 1;
      pickerSet(next);
    } else if (/^[1-9]$/.test(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey && +e.key <= n) {
      e.preventDefault(); pickerSet(+e.key - 1); pickerClose();
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation(); pickerClose();      // don't also skip the question
    } else if (!['Shift', 'Alt', 'Meta', 'Control'].includes(e.key)) pickerClose();
  }, true);
  pickEl.addEventListener('mousedown', (e) => e.preventDefault());
  pickEl.addEventListener('click', (e) => { const b = e.target.closest('[data-pi]'); if (b && pk.inp) { pickerSet(+b.dataset.pi); pickerClose(); } });
  document.addEventListener('focusout', (e) => { if (e.target === pk.inp) pickerClose(); });
  window.addEventListener('scroll', pickerClose, { passive: true });

  // ---------- keyboard ----------
  const VIEW_KEYS = { KeyP: 'drill', KeyT: 'table', KeyH: 'phrases', KeyV: 'ref', KeyR: 'progress', KeyS: 'settings' };
  document.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const m = /^Digit(\d)$/.exec(e.code);
      if (m) {
        e.preventDefault();
        const i = (+m[1] + 9) % 10;   // 1→0 … 0→9
        const inp = document.activeElement?.classList?.contains('answer') ? document.activeElement : null;
        if (inp) insertAccent(e.shiftKey ? ACC[i].toUpperCase() : ACC[i], inp);
        return;
      }
      if (VIEW_KEYS[e.code]) { e.preventDefault(); show(VIEW_KEYS[e.code]); return; }
      if (e.code === 'KeyL') { e.preventDefault(); listen(); return; }
      if (e.code === 'KeyZ') { e.preventDefault(); if (current === 'drill') undoDrill(); else if (current === 'table') undoTableau(); else if (current === 'phrases') undoP(); return; }
    }
    if (e.key === 'Escape') {
      if (current === 'drill') { e.preventDefault(); if (answered) { if (autoTimer) cancelAuto(); else nextQ(); } else skipQ(); }
      else if (current === 'table') { e.preventDefault(); newTableau(); }
      else if (current === 'phrases') { e.preventDefault(); if (pAnswered) { if (pTimer) cancelPAuto(); else nextP(); } else skipP(); }
      return;
    }
    if (e.key === 'Enter' && current === 'drill' && answered && !document.activeElement?.closest?.('button')) { e.preventDefault(); nextQ(); }
    if (e.key === 'Enter' && current === 'phrases' && pAnswered && !document.activeElement?.closest?.('button, form')) { e.preventDefault(); nextP(); }
  });
  function keyHints() {
    const k = (x) => `<kbd>${x}</kbd>`;
    $('#giveup-key').hidden = !S.revealOnEmpty;
    const rows = [
      ['↵ Enter', 'Check the answer · next question · next field (Tableau) or next blank (Phrases)'],
      ['↵ on an empty answer', 'Reveal the answer, like “Je ne sais pas” (can be turned off above)'],
      ['Esc', 'Pratique and Phrases: skip the question (no penalty), or stop the countdown to the next question · Tableau: new table'],
      ['↓ / ↑ right after a, c, e, i, o, u', 'Turn the letter you just typed into an accented one: e → é → è → ê → ë (1, 2, 3, 4 pick one directly). Just keep typing to keep the plain letter.'],
      [`${MOD}1 … ${MOD}0`, ACC.map((c, i) => `${DIGIT(i)} ${c}`).join(' · ') + ' (add Shift for capitals)'],
      [`${MOD}Z`, 'Undo the last answer (or skip): the question comes back with what you typed, and its score is taken back'],
      [`${MOD}L`, 'Listen to the answer again'],
      [`${MOD}P · ${MOD}T · ${MOD}H · ${MOD}V · ${MOD}R · ${MOD}S`, 'Pratique · Tableau · Phrases · Verbes · Progrès · Réglages'],
    ];
    $('#shortcut-table').innerHTML = rows.map(([a, b]) => `<tr><td><kbd>${esc(a)}</kbd></td><td>${esc(b)}</td></tr>`).join('');
  }

  // ---------- audio (browser speech synthesis) ----------
  const canSpeak = 'speechSynthesis' in window;
  let frVoices = [];
  function loadVoices() {
    if (!canSpeak) return;
    frVoices = speechSynthesis.getVoices().filter((v) => /^fr\b/i.test(v.lang.replace('_', '-')));
    // Google français (Chrome on every OS) first, then other natural-sounding voices;
    // Apple's novelty voices (Eddy, Grandma, Rocko…) last.
    const score = (v) => (/^google/i.test(v.name) ? 10 : 0) + (/thomas|amélie|amelie|audrey|aurélie|google|denise|henri|eloise|vivienne|remy|rémy|julie|paul|hortense|natural|premium|enhanced/i.test(v.name) ? 4 : 0)
      - (/eddy|flo|grandma|grandpa|jacques|reed|rocko|sandy|shelley/i.test(v.name) ? 4 : 0) + (v.lang === 'fr-FR' ? 1 : 0);
    frVoices.sort((a, b) => score(b) - score(a));
    const sel = $('#voice');
    sel.innerHTML = frVoices.length
      ? `<option value="">Automatic</option>` + frVoices.map((v) => `<option value="${esc(v.name)}" ${v.name === S.voice ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')
      : `<option value="">No French voice found on this device</option>`;
  }
  if (canSpeak) { loadVoices(); speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }
  const sayable = (s) => s.replace(/ils\/elles/g, 'ils').replace(/il\/elle/g, 'il').replace(/[()]/g, '');
  function speak(texts) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const voice = frVoices.find((v) => v.name === S.voice) || frVoices[0];
    for (const t of [].concat(texts)) {
      const u = new SpeechSynthesisUtterance(sayable(t));
      u.lang = voice?.lang || 'fr-FR'; if (voice) u.voice = voice; u.rate = S.rate;
      speechSynthesis.speak(u);
    }
  }
  const spoken = (v, t, p) => { const c = E.conj(v, t, p); return c ? E.full(v, t, p, c.acc[0]) : ''; };
  function listen() {
    if (current === 'drill' && cur && answered) speak(spoken(cur.v, cur.t, cur.p));
    else if (current === 'table' && tab && tabChecked) speak(drillPersons(tab.v, tab.t).map((p) => spoken(tab.v, tab.t, p)));
    else if (current === 'phrases') listenP();
  }

  // ---------- shared bits: tables, dictionary links ----------
  function conjTable(v, t, hl) {
    return `<table class="conj">${E.persons(v, t).map((p) => {
      const c = E.conj(v, t, p); const f = E.full(v, t, p, c.disp); const pr = E.pronoun(v, t, p);
      const [a, b] = t === 'imper' ? [pr, f] : f.startsWith(pr + ' ') ? [pr, f.slice(pr.length + 1)] : [pr.replace(/je$/, "j'"), f.slice(pr.replace(/je$/, "j'").length)];
      const it = P.items[key(v.i, t, p)];
      const dot = it ? `<span class="lvl" title="level ${it.b}/5" style="background:${heat(it.b / MAX_BOX)}"></span>` : '';
      return `<tr class="${p === hl ? 'hl' : ''}"><td>${esc(a)}</td><td>${esc(b)}${dot}</td>
        <td><button type="button" class="say" data-say="${esc(v.i)}|${t}|${p}" title="Listen" aria-label="Listen">🔊</button></td></tr>`;
    }).join('')}</table>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]'); if (!b) return;
    const [vi, t, p] = b.dataset.say.split('|'); speak(spoken(E.verb(vi), t, +p));
  });
  function dictLinks(v) {
    const w = encodeURIComponent(E.baseInf(v));
    const a = (href, label) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
    return `<div class="dicts"><span>FR→FR</span> ${a('https://dictionnaire.lerobert.com/definition/' + w, 'Le Robert')}
      ${a('https://www.larousse.fr/dictionnaires/francais/' + w, 'Larousse')}
      ${a('https://www.cnrtl.fr/definition/' + w, 'TLFi (CNRTL)')}
      ${a('https://fr.wiktionary.org/wiki/' + w, 'Wiktionnaire')}
      <span>FR→EN</span> ${a('https://www.wordreference.com/fren/' + w, 'WordReference')}
      ${a('https://www.larousse.fr/dictionnaires/francais-anglais/' + w, 'Larousse')}
      ${a('https://context.reverso.net/traduction/francais-anglais/' + w, 'Reverso Context')}</div>`;
  }

  const levelBadge = (v) => `<span class="lvl-badge l${v.l}">${E.LEVELS[v.l]}</span>`;
  function explain(v, t) {
    const model = E.modelOf(v);
    const like = model !== E.baseInf(v) && v.c !== 'er' ? ` Conjugates like <b>${esc(model)}</b>.` : '';
    return `<div class="rule"><b>${E.TENSE[t].name}:</b> ${esc(E.TENSE[t].rule)}<br>
      <b>${esc(v.i)}</b> (${esc(E.CATS[v.c])}${v.s ? ', pronominal: être in compound tenses' : v.a === 'e' ? ', takes être' : v.a === 'b' ? ', être without object / avoir with object' : ''}).${like}
      ${v.note ? ' ' + esc(v.note) : ''}</div>`;
  }
  function setMeta(prefix, v, t) {
    $(`#${prefix}-tense`).textContent = E.TENSE[t].name; $(`#${prefix}-tense`).className = 'badge t-' + t;
    $(`#${prefix}-verb`).textContent = v.i; $(`#${prefix}-en`).textContent = v.g ? `(${v.g})` : '';
    $(`#${prefix}-level`).textContent = E.LEVELS[v.l]; $(`#${prefix}-level`).className = 'lvl-badge l' + v.l;
  }

  // ---------- drill ----------
  let cur = null, answered = false;
  const recent = [];
  const sess = { n: 0, c: 0, streak: 0 };

  function newItem(verbs, tenses) {
    const cands = [];
    for (const v of verbs) {
      const opts = [];
      for (const t of tenses) for (const p of drillPersons(v, t)) {
        const k = key(v.i, t, p);
        if (!P.items[k] && !recent.includes(k)) opts.push({ v, t, p, k });
      }
      if (opts.length) cands.push(opts);
      if (cands.length >= 4) break;
    }
    return cands.length ? rand(rand(cands)) : null;
  }
  function pickItem() {
    const verbs = poolVerbs(), tenses = tenseList();
    if (!verbs.length) return null;
    if (S.mode === 'roadmap' && S.review && Math.random() < 0.15) {
      const r = reviewItem();
      if (r) { recent.push(r.k); if (recent.length > 8) recent.shift(); return r; }
    }
    const inPool = new Set(verbs.map((v) => v.i)), tset = new Set(tenses);
    const seen = [], w = [];
    let weak = 0;
    for (const [k, it] of Object.entries(P.items)) {
      const [vi, t, p] = k.split('|');
      if (!inPool.has(vi) || !tset.has(t) || recent.includes(k)) continue;
      if (!drillPersons(E.verb(vi), t).includes(+p)) continue;
      seen.push({ v: E.verb(vi), t, p: +p, k }); w.push((MAX_BOX + 1 - it.b) ** 2);
      if (it.b < 3) weak++;
    }
    // Introduce new forms (most frequent verbs first) faster while few forms are shaky.
    const pNew = weak < 6 ? 0.65 : weak < 15 ? 0.35 : 0.15;
    let pick = null;
    if (!seen.length || Math.random() < pNew) pick = newItem(verbs, tenses);
    if (!pick && seen.length) pick = weightedPick(seen, w);
    if (!pick) { recent.length = 0; return newItem(verbs, tenses); }
    recent.push(pick.k); if (recent.length > 8) recent.shift();
    return pick;
  }

  // ---------- undo (one stack per mode) ----------
  const undos = { drill: [], table: [], phr: [] };
  function pushUndo(mode, e) { undos[mode].push(e); if (undos[mode].length > 30) undos[mode].shift(); updUndo(); }
  function updUndo() { $('#d-undo').hidden = !undos.drill.length; $('#t-undo').hidden = !undos.table.length; $('#p-undo').hidden = !undos.phr.length; }
  const updScore = () => { $('#s-score').textContent = `${sess.c} / ${sess.n}`; $('#s-streak').textContent = sess.streak; };

  let autoTimer = null, freshUntil = 0, lastAns = '';
  function cancelAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (answered) $('#d-check').innerHTML = 'Suivant → <kbd>↵</kbd>';
  }
  function startAuto(seconds) {
    if (seconds <= 0) { nextQ(true); return; }
    const end = Date.now() + seconds * 1000;
    const label = () => { $('#d-check').innerHTML = `Suivant → <span class="count">${Math.max(1, Math.ceil((end - Date.now()) / 1000))}</span> <kbd>↵</kbd>`; };
    label();
    autoTimer = setInterval(() => {
      if (Date.now() >= end) { cancelAuto(); if (current === 'drill' && answered) nextQ(true); } else label();
    }, 100);
  }
  $('#view-drill').addEventListener('mousedown', (e) => { if (autoTimer && !e.target.closest('#d-check')) cancelAuto(); });

  function renderQuestion(value = '') {
    const inp = $('#d-input');
    setMeta('d', cur.v, cur.t);
    $('#d-pron').textContent = E.pronoun(cur.v, cur.t, cur.p);
    const st = stepOf(S.step);
    $('#d-review').hidden = !(S.mode === 'roadmap' && !(st.t === cur.t && st.verbs.includes(cur.v.i)));
    inp.value = value; inp.className = 'answer'; inp.readOnly = false;
    $('#d-feedback').innerHTML = '';
    $('#d-check').innerHTML = 'Vérifier <kbd>↵</kbd>'; $('#d-giveup').hidden = false; $('#d-skip').hidden = false; $('#d-listen').hidden = true;
    inp.focus(); inp.setSelectionRange(value.length, value.length);
  }
  // auto: called by the countdown; keeps the answer's audio playing and ignores a stray Enter right after.
  function nextQ(auto) {
    cancelAuto();
    if (canSpeak && !auto) speechSynthesis.cancel();
    $('#d-prev').innerHTML = answered && lastAns ? lastAns : '';
    cur = pickItem(); answered = false;
    if (!cur) { $('#d-pron').textContent = ''; $('#d-feedback').textContent = 'Nothing to practise: pick at least one verb in the settings above.'; return; }
    if (auto) freshUntil = Date.now() + 800;
    renderQuestion();
  }
  function skipQ() {
    if (!cur || answered) return;
    pushUndo('drill', { item: cur, value: $('#d-input').value, recs: [], sess: { ...sess } });
    lastAns = ''; nextQ();
  }
  function undoDrill() {
    const e = undos.drill.pop(); if (!e) return;
    cancelAuto(); if (canSpeak) speechSynthesis.cancel();
    e.recs.forEach(unrecord); saveP();
    Object.assign(sess, e.sess); updScore();
    cur = e.item; answered = false;
    $('#d-prev').innerHTML = '';
    renderQuestion(e.value);
    updUndo(); renderBanner();
  }

  // The other forms of the tense on one line; the asked person in bold, each form clickable to hear it.
  function conjLine(v, t, hl) {
    return `<div class="line">${E.persons(v, t).map((p) => {
      const f = E.full(v, t, p, E.conj(v, t, p).disp);
      return `<span class="form${p === hl ? ' hl' : ''}" data-say="${esc(v.i)}|${t}|${p}" title="Listen">${esc(f)}</span>`;
    }).join(' <span class="sep">·</span> ')} <a href="#" data-open-ref="${esc(v.i)}">all tenses →</a></div>`;
  }

  function checkDrill(giveUp) {
    if (!cur) return;
    if (answered) { nextQ(); return; }
    const inp = $('#d-input');
    const c = E.conj(cur.v, cur.t, cur.p);
    let g = giveUp ? 'no' : grade(inp.value, c.acc);
    if (g === 'empty') {
      if (!S.revealOnEmpty || Date.now() < freshUntil) { inp.focus(); return; }
      g = 'no'; giveUp = true;
    }
    const ok = g === 'ok' || (g === 'accent' && !S.strict);
    const before = { ...sess };
    const r = record(cur.k, ok);
    pushUndo('drill', { item: cur, value: inp.value, recs: [r], sess: before });
    checkStep();
    sess.n++; if (ok) { sess.c++; sess.streak++; } else sess.streak = 0;
    updScore();
    inp.className = 'answer ' + (ok ? 'ok' : 'bad'); inp.readOnly = true;
    let verdict;
    if (g === 'ok') verdict = `<span class="verdict ok">✓ Correct</span>`;
    else if (g === 'accent') verdict = `<span class="verdict warn">${ok ? '✓ Almost:' : '✗ Check the accents:'}</span>`;
    else verdict = `<span class="verdict bad">${giveUp ? 'Answer:' : '✗ Not quite:'}</span>`;
    const fullForm = E.full(cur.v, cur.t, cur.p, c.disp);
    lastAns = `<span class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</span> ${esc(fullForm)} <span class="muted">· ${esc(cur.v.i)}, ${esc(E.TENSE[cur.t].name.toLowerCase())} · level ${P.items[cur.k].b}/${MAX_BOX}</span>`;
    $('#d-prev').innerHTML = '';
    $('#d-feedback').innerHTML = `${verdict} <span class="full">${esc(fullForm)}</span>
      <span class="muted small"> · level ${P.items[cur.k].b}/${MAX_BOX}</span>
      ${g === 'ok' ? '' : explain(cur.v, cur.t)}
      ${S.showTable ? conjLine(cur.v, cur.t, cur.p) : ''}
      ${dictLinks(cur.v)}`;
    $('#d-check').innerHTML = 'Suivant → <kbd>↵</kbd>'; $('#d-giveup').hidden = true; $('#d-skip').hidden = true; $('#d-listen').hidden = !canSpeak;
    answered = true;
    $('#d-check').focus();
    if (S.autoSpeak) speak(spoken(cur.v, cur.t, cur.p));
    // After a correct answer move on by itself (if set); after a mistake wait for Enter.
    if (ok && S.nextDelay >= 0) startAuto(S.nextDelay);
  }
  $('#d-form').addEventListener('submit', (e) => { e.preventDefault(); checkDrill(false); });
  // Accept as soon as the typed answer is exactly right: no Enter needed.
  $('#d-input').addEventListener('input', (e) => {
    if (!S.autoAccept || answered || !cur || e.isComposing) return;
    const c = E.conj(cur.v, cur.t, cur.p);
    if (grade(e.target.value, c.acc) === 'ok') checkDrill(false);
  });
  $('#d-check').addEventListener('click', () => checkDrill(false));
  $('#d-giveup').addEventListener('click', () => checkDrill(true));
  $('#d-skip').addEventListener('click', skipQ);
  $('#d-undo').addEventListener('click', undoDrill);
  $('#d-listen').addEventListener('click', listen);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-open-ref]'); if (!a) return;
    e.preventDefault(); refVerb = a.dataset.openRef; show('ref');
  });

  // ---------- tableau ----------
  let tab = null, tabChecked = false;
  function pickTableau() {
    const verbs = poolVerbs(), tenses = tenseList();
    if (!verbs.length) return null;
    const inPool = new Set(verbs.map((v) => v.i)), tset = new Set(tenses);
    const cells = new Set();
    for (const k of Object.keys(P.items)) {
      const [vi, t] = k.split('|');
      if (inPool.has(vi) && tset.has(t)) cells.add(vi + '|' + t);
    }
    if (tab) cells.delete(tab.v.i + '|' + tab.t);
    const seen = [...cells].map((c) => c.split('|')).filter(([vi, t]) => drillPersons(E.verb(vi), t).length);
    if (seen.length && Math.random() < 0.5) {
      const w = seen.map(([vi, t]) => (1.1 - cellMastery(vi, t)) ** 2);
      const [vi, t] = weightedPick(seen, w);
      return { v: E.verb(vi), t };
    }
    const fresh = [];
    for (const v of verbs) {
      const ts = tenses.filter((t) => drillPersons(v, t).length && cellMastery(v.i, t) === null && !(tab && tab.v === v && tab.t === t));
      if (ts.length) fresh.push({ v, t: rand(ts) });
      if (fresh.length >= 4) break;
    }
    if (fresh.length) return rand(fresh);
    const all = verbs.flatMap((v) => tenses.filter((t) => drillPersons(v, t).length).map((t) => ({ v, t })));
    return all.length ? rand(all) : null;
  }
  function renderTableau() {
    tabChecked = false;
    if (!tab) { $('#t-form').innerHTML = ''; $('#t-feedback').textContent = 'Nothing to practise: pick at least one verb in the settings above.'; return; }
    setMeta('t', tab.v, tab.t);
    $('#t-form').innerHTML = drillPersons(tab.v, tab.t).map((p) => `
      <span>${esc(E.pronoun(tab.v, tab.t, p))}</span>
      <input class="answer" data-p="${p}" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="${esc(E.pronoun(tab.v, tab.t, p))}">
      <span class="fix" data-fix="${p}"></span>`).join('') + '<button type="submit" hidden></button>';
    $('#t-feedback').innerHTML = '';
    $('#t-check').innerHTML = 'Vérifier <kbd>↵</kbd>'; $('#t-listen').hidden = true;
    if (canSpeak) speechSynthesis.cancel();
  }
  const tabValues = () => Object.fromEntries([...$('#t-form').querySelectorAll('input')].map((i) => [i.dataset.p, i.value]));
  function newTableau(vi, t) {
    // Leaving an unchecked table that has something typed in it can be undone too.
    if (tab && !tabChecked && Object.values(tabValues()).some((x) => x.trim())) pushUndo('table', { tab, values: tabValues(), recs: [] });
    tab = vi ? { v: E.verb(vi), t } : pickTableau();
    renderTableau();
    $('#t-form input')?.focus();
  }
  function undoTableau() {
    const e = undos.table.pop(); if (!e) return;
    e.recs.forEach(unrecord); saveP();
    tab = e.tab; renderTableau();
    const inputs = [...$('#t-form').querySelectorAll('input')];
    inputs.forEach((i) => { i.value = e.values[i.dataset.p] ?? ''; });
    const target = inputs.find((i) => e.wrong?.includes(+i.dataset.p)) || inputs.find((i) => !i.value) || inputs[inputs.length - 1];
    target?.focus(); target?.setSelectionRange(target.value.length, target.value.length);
    updUndo(); renderBanner();
  }
  function checkTableau() {
    if (!tab) return;
    if (tabChecked) { newTableau(); return; }
    let right = 0; const inputs = $('#t-form').querySelectorAll('input');
    const entry = { tab, values: tabValues(), recs: [], wrong: [] };
    inputs.forEach((inp) => {
      const p = +inp.dataset.p, c = E.conj(tab.v, tab.t, p);
      const g = grade(inp.value, c.acc);
      const ok = g === 'ok' || (g === 'accent' && !S.strict);
      entry.recs.push(record(key(tab.v.i, tab.t, p), ok));
      if (ok) right++; else entry.wrong.push(p);
      inp.className = 'answer ' + (ok ? 'ok' : 'bad'); inp.readOnly = true;
      $(`[data-fix="${p}"]`).textContent = g === 'ok' ? '' : (g === 'accent' && !S.strict ? '≈ ' : '→ ') + c.disp;
    });
    pushUndo('table', entry);
    checkStep();
    const n = inputs.length;
    $('#t-feedback').innerHTML = `<span class="verdict ${right === n ? 'ok' : right >= n * 0.66 ? 'warn' : 'bad'}">${right}/${n} correct</span>
      ${right < n ? explain(tab.v, tab.t) : ''}${dictLinks(tab.v)}`;
    $('#t-check').innerHTML = 'Suivant → <kbd>↵</kbd>'; tabChecked = true; $('#t-listen').hidden = !canSpeak;
    $('#t-check').focus();
    if (S.autoSpeak) listen();
  }
  $('#t-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = [...$('#t-form').querySelectorAll('input')];
    const i = inputs.indexOf(document.activeElement);
    if (!tabChecked && i >= 0 && i < inputs.length - 1) inputs[i + 1].focus(); else checkTableau();
  });
  $('#t-check').addEventListener('click', checkTableau);
  $('#t-next').addEventListener('click', () => newTableau());
  $('#t-listen').addEventListener('click', listen);
  $('#t-undo').addEventListener('click', undoTableau);

  // ---------- phrases: tense, auxiliary and agreement in sentences ----------
  // Progress lives in P.ph: f = per frame (Leitner box, counts), h = per step the last answers
  // (1/0, review sentences excluded), done = steps finished, m = per step first-time vs repeat counts.
  const PS = Phrases.STEPS, PH_TARGET = 8, PH_WINDOW = 10;
  const phStep = (id) => PS.find((s) => s.id === id) || PS[0];
  const phIdx = (s) => PS.indexOf(s);
  const ph = () => (P.ph ||= { f: {}, h: {}, done: {}, m: {} });
  function phProgress(s) {
    const last = (ph().h[s.id] || []).slice(-PH_WINDOW), right = last.reduce((a, b) => a + b, 0);
    return { right, n: last.length, frac: Math.min(1, right / PH_TARGET), done: !!ph().done[s.id] };
  }
  const phOpen = (from = 0) => { for (let i = 0; i < PS.length; i++) { const s = PS[(from + i) % PS.length]; if (!ph().done[s.id]) return s; } return null; };
  const formsStepLabel = (id) => { const s = RM.find((x) => x.id === id); return s ? `Pratique step ${stepIdx(s) + 1} (${esc(s.title)})` : ''; };
  const phNorm = (x) => strip(norm(x));

  let pq = null, pAnswered = false, pTimer = null, pFresh = 0, pLast = '';
  const pRecent = [], pSeen = new Set(), psess = { n: 0, c: 0, streak: 0 };
  const updPScore = () => { $('#p-score').textContent = `${psess.c} / ${psess.n}`; $('#p-streak').textContent = psess.streak; };

  function renderPhRoad() {
    $('#ph-list').innerHTML = PS.map((st, i) => {
      const pr = phProgress(st), on = st.id === S.phStep;
      return `<li class="${on ? 'cur' : ''} ${pr.done ? 'done' : ''}"><button type="button" data-phstep="${st.id}">
        <span class="n">${pr.done ? '✓' : i + 1}</span><span class="lvl-badge l${E.LEVELS.indexOf(st.lvl)}">${st.lvl}</span>
        <span class="tt"><b>${esc(st.title)}</b></span>
        <span class="pbar"><i style="width:${Math.round(100 * pr.frac)}%"></i></span></button></li>`;
    }).join('');
    $('#ph-review').checked = !!S.review;
    const st = phStep(S.phStep);
    $('#ph-summary').textContent = `· step ${phIdx(st) + 1} of ${PS.length}: ${st.title}`;
    const pr = phProgress(st);
    $('#ph-banner').innerHTML = `<div class="rb-top"><span class="muted small">Step ${phIdx(st) + 1} of ${PS.length}</span>
        <b>${esc(st.title)}</b> <span class="lvl-badge l${E.LEVELS.indexOf(st.lvl)}" title="Roughly CEFR ${st.lvl}">${st.lvl}</span>
        <span class="pbar" title="${pr.right} of your last ${pr.n} sentences right; the step is done at ${PH_TARGET} of ${PH_WINDOW}"><i style="width:${Math.round(100 * pr.frac)}%"></i></span>
        <span class="small muted">${pr.done ? 'done ✓' : pr.n ? `${pr.right} right of your last ${pr.n} · goal: ${PH_TARGET} of ${PH_WINDOW}` : `goal: ${PH_TARGET} right out of ${PH_WINDOW}`}</span>
        <button type="button" class="tip-toggle" id="ph-lesson-toggle" aria-expanded="${!!S.phLesson}">${S.phLesson ? 'Hide lesson' : 'Show lesson'}</button></div>
      ${S.phLesson ? `<div class="small rb-tip">${st.lesson}${st.after ? ` <span class="muted">Best after ${formsStepLabel(st.after)}.</span>` : ''}</div>` : ''}`;
  }
  function selectPhStep(id) { S.phStep = phStep(id).id; saveS(); renderPhRoad(); }
  $('#ph-road').addEventListener('click', (e) => {
    const b = e.target.closest('[data-phstep]'); if (!b) return;
    e.preventDefault(); selectPhStep(b.dataset.phstep); nextP();
  });
  $('#ph-review').addEventListener('change', (e) => { S.review = e.target.checked; saveS(); });
  $('#ph-banner').addEventListener('click', (e) => {
    if (!e.target.closest('#ph-lesson-toggle')) return;
    S.phLesson = !S.phLesson; saveS(); renderPhRoad(); if (!pAnswered) $('#p-form input')?.focus();
  });

  // Earlier steps' frames, weakest first; frames not met yet now and then.
  function phReviewFrame() {
    const before = PS.slice(0, phIdx(phStep(S.phStep))).flatMap((s) => s.frames), items = [], w = [];
    for (const f of before) {
      if (pRecent.includes(f.id)) continue;
      const it = ph().f[f.id];
      if (it && it.b >= MAX_BOX) continue;
      items.push(f); w.push(it ? (MAX_BOX + 1 - it.b) ** 2 : 1);
    }
    return items.length ? weightedPick(items, w) : null;
  }
  function pickPhrase() {
    const st = phStep(S.phStep);
    let frame = null, review = false;
    if (S.review && phIdx(st) > 0 && Math.random() < 0.2) { frame = phReviewFrame(); review = !!frame; }
    if (!frame) {
      const fs = st.frames.filter((f) => !pRecent.includes(f.id));
      const unseen = fs.filter((f) => !ph().f[f.id]), seen = fs.filter((f) => ph().f[f.id]);
      if (unseen.length && (!seen.length || Math.random() < 0.6)) frame = rand(unseen);
      else frame = weightedPick(seen, seen.map((f) => (MAX_BOX + 1 - ph().f[f.id].b) ** 2));
    }
    pRecent.push(frame.id); if (pRecent.length > 5) pRecent.shift();
    // the same exact sentence never twice in a session (when the frame has other variants)
    let inst = null;
    for (let k = 0; k < 15; k++) { inst = Phrases.instantiate(frame); if (!pSeen.has(inst.key)) break; }
    pSeen.add(inst.key);
    return { inst, review };
  }

  const cueHtml = (s) => esc(s).replace(/\*([^*]+)\*/g, '<u class="cue">$1</u>');
  const blankWidth = (b) => { const n = Math.max(...b.tuples.flatMap((t) => t.acc.map((a) => a.length))); return n <= 7 ? 8 : n <= 12 ? 13 : n <= 17 ? 18 : 23; };
  function renderPhrase(values = []) {
    const { inst, review } = pq, mc = inst.frame.mc;
    $('#p-review').hidden = !review;
    const field = (i) => mc
      ? `<input type="hidden" class="answer" data-i="${i}" value="${esc(values[i] || '')}"><span class="slot" data-slot="${i}">${esc(values[i] || '…')}</span>`
      : `<input class="answer" data-i="${i}" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" style="width:${blankWidth(inst.blanks[i])}ch" aria-label="${esc(inst.blanks[i].v)}" value="${esc(values[i] || '')}">`;
    $('#p-form').innerHTML = Phrases.segments(inst).map((x) => x.b === undefined ? cueHtml(x.t)
      : `<span class="blank">${field(x.b)}<span class="hint">(${esc(inst.blanks[x.b].v)})</span><span class="fix" data-pfix="${x.b}"></span></span>${x.cmp ? ' ' + cueHtml(x.cmp) : ''}`).join('')
      + '<button type="submit" hidden></button>';
    // multiple choice: a row of the verb's forms under the sentence for each blank, picked by click or 1–4
    $('#p-instr').textContent = mc ? 'Choose the right form (click, or press 1–4).' : 'Type the verbs in the right form.';
    $('#p-mc').hidden = !mc;
    $('#p-mc').innerHTML = mc ? inst.blanks.map((b, i) => `<div class="mc-row" data-row="${i}">${inst.blanks.length > 1 ? `<span class="hint">(${esc(b.v)})</span>` : ''}${b.choices.map((c, k) =>
      `<button type="button" class="mc-opt${values[i] === c ? ' sel' : ''}" data-mi="${i}" data-mv="${esc(c)}"><kbd>${k + 1}</kbd> ${esc(c)}</button>`).join('')}</div>`).join('') : '';
    $('#p-feedback').innerHTML = '';
    $('#p-check').innerHTML = 'Vérifier <kbd>↵</kbd>'; $('#p-giveup').hidden = false; $('#p-skip').hidden = false; $('#p-listen').hidden = true;
    if (mc) { mcActive(); $('#p-check').focus(); return; }
    const inputs = [...$('#p-form').querySelectorAll('input')];
    (inputs.find((i) => !i.value) || inputs[0])?.focus();
  }
  // the row that number keys answer: the first blank without a pick
  function mcActive() {
    const vals = pValues(), i = vals.findIndex((v) => !v);
    document.querySelectorAll('#p-mc .mc-row').forEach((r) => r.classList.toggle('active', +r.dataset.row === i));
    return i;
  }
  function mcPick(i, val) {
    if (!pq || pAnswered || !pq.inst.frame.mc) return;
    $(`#p-form input[data-i="${i}"]`).value = val;
    $(`#p-form [data-slot="${i}"]`).textContent = val;
    document.querySelectorAll(`#p-mc [data-mi="${i}"]`).forEach((b) => b.classList.toggle('sel', b.dataset.mv === val));
    if (mcActive() < 0) checkPhrase(false);
  }
  $('#p-mc').addEventListener('mousedown', (e) => e.preventDefault());
  $('#p-mc').addEventListener('click', (e) => { const b = e.target.closest('[data-mi]'); if (b) mcPick(+b.dataset.mi, b.dataset.mv); });
  document.addEventListener('keydown', (e) => {
    if (current !== 'phrases' || !pq?.inst.frame.mc || pAnswered || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key)) return;
    if (e.target.matches?.('input[type=text], input:not([type]), textarea, select')) return;
    const i = mcActive(), b = i >= 0 && document.querySelectorAll(`#p-mc [data-mi="${i}"]`)[+e.key - 1];
    if (b) { e.preventDefault(); mcPick(i, b.dataset.mv); }
  });
  function cancelPAuto() {
    if (pTimer) { clearInterval(pTimer); pTimer = null; }
    if (pAnswered) $('#p-check').innerHTML = 'Suivant → <kbd>↵</kbd>';
  }
  function nextP(auto) {
    cancelPAuto();
    if (canSpeak && !auto) speechSynthesis.cancel();
    $('#p-prev').innerHTML = pAnswered && pLast ? pLast : '';
    pq = pickPhrase(); pAnswered = false;
    if (auto) pFresh = Date.now() + 800;
    renderPhRoad(); renderPhrase();
  }
  function startPAuto(seconds) {
    if (seconds <= 0) { nextP(true); return; }
    const end = Date.now() + seconds * 1000;
    const label = () => { $('#p-check').innerHTML = `Suivant → <span class="count">${Math.max(1, Math.ceil((end - Date.now()) / 1000))}</span> <kbd>↵</kbd>`; };
    label();
    pTimer = setInterval(() => { if (Date.now() >= end) { cancelPAuto(); if (current === 'phrases' && pAnswered) nextP(true); } else label(); }, 100);
  }
  $('#view-phrases').addEventListener('mousedown', (e) => { if (pTimer && !e.target.closest('#p-check')) cancelPAuto(); });

  const pValues = () => [...$('#p-form').querySelectorAll('input')].sort((a, b) => a.dataset.i - b.dataset.i).map((i) => i.value);
  // Grade every blank against each accepted combination of tenses; keep the best combination.
  function gradePhrase(values) {
    let best = null;
    pq.inst.frame.tuples.forEach((_, j) => {
      const gs = pq.inst.blanks.map((b, i) => grade(values[i] || '', b.tuples[j].acc));
      // multiple choice: accents count (fut / fût are different forms)
      const oks = gs.map((g) => g === 'ok' || (g === 'accent' && !S.strict && !pq.inst.frame.mc));
      const score = oks.filter(Boolean).length;
      if (!best || score > best.score) best = { j, gs, oks, score };
    });
    best.ok = best.oks.every(Boolean);
    return best;
  }
  function recordPhrase(frame, step, ok, review, mist = []) {
    const X = ph(), prev = { f: X.f[frame.id] && { ...X.f[frame.id] }, h: X.h[step] && [...X.h[step]], m: X.m[step] && { ...X.m[step] }, done: X.done[step] };
    const it = X.f[frame.id] ? { ...X.f[frame.id] } : { b: 0, c: 0, w: 0, t: 0, n: 0 };
    const first = !it.n;
    it.n++; it.t = Date.now();
    if (ok) { it.c++; it.b = Math.min(MAX_BOX, it.b + 1); } else { it.w++; it.b = 0; }
    X.f[frame.id] = it;
    const m = X.m[frame.step] ||= { fn: 0, fc: 0, rn: 0, rc: 0 };
    if (first) { m.fn++; if (ok) m.fc++; } else { m.rn++; if (ok) m.rc++; }
    if (!review) { const h = X.h[step] ||= []; h.push(ok ? 1 : 0); if (h.length > 30) h.shift(); }
    const xs = X.x ||= {};
    for (const k of mist) xs[k] = (xs[k] || 0) + 1;
    const d = dayStr();
    P.days[d] ||= { n: 0, c: 0 };
    P.days[d].n++; if (ok) P.days[d].c++;
    P.days[d].m = countMastered();
    saveP();
    return { frame: frame.id, fstep: frame.step, step, prev, prevM: prev.m, d, ok, mist };
  }
  function unrecordPhrase(r) {
    const X = ph();
    if (r.prev.f) X.f[r.frame] = r.prev.f; else delete X.f[r.frame];
    if (r.prev.h) X.h[r.step] = r.prev.h; else delete X.h[r.step];
    if (r.prev.done) X.done[r.step] = r.prev.done; else delete X.done[r.step];
    // m is kept per frame step (= step, or the earlier step for a review)
    const mStep = r.fstep;
    if (mStep === r.step) { if (r.prevM) X.m[mStep] = r.prevM; else delete X.m[mStep]; }
    else { const m = X.m[mStep]; if (m) { const first = !r.prev.f; if (first) { m.fn--; if (r.ok) m.fc--; } else { m.rn--; if (r.ok) m.rc--; } } }
    const dd = P.days[r.d];
    if (dd) { dd.n--; if (r.ok) dd.c--; if (dd.n <= 0) delete P.days[r.d]; }
    for (const k of r.mist || []) if (X.x?.[k] && !--X.x[k]) delete X.x[k];
  }
  function checkPhStep() {
    const st = phStep(S.phStep), pr = phProgress(st);
    if (pr.done || pr.n < PH_WINDOW || pr.right < PH_TARGET) return;
    ph().done[st.id] = Date.now(); saveP();
    const next = phOpen(phIdx(st) + 1);
    if (next) { S.phStep = next.id; saveS(); }
    toast(next ? `🎉 Phrases step ${phIdx(st) + 1} done: ${st.title}. Next: ${next.title}` : '🎉 You finished every Phrases step so far. More are coming; pick any step to review it.');
  }
  const slipName = (k) => {
    if (k.startsWith('t:')) { const [got, want] = k.slice(2).split('>'); return `${tName(got)} instead of ${tName(want)}`; }
    return { 'aux:e': 'avoir instead of être', 'aux:a': 'être instead of avoir', agree: 'participle agreement', person: 'form for another subject', accent: 'accents', other: 'misspelt or another verb' }[k] || k;
  };
  const tName = (t) => t === 'inf' ? 'infinitive' : E.TENSE[t].name.toLowerCase();
  const DIAG = {
    tense: (d, b, tu) => `that’s the ${tName(d.t)}; here it’s the ${tu.ts.map(tName).join(' or the ')}`,
    aux: (d, b) => `${esc(b.v)} takes ${d.ax === 'e' ? 'être' : 'avoir'} here, not ${d.ax === 'e' ? 'avoir' : 'être'}`,
    agree: (d) => d.ax === 'e' ? 'check the agreement: with être the participle agrees with the subject' : 'with avoir the participle does not agree with the subject',
    person: () => 'right tense, but that is the form for another subject',
  };
  function checkPhrase(giveUp) {
    if (!pq) return;
    if (pAnswered) { nextP(); return; }
    const values = pValues();
    if (!giveUp && values.every((v) => !v.trim())) {
      if (!S.revealOnEmpty || Date.now() < pFresh) { $('#p-form input')?.focus(); return; }
      giveUp = true;
    }
    const r = giveUp ? { j: 0, gs: values.map(() => 'no'), oks: values.map(() => false), ok: false } : gradePhrase(values);
    const { inst, review } = pq, frame = inst.frame, ok = r.ok;
    const before = { ...psess };
    // what each wrong blank was: another tense, the wrong auxiliary… (counted for Progrès)
    const diags = inst.blanks.map((b, i) => (giveUp || r.oks[i] || !values[i].trim()) ? null
      : r.gs[i] === 'accent' && !frame.mc ? { kind: 'accent' } : Phrases.diagnose(b, b.tuples[r.j], values[i], frame.mc ? norm : phNorm, frame.mcTs) || { kind: 'other' });
    const mist = diags.filter(Boolean).map((d, n) => d.kind === 'tense' ? `t:${d.t}>${inst.blanks[diags.indexOf(d)].tuples[r.j].ts[0]}` : d.kind === 'aux' ? `aux:${d.ax}` : d.kind);
    const rec = recordPhrase(frame, S.phStep, ok, review, mist);
    pushUndo('phr', { q: { frame: frame.id, subj: inst.subj, picks: inst.picks, review }, values, rec, sess: before, phStep: S.phStep });
    psess.n++; if (ok) { psess.c++; psess.streak++; } else psess.streak = 0;
    updPScore();
    const inputs = [...$('#p-form').querySelectorAll('input')];
    const answers = inst.blanks.map((b, i) => r.oks[i] ? values[i].trim().toLowerCase() : b.tuples[r.j].disp);
    if (frame.mc) inst.blanks.forEach((b, i) => {
      $(`#p-form [data-slot="${i}"]`).className = 'slot ' + (r.oks[i] ? 'ok' : 'bad');
      document.querySelectorAll(`#p-mc [data-mi="${i}"]`).forEach((x) => {
        x.disabled = true;
        if (b.tuples[r.j].acc.includes(x.dataset.mv)) x.classList.add('right'); else if (x.dataset.mv === values[i]) x.classList.add('wrong');
      });
    });
    inputs.forEach((inp) => {
      const i = +inp.dataset.i; inp.readOnly = true; inp.className = 'answer ' + (r.oks[i] ? 'ok' : 'bad');
      $(`[data-pfix="${i}"]`).textContent = r.oks[i] ? (r.gs[i] === 'accent' ? '≈ ' + inst.blanks[i].tuples[r.j].disp : '') : '→ ' + inst.blanks[i].tuples[r.j].disp;
    });
    const sentence = (j, mine) => Phrases.segments(inst, inst.blanks.map((b, i) => mine ? answers[i] : b.tuples[j].disp)).map((x) => x.ans ? `<b>${esc(x.t)}</b>` : cueHtml(x.t)).join('');
    const notes = inst.blanks.map((b, i) => {
      const d = diags[i];
      if (!d || d.kind === 'other') return '';
      if (d.kind === 'accent') return `<div class="diag">✗ <b>${esc(values[i].trim())}</b>: check the accents.</div>`;
      return `<div class="diag">✗ <b>${esc(values[i].trim())}</b>: ${DIAG[d.kind](d, b, b.tuples[r.j])}.</div>`;
    }).join('');
    const others = frame.tuples.map((_, j) => j).filter((j) => j !== r.j).map((j) => sentence(j));
    const verdict = ok ? `<span class="verdict ok">✓ Correct</span>` : `<span class="verdict bad">${giveUp ? 'Answer:' : '✗ Not quite:'}</span>`;
    $('#p-feedback').innerHTML = `${verdict} <span class="full">${sentence(r.j, ok)}</span>${notes}
      <div class="rule">${esc(frame.why)}</div>
      ${others.length ? `<div class="rule">Also right: ${others.map((x) => `<span class="full alt">${x}</span>`).join(' · ')}</div>` : ''}`;
    pLast = `<span class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</span> ${sentence(r.j, ok)}`;
    $('#p-prev').innerHTML = '';
    $('#p-check').innerHTML = 'Suivant → <kbd>↵</kbd>'; $('#p-giveup').hidden = true; $('#p-skip').hidden = true; $('#p-listen').hidden = !canSpeak;
    pAnswered = true;
    $('#p-check').focus();
    checkPhStep(); renderPhRoad();
    if (S.autoSpeak) listenP();
    if (ok && S.nextDelay >= 0) startPAuto(S.nextDelay);
  }
  function listenP() {
    if (!pq || !pAnswered) return;
    const r = gradePhrase(pValues());
    speak(Phrases.plain(Phrases.segments(pq.inst, pq.inst.blanks.map((b, i) => b.tuples[r.j].acc[0]))));
  }
  function skipP() {
    if (!pq || pAnswered) return;
    pushUndo('phr', { q: { frame: pq.inst.frame.id, subj: pq.inst.subj, picks: pq.inst.picks, review: pq.review }, values: pValues(), rec: null, sess: { ...psess } });
    pLast = ''; nextP();
  }
  function undoP() {
    const e = undos.phr.pop(); if (!e) return;
    cancelPAuto(); if (canSpeak) speechSynthesis.cancel();
    if (e.rec) { unrecordPhrase(e.rec); saveP(); }
    if (e.phStep && e.phStep !== S.phStep) { S.phStep = e.phStep; saveS(); }
    Object.assign(psess, e.sess); updPScore();
    const frame = Phrases.FRAME.get(e.q.frame);
    pq = { inst: Phrases.instantiate(frame, Math.random, { subj: e.q.subj, opts: e.q.picks }), review: e.q.review };
    pAnswered = false; $('#p-prev').innerHTML = '';
    renderPhRoad(); renderPhrase(e.values); updUndo();
  }
  $('#p-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (pAnswered) { nextP(); return; }
    const inputs = [...$('#p-form').querySelectorAll('input')];
    const i = inputs.indexOf(document.activeElement);
    const nextEmpty = inputs.slice(i + 1).find((x) => !x.value.trim());
    if (i >= 0 && nextEmpty && inputs[i].value.trim()) nextEmpty.focus(); else checkPhrase(false);
  });
  $('#p-form').addEventListener('input', (e) => {
    if (!S.autoAccept || pAnswered || !pq || e.isComposing) return;
    const values = pValues();
    const exact = pq.inst.frame.tuples.some((_, j) => pq.inst.blanks.every((b, i) => grade(values[i] || '', b.tuples[j].acc) === 'ok'));
    if (exact) checkPhrase(false);
  });
  $('#p-check').addEventListener('click', () => checkPhrase(false));
  $('#p-giveup').addEventListener('click', () => checkPhrase(true));
  $('#p-skip').addEventListener('click', skipP);
  $('#p-undo').addEventListener('click', undoP);
  $('#p-listen').addEventListener('click', listenP);

  // ---------- verbs (reference + browse) ----------
  let refVerb = 'être';
  const heat = (m) => `color-mix(in oklab, var(--good) ${Math.round(15 + m * 85)}%, var(--surface2))`;
  const phLinks = (t) => { const st = PS.filter((s) => s.ts.includes(t));
    return st.length ? ` <span class="ph-links">Practise in Phrases: ${st.map((s) => `<a href="#" data-goph="${s.id}">${esc(s.title)}</a>`).join(' · ')}</span>` : ''; };
  function renderRef() {
    const v = E.verb(refVerb);
    const inList = myList().verbs.includes(v.i), ln = esc(myList().name);
    const aux = v.s ? 'être (pronominal)' : v.a === 'e' ? 'être' : v.a === 'b' ? 'être or avoir' : 'avoir';
    $('#ref-body').innerHTML = `
      <div class="ref-head">
        <div><h2>${esc(v.i)} ${levelBadge(v)}</h2>
          <div class="muted">${esc(v.g)} · ${esc(E.CATS[v.c])} · aux. ${aux} · participle <b>${esc(E.participles(v)[0])}</b>
          ${E.modelOf(v) !== E.baseInf(v) ? ` · like <a href="#" data-ref="${esc(E.modelOf(v))}">${esc(E.modelOf(v))}</a>` : ''} · #${v.r} by frequency</div></div>
        <div class="actions">
          <button class="ghost" data-toggle-list="${esc(v.i)}">${inList ? `✓ In “${ln}”` : `+ Add to “${ln}”`}</button>
          <button class="primary" data-practise="${esc(v.i)}">Practise</button>
        </div>
      </div>
      ${v.note ? `<div class="note">${esc(v.note)}</div>` : ''}
      ${dictLinks(v)}
      <div class="ref-tools"><button type="button" class="tip-toggle" data-use-toggle aria-expanded="${S.showUse !== false}">${S.showUse !== false ? 'Hide usage notes' : 'Show usage notes'}</button></div>
      <div class="ref-grid">${E.TENSES.map((t) => {
        const ps = E.persons(v, t.id);
        if (!ps.length) return '';
        return `<div class="card"><button class="badge t-${t.id}" data-tab="${esc(v.i)}|${t.id}" title="Practise this table">${t.name}</button>
          ${conjTable(v, t.id)}
          <div class="mini">${esc(t.rule)}</div>
          ${S.showUse !== false && t.use ? `<div class="use">${t.use}${phLinks(t.id)}</div>` : ''}</div>`; }).join('')}
      </div>${refExamples(v)}`;
  }
  // Up to six Phrases sentences that use this verb, one per step, answers filled in.
  function refExamples(v) {
    const found = [];
    for (const st of PS) for (const f of st.frames) {
      const bl = f.parts.filter((p) => p.k === 'b');
      bl.forEach((p, i) => { const oi = p.opts.findIndex((o) => o.v === v.i); if (oi >= 0) found.push({ st, f, i, oi }); });
    }
    // one per step, as many different tenses as possible, then in roadmap order
    const perStep = new Map();
    for (const x of found.sort(() => Math.random() - 0.5)) if (!perStep.has(x.st.id)) perStep.set(x.st.id, x);
    const pool = [...perStep.values()], seenT = new Set(), ex = [];
    for (const x of pool) { const t = x.f.tuples[0][x.i][0]; if (ex.length < 6 && !seenT.has(t)) { seenT.add(t); ex.push(x); } }
    for (const x of pool) if (ex.length < 6 && !ex.includes(x)) ex.push(x);
    ex.sort((a, b) => phIdx(a.st) - phIdx(b.st));
    if (!ex.length) return '';
    return `<div class="card ref-ex"><h3>In sentences</h3><ul>${ex.map(({ st, f, i, oi }) => {
      const opts = []; opts[i] = oi;
      const inst = Phrases.instantiate(f, Math.random, { opts });
      const segs = Phrases.segments(inst, inst.blanks.map((b) => b.tuples[0].acc[0]));
      const t = inst.blanks[i].tuples[0].ts[0];
      return `<li>${segs.map((x) => x.ans ? (x.b === i ? `<b class="me">${esc(x.t)}</b>` : `<b>${esc(x.t)}</b>`) : cueHtml(x.t)).join('')}
        <span class="small muted"> · ${tName(t)} · <a href="#" data-goph="${st.id}">${esc(st.title)}</a></span></li>`; }).join('')}</ul></div>`;
  }
  let browseLevel = 0, browseCat = 'all', browseShown = 120;
  function renderBrowse() {
    $('#browse-levels').innerHTML = E.LEVELS.map((L, l) => `<button class="chip ${l === browseLevel ? 'on' : ''}" data-blevel="${l}">${L}</button>`).join('');
    $('#browse-cat').innerHTML = `<option value="all">All types</option>` + Object.entries(E.CATS).map(([c, n]) => `<option value="${c}" ${c === browseCat ? 'selected' : ''}>${n}</option>`).join('')
      + `<option value="se" ${browseCat === 'se' ? 'selected' : ''}>se + verb</option>`;
    const list = VERBS.filter((v) => v.l === browseLevel && (browseCat === 'all' || (browseCat === 'se' ? v.s : v.c === browseCat)));
    $('#browse-list').innerHTML = list.slice(0, browseShown).map((v) => {
      const m = E.TENSES.map((t) => cellMastery(v.i, t.id)).filter((x) => x !== null);
      const style = m.length ? `style="border-color:${heat(m.reduce((a, b) => a + b, 0) / m.length)}"` : '';
      return `<button class="bverb ${myList().verbs.includes(v.i) ? 'mine' : ''}" data-ref="${esc(v.i)}" ${style} title="${esc(v.g)}">${esc(v.i)}<small>${esc(v.g)}</small></button>`;
    }).join('') || '<p class="muted">No verbs.</p>';
    $('#browse-more').hidden = list.length <= browseShown;
    $('#browse-more').textContent = `Show more (${list.length - browseShown} left)`;
  }
  $('#view-ref').addEventListener('click', (e) => {
    if (e.target.closest('[data-use-toggle]')) { S.showUse = S.showUse === false; saveS(); renderRef(); return; }
    const gp = e.target.closest('[data-goph]'); if (gp) { e.preventDefault(); selectPhStep(gp.dataset.goph); pq = null; show('phrases'); return; }
    const b = e.target.closest('[data-ref],[data-toggle-list],[data-practise],[data-tab],[data-blevel]');
    if (!b) return;
    e.preventDefault();
    const d = b.dataset;
    if (d.ref) { refVerb = d.ref; renderRef(); $('#ref-body').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (d.toggleList) {
      const l = myList(); l.verbs = l.verbs.includes(d.toggleList) ? l.verbs.filter((i) => i !== d.toggleList) : [...l.verbs, d.toggleList];
      saveS(); renderSettings(); renderRef(); renderBrowse();
    } else if (d.practise) { show('table'); newTableau(d.practise, rand(tenseList().filter((t) => E.persons(E.verb(d.practise), t).length)) || 'present'); }
    else if (d.tab) { const [vi, t] = d.tab.split('|'); show('table'); newTableau(vi, t); }
    else if (d.blevel !== undefined) { browseLevel = +d.blevel; browseShown = 120; renderBrowse(); }
  });
  $('#browse-cat').addEventListener('change', (e) => { browseCat = e.target.value; browseShown = 120; renderBrowse(); });
  $('#browse-more').addEventListener('click', () => { browseShown += 240; renderBrowse(); });
  const lookUp = (e) => { const v = E.verb(e.target.value.trim().toLowerCase()); if (v) { refVerb = v.i; renderRef(); e.target.value = ''; } };
  $('#ref-search').addEventListener('change', lookUp);
  $('#ref-search').addEventListener('keydown', (e) => { if (e.key === 'Enter') lookUp(e); });

  // ---------- progress ----------
  let heatAll = false;
  function renderProgress() {
    const entries = Object.entries(P.items);
    const mastered = entries.filter(([, i]) => i.b >= MAX_BOX).length;
    const c = entries.reduce((a, [, i]) => a + i.c, 0), w = entries.reduce((a, [, i]) => a + i.w, 0);
    const verbsSeen = new Map();
    for (const [k, i] of entries) { const vi = k.split('|')[0]; if (E.verb(vi)) verbsSeen.set(vi, Math.max(verbsSeen.get(vi) || 0, i.t)); }
    let streak = 0; const d = new Date();
    if (!P.days[dayStr(d)]) d.setDate(d.getDate() - 1);
    while (P.days[dayStr(d)]) { streak++; d.setDate(d.getDate() - 1); }
    const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
    // accuracy over the last 7 days vs the 7 before
    const week = (off) => { let n = 0, c = 0; const d = new Date(); d.setDate(d.getDate() - off);
      for (let i = 0; i < 7; i++) { const x = P.days[dayStr(d)]; if (x) { n += x.n; c += x.c; } d.setDate(d.getDate() - 1); } return n ? c / n : null; };
    const a7 = week(0), p7 = week(7);
    const delta = a7 !== null && p7 !== null ? Math.round(100 * (a7 - p7)) : null;
    const doneSteps = RM.filter((st) => stepProgress(st).done).length;
    $('#stats').innerHTML = stat(mastered.toLocaleString(), 'forms mastered')
      + stat(`${doneSteps}<small>/${RM.length}</small>`, 'roadmap steps done')
      + stat(`${PS.filter((st) => ph().done[st.id]).length}<small>/${PS.length}</small>`, 'Phrases steps done')
      + stat(a7 !== null ? Math.round(100 * a7) + '%' : '–', 'accuracy, last 7 days' + (delta !== null ? ` <em class="${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} pts vs the week before</em>` : ''))
      + stat(verbsSeen.size.toLocaleString(), `verbs practised (of ${VERBS.length.toLocaleString()})`)
      + stat(P.days[dayStr()]?.n || 0, 'answers today')
      + stat(streak, streak === 1 ? 'day streak' : 'days streak');

    // roadmap strip: one cell per step, filled by how solid it is
    const curStep = stepOf(S.step);
    $('#road-summary').innerHTML = doneSteps === RM.length ? 'All steps done. Well done!'
      : `${doneSteps} of ${RM.length} steps done. Now on step ${stepIdx(curStep) + 1}: <b>${esc(curStep.title)}</b> (${E.TENSE[curStep.t].name}). Click a step to practise it.`;
    $('#road-strip').innerHTML = RM.map((st, i) => { const pr = stepProgress(st);
      return `<button class="rs ${st.id === curStep.id ? 'cur' : ''}" data-rstep="${st.id}" title="${i + 1}. ${esc(st.title)} (${E.TENSE[st.t].name}, ~${st.lvl}): ${pr.solid}/${pr.n} solid"
        style="background:${pr.frac ? heat(pr.frac) : 'var(--surface2)'};color:${pr.frac > .55 ? '#fff' : 'inherit'}">${pr.done ? '✓' : i + 1}</button>`; }).join('');

    // phrases roadmap, and accuracy on sentences seen for the first time vs seen before
    const phCur = phStep(S.phStep), phDoneN = PS.filter((st) => ph().done[st.id]).length;
    const M = Object.values(ph().m).reduce((a, m) => ({ fn: a.fn + m.fn, fc: a.fc + m.fc, rn: a.rn + m.rn, rc: a.rc + m.rc }), { fn: 0, fc: 0, rn: 0, rc: 0 });
    const pct = (c, n) => n ? Math.round(100 * c / n) + '%' : '–';
    const gap = M.fn >= 15 && M.rn >= 15 && M.rc / M.rn - M.fc / M.fn > 0.15;
    $('#ph-psummary').innerHTML = (phDoneN === PS.length ? 'All Phrases steps done.' : `${phDoneN} of ${PS.length} steps done. Now on step ${phIdx(phCur) + 1}: <b>${esc(phCur.title)}</b>. Click a step to practise it.`)
      + (M.fn ? ` Sentences met for the first time: <b>${pct(M.fc, M.fn)}</b> right (${M.fn}); met before: <b>${pct(M.rc, M.rn)}</b> (${M.rn}).` : '')
      + (gap ? ' <span class="warn">Much better on sentences you have seen: you may be remembering them rather than applying the rule.</span>' : '');
    $('#ph-strip').innerHTML = PS.map((st, i) => { const pr = phProgress(st), m = ph().m[st.id];
      return `<button class="rs ${st.id === phCur.id ? 'cur' : ''}" data-prstep="${st.id}" title="${i + 1}. ${esc(st.title)} (~${st.lvl}): ${pr.done ? 'done' : `${pr.right} of last ${pr.n} right`}${m ? ` · first time ${pct(m.fc, m.fn)}, seen before ${pct(m.rc, m.rn)}` : ''}"
        style="background:${pr.frac ? heat(pr.frac) : 'var(--surface2)'};color:${pr.frac > .55 ? '#fff' : 'inherit'}">${pr.done ? '✓' : i + 1}</button>`; }).join('');
    const slips = Object.entries(ph().x || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
    $('#ph-slips').innerHTML = slips.length ? `Your most common slips: ${slips.map(([k, n]) => `<span class="slip">${esc(slipName(k))} <b>×${n}</b></span>`).join(' · ')}` : '';

    // level × tense: mastered forms out of all forms
    const tot = {}, mas = {}, seenF = {};
    for (const v of VERBS) for (const t of E.TENSES) { const k = v.l + '|' + t.id; tot[k] = (tot[k] || 0) + E.persons(v, t.id).length; }
    for (const [k, i] of entries) {
      const [vi, t] = k.split('|'); const v = E.verb(vi); if (!v) continue;
      const kk = v.l + '|' + t; seenF[kk] = (seenF[kk] || 0) + 1; if (i.b >= MAX_BOX) mas[kk] = (mas[kk] || 0) + 1;
    }
    let g = `<div></div>${E.TENSES.map((t) => `<div class="h" title="${t.name}"><span class="long">${t.short}</span><span class="abbr">${t.abbr}</span></div>`).join('')}`;
    E.LEVELS.forEach((L, l) => {
      g += `<div class="v">${L} <small class="muted">${VERBS.filter((v) => v.l === l).length}</small></div>`;
      for (const t of E.TENSES) {
        const k = l + '|' + t.id, m = mas[k] || 0, s = seenF[k] || 0, frac = m / tot[k];
        g += `<button class="c" data-glevel="${l}" data-gtense="${t.id}" title="${L} · ${t.name}: ${m} mastered, ${s} practised, of ${tot[k].toLocaleString()} forms"
          style="background:${s ? heat(Math.min(1, frac * 4)) : 'var(--surface2)'}">${s ? (frac < 0.1 && m ? (100 * frac).toFixed(1) : Math.round(100 * frac)) + '%' : '·'}</button>`;
      }
    });
    $('#level-grid').innerHTML = g;
    $('#tense-key').innerHTML = E.TENSES.map((t) => `<b>${t.abbr}</b> ${t.name.toLowerCase()}`).join(' · ') + ' (the last four are literary).';

    // practised verbs
    const vs = [...verbsSeen.entries()].sort((a, b) => b[1] - a[1]).map(([vi]) => vi);
    const showN = heatAll ? vs.length : 25;
    let h = `<div></div>${E.TENSES.map((t) => `<div class="h" title="${t.name}"><span class="long">${t.short}</span><span class="abbr">${t.abbr}</span></div>`).join('')}`;
    for (const vi of vs.slice(0, showN)) {
      const v = E.verb(vi);
      h += `<div class="v"><a href="#" data-goref="${esc(vi)}">${esc(vi)}</a> <span class="lvl-badge l${v.l}">${E.LEVELS[v.l]}</span></div>`;
      for (const t of E.TENSES) {
        const m = cellMastery(vi, t.id), na = !E.persons(v, t.id).length;
        h += na ? `<div class="c na">–</div>` : `<button class="c" data-v="${esc(vi)}" data-t="${t.id}" title="${esc(vi)}, ${t.name}"
          style="background:${m !== null ? heat(m) : 'var(--surface2)'};color:${m > .55 ? '#fff' : 'inherit'}">${m !== null ? Math.round(m * 100) + '%' : '·'}</button>`;
      }
    }
    $('#heatmap').innerHTML = vs.length ? h : '<p class="muted">Nothing yet. Start in Pratique or Tableau.</p>';
    $('#heat-more').hidden = vs.length <= 25 || heatAll;
    $('#heat-more').textContent = `Show all ${vs.length} verbs`;

    renderTrend();

    const weak = entries.filter(([k, i]) => i.w > 0 && E.verb(k.split('|')[0]))
      .sort((a, b) => (b[1].w ** 2 / (b[1].c + b[1].w)) - (a[1].w ** 2 / (a[1].c + a[1].w))).slice(0, 10);
    $('#weak').innerHTML = weak.length ? weak.map(([k, i]) => { const [vi, t, p] = k.split('|'); const v = E.verb(vi); const c = E.conj(v, t, +p);
      return c ? `<li>${esc(E.full(v, t, +p, c.disp))} <small>${esc(vi)} · ${E.TENSE[t].name} · ${i.w}✗ ${i.c}✓</small></li>` : ''; }).join('')
      : '<li class="muted" style="list-style:none;margin-left:-1.2rem">No misses yet.</li>';
  }
  $('#view-progress').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v],[data-glevel],[data-goref],[data-rstep],[data-prstep]'); if (!b) return;
    e.preventDefault();
    if (b.dataset.prstep) { selectPhStep(b.dataset.prstep); pq = null; show('phrases'); return; }
    if (b.dataset.rstep) { S.mode = 'roadmap'; selectStep(b.dataset.rstep); saveS(); renderSettings(); show('drill'); nextQ(); return; }
    if (b.dataset.goref) { refVerb = b.dataset.goref; show('ref'); return; }
    if (b.dataset.glevel !== undefined) {
      S.mode = 'level'; S.levels = [+b.dataset.glevel]; S.tenses = [b.dataset.gtense]; saveS(); renderSettings(); show('drill'); nextQ(); return;
    }
    show('table'); newTableau(b.dataset.v, b.dataset.t);
  });
  $('#heat-more').addEventListener('click', () => { heatAll = true; renderProgress(); });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Erase all your progress in this browser? This cannot be undone.')) return;
    P = { items: {}, days: {} }; saveP(); renderProgress();
  });
  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ app: 'conjugaison', v: 2, progress: P, settings: S })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); const ts = new Date(), p2 = (n) => String(n).padStart(2, '0'); a.download = `conjugaison-progress-${dayStr(ts)}-${p2(ts.getHours())}${p2(ts.getMinutes())}${p2(ts.getSeconds())}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      const np = d.progress || d;
      if (typeof np.items !== 'object') throw new Error('bad file');
      if (!confirm('Replace the current progress with the imported file?')) return;
      P = { items: np.items || {}, days: np.days || {}, ph: np.ph || undefined }; saveP();
      if (d.settings && typeof d.settings === 'object') { Object.assign(S, d.settings); saveS(); renderSettings(); }
      renderProgress();
    } catch { alert('That file does not look like a Conjugaison backup.'); }
    e.target.value = '';
  });

  // ---------- settings page ----------
  function renderSettingsPage() {
    document.querySelectorAll('[data-set]').forEach((el) => {
      const k = el.dataset.set;
      if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = String(S[k]);
    });
    $('#rate-val').textContent = S.rate.toFixed(2) + '×';
    if (!canSpeak) $('#voice-note').textContent = 'This browser cannot speak (no speech synthesis support).';
    loadVoices();
  }
  $('#view-settings').addEventListener('input', (e) => {
    const el = e.target, k = el.dataset.set;
    if (k) {
      S[k] = el.type === 'checkbox' ? el.checked : (el.type === 'range' || k === 'nextDelay') ? +el.value : el.value;
      if (k === 'rate') $('#rate-val').textContent = S.rate.toFixed(2) + '×';
    } else if (el.id === 'voice') S.voice = el.value;
    saveS(); keyHints(); applyAccentButtons();
  });
  $('#voice-test').addEventListener('click', () => speak('Bonjour ! Je vais apprendre le français.'));

  // ---------- over time: accuracy, answers and mastered forms per day (three aligned panels, one shared x-axis) ----------
  let trendDays = 30;
  function trendData(nDays) {
    const out = [], d = new Date(); d.setDate(d.getDate() - nDays + 1);
    // mastered count carries forward from the last day that recorded one
    let lastM = null;
    const before = Object.keys(P.days).filter((k) => k < dayStr(d)).sort();
    for (const k of before) if (P.days[k].m !== undefined) lastM = P.days[k].m;
    for (let i = 0; i < nDays; i++) {
      const k = dayStr(d), x = P.days[k];
      if (x?.m !== undefined) lastM = x.m;
      out.push({ k, date: new Date(d), n: x?.n || 0, c: x?.c || 0, acc: x?.n ? x.c / x.n : null, m: lastM });
      d.setDate(d.getDate() + 1);
    }
    if (out.length && out[out.length - 1].k === dayStr()) out[out.length - 1].m = countMastered();
    return out;
  }
  function renderTrend() {
    document.querySelectorAll('#trend-range button').forEach((b) => b.classList.toggle('on', +b.dataset.range === trendDays));
    const el = $('#trend'), data = trendData(trendDays);
    if (!data.some((x) => x.n)) { el.innerHTML = '<p class="muted">Practise a little and your daily accuracy will show up here.</p>'; return; }
    const W = Math.max(300, el.clientWidth || 600), L = 40, R = 10, bw = (W - L - R) / data.length;
    const X = (i) => L + bw * (i + 0.5);
    const panels = [
      { id: 'acc', h: 120, title: 'Accuracy', max: 1, fmt: (v) => Math.round(v * 100) + '%', ticks: [0, 0.5, 1] },
      { id: 'n', h: 70, title: 'Answers', max: Math.max(10, ...data.map((x) => x.n)) },
      { id: 'm', h: 90, title: 'Forms mastered', max: Math.max(10, ...data.map((x) => x.m || 0)) },
    ];
    for (const p of panels) if (!p.ticks) { p.ticks = [0, p.max]; p.fmt = (v) => Math.round(v).toLocaleString(); }
    let y0 = 0, svg = '';
    const GAP = 36;
    for (const p of panels) {
      p.top = y0 + 18; p.bottom = p.top + p.h; y0 = p.bottom + GAP - 18;
      const Y = (v) => p.bottom - (v / p.max) * p.h;
      svg += `<text x="${L}" y="${p.top - 6}" class="tr-title">${p.title}</text>`;
      for (const t of p.ticks) svg += `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" class="tr-grid"/><text x="${L - 6}" y="${Y(t) + 4}" class="tr-tick" text-anchor="end">${p.fmt(t)}</text>`;
      if (p.id === 'acc') {
        const pts = data.map((x, i) => x.acc === null ? null : [X(i), Y(x.acc)]).filter(Boolean);
        if (pts.length > 1) svg += `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" class="tr-line"/>`;
        svg += pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" class="tr-dot"/>`).join('');
      } else if (p.id === 'n') {
        const w = Math.max(2, Math.min(18, bw - 2));
        svg += data.map((x, i) => x.n ? `<path d="${barPath(X(i) - w / 2, Y(x.n), w, p.bottom - Y(x.n))}" class="tr-bar"/>` : '').join('');
      } else {
        const pts = data.map((x, i) => x.m === null ? null : [X(i), Y(x.m)]).filter(Boolean);
        if (pts.length > 1) svg += `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" class="tr-line good"/>`;
        else if (pts.length) svg += `<circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="4" class="tr-dot good"/>`;
      }
    }
    const H = panels[panels.length - 1].bottom + 22;
    // x labels: first, middle, today
    const fmtD = (dt) => dt.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    for (const i of [0, Math.floor(data.length / 2)]) svg += `<text x="${X(i)}" y="${H - 6}" class="tr-tick" text-anchor="middle">${fmtD(data[i].date)}</text>`;
    svg += `<text x="${X(data.length - 1)}" y="${H - 6}" class="tr-tick" text-anchor="end">today</text>`;
    svg += `<line id="tr-cross" class="tr-cross" y1="${panels[0].top}" y2="${panels[panels.length - 1].bottom}" visibility="hidden"/>`;
    el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Accuracy, answers and forms mastered per day">${svg}</svg><div class="tr-tip" hidden></div>`;
    const s = el.querySelector('svg'), tip = el.querySelector('.tr-tip'), cross = el.querySelector('#tr-cross');
    s.addEventListener('mousemove', (e) => {
      const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(data.length - 1, Math.floor((e.clientX - r.left - L) / bw)));
      const x = data[i];
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('visibility', 'visible');
      tip.innerHTML = `<b>${x.date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</b><br>`
        + (x.n ? `${Math.round(100 * x.acc)}% right · ${x.c} of ${x.n} answers` : 'no practice') + (x.m !== null ? `<br>${x.m.toLocaleString()} forms mastered` : '');
      tip.hidden = false;
      const left = X(i) + 12 + 170 > W ? X(i) - 182 : X(i) + 12;
      tip.style.left = left + 'px'; tip.style.top = (e.clientY - r.top - 20) + 'px';
    });
    s.addEventListener('mouseleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); });
  }
  // A bar with 4px rounded top corners, square at the baseline.
  function barPath(x, y, w, h) {
    const r = Math.min(4, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }
  $('#trend-range').addEventListener('click', (e) => { const b = e.target.closest('[data-range]'); if (!b) return; trendDays = +b.dataset.range; renderTrend(); });
  window.addEventListener('resize', () => { if (current === 'progress') renderTrend(); });

  // ---------- navigation ----------
  let current = null;
  function show(view) {
    if (current === 'drill' && view !== 'drill') cancelAuto();
    if (current === 'phrases' && view !== 'phrases') cancelPAuto();
    current = view;
    document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + view));
    $('#settings').classList.toggle('hidden', !(view === 'drill' || view === 'table'));
    renderBanner();
    if (view === 'drill') (answered || !cur ? nextQ() : $('#d-input').focus());
    if (view === 'table' && !tab) newTableau();
    if (view === 'phrases') { if (pAnswered || !pq || pq.inst.frame.step !== S.phStep && !pq.review) nextP(); else { renderPhRoad(); $('#p-form input')?.focus(); } }
    if (view === 'ref') { renderRef(); renderBrowse(); }
    if (view === 'progress') renderProgress();
    if (view === 'settings') renderSettingsPage();
    history.replaceState(null, '', '#' + view);
  }
  document.querySelector('.tabs').addEventListener('click', (e) => { const v = e.target.dataset.view; if (v) show(v); });

  selectStep(S.step);
  renderSettings();
  if (!localStorage.getItem(LS_S)) $('#settings').open = true;
  const initial = location.hash.slice(1);
  keyHints();
  show(['drill', 'table', 'phrases', 'ref', 'progress', 'settings'].includes(initial) ? initial : 'drill');
})();
