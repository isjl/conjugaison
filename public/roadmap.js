// The study roadmap: an ordered list of small steps, each one tense × a handful of verbs.
//
// Ideas behind the order:
// - One representative per conjugation pattern: learn prendre and you can do comprendre,
//   apprendre, reprendre… (the "like" list under each step is computed from the data).
// - Regular patterns first (they cover ~90% of verbs), then the irregulars by frequency.
// - Tenses are interleaved, not done one after another: the futur proche and the passé composé
//   only need aller / avoir / être in the présent plus a participle, so they come early and
//   you can talk about tomorrow and yesterday within the first sessions. The subjonctif,
//   which leans on everything else, comes after the other everyday tenses.
// - Last, the literary tenses (passé simple, passé antérieur, subjonctif imparfait and
//   plus-que-parfait): for reading, so only the il and ils forms are drilled (`persons`).
// - lvl is a rough CEFR level for the step (when the tense and these verbs are usually taught).
// - A step is done when every form in it is "solid": answered right 3 times in a row.
(function (root) {
  const STEPS = [
    { id: 'pr-er', t: 'present', lvl: 'A1', title: 'Regular -er verbs', verbs: ['parler', 'aimer', 'penser', 'trouver', 'donner'],
      tip: 'Nine verbs in ten end in -er and work like this: drop -er, add -e, -es, -e, -ons, -ez, -ent. je, tu, il and ils forms all sound the same.' },
    { id: 'pr-ir', t: 'present', lvl: 'A1', title: 'Regular -ir verbs (like finir)', verbs: ['finir', 'choisir', 'réussir', 'réfléchir'],
      tip: '-is, -is, -it, -issons, -issez, -issent: the plural adds -iss-.' },
    { id: 'pr-re', t: 'present', lvl: 'A1', title: 'Regular -re verbs (like rendre)', verbs: ['attendre', 'entendre', 'rendre', 'répondre', 'perdre'],
      tip: '-s, -s, (nothing), -ons, -ez, -ent: il attend has no ending.' },
    { id: 'pr-big4', t: 'present', lvl: 'A1', title: 'The big four', verbs: ['être', 'avoir', 'aller', 'faire'],
      tip: 'The most used verbs in French, and the building blocks of the passé composé and the futur proche. Learn them by heart.' },
    { id: 'fp', t: 'fp', lvl: 'A1', title: 'Talk about the future', verbs: ['parler', 'finir', 'attendre', 'être', 'avoir', 'faire'],
      tip: 'aller in the présent + infinitive: je vais parler. If you know aller, you know this tense.' },
    { id: 'pc-reg', t: 'pc', lvl: 'A1', title: 'Talk about the past: avoir + regular participles', verbs: ['parler', 'donner', 'finir', 'choisir', 'attendre', 'perdre'],
      tip: 'avoir in the présent + past participle. -er → -é (parlé), -ir → -i (fini), -re → -u (attendu).' },
    { id: 'pr-modal', t: 'present', lvl: 'A1', title: 'Can, want, must, know', verbs: ['pouvoir', 'vouloir', 'devoir', 'savoir'],
      tip: 'Singular peux / veux / dois / sais; a different stem for ils (peuvent, veulent, doivent, savent). Usually followed by an infinitive: je peux venir.' },
    { id: 'pr-irr1', t: 'present', lvl: 'A2', title: 'Irregular patterns I', verbs: ['dire', 'voir', 'venir', 'prendre', 'mettre', 'partir', 'croire'],
      tip: 'Each verb here stands for a family: prendre → comprendre, apprendre; venir → tenir, devenir; mettre → permettre, promettre; partir → sortir, sentir.' },
    { id: 'pc-irr1', t: 'pc', lvl: 'A2', title: 'Irregular past participles I', verbs: ['avoir', 'être', 'faire', 'dire', 'prendre', 'mettre', 'voir', 'pouvoir'],
      tip: 'eu, été, fait, dit, pris, mis, vu, pu. Still avoir + participle; only the participle is new.' },
    { id: 'pc-etre', t: 'pc', lvl: 'A2', title: 'Passé composé with être', verbs: ['aller', 'venir', 'partir', 'arriver', 'rester', 'tomber', 'naître', 'mourir'],
      tip: 'Verbs of movement and change of state take être, and the participle agrees with the subject: elle est allée, ils sont partis.' },
    { id: 'pr-er2', t: 'present', lvl: 'A2', title: '-er verbs with spelling changes', verbs: ['appeler', 'acheter', 'commencer', 'manger', 'payer', 'espérer'],
      tip: 'Same endings as parler, with spelling tweaks that keep the sound: j\'appelle, j\'achète, nous commençons, nous mangeons, je paie, j\'espère.' },
    { id: 'pr-irr2', t: 'present', lvl: 'A2', title: 'Irregular patterns II', verbs: ['connaître', 'suivre', 'vivre', 'ouvrir', 'écrire', 'lire', 'boire', 'recevoir'],
      tip: 'More families: connaître → reconnaître, paraître; ouvrir → offrir, découvrir (they take -er endings); écrire → décrire; recevoir → apercevoir.' },
    { id: 'imp-reg', t: 'imp', lvl: 'A2', title: 'Imparfait: ongoing and habitual past', verbs: ['parler', 'manger', 'commencer', 'finir', 'attendre'],
      tip: 'nous-form of the présent minus -ons, + -ais, -ais, -ait, -ions, -iez, -aient: nous finissons → je finissais. Watch je mangeais, je commençais.' },
    { id: 'imp-irr', t: 'imp', lvl: 'A2', title: 'Imparfait: être and tricky stems', verbs: ['être', 'avoir', 'faire', 'aller', 'dire', 'prendre', 'boire', 'écrire', 'connaître'],
      tip: 'Only être is irregular (j\'étais). The rest just need the right nous stem: faisons → faisais, buvons → buvais, écrivons → écrivais.' },
    { id: 'pr-pron', t: 'present', lvl: 'A2', title: 'se + verb (pronominal verbs)', verbs: ['s\'appeler', 'se lever', 'se sentir', 's\'asseoir', 'se souvenir'],
      tip: 'The pronoun matches the subject: je me lève, tu te lèves, il se lève, nous nous levons, vous vous levez, ils se lèvent.' },
    { id: 'pc-pron', t: 'pc', lvl: 'A2', title: 'Passé composé of se-verbs', verbs: ['se lever', 's\'appeler', 's\'asseoir', 'se souvenir'],
      tip: 'Always être, and the participle agrees: je me suis levé(e), nous nous sommes assis(es).' },
    { id: 'fs-reg', t: 'fs', lvl: 'A2', title: 'Futur simple: regular', verbs: ['parler', 'finir', 'attendre', 'prendre', 'dire'],
      tip: 'Infinitive (-re verbs drop the e) + -ai, -as, -a, -ons, -ez, -ont: je parlerai, je prendrai.' },
    { id: 'fs-irr1', t: 'fs', lvl: 'A2', title: 'Futur simple: irregular stems I', verbs: ['être', 'avoir', 'aller', 'faire', 'pouvoir', 'vouloir', 'savoir', 'devoir'],
      tip: 'ser-, aur-, ir-, fer-, pourr-, voudr-, saur-, devr-. The endings never change.' },
    { id: 'pc-irr2', t: 'pc', lvl: 'B1', title: 'Irregular past participles II', verbs: ['vouloir', 'devoir', 'savoir', 'ouvrir', 'écrire', 'lire', 'boire', 'vivre', 'connaître'],
      tip: 'voulu, dû, su, ouvert, écrit, lu, bu, vécu, connu.' },
    { id: 'pr-irr3', t: 'present', lvl: 'B1', title: 'Irregular patterns III', verbs: ['courir', 'rire', 'plaire', 'conduire', 'battre', 'craindre', 'dormir', 'servir'],
      tip: 'The last common families: conduire → construire, produire; craindre → rejoindre, éteindre; rire → sourire.' },
    { id: 'fs-irr2', t: 'fs', lvl: 'B1', title: 'Futur simple: irregular stems II', verbs: ['venir', 'voir', 'envoyer', 'courir', 'mourir', 'recevoir', 'appeler', 'acheter'],
      tip: 'viendr-, verr-, enverr-, courr-, mourr-, recevr-; and the -er spelling changes carry over: j\'appellerai, j\'achèterai.' },
    { id: 'cond-reg', t: 'cond', lvl: 'B1', title: 'Conditionnel: would', verbs: ['aimer', 'parler', 'finir', 'prendre', 'dire'],
      tip: 'The stem of the futur simple + the endings of the imparfait: je parlerais, je prendrais. Polite requests (j\'aimerais…) and si + imparfait: si j\'avais le temps, je finirais.' },
    { id: 'cond-irr', t: 'cond', lvl: 'B1', title: 'Conditionnel: irregular stems', verbs: ['être', 'avoir', 'aller', 'faire', 'pouvoir', 'vouloir', 'devoir', 'savoir'],
      tip: 'Same irregular stems as the futur: serais, aurais, irais, ferais, pourrais, voudrais, devrais, saurais. Je voudrais and tu pourrais are among the most useful forms in French.' },
    { id: 'imper', t: 'imper', lvl: 'A2', title: 'Impératif: giving instructions', verbs: ['parler', 'aller', 'finir', 'attendre', 'faire', 'être', 'avoir', 'savoir', 'se lever'],
      tip: 'tu, nous, vous forms of the présent without the pronoun; -er verbs and aller drop the -s: parle !, va !. Irregular: sois, aie, sache. se-verbs: lève-toi.' },
    { id: 'pqp', t: 'pqp', lvl: 'B1', title: 'Plus-que-parfait: the past before the past', verbs: ['parler', 'faire', 'prendre', 'aller', 'venir', 'partir', 'se lever'],
      tip: 'Imparfait of avoir / être + participle: j\'avais fini, j\'étais parti(e). Same auxiliary rules as the passé composé.' },
    { id: 'fa', t: 'fa', lvl: 'B2', title: 'Futur antérieur: will have done', verbs: ['finir', 'faire', 'terminer', 'partir', 'arriver', 'se lever'],
      tip: 'Auxiliary in the futur simple + participle: j\'aurai fini, je serai parti(e). For what will be done before another future event: quand tu auras fini, on partira.' },
    { id: 'condp', t: 'condp', lvl: 'B1', title: 'Conditionnel passé: would have done', verbs: ['devoir', 'pouvoir', 'aimer', 'faire', 'venir', 'aller', 'être'],
      tip: 'Auxiliary in the conditionnel + participle: j\'aurais dû, tu aurais pu, elle serait venue. Regrets and si + plus-que-parfait: si j\'avais su, je serais venu(e).' },
    { id: 'subj-reg', t: 'subj', lvl: 'B1', title: 'Subjonctif: regular', verbs: ['parler', 'finir', 'attendre', 'partir', 'dire', 'écrire'],
      tip: 'ils-form of the présent minus -ent, + -e, -es, -e, -ions, -iez, -ent: ils finissent → que je finisse.' },
    { id: 'subj-2', t: 'subj', lvl: 'B1', title: 'Subjonctif: two stems', verbs: ['venir', 'prendre', 'boire', 'devoir', 'recevoir', 'voir', 'croire'],
      tip: 'Most forms come from ils (viennent → que je vienne), but nous and vous come from nous (venons → que nous venions).' },
    { id: 'subj-irr', t: 'subj', lvl: 'B2', title: 'Subjonctif: irregular', verbs: ['être', 'avoir', 'aller', 'faire', 'pouvoir', 'savoir', 'vouloir'],
      tip: 'Learn these by heart: sois, aie, aille, fasse, puisse, sache, veuille.' },
    { id: 'subjp', t: 'subjp', lvl: 'B2', title: 'Subjonctif passé', verbs: ['finir', 'faire', 'avoir', 'être', 'partir', 'venir', 'comprendre'],
      tip: 'Auxiliary in the subjonctif + participle: que j\'aie fini, qu\'il soit parti. For a completed action after a subjonctif trigger: je suis content que tu sois venu(e), bien qu\'il ait compris.' },
    { id: 'ps-reg', t: 'ps', lvl: 'B2', persons: [2, 5], title: 'Reading: passé simple, regular', verbs: ['parler', 'arriver', 'finir', 'répondre', 'entendre'],
      tip: 'The past of novels and history books; you need to recognise it more than use it, so only the il and ils forms are drilled. -er: il parla, ils parlèrent; -ir/-re: il finit, ils répondirent.' },
    { id: 'ps-irr', t: 'ps', lvl: 'C1', persons: [2, 5], title: 'Reading: passé simple, irregular', verbs: ['être', 'avoir', 'faire', 'dire', 'prendre', 'mettre', 'voir', 'venir', 'pouvoir', 'savoir'],
      tip: 'il fut, il eut, il fit, il dit, il prit, il mit, il vit, il vint, il put, il sut. The plural is regular from there: ils furent, ils eurent, ils firent…' },
    { id: 'pa', t: 'pa', lvl: 'C1', persons: [2, 5], title: 'Reading: passé antérieur', verbs: ['finir', 'partir', 'faire', 'sortir', 'dire'],
      tip: 'Auxiliary in the passé simple + participle: quand il eut fini, il sortit; dès qu\'elle fut partie… Only in literary narrative.' },
    { id: 'subji', t: 'subji', lvl: 'C2', persons: [2, 5], title: 'Reading: subjonctif imparfait', verbs: ['être', 'avoir', 'faire', 'pouvoir', 'venir', 'aller', 'parler'],
      tip: 'Literary; today mostly qu\'il fût, qu\'il eût, qu\'il fît, qu\'il pût, qu\'il vînt. Built from the passé simple: il fut → qu\'il fût, ils furent → qu\'ils fussent.' },
    { id: 'pqps', t: 'pqps', lvl: 'C2', persons: [2, 5], title: 'Reading: plus-que-parfait du subjonctif', verbs: ['avoir', 'être', 'falloir', 'faire', 'venir', 'pouvoir'],
      tip: 'Auxiliary in the subjonctif imparfait + participle: qu\'il eût fini, qu\'elle fût venue. Also stands in for the conditionnel passé in formal writing: il eût fallu (= il aurait fallu), on eût dit.' },
  ];
  const SOLID = 3;
  const api = { STEPS, SOLID };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Roadmap = api;
})(this);
