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
    mode: 'level', levels: [0], cats: Object.keys(E.CATS), pron: true,
    list: [...KEY13], tenses: E.TENSES.map((t) => t.id), strict: true,
  }, load(LS_S, {}));
  S.list = S.list.filter((i) => E.verb(i));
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
    if (cands.some((c) => forms.includes(c))) return 'ok';
    const sf = forms.map(strip);
    if (cands.some((c) => sf.includes(strip(c)))) return 'accent';
    return 'no';
  }

  // ---------- progress ----------
  function record(k, ok) {
    const it = P.items[k] || { b: 0, c: 0, w: 0, t: 0 };
    if (ok) { it.c++; it.b = Math.min(MAX_BOX, it.b + 1); } else { it.w++; it.b = 0; }
    it.t = Date.now();
    P.items[k] = it;
    const d = dayStr();
    P.days[d] ||= { n: 0, c: 0 };
    P.days[d].n++; if (ok) P.days[d].c++;
    saveP();
  }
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

  // ---------- selection ----------
  function poolVerbs() {
    if (S.mode === 'list') return S.list.map(E.verb).filter(Boolean).sort((a, b) => a.r - b.r);
    const lv = new Set(S.levels), cats = new Set(S.cats);
    return VERBS.filter((v) => lv.has(v.l) && cats.has(v.c) && (S.pron || !v.s));
  }
  const tenseList = () => E.TENSES.map((t) => t.id).filter((t) => S.tenses.includes(t));

  // ---------- settings UI ----------
  function renderSettings() {
    document.querySelectorAll('#mode button').forEach((b) => b.classList.toggle('on', b.dataset.mode === S.mode));
    $('#by-level').hidden = S.mode !== 'level';
    $('#by-list').hidden = S.mode !== 'list';
    $('#list-count').textContent = `(${S.list.length})`;
    const cats = new Set(S.cats);
    const count = (l) => VERBS.filter((v) => v.l === l && cats.has(v.c) && (S.pron || !v.s)).length;
    $('#level-chips').innerHTML = E.LEVELS.map((L, l) =>
      `<button class="chip ${S.levels.includes(l) ? 'on' : ''}" data-level="${l}">${L} <small>${count(l)}</small></button>`).join('');
    $('#cat-chips').innerHTML = Object.entries(E.CATS).map(([c, name]) =>
      `<button class="chip ${S.cats.includes(c) ? 'on' : ''}" data-cat="${c}">${name}</button>`).join('')
      + `<button class="chip ${S.pron ? 'on' : ''}" data-pron="1">se + verb (pronominal)</button>`;
    $('#list-chips').innerHTML = S.list.length
      ? S.list.map((i) => `<span class="chip on removable">${esc(i)}<button data-remove="${esc(i)}" aria-label="Remove ${esc(i)}">×</button></span>`).join('')
      : '<span class="muted small">Empty. Add verbs below.</span>';
    $('#tense-chips').innerHTML = E.TENSES.map((t) => `<button class="chip ${S.tenses.includes(t.id) ? 'on' : ''}" data-tense="${t.id}">${t.name}</button>`).join('');
    $('#strict').checked = S.strict;
    const n = poolVerbs().length;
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
    else if (d.level) { const n = toggle(S.levels, +d.level); if (n.length) S.levels = n; }
    else if (d.cat) { const n = toggle(S.cats, d.cat); if (n.length) S.cats = n; }
    else if (d.pron) S.pron = !S.pron;
    else if (d.tense) { const n = toggle(S.tenses, d.tense); if (n.length) S.tenses = n; }
    else if (d.remove) S.list = S.list.filter((i) => i !== d.remove);
    else if (b.id === 'preset-13') S.list = [...KEY13];
    else if (b.id === 'list-clear') S.list = [];
    else return;
    e.preventDefault();
    settingsChanged();
  });
  function addToList(id) {
    if (!E.verb(id)) return false;
    if (!S.list.includes(id)) S.list.push(id);
    S.mode = 'list';
    settingsChanged();
    return true;
  }
  $('#list-add').addEventListener('change', (e) => { if (addToList(e.target.value.trim())) e.target.value = ''; });
  $('#list-add').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); if (addToList(e.target.value.trim())) e.target.value = ''; }
  });
  $('#strict').addEventListener('change', (e) => { S.strict = e.target.checked; saveS(); });

  // ---------- accent keys ----------
  const ACC = ['é', 'è', 'ê', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û', 'ù', 'ë', 'œ'];
  let lastInput = null;
  document.querySelectorAll('.accents').forEach((el) => {
    el.innerHTML = ACC.map((c) => `<button type="button" data-ch="${c}" tabindex="-1">${c}</button>`).join('');
    el.addEventListener('mousedown', (e) => e.preventDefault());
    el.addEventListener('click', (e) => {
      const ch = e.target.dataset.ch; const inp = lastInput;
      if (!ch || !inp || inp.readOnly) return;
      const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? s;
      inp.value = inp.value.slice(0, s) + ch + inp.value.slice(en);
      inp.setSelectionRange(s + 1, s + 1); inp.focus();
    });
  });
  document.addEventListener('focusin', (e) => { if (e.target.classList?.contains('answer')) lastInput = e.target; });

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
      for (const t of tenses) for (const p of E.persons(v, t)) {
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
    const inPool = new Set(verbs.map((v) => v.i)), tset = new Set(tenses);
    const seen = [], w = [];
    let weak = 0;
    for (const [k, it] of Object.entries(P.items)) {
      const [vi, t, p] = k.split('|');
      if (!inPool.has(vi) || !tset.has(t) || recent.includes(k)) continue;
      if (!E.persons(E.verb(vi), t).includes(+p)) continue;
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

  function nextQ() {
    cur = pickItem(); answered = false;
    const inp = $('#d-input');
    if (!cur) { $('#d-pron').textContent = ''; $('#d-feedback').textContent = 'Nothing to practise: pick at least one verb in the settings above.'; return; }
    setMeta('d', cur.v, cur.t);
    $('#d-pron').textContent = E.pronoun(cur.v, cur.t, cur.p);
    inp.value = ''; inp.className = 'answer'; inp.readOnly = false;
    $('#d-feedback').innerHTML = '';
    $('#d-check').textContent = 'Vérifier'; $('#d-skip').hidden = false;
    inp.focus();
  }

  function checkDrill(giveUp) {
    if (!cur) return;
    if (answered) { nextQ(); return; }
    const inp = $('#d-input');
    const c = E.conj(cur.v, cur.t, cur.p);
    const g = giveUp ? 'no' : grade(inp.value, c.acc);
    if (g === 'empty') { inp.focus(); return; }
    const ok = g === 'ok' || (g === 'accent' && !S.strict);
    record(cur.k, ok);
    sess.n++; if (ok) { sess.c++; sess.streak++; } else sess.streak = 0;
    $('#s-score').textContent = `${sess.c} / ${sess.n}`; $('#s-streak').textContent = sess.streak;
    inp.className = 'answer ' + (ok ? 'ok' : 'bad'); inp.readOnly = true;
    let verdict;
    if (g === 'ok') verdict = `<span class="verdict ok">✓ Correct</span>`;
    else if (g === 'accent') verdict = `<span class="verdict warn">${ok ? '✓ Almost:' : '✗ Check the accents:'}</span>`;
    else verdict = `<span class="verdict bad">${giveUp ? 'Answer:' : '✗ Not quite:'}</span>`;
    $('#d-feedback').innerHTML = `${verdict} <span class="full">${esc(E.full(cur.v, cur.t, cur.p, c.disp))}</span>
      <span class="muted small"> · level ${P.items[cur.k].b}/${MAX_BOX}</span>
      ${g === 'ok' ? '' : explain(cur.v, cur.t)}`;
    $('#d-check').textContent = 'Suivant →'; $('#d-skip').hidden = true;
    answered = true;
    $('#d-check').focus();
  }
  $('#d-form').addEventListener('submit', (e) => { e.preventDefault(); checkDrill(false); });
  $('#d-check').addEventListener('click', () => checkDrill(false));
  $('#d-skip').addEventListener('click', () => checkDrill(true));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && current === 'drill' && answered && document.activeElement !== $('#d-check')) { e.preventDefault(); nextQ(); }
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
    const seen = [...cells].map((c) => c.split('|')).filter(([vi, t]) => E.persons(E.verb(vi), t).length);
    if (seen.length && Math.random() < 0.5) {
      const w = seen.map(([vi, t]) => (1.1 - cellMastery(vi, t)) ** 2);
      const [vi, t] = weightedPick(seen, w);
      return { v: E.verb(vi), t };
    }
    const fresh = [];
    for (const v of verbs) {
      const ts = tenses.filter((t) => E.persons(v, t).length && cellMastery(v.i, t) === null && !(tab && tab.v === v && tab.t === t));
      if (ts.length) fresh.push({ v, t: rand(ts) });
      if (fresh.length >= 4) break;
    }
    if (fresh.length) return rand(fresh);
    const all = verbs.flatMap((v) => tenses.filter((t) => E.persons(v, t).length).map((t) => ({ v, t })));
    return all.length ? rand(all) : null;
  }
  function newTableau(vi, t) {
    tab = vi ? { v: E.verb(vi), t } : pickTableau();
    tabChecked = false;
    if (!tab) { $('#t-form').innerHTML = ''; $('#t-feedback').textContent = 'Nothing to practise: pick at least one verb in the settings above.'; return; }
    setMeta('t', tab.v, tab.t);
    $('#t-form').innerHTML = E.persons(tab.v, tab.t).map((p) => `
      <span>${esc(E.pronoun(tab.v, tab.t, p))}</span>
      <input class="answer" data-p="${p}" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="${esc(E.pronoun(tab.v, tab.t, p))}">
      <span class="fix" data-fix="${p}"></span>`).join('') + '<button type="submit" hidden></button>';
    $('#t-feedback').innerHTML = '';
    $('#t-check').textContent = 'Vérifier';
    $('#t-form input')?.focus();
  }
  function checkTableau() {
    if (!tab) return;
    if (tabChecked) { newTableau(); return; }
    let right = 0; const inputs = $('#t-form').querySelectorAll('input');
    inputs.forEach((inp) => {
      const p = +inp.dataset.p, c = E.conj(tab.v, tab.t, p);
      const g = grade(inp.value, c.acc);
      const ok = g === 'ok' || (g === 'accent' && !S.strict);
      record(key(tab.v.i, tab.t, p), ok);
      if (ok) right++;
      inp.className = 'answer ' + (ok ? 'ok' : 'bad'); inp.readOnly = true;
      $(`[data-fix="${p}"]`).textContent = g === 'ok' ? '' : (g === 'accent' && !S.strict ? '≈ ' : '→ ') + c.disp;
    });
    const n = inputs.length;
    $('#t-feedback').innerHTML = `<span class="verdict ${right === n ? 'ok' : right >= n * 0.66 ? 'warn' : 'bad'}">${right}/${n} correct</span>
      ${right < n ? explain(tab.v, tab.t) : ''}`;
    $('#t-check').textContent = 'Suivant →'; tabChecked = true;
    $('#t-check').focus();
  }
  $('#t-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = [...$('#t-form').querySelectorAll('input')];
    const i = inputs.indexOf(document.activeElement);
    if (!tabChecked && i >= 0 && i < inputs.length - 1) inputs[i + 1].focus(); else checkTableau();
  });
  $('#t-check').addEventListener('click', checkTableau);
  $('#t-next').addEventListener('click', () => newTableau());

  // ---------- verbs (reference + browse) ----------
  let refVerb = 'être';
  const heat = (m) => `color-mix(in oklab, var(--good) ${Math.round(15 + m * 85)}%, var(--surface2))`;
  function renderRef() {
    const v = E.verb(refVerb);
    const dot = (k) => { const it = P.items[k]; return it ? `<span class="lvl" title="level ${it.b}/5" style="background:${heat(it.b / MAX_BOX)}"></span>` : ''; };
    const inList = S.list.includes(v.i);
    const aux = v.s ? 'être (pronominal)' : v.a === 'e' ? 'être' : v.a === 'b' ? 'être or avoir' : 'avoir';
    $('#ref-body').innerHTML = `
      <div class="ref-head">
        <div><h2>${esc(v.i)} ${levelBadge(v)}</h2>
          <div class="muted">${esc(v.g)} · ${esc(E.CATS[v.c])} · aux. ${aux} · participle <b>${esc(E.participles(v)[0])}</b>
          ${E.modelOf(v) !== E.baseInf(v) ? ` · like <a href="#" data-ref="${esc(E.modelOf(v))}">${esc(E.modelOf(v))}</a>` : ''} · #${v.r} by frequency</div></div>
        <div class="actions">
          <button class="ghost" data-toggle-list="${esc(v.i)}">${inList ? '✓ In my verbs' : '+ Add to my verbs'}</button>
          <button class="primary" data-practise="${esc(v.i)}">Practise</button>
        </div>
      </div>
      ${v.note ? `<div class="note">${esc(v.note)}</div>` : ''}
      <div class="ref-grid">${E.TENSES.map((t) => {
        const ps = E.persons(v, t.id);
        if (!ps.length) return '';
        return `<div class="card"><button class="badge t-${t.id}" data-tab="${esc(v.i)}|${t.id}" title="Practise this table">${t.name}</button>
          <table>${ps.map((p) => { const c = E.conj(v, t.id, p); const f = E.full(v, t.id, p, c.disp);
            const pr = E.pronoun(v, t.id, p);
            const [a, b] = t.id === 'imper' ? [pr, f] : f.startsWith(pr + ' ') ? [pr, f.slice(pr.length + 1)] : [pr.replace(/je$/, "j'"), f.slice(pr.replace(/je$/, "j'").length)];
            return `<tr><td>${esc(a)}</td><td>${esc(b)}${dot(key(v.i, t.id, p))}</td></tr>`; }).join('')}</table>
          <div class="mini">${esc(t.rule)}</div></div>`; }).join('')}
      </div>`;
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
      return `<button class="bverb ${S.list.includes(v.i) ? 'mine' : ''}" data-ref="${esc(v.i)}" ${style} title="${esc(v.g)}">${esc(v.i)}<small>${esc(v.g)}</small></button>`;
    }).join('') || '<p class="muted">No verbs.</p>';
    $('#browse-more').hidden = list.length <= browseShown;
    $('#browse-more').textContent = `Show more (${list.length - browseShown} left)`;
  }
  $('#view-ref').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ref],[data-toggle-list],[data-practise],[data-tab],[data-blevel]');
    if (!b) return;
    e.preventDefault();
    const d = b.dataset;
    if (d.ref) { refVerb = d.ref; renderRef(); $('#ref-body').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (d.toggleList) {
      S.list = S.list.includes(d.toggleList) ? S.list.filter((i) => i !== d.toggleList) : [...S.list, d.toggleList];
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
    $('#stats').innerHTML = stat(mastered.toLocaleString(), 'forms mastered')
      + stat(verbsSeen.size.toLocaleString(), `verbs practised (of ${VERBS.length.toLocaleString()})`)
      + stat(c + w ? Math.round(100 * c / (c + w)) + '%' : '–', `accuracy (${(c + w).toLocaleString()} answers)`)
      + stat(P.days[dayStr()]?.n || 0, 'answers today')
      + stat(streak, streak === 1 ? 'day streak' : 'days streak');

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

    const days = []; const dd = new Date(); dd.setDate(dd.getDate() - 13);
    for (let i = 0; i < 14; i++) { days.push(dayStr(dd)); dd.setDate(dd.getDate() + 1); }
    const max = Math.max(1, ...days.map((k) => P.days[k]?.n || 0));
    $('#days').innerHTML = days.map((k) => { const x = P.days[k] || { n: 0, c: 0 };
      return `<div class="bar" title="${k}: ${x.n} answers, ${x.c} correct"><i style="height:${100 * x.n / max}%"></i></div>`; }).join('');
    $('#days-axis').innerHTML = `<span>${days[0].slice(5)}</span><span>today</span>`;

    const weak = entries.filter(([k, i]) => i.w > 0 && E.verb(k.split('|')[0]))
      .sort((a, b) => (b[1].w ** 2 / (b[1].c + b[1].w)) - (a[1].w ** 2 / (a[1].c + a[1].w))).slice(0, 10);
    $('#weak').innerHTML = weak.length ? weak.map(([k, i]) => { const [vi, t, p] = k.split('|'); const v = E.verb(vi); const c = E.conj(v, t, +p);
      return c ? `<li>${esc(E.full(v, t, +p, c.disp))} <small>${esc(vi)} · ${E.TENSE[t].name} · ${i.w}✗ ${i.c}✓</small></li>` : ''; }).join('')
      : '<li class="muted" style="list-style:none;margin-left:-1.2rem">No misses yet.</li>';
  }
  $('#view-progress').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v],[data-glevel],[data-goref]'); if (!b) return;
    e.preventDefault();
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
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `conjugaison-progress-${dayStr()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      const np = d.progress || d;
      if (typeof np.items !== 'object') throw new Error('bad file');
      if (!confirm('Replace the current progress with the imported file?')) return;
      P = { items: np.items || {}, days: np.days || {} }; saveP();
      if (d.settings && typeof d.settings === 'object') { Object.assign(S, d.settings); saveS(); renderSettings(); }
      renderProgress();
    } catch { alert('That file does not look like a Conjugaison backup.'); }
    e.target.value = '';
  });

  // ---------- navigation ----------
  let current = null;
  function show(view) {
    current = view;
    document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + view));
    $('#settings').classList.toggle('hidden', !(view === 'drill' || view === 'table'));
    if (view === 'drill') (answered || !cur ? nextQ() : $('#d-input').focus());
    if (view === 'table' && !tab) newTableau();
    if (view === 'ref') { renderRef(); renderBrowse(); }
    if (view === 'progress') renderProgress();
    history.replaceState(null, '', '#' + view);
  }
  document.querySelector('.tabs').addEventListener('click', (e) => { const v = e.target.dataset.view; if (v) show(v); });

  renderSettings();
  if (!localStorage.getItem(LS_S)) $('#settings').open = true;
  const initial = location.hash.slice(1);
  show(['drill', 'table', 'ref', 'progress'].includes(initial) ? initial : 'drill');
})();
