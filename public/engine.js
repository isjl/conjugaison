// Conjugation engine: builds any form from verbs.json (Verbiste templates + curated flags).
// Works in the browser (window.Engine) and in Node (module.exports) for tests.
(function (root) {
  const PERSONS = ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'];
  const REFL = ['me', 'te', 'se', 'nous', 'vous', 'se'];
  const IMPER_P = [1, 3, 4];       // impératif persons: tu, nous, vous
  const IMPER_REFL = ['toi', 'nous', 'vous'];
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const CATS = {
    er: 'Regular -er', er2: '-er with spelling change', ir: 'Regular -ir (finir)',
    re: 'Regular -re (rendre)', irr: 'Irregular',
  };

  const TENSES = [
    { id: 'present', abbr: 'PR', short: 'Présent', name: 'Présent', en: 'present',
      rule: '-er: -e, -es, -e, -ons, -ez, -ent. -ir like finir: -is, -is, -it, -issons, -issez, -issent. -re like rendre: -s, -s, –, -ons, -ez, -ent. Irregular verbs: learn the six forms by heart.',
      use: '<b>Use for</b> what is true now or in general (<i>j\'habite à Lyon</i>), habits (<i>je cours le matin</i>), what is happening right now: there is no separate “-ing” form (<i>je mange</i> = I eat / I\'m eating). With <i>depuis</i>, for something that started in the past and is still going on: <i>j\'apprends le français depuis un an</i>. Also for the near future in speech: <i>je pars demain</i>.' },
    { id: 'pc', abbr: 'PC', short: 'P. composé', name: 'Passé composé', en: 'completed past',
      rule: 'Auxiliary in the présent + past participle. Most verbs take avoir; verbs of movement/change of state and all se-verbs take être, and then the participle agrees with the subject (-e, -s, -es).',
      use: '<b>Use for</b> completed actions and events in the past, especially ones that move a story forward: <i>hier, j\'ai vu Marie, puis on est allés au cinéma</i>. The everyday spoken past; it does the job of both “I did” and “I have done”. Contrast: imparfait for the background, passé composé for what happened.' },
    { id: 'imp', abbr: 'IMP', short: 'Imparfait', name: 'Imparfait', en: 'ongoing / habitual past',
      rule: 'nous-form of the présent minus -ons, + -ais, -ais, -ait, -ions, -iez, -aient. Only être is irregular (ét-).',
      use: '<b>Use for</b> the background of a past story (descriptions, feelings, weather, time: <i>il faisait beau, j\'étais fatigué</i>), past habits (<i>quand j\'étais petit, je jouais au foot</i> = I used to play), and an action in progress when something else happened (<i>je dormais quand il a appelé</i>). Also after <i>si</i> for hypotheses: <i>si j\'avais le temps…</i>' },
    { id: 'pqp', abbr: 'PQP', short: 'P.-q.-parfait', name: 'Plus-que-parfait', en: 'past perfect (had done)',
      rule: 'Auxiliary in the imparfait + past participle: j\'avais fini, j\'étais parti(e). Same auxiliary and agreement rules as the passé composé.',
      use: '<b>Use for</b> an action that happened before another past action: <i>quand je suis arrivé, le film avait commencé</i>. After <i>si</i> for unreal past conditions (<i>si j\'avais su…</i>), and in reported speech for an earlier past: <i>il m\'a dit qu\'il avait fini</i>.' },
    { id: 'fp', abbr: 'FP', short: 'F. proche', name: 'Futur proche', en: 'near future (going to)',
      rule: 'aller in the présent + infinitive. With se-verbs the pronoun goes before the infinitive: je vais me lever.',
      use: '<b>Use for</b> the near or planned future, very common in speech: <i>je vais partir demain</i>, <i>il va pleuvoir</i> (it\'s going to rain). Interchangeable with the futur simple in most everyday sentences.' },
    { id: 'fs', abbr: 'FS', short: 'F. simple', name: 'Futur simple', en: 'future (will)',
      rule: 'Infinitive (drop the final -e of -re verbs) + -ai, -as, -a, -ons, -ez, -ont. Many irregular verbs have a special stem (ser-, aur-, ir-, fer-, pourr-, viendr-...).',
      use: '<b>Use for</b> the future, especially more distant, formal or uncertain: <i>un jour, j\'irai au Japon</i>, promises and predictions. After <i>quand</i>, <i>dès que</i>, <i>lorsque</i> when the action is future, unlike English: <i>quand je serai grand…</i> (when I grow up). In the main clause after <i>si</i> + présent: <i>s\'il pleut, je resterai</i>.' },
    { id: 'fa', abbr: 'FA', short: 'F. antérieur', name: 'Futur antérieur', en: 'future perfect (will have done)',
      rule: 'Auxiliary in the futur simple + past participle: j\'aurai fini, je serai parti(e). For an action completed before another future one, often after quand, dès que, lorsque.',
      use: '<b>Use for</b> an action that will be finished before a point or another action in the future: <i>j\'aurai fini avant midi</i>, <i>quand tu arriveras, je serai parti</i>. Also a guess about the past: <i>il aura oublié</i> (he must have forgotten).' },
    { id: 'cond', abbr: 'CND', short: 'Conditionnel', name: 'Conditionnel présent', en: 'conditional (would)',
      rule: 'Stem of the futur simple + the endings of the imparfait: -ais, -ais, -ait, -ions, -iez, -aient: je parlerais, je serais, je voudrais. Polite requests, wishes, and si + imparfait: si j\'avais le temps, je viendrais.',
      use: '<b>Use for</b> polite requests and wishes (<i>je voudrais un café</i>, <i>pourriez-vous…</i>), advice (<i>tu devrais dormir</i>), hypotheses with <i>si</i> + imparfait (<i>si j\'étais riche, je voyagerais</i>), the future seen from the past (<i>il a dit qu\'il viendrait</i>), and unconfirmed news (<i>le ministre serait malade</i> = is reportedly).' },
    { id: 'condp', abbr: 'CNP', short: 'Cond. passé', name: 'Conditionnel passé', en: 'past conditional (would have done)',
      rule: 'Auxiliary in the conditionnel présent + past participle: j\'aurais dû, elle serait venue. Regrets, and si + plus-que-parfait: si j\'avais su, je serais venu(e).',
      use: '<b>Use for</b> what would have happened: regrets and reproaches (<i>j\'aurais dû le dire</i>, <i>tu aurais pu m\'appeler</i>), and with <i>si</i> + plus-que-parfait for unreal past conditions (<i>si j\'avais su, je serais venu</i>). Also for unconfirmed past news: <i>il y aurait eu trois blessés</i>.' },
    { id: 'subj', abbr: 'SUB', short: 'Subjonctif', name: 'Subjonctif présent', en: 'subjunctive (que...)',
      rule: 'Stem of the ils-form of the présent (ils finissent → finiss-) + -e, -es, -e, -ions, -iez, -ent. nous/vous usually match the imparfait. Irregular: être, avoir, aller, faire, pouvoir, savoir, vouloir, valoir, falloir.',
      use: '<b>Use</b> after <i>que</i> when the main clause expresses wanting or needing (<i>je veux que tu viennes</i>, <i>il faut que je parte</i>), feelings (<i>je suis content que…</i>), doubt (<i>je doute que…</i>, <i>je ne pense pas que…</i>), and after some conjunctions: <i>pour que</i>, <i>avant que</i>, <i>bien que</i>, <i>à moins que</i>. Not after <i>espérer que</i>, <i>penser que</i> (affirmative) or <i>après que</i> (in careful French).' },
    { id: 'subjp', abbr: 'SBP', short: 'Subj. passé', name: 'Subjonctif passé', en: 'past subjunctive (que … ait fait)',
      rule: 'Auxiliary in the subjonctif présent + past participle: que j\'aie fini, qu\'il soit parti. After the same triggers as the subjonctif présent, for an action already completed: je suis content que tu sois venu(e).',
      use: '<b>Use</b> in the same places as the subjonctif présent, for an action already completed: <i>je suis content que tu sois venu</i>, <i>bien qu\'il ait plu, on est sortis</i>, <i>c\'est le meilleur film que j\'aie vu</i>.' },
    { id: 'imper', abbr: 'IMPÉ', short: 'Impératif', name: 'Impératif', en: 'imperative (commands)',
      rule: 'tu, nous and vous forms of the présent without the pronoun. -er verbs (and aller) drop the -s of the tu form: parle !, va !. Irregular: sois, aie, sache, veuille. se-verbs: lève-toi, levons-nous, levez-vous.',
      use: '<b>Use for</b> instructions, orders, advice and invitations: <i>viens !</i>, <i>ferme la porte</i>, <i>allons-y</i>, <i>ne t\'inquiète pas</i>. Soften it with <i>s\'il te plaît</i>, or use a question or the conditionnel to be more polite (<i>tu pourrais fermer la porte ?</i>).' },
    { id: 'ps', abbr: 'PS', short: 'Passé simple', name: 'Passé simple', en: 'literary past', lit: true,
      rule: 'The past of written narrative (novels, history, press). -er: -ai, -as, -a, -âmes, -âtes, -èrent; most -ir/-re: -is, -is, -it, -îmes, -îtes, -irent; many irregulars in -us: je fus, j\'eus, je pus, je sus. Mostly met in the il and ils forms.',
      use: '<b>Recognise in</b> novels, tales, history books and formal writing, where it plays the role of the passé composé: <i>il ouvrit la porte et sortit</i>. Almost never spoken. Paired with the imparfait for the background, just like the passé composé.' },
    { id: 'pa', abbr: 'PA', short: 'P. antérieur', name: 'Passé antérieur', en: 'literary past perfect', lit: true,
      rule: 'Auxiliary in the passé simple + past participle: il eut fini, elle fut partie. Literary, usually after quand, dès que, après que in a passé simple story.',
      use: '<b>Recognise in</b> literary narrative in the passé simple, for an action just completed before another one, usually after <i>quand</i>, <i>dès que</i>, <i>après que</i>, <i>à peine</i>: <i>dès qu\'il eut fini, il partit</i>. In speech you\'d say <i>dès qu\'il a eu fini</i> or just use the passé composé.' },
    { id: 'subji', abbr: 'SBI', short: 'Subj. imparfait', name: 'Subjonctif imparfait', en: 'literary imperfect subjunctive', lit: true,
      rule: 'From the passé simple: tu-form + -se, -ses, ^t, -sions, -siez, -sent: tu parlas → que je parlasse, qu\'il parlât; tu fus → qu\'il fût. Literary; today mostly the il form (qu\'il fût, qu\'il eût).',
      use: '<b>Recognise in</b> classic literature and very formal writing, where a past main verb is followed by a subjonctif: <i>il fallait qu\'il partît</i> (today: <i>qu\'il parte</i>). Mostly met in the il form: <i>qu\'il fût</i>, <i>qu\'il eût</i>, <i>qu\'il fît</i>.' },
    { id: 'pqps', abbr: 'PQS', short: 'P.-q.-p. subj.', name: 'Plus-que-parfait du subjonctif', en: 'literary pluperfect subjunctive', lit: true,
      rule: 'Auxiliary in the subjonctif imparfait + past participle: qu\'il eût fini, qu\'elle fût partie. Literary; also stands in for the conditionnel passé: il eût fallu (= il aurait fallu).',
      use: '<b>Recognise in</b> literary writing as the past of the subjonctif imparfait (<i>bien qu\'il eût fini</i>), and as a stylish stand-in for the conditionnel passé: <i>il eût fallu</i> = il aurait fallu, <i>on eût dit</i> = on aurait dit (you\'d have thought).' },
  ];
  const TENSE = Object.fromEntries(TENSES.map((t) => [t.id, t]));

  let DATA = null, BY_ID = null;
  function init(data) {
    DATA = data;
    PCACHE.clear();
    BY_ID = new Map(data.verbs.map((v) => [v.i, v]));
    return data;
  }
  const verb = (id) => BY_ID.get(id);
  const baseInf = (v) => v.s ? v.i.replace(/^(se |s')/, '') : v.i;
  const modelOf = (v) => v.t.replace(':', '');

  const VOWEL = /^[aeiouyàâäéèêëîïôöûùüœæ]/i;
  const startsVowel = (form, aspirate) => VOWEL.test(form) || (/^h/i.test(form) && !aspirate);

  // Simple-tense forms (array of variants) straight from the template; [] when defective.
  function simple(v, key, idx) {
    const name = v.t, tpl = DATA.templates[name];
    const term = name.slice(name.indexOf(':') + 1);
    const inf = baseInf(v);
    const radical = inf.slice(0, inf.length - term.length);
    return (tpl[key][idx] || []).map((end) => radical + end);
  }
  const AUX = { a: { i: 'avoir', t: ':avoir' }, e: { i: 'être', t: ':être' } };
  // compound tense → tense of its auxiliary
  const COMPOUND = { pc: 'present', pqp: 'imp', fa: 'fs', condp: 'cond', subjp: 'subj', pa: 'ps', pqps: 'subji' };
  const SUBJUNCTIVE = new Set(['subj', 'subjp', 'subji', 'pqps']);

  function participles(v) {
    // [m.sg, m.pl, f.sg, f.pl] — first variant of each
    return [0, 1, 2, 3].map((i) => simple(v, 'pp', i)[0] || '');
  }

  // Agreement patterns for être-compounds, with a compact display form.
  function agreed(v, p) {
    const [ms, mp, fs, fp] = participles(v);
    if (v.n) return { disp: ms, acc: [ms] };   // se demander: no agreement
    const sg = { acc: [...new Set([ms, fs])], disp: fs === ms + 'e' ? ms + '(e)' : fs === ms ? ms : ms + '/' + fs };
    const pl = { acc: [...new Set([mp, fp])], disp: (mp === ms + 's' && fp === ms + 'es') ? ms + '(e)s' : (mp === ms && fp === ms + 'es') ? ms + '(es)' : mp + '/' + fp };
    if (p === 4) {
      const disp = fs === ms + 'e' && mp === ms + 's' ? ms + '(e)(s)' : sg.disp + ' / ' + pl.disp;
      return { disp, acc: [...new Set([...sg.acc, ...pl.acc])] };
    }
    return p >= 3 ? pl : sg;
  }

  function reflexive(v, p, form) {
    if (!v.s) return form;
    const r = REFL[p];
    if ((p === 0 || p === 1 || p === 2 || p === 5) && startsVowel(form, v.h)) return r[0] + "'" + form;
    return r + ' ' + form;
  }

  // Persons that exist for this verb in this tense (impersonal and defective verbs have fewer).
  const PCACHE = new Map();
  function persons(v, t) {
    if (typeof v === 'string') v = verb(v);
    const ck = v.i + '|' + t;
    if (PCACHE.has(ck)) return PCACHE.get(ck);
    let ps = t === 'imper' ? (v.x ? [] : IMPER_P) : v.x ? [2] : [0, 1, 2, 3, 4, 5];
    // compound tenses and the futur proche only for persons the présent has
    if (t === 'fp' || COMPOUND[t]) ps = ps.filter((p) => raw(v, 'present', p));
    ps = ps.filter((p) => raw(v, t, p));
    PCACHE.set(ck, ps);
    return ps;
  }

  function compound(v, p, auxTense) {
    const auxes = v.s ? ['e'] : v.a === 'b' ? ['a', 'e'] : [v.a === 'e' ? 'e' : 'a'];
    const parts = auxes.map((ax) => {
      const aux = simple(AUX[ax], auxTense, p)[0];
      const pp = ax === 'e' ? agreed(v, p) : { disp: participles(v)[0], acc: [participles(v)[0]] };
      return {
        disp: reflexive(v, p, aux + ' ' + pp.disp),
        acc: pp.acc.map((x) => reflexive(v, p, aux + ' ' + x)),
      };
    });
    return { disp: parts.map((x) => x.disp).join(' / '), acc: parts.flatMap((x) => x.acc) };
  }

  // Returns { disp, acc } without the subject pronoun, or null when the form does not exist.
  function conj(v, t, p) {
    if (typeof v === 'string') v = verb(v);
    return persons(v, t).includes(p) ? raw(v, t, p) : null;
  }

  function raw(v, t, p) {
    let forms;
    switch (t) {
      case 'present': forms = simple(v, 'present', p); break;
      case 'imp': forms = simple(v, 'imp', p); break;
      case 'fs': case 'subj': case 'cond': case 'ps': case 'subji': forms = simple(v, t, p); break;
      case 'pc': case 'pqp': case 'fa': case 'condp': case 'subjp': case 'pa': case 'pqps':
        return participles(v)[0] ? compound(v, p, COMPOUND[t]) : null;
      case 'fp': {
        const aller = simple({ i: 'aller', t: ':aller' }, 'present', p)[0];
        const f = aller + ' ' + reflexive(v, p, baseInf(v));
        return { disp: f, acc: [f] };
      }
      case 'imper': {
        const k = IMPER_P.indexOf(p);
        forms = simple(v, 'imper', k);
        if (v.s) forms = forms.map((f) => f + '-' + IMPER_REFL[k]);
        if (!forms.length) return null;
        return { disp: forms.join(' / '), acc: forms };
      }
    }
    if (!forms || !forms.length) return null;
    forms = forms.map((f) => reflexive(v, p, f));
    return { disp: forms.join(' / '), acc: forms };
  }

  // A form for one subject in a sentence (Phrases). Options:
  //   g:  'm' | 'f' — the subject's gender, so être-participles agree (left out: either is accepted)
  //   ax: 'a' | 'e' — the auxiliary, for verbs that take both (sortir la poubelle / sortir); default être
  //   pp: 'ms' | 'mp' | 'fs' | 'fp' — force the participle (agreement with a preceding object)
  //   force: use ax even for a verb that normally takes the other auxiliary (to recognise mistakes)
  // Returns { disp, acc, ax } like conj(), or null.
  function conjFor(v, t, p, o = {}) {
    if (typeof v === 'string') v = verb(v);
    if (!v || !persons(v, t).includes(p)) return null;
    if (!COMPOUND[t]) return { ...raw(v, t, p), ax: null };
    const ax = o.force && o.ax ? o.ax : v.s ? 'e' : v.a === 'a' ? 'a' : v.a === 'e' ? 'e' : (o.ax || 'e');
    const aux = simple(AUX[ax], COMPOUND[t], p)[0];
    const [ms, mp, fs, fp] = participles(v);
    const PP = { ms, mp, fs, fp };
    let pps, disp;
    if (o.pp) pps = [PP[o.pp]];
    else if (ax === 'a' || v.n) pps = [ms];
    else if (o.g && p !== 4) pps = [p >= 3 ? PP[o.g + 'p'] : PP[o.g + 's']];
    else { const a = agreed(v, p); pps = a.acc; disp = reflexive(v, p, aux + ' ' + a.disp); }
    const acc = [...new Set(pps)].map((x) => reflexive(v, p, aux + ' ' + x));
    return { disp: disp || acc.join(' / '), acc, ax };
  }

  // Subject pronoun as shown in prompts ('que je', '(tu)', 'il'...).
  function pronoun(v, t, p) {
    if (t === 'imper') return '(' + PERSONS[p] + ')';
    const s = v.x ? 'il' : PERSONS[p];
    return SUBJUNCTIVE.has(t) ? (/^[ie]/.test(s) ? "qu'" + s : 'que ' + s) : s;
  }

  // Full sentence form, with elision: j'ai, que j'aime, qu'il/elle...
  function full(v, t, p, form) {
    if (t === 'imper') return form;
    const pr = pronoun(v, t, p);
    if (p === 0 && startsVowel(form, v.h)) {
      return pr.replace(/je$/, "j'") + form;
    }
    return pr + ' ' + form;
  }

  const api = { PERSONS, LEVELS, CATS, TENSES, TENSE, COMPOUND, init, verb, conj, conjFor, startsVowel, persons, pronoun, full, baseInf, modelOf, participles,
    get data() { return DATA; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
