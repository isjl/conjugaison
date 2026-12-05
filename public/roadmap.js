// The study roadmap: an ordered list of small steps, each one tense × a handful of verbs.
//
// Ideas behind the order:
// - One representative per conjugation pattern: learn prendre and you can do comprendre,
//   apprendre, reprendre… (the "like" list under each step is computed from the data).
// - Regular patterns first (they cover ~90% of verbs), then the irregulars by frequency.
// - Tenses are interleaved, not done one after another: the futur proche and the passé composé
//   only need aller / avoir / être in the présent plus a participle, so they come early and
//   you can talk about tomorrow and yesterday within the first sessions. The subjonctif,
//   which leans on everything else, comes last.
// - A step is done when every form in it is "solid": answered right 3 times in a row.
(function (root) {
  const STEPS = [
    { id: 'pr-er', t: 'present', title: 'Regular -er verbs', verbs: ['parler', 'aimer', 'penser', 'trouver', 'donner'],
      tip: 'Nine verbs in ten end in -er and work like this: drop -er, add -e, -es, -e, -ons, -ez, -ent. je, tu, il and ils forms all sound the same.' },
    { id: 'pr-ir', t: 'present', title: 'Regular -ir verbs (like finir)', verbs: ['finir', 'choisir', 'réussir', 'réfléchir'],
      tip: '-is, -is, -it, -issons, -issez, -issent: the plural adds -iss-.' },
    { id: 'pr-re', t: 'present', title: 'Regular -re verbs (like rendre)', verbs: ['attendre', 'entendre', 'rendre', 'répondre', 'perdre'],
      tip: '-s, -s, (nothing), -ons, -ez, -ent: il attend has no ending.' },
    { id: 'pr-big4', t: 'present', title: 'The big four', verbs: ['être', 'avoir', 'aller', 'faire'],
      tip: 'The most used verbs in French, and the building blocks of the passé composé and the futur proche. Learn them by heart.' },
    { id: 'fp', t: 'fp', title: 'Talk about the future', verbs: ['parler', 'finir', 'attendre', 'être', 'avoir', 'faire'],
      tip: 'aller in the présent + infinitive: je vais parler. If you know aller, you know this tense.' },
    { id: 'pc-reg', t: 'pc', title: 'Talk about the past: avoir + regular participles', verbs: ['parler', 'donner', 'finir', 'choisir', 'attendre', 'perdre'],
      tip: 'avoir in the présent + past participle. -er → -é (parlé), -ir → -i (fini), -re → -u (attendu).' },
    { id: 'pr-modal', t: 'present', title: 'Can, want, must, know', verbs: ['pouvoir', 'vouloir', 'devoir', 'savoir'],
      tip: 'Singular peux / veux / dois / sais; a different stem for ils (peuvent, veulent, doivent, savent). Usually followed by an infinitive: je peux venir.' },
    { id: 'pr-irr1', t: 'present', title: 'Irregular patterns I', verbs: ['dire', 'voir', 'venir', 'prendre', 'mettre', 'partir', 'croire'],
      tip: 'Each verb here stands for a family: prendre → comprendre, apprendre; venir → tenir, devenir; mettre → permettre, promettre; partir → sortir, sentir.' },
    { id: 'pc-irr1', t: 'pc', title: 'Irregular past participles I', verbs: ['avoir', 'être', 'faire', 'dire', 'prendre', 'mettre', 'voir', 'pouvoir'],
      tip: 'eu, été, fait, dit, pris, mis, vu, pu. Still avoir + participle; only the participle is new.' },
    { id: 'pc-etre', t: 'pc', title: 'Passé composé with être', verbs: ['aller', 'venir', 'partir', 'arriver', 'rester', 'tomber', 'naître', 'mourir'],
      tip: 'Verbs of movement and change of state take être, and the participle agrees with the subject: elle est allée, ils sont partis.' },
    { id: 'pr-er2', t: 'present', title: '-er verbs with spelling changes', verbs: ['appeler', 'acheter', 'commencer', 'manger', 'payer', 'espérer'],
      tip: 'Same endings as parler, with spelling tweaks that keep the sound: j\'appelle, j\'achète, nous commençons, nous mangeons, je paie, j\'espère.' },
    { id: 'pr-irr2', t: 'present', title: 'Irregular patterns II', verbs: ['connaître', 'suivre', 'vivre', 'ouvrir', 'écrire', 'lire', 'boire', 'recevoir'],
      tip: 'More families: connaître → reconnaître, paraître; ouvrir → offrir, découvrir (they take -er endings); écrire → décrire; recevoir → apercevoir.' },
    { id: 'imp-reg', t: 'imp', title: 'Imparfait: ongoing and habitual past', verbs: ['parler', 'manger', 'commencer', 'finir', 'attendre'],
      tip: 'nous-form of the présent minus -ons, + -ais, -ais, -ait, -ions, -iez, -aient: nous finissons → je finissais. Watch je mangeais, je commençais.' },
    { id: 'imp-irr', t: 'imp', title: 'Imparfait: être and tricky stems', verbs: ['être', 'avoir', 'faire', 'aller', 'dire', 'prendre', 'boire', 'écrire', 'connaître'],
      tip: 'Only être is irregular (j\'étais). The rest just need the right nous stem: faisons → faisais, buvons → buvais, écrivons → écrivais.' },
    { id: 'pr-pron', t: 'present', title: 'se + verb (pronominal verbs)', verbs: ['s\'appeler', 'se lever', 'se sentir', 's\'asseoir', 'se souvenir'],
      tip: 'The pronoun matches the subject: je me lève, tu te lèves, il se lève, nous nous levons, vous vous levez, ils se lèvent.' },
    { id: 'pc-pron', t: 'pc', title: 'Passé composé of se-verbs', verbs: ['se lever', 's\'appeler', 's\'asseoir', 'se souvenir'],
      tip: 'Always être, and the participle agrees: je me suis levé(e), nous nous sommes assis(es).' },
    { id: 'fs-reg', t: 'fs', title: 'Futur simple: regular', verbs: ['parler', 'finir', 'attendre', 'prendre', 'dire'],
      tip: 'Infinitive (-re verbs drop the e) + -ai, -as, -a, -ons, -ez, -ont: je parlerai, je prendrai.' },
    { id: 'fs-irr1', t: 'fs', title: 'Futur simple: irregular stems I', verbs: ['être', 'avoir', 'aller', 'faire', 'pouvoir', 'vouloir', 'savoir', 'devoir'],
      tip: 'ser-, aur-, ir-, fer-, pourr-, voudr-, saur-, devr-. The endings never change.' },
    { id: 'pc-irr2', t: 'pc', title: 'Irregular past participles II', verbs: ['vouloir', 'devoir', 'savoir', 'ouvrir', 'écrire', 'lire', 'boire', 'vivre', 'connaître'],
      tip: 'voulu, dû, su, ouvert, écrit, lu, bu, vécu, connu.' },
    { id: 'pr-irr3', t: 'present', title: 'Irregular patterns III', verbs: ['courir', 'rire', 'plaire', 'conduire', 'battre', 'craindre', 'dormir', 'servir'],
      tip: 'The last common families: conduire → construire, produire; craindre → rejoindre, éteindre; rire → sourire.' },
    { id: 'fs-irr2', t: 'fs', title: 'Futur simple: irregular stems II', verbs: ['venir', 'voir', 'envoyer', 'courir', 'mourir', 'recevoir', 'appeler', 'acheter'],
      tip: 'viendr-, verr-, enverr-, courr-, mourr-, recevr-; and the -er spelling changes carry over: j\'appellerai, j\'achèterai.' },
    { id: 'imper', t: 'imper', title: 'Impératif: giving instructions', verbs: ['parler', 'aller', 'finir', 'attendre', 'faire', 'être', 'avoir', 'savoir', 'se lever'],
      tip: 'tu, nous, vous forms of the présent without the pronoun; -er verbs and aller drop the -s: parle !, va !. Irregular: sois, aie, sache. se-verbs: lève-toi.' },
    { id: 'pqp', t: 'pqp', title: 'Plus-que-parfait: the past before the past', verbs: ['parler', 'faire', 'prendre', 'aller', 'venir', 'partir', 'se lever'],
      tip: 'Imparfait of avoir / être + participle: j\'avais fini, j\'étais parti(e). Same auxiliary rules as the passé composé.' },
    { id: 'subj-reg', t: 'subj', title: 'Subjonctif: regular', verbs: ['parler', 'finir', 'attendre', 'partir', 'dire', 'écrire'],
      tip: 'ils-form of the présent minus -ent, + -e, -es, -e, -ions, -iez, -ent: ils finissent → que je finisse.' },
    { id: 'subj-2', t: 'subj', title: 'Subjonctif: two stems', verbs: ['venir', 'prendre', 'boire', 'devoir', 'recevoir', 'voir', 'croire'],
      tip: 'Most forms come from ils (viennent → que je vienne), but nous and vous come from nous (venons → que nous venions).' },
    { id: 'subj-irr', t: 'subj', title: 'Subjonctif: irregular', verbs: ['être', 'avoir', 'aller', 'faire', 'pouvoir', 'savoir', 'vouloir'],
      tip: 'Learn these by heart: sois, aie, aille, fasse, puisse, sache, veuille.' },
  ];
  const SOLID = 3;
  const api = { STEPS, SOLID };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Roadmap = api;
})(this);
