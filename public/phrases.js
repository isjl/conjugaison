// Phrases: choosing the tense, the auxiliary and the agreement in real sentences.
//
// Each step teaches one choice and holds sentence *frames*. A frame is one hand-written
// sentence with slots, so the same rule comes back with a different subject and verb
// each time, and the answer cannot just be remembered:
//
//   '{S} [present:habiter] à Paris *depuis* trois ans.'
//
//   {S}            the subject, picked from the step's (or frame's) subject set. A second {S}
//                  in the same sentence becomes the pronoun: "Paul avait faim, alors il a mangé".
//   [t:verb]       a blank: the learner types the verb in tense t (a tense id from engine.js).
//   [t+u:verb]     either tense is accepted (fs+fp: futur simple or futur proche).
//   [inf:verb]     the infinitive (je veux partir, avant de partir); not for se-verbs.
//   [t@il:verb]    the blank's subject is written in the sentence ("le train"); @il gives its
//                  person and gender (any key of SUBJ).
//   [t:a|b|c]      the verb is picked from a list; "verb/complement" puts words after it:
//                  [pc:aller/au cinéma|rester/à la maison]. "sortir!a" forces avoir.
//   *quand*        the cue word, underlined in the sentence.
//
// Frame entries are [sentence, why?, options?]. Options:
//   S:  subject set for this frame: letters of SETS (e.g. 'PN') or a list 'je|nous'
//   mc: true for a multiple-choice frame (or mc: true on the step): the learner picks the form
//       among the verb's forms in each of the step's tenses (for the literary tenses, read not written)
//   or: other accepted tense combinations, one tense spec per blank, space-separated
//       (si + présent → futur and si + imparfait → conditionnel are both right in many sentences)
//
// The answers are never written by hand: the engine builds them, and
// scripts/check_phrases.js builds every variant of every frame to catch mistakes.
(function (root) {
  const E = root.Engine || (typeof require !== 'undefined' ? require('./engine.js') : null);

  const SUBJ = {
    je: { p: 0 }, tu: { p: 1 }, il: { p: 2, g: 'm' }, elle: { p: 2, g: 'f' }, on: { p: 2 }, nous: { p: 3 }, vous: { p: 4 },
    ils: { p: 5, g: 'm' }, elles: { p: 5, g: 'f' },
    Paul: { p: 2, g: 'm', pro: 'il' }, 'Léa': { p: 2, g: 'f', pro: 'elle' },
    'mon frère': { p: 2, g: 'm', pro: 'il' }, 'ma sœur': { p: 2, g: 'f', pro: 'elle' },
    'mes parents': { p: 5, g: 'm', pro: 'ils' }, 'mes sœurs': { p: 5, g: 'f', pro: 'elles' },
    'les enfants': { p: 5, g: 'm', pro: 'ils' }, 'mes cousines': { p: 5, g: 'f', pro: 'elles' },
  };
  const SETS = {
    P: ['je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles'],
    N: ['Paul', 'Léa', 'mon frère', 'ma sœur', 'mes parents', 'mes sœurs', 'les enfants'],
    G: ['il', 'elle', 'ils', 'elles', 'Paul', 'Léa', 'mon frère', 'ma sœur', 'mes parents', 'mes sœurs', 'mes cousines'],
    // anyone but je (after "je suis content que…")
    X: ['tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'Paul', 'Léa', 'mes parents'],
  };
  const subjects = (spec) => spec.includes('|') ? spec.split('|') : [...new Set([...spec].flatMap((c) => SETS[c] || []))];

  const STEPS = [
    {
      id: 'ph-depuis', lvl: 'A2', after: 'pc-reg', ts: ['present', 'pc'], S: 'PN',
      title: 'depuis + présent, il y a + passé composé',
      lesson: 'For something that started in the past and is <b>still going on</b>, French uses the <b>présent</b> with <i>depuis</i> (since / for), <i>ça fait … que</i> or <i>il y a … que</i>: <i>J’habite ici depuis 2019</i> (I have lived here since 2019). For something <b>finished</b>, use the <b>passé composé</b>: with <i>il y a</i> alone for “ago”, and with <i>pendant</i> for a period that is over: <i>Je suis arrivé il y a deux ans. J’ai habité à Lyon pendant cinq ans</i> (but not any more).',
      why: 'Still true now → présent (depuis, ça fait … que). Finished → passé composé (il y a = ago, pendant + a period that is over).',
      frames: [
        ['{S} [present:habiter] à Paris *depuis* trois ans.', 'Still living there: depuis + présent (English uses “have lived”).'],
        ['{S} [pc:arriver] à Paris *il y a* trois ans.', 'Il y a alone means “ago”: a finished event → passé composé.'],
        ['{S} [present:apprendre/le piano|faire/du yoga|jouer/au tennis|étudier/le japonais] *depuis* six mois.', 'Started six months ago and still going on: depuis + présent.'],
        ['{S} [pc:commencer/le piano|commencer/le yoga|commencer/le japonais] *il y a* six mois.', 'Starting is one finished event: il y a (ago) + passé composé.'],
        ['*Ça fait* deux ans que {S} [present:travailler] ici.', 'Ça fait + time + que works like depuis: still true → présent.'],
        ['{S} [pc:travailler] ici *pendant* deux ans, puis {S} [pc:partir].', 'Pendant + a period that is over: both actions are finished → passé composé.'],
        ['*Il y a* une heure que {S} [present:attendre].', 'Il y a + time + que = depuis: the waiting is still going on → présent. (Without que, il y a means “ago”.)'],
        ['{S} [present:attendre/le bus] *depuis* vingt minutes.'],
        ['Hier, {S} [pc:attendre/le bus] *pendant* une heure.', 'Yesterday, and over → passé composé.'],
        ['{S} [present:connaître/Marc] *depuis* l’école.', 'Still knows him → présent.'],
        ['{S} [pc:rencontrer/Marc] *il y a* dix ans.'],
        ['{S} [present:vivre] en France *depuis* 2015.'],
        ['{S} [pc:déménager] *il y a* un mois.'],
        ['{S} [present:lire/ce livre|regarder/cette série] *depuis* une semaine.'],
        ['{S} [pc:finir/ce livre|finir/cette série] *il y a* une semaine.'],
        ['{S} [present:chercher/un appartement|chercher/du travail] *depuis* janvier.'],
        ['{S} [pc:trouver/un appartement|trouver/du travail] la semaine dernière.', 'La semaine dernière: a finished moment in the past → passé composé.'],
        ['{S} [present:être] au bureau *depuis* ce matin.'],
        ['{S} [pc:sortir] *il y a* cinq minutes.', 'Il y a (ago) → passé composé. Sortir takes être, so the participle agrees with the subject.'],
        ['*Depuis quand* est-ce que {S} [present:jouer] de la guitare ?', 'Depuis quand…? asks about something still going on → présent.'],
        ['{S} ne [present:fumer] plus *depuis* l’an dernier.', 'Stopped last year and still not smoking: depuis + présent, in the negative too.'],
        ['{S} [pc:arrêter] de fumer *il y a* un an.'],
        ['*Ça fait* longtemps que {S} [present:connaître/Léa|habiter/ici].'],
        ['En 2010, {S} [pc:partir] vivre au Canada.', 'A date in the past, finished → passé composé.'],
      ],
    },
    {
      id: 'ph-aux', lvl: 'A2', after: 'pc-etre', ts: ['pc'], S: 'PN',
      title: 'Passé composé: avoir or être?',
      lesson: 'Most verbs take <b>avoir</b>. About fifteen verbs of movement or change of state take <b>être</b>: <i>aller, venir, arriver, partir, entrer, sortir, monter, descendre, rester, tomber, naître, mourir, devenir, revenir, rentrer, retourner, passer (par)</i>. Every <b>se-verb</b> takes être too: <i>je me suis levé</i>. With être the participle agrees with the subject (<i>elle est partie</i>); the next step practises that.',
      why: 'aller, venir, arriver, partir, entrer, sortir, monter, descendre, rester, tomber, naître, mourir, devenir, revenir, rentrer, retourner, passer (par) and every se-verb take être; all the others take avoir.',
      frames: [
        ['Hier soir, {S} [pc:aller/au cinéma|rester/à la maison|regarder/un film|sortir/avec des amis|dîner/au restaurant].'],
        ['Ce matin, {S} [pc:partir/tôt|arriver/en retard|prendre/le bus|manquer/le train|tomber/dans la rue].'],
        ['L’année dernière, {S} [pc:venir/en France|voyager/en Italie|rentrer/au Canada|visiter/Rome|apprendre/l’espagnol].'],
        ['{S} [pc:naître] en 1995.', 'Naître takes être: je suis né(e), elle est née.'],
        ['Le vieil arbre du jardin [pc@il:mourir] cet hiver.', 'Mourir takes être: il est mort.'],
        ['{S} [pc:monter/au deuxième étage|descendre/à la cave|entrer/dans le magasin|passer/par la boulangerie].'],
        ['Ce matin, {S} [pc:manger/une pizza|boire/un café|lire/le journal|écrire/une lettre].'],
        ['{S} [pc:devenir] célèbre en une nuit.', 'Devenir (a change of state) takes être.'],
        ['{S} [pc:revenir/de vacances|rentrer/à la maison|retourner/à Lyon] dimanche.'],
        ['Ce matin, {S} [pc:se lever/tôt|se réveiller/à six heures|s’habiller/vite|se doucher].', 'Every se-verb takes être: je me suis levé(e).'],
        ['Samedi, {S} [pc:faire/les courses|acheter/du pain|aller/au marché].'],
        ['Le train [pc@il:partir|arriver] à l’heure.'],
        ['Les invités [pc@ils:arriver|partir] vers minuit.'],
        ['Les filles [pc@elles:aller/à la plage|nager/toute la journée|jouer/au volley].'],
        ['Dimanche, {S} [pc:courir/un marathon|marcher/dix kilomètres|aller/à la salle de sport].'],
        ['{S} [pc:perdre/les clés|oublier/le parapluie|laisser/le sac] dans le bus.'],
        ['{S} [pc:monter/dans le taxi|descendre/du train] devant la gare.'],
        ['{S} [pc:entendre/un bruit|voir/une ombre] dans le jardin.'],
        ['Hier, mes amis [pc@ils:venir/dîner|passer/à la maison|téléphoner].'],
        ['{S} [pc:rester/trois jours|dormir/trois nuits] à Rome.'],
        ['{S} [pc:tomber] dans l’escalier.'],
        ['{S} [pc:avoir/très peur] pendant le film.', 'Avoir takes avoir: j’ai eu.'],
        ['{S} [pc:être/en retard] ce matin.', 'Être itself takes avoir: j’ai été.'],
        ['La semaine dernière, {S} [pc:aller/voir le médecin|partir/en vacances|venir/voir Léa].'],
      ],
    },
    {
      id: 'ph-accord', lvl: 'A2', after: 'pc-etre', ts: ['pc'], S: 'G',
      title: 'Agreement with être',
      lesson: 'With <b>être</b>, the past participle agrees with the subject like an adjective: add <b>-e</b> for feminine and <b>-s</b> for plural. <i>Il est allé, elle est allée, ils sont allés, elles sont allées.</i> A mixed group is masculine. (With <i>je, tu, nous, vous</i> it depends on who is speaking.) With <b>avoir</b> there is no agreement with the subject: <i>elle a mangé</i>.',
      why: 'With être the participle agrees with the subject: + e for feminine, + s for plural. With avoir it does not.',
      frames: [
        ['Hier, {S} [pc:aller/au marché|partir/en voyage|arriver/en retard|rentrer/tard].'],
        ['Samedi, {S} [pc:sortir/avec des amis|danser/toute la nuit|chanter/au karaoké].'],
        ['{S} [pc:naître] à Marseille.'],
        ['{S} [pc:tomber] dans la rue.'],
        ['Ce matin, {S} [pc:se lever|se réveiller] très tôt.', 'Se-verbs take être, so the participle agrees: elle s’est levée.'],
        ['Hier soir, {S} [pc:se coucher] très tard.', 'Se-verbs take être, so the participle agrees: elles se sont couchées.'],
        ['{S} [pc:venir|passer] me voir hier.'],
        ['{S} [pc:rester] à la maison tout le week-end.'],
        ['{S} [pc:manger|dîner|déjeuner] au restaurant.', 'These take avoir: no agreement with the subject (elle a mangé).'],
        ['{S} [pc:monter|descendre] par l’escalier.'],
        ['{S} [pc:s’asseoir] près de la fenêtre.', 'S’asseoir: assis, assise, assis, assises.'],
        ['{S} [pc:entrer] sans frapper.'],
        ['La reine [pc@elle:mourir] en 2022.', 'Mourir takes être: elle est morte.'],
        ['{S} [pc:se promener|se reposer] au bord du lac.'],
        ['{S} [pc:partir|revenir] sans rien dire.'],
        ['{S} [pc:aller] chez le coiffeur.'],
        ['{S} [pc:se perdre] dans la ville.'],
        ['{S} [pc:retourner] en Italie cet été.'],
        ['Les enfants [pc@ils:s’endormir] tout de suite.'],
        ['Mes cousines [pc@elles:venir] pour Noël.'],
        ['Ma grand-mère [pc@elle:naître] en 1940.'],
        ['{S} [pc:sortir/du cinéma|sortir/de la gare] à minuit.'],
        ['{S} [pc:prendre/le train|partir/en train] pour Lyon.'],
        ['{S} [pc:regarder|écouter] le match à la radio.', 'Avoir: no agreement with the subject.'],
      ],
    },
    {
      id: 'ph-pcimp1', lvl: 'A2', after: 'imp-irr', ts: ['imp', 'pc'], S: 'PN',
      title: 'Imparfait or passé composé: scene and events',
      lesson: 'In a story, the <b>imparfait</b> sets the scene: what things were like and what was going on (weather, time, feelings, descriptions): <i>Il faisait beau. J’avais faim.</i> The <b>passé composé</b> tells what happened next, the events that move the story on: <i>Je suis sorti. J’ai vu Paul.</i> Ask yourself: is this the background, or the next thing that happened?',
      why: 'Imparfait for the scene (what things were like, what was going on); passé composé for the events that happened.',
      frames: [
        ['Il [imp@il:faire] beau quand {S} [pc:sortir].', 'The weather is the background (imparfait); going out is the event (passé composé).'],
        ['Quand {S} [pc:arriver], la maison [imp@elle:être] vide.', 'Arriving is the event; the empty house is a description of the scene.'],
        ['Il [imp@il:pleuvoir], alors {S} [pc:rester] à la maison.'],
        ['{S} [imp:avoir] faim, alors {S} [pc:manger/un sandwich|commander/une pizza].', 'Being hungry is a state (imparfait); eating is what happened (passé composé).'],
        ['Il [imp@il:être] minuit quand le téléphone [pc@il:sonner].', 'The time is the scene; the phone ringing is the event.'],
        ['{S} [imp:vouloir] dormir, mais les voisins [pc@ils:commencer] à faire du bruit.'],
        ['Quand {S} [pc:entrer], tout le monde [imp@il:dormir].', 'Everyone was already asleep (what was going on) when the event happened.'],
        ['Ce jour-là, {S} [pc:prendre/le train] parce qu’il y [imp@il:avoir] une grève.'],
        ['{S} [imp:être] au travail *quand* Marie [pc@elle:appeler].'],
        ['Il [imp@il:faire] très chaud, donc {S} [pc:aller] à la plage.'],
        ['Quand {S} [pc:se réveiller], il [imp@il:neiger].', 'It was snowing (in progress, the scene) when you woke up (the event).'],
        ['{S} [pc:rater] le bus parce que {S} [imp:être] en retard.'],
        ['Il y [imp@il:avoir] du soleil, les oiseaux [imp@ils:chanter] et {S} [pc:décider] de sortir.', 'Two descriptions of the scene, then one event.'],
        ['{S} [imp:connaître] bien la ville, donc {S} [pc:trouver] l’hôtel facilement.'],
        ['Il [imp@il:être] tard, alors {S} [pc:rentrer].'],
        ['*Tout à coup*, {S} [pc:entendre/un bruit].', 'Tout à coup introduces a sudden event → passé composé.'],
        ['Le restaurant [imp@il:être] plein, alors {S} [pc:aller] ailleurs.'],
        ['{S} [imp:porter/un manteau] parce qu’il [imp@il:faire] froid.', 'Both describe the situation → imparfait.'],
        ['La musique [imp@elle:être] trop forte, alors {S} [pc:partir].'],
        ['{S} [pc:ouvrir/la fenêtre] parce qu’il [imp@il:faire] chaud.'],
        ['Quand {S} [pc:arriver] à la gare, le train [imp@il:attendre] encore sur le quai.'],
        ['{S} [pc:acheter/un parapluie] parce qu’il [imp@il:pleuvoir].'],
      ],
    },
    {
      id: 'ph-pcimp2', lvl: 'B1', after: 'imp-irr', ts: ['imp', 'pc'], S: 'PN',
      title: 'Imparfait or passé composé: habits and interruptions',
      lesson: 'The <b>imparfait</b> also describes <b>habits</b> (what used to happen) and actions <b>in progress</b>: <i>Le samedi, je jouais au foot. Je lisais quand le téléphone a sonné</i>: the long action in progress is in the imparfait, the short one that interrupts it in the passé composé. Pointing to the imparfait: <i>d’habitude, souvent, tous les jours, le lundi, à l’époque, pendant que</i>. Pointing to the passé composé: <i>un jour, soudain, tout à coup, ce jour-là, trois fois, pendant deux ans</i> (a period that is closed and counted).',
      why: 'Imparfait: habits and actions in progress. Passé composé: single events, interruptions, and periods or repetitions that are counted and over.',
      frames: [
        ['Quand {S} [imp:avoir] dix ans, {S} [imp:jouer/au foot|faire/du judo|aller/à la piscine] tous les samedis.', 'An age and a past habit (tous les samedis): both imparfait.'],
        ['*Tous les étés*, {S} [imp:aller] à la mer.', 'Every summer: a habit → imparfait.'],
        ['*Un été*, {S} [pc:aller] en Espagne.', 'One particular summer: a single event → passé composé.'],
        ['{S} [imp:lire] *quand* le téléphone [pc@il:sonner].', 'Reading was in progress (imparfait) when the phone interrupted it (passé composé).'],
        ['*Pendant que* {S} [imp:cuisiner], Paul [pc@il:arriver].', 'Pendant que + the action in progress (imparfait); Paul’s arrival interrupts it.'],
        ['{S} [imp:dormir] quand quelqu’un [pc@il:frapper] à la porte.'],
        ['*D’habitude*, {S} [imp:prendre/le bus], mais *ce jour-là*, {S} [pc:prendre/un taxi].', 'D’habitude → the habit (imparfait); ce jour-là → the one time (passé composé).'],
        ['*Le dimanche*, {S} [imp:déjeuner] chez les grands-parents.', 'Le dimanche = every Sunday: a habit → imparfait.'],
        ['{S} [pc:voir/ce film] *trois fois*.', 'A counted number of times makes a finished whole → passé composé.'],
        ['*À cette époque*, {S} [imp:voir] souvent Marc.'],
        ['*Soudain*, le chien [pc@il:se mettre] à aboyer.', 'Soudain: a sudden event → passé composé.'],
        ['{S} [imp:se promener] dans le parc quand {S} [pc:tomber].'],
        ['*À l’époque*, {S} [imp:habiter] à Lyon et {S} [imp:travailler] dans une banque.', 'À l’époque: how life was back then → imparfait.'],
        ['*Un jour*, {S} [pc:décider] de tout changer.', 'Un jour: one particular event → passé composé.'],
        ['{S} [imp:regarder/la télé] *pendant que* les enfants [imp@ils:jouer].', 'Two things going on at the same time: both imparfait.'],
        ['*Chaque matin*, {S} [imp:se lever] à six heures.'],
        ['*Ce matin-là*, {S} [pc:se lever] à cinq heures.', 'Ce matin-là: one particular morning → passé composé.'],
        ['{S} [imp:traverser] la rue quand une voiture [pc@elle:passer].'],
        ['*Autrefois*, les gens [imp@ils:écrire] beaucoup de lettres.'],
        ['{S} [pc:habiter] à Rome *pendant deux ans*.', 'A closed, finished period (pendant deux ans) → passé composé, even though it lasted.'],
        ['Il [imp@il:neiger] *tous les hivers*.'],
        ['Hier, il [pc@il:neiger] *toute la journée*.', 'A whole bounded period that is over (toute la journée, hier) → passé composé.'],
        ['{S} [imp:parler] au téléphone quand le bus [pc@il:arriver].'],
        ['*Souvent*, {S} [imp:rentrer] à pied.'],
      ],
    },
    {
      id: 'ph-cond', lvl: 'A2', after: 'cond-irr', ts: ['cond', 'present'], S: 'je|nous',
      title: 'Conditionnel: polite requests, wishes, advice',
      lesson: 'The <b>conditionnel</b> softens what you say. Polite requests: <i>Je voudrais un café. Pourriez-vous m’aider ?</i> Wishes: <i>J’aimerais voyager.</i> Advice and suggestions: <i>Tu devrais dormir. Vous feriez mieux de partir. On pourrait aller au cinéma.</i> The <b>présent</b> states a fact, or asks directly: <i>je veux, tu dois, d’habitude je prends un café</i>.',
      why: 'Conditionnel to be polite, to wish, to advise or suggest; présent for plain facts and habits.',
      frames: [
        ['Bonjour, {S} [cond:vouloir] un café, s’il vous plaît.', 'A polite request: je voudrais, not je veux.'],
        ['Excusez-moi, est-ce que vous [cond@vous:pouvoir] m’aider ?', 'Pourriez-vous / est-ce que vous pourriez: the polite way to ask.'],
        ['Tu tousses beaucoup : tu [cond@tu:devoir] voir un médecin.', 'Advice: tu devrais (you should).'],
        ['*À ta place*, je [cond@je:prendre/le train|partir/plus tôt|attendre/un peu].', 'À ta place (= if I were you): an imagined situation → conditionnel.'],
        ['{S} [cond:aimer] visiter le Japon un jour.', 'A wish: j’aimerais (I would like).', { S: 'PN' }],
        ['Ça te [cond@il:dire] de venir dîner samedi ?', 'Ça te dirait… ? = Would you like to…? A soft invitation.'],
        ['Est-ce qu’il [cond@il:être] possible de payer par carte ?', 'Serait-il possible / est-ce qu’il serait possible: a polite question.'],
        ['Vous [cond@vous:avoir] l’heure, s’il vous plaît ?', 'Vous auriez…? is more polite than vous avez…?'],
        ['{S} [cond:préférer] partir demain, si possible.', 'A softened wish: je préférerais.', { S: 'PN' }],
        ['On [cond@on:pouvoir] aller au cinéma ce soir, non ?', 'A suggestion: on pourrait (we could).'],
        ['Vous [cond@vous:faire] mieux de réserver.', 'Vous feriez mieux de… = you had better…: advice.'],
        ['Tu [cond@tu:pouvoir] fermer la fenêtre, s’il te plaît ?', 'A polite request: tu pourrais.'],
        ['Il [cond@il:falloir] partir maintenant, sinon on va être en retard.', 'Il faudrait (we should) is softer than il faut.'],
        ['Il [cond@il:valoir] mieux attendre demain.', 'Il vaudrait mieux = it would be better to.'],
        ['*D’habitude*, {S} [present:prendre/un café|boire/un thé] le matin.', 'A habit, stated as a fact → présent. Nothing to soften here.', { S: 'PN' }],
        ['{S} [present:vouloir] toujours avoir raison !', 'A plain statement about someone → présent.', { S: 'PN' }],
        ['Est-ce que je [cond@je:pouvoir] vous poser une question ?', 'A polite question: est-ce que je pourrais.'],
        ['Nous [cond@nous:aimer] réserver une table pour deux.', 'A polite request: nous aimerions.'],
        ['Tu [cond@tu:aimer] venir avec nous ?', 'An invitation: tu aimerais (would you like).'],
        ['Vous [cond@vous:devoir] essayer ce restaurant, il est excellent.', 'A recommendation: vous devriez.'],
        ['Ce [cond@il:être] gentil de nous prévenir.', 'Ce serait gentil (it would be kind): a soft request.'],
        ['Je [cond@je:avoir] besoin d’un renseignement, s’il vous plaît.', 'J’aurais besoin: softer than j’ai besoin.'],
        ['{S} [present:pouvoir] nager très vite.', 'A plain fact about what someone can do → présent.', { S: 'PN' }],
        ['Tu [cond@tu:savoir] où est la gare ?', 'Tu saurais…? = would you know…? A polite question.'],
      ],
    },
    {
      id: 'ph-si1', lvl: 'B1', after: 'imper', ts: ['present', 'fs', 'imper'], S: 'PN',
      title: 'si + présent: real possibilities',
      lesson: 'For a <b>real possibility</b>, put the <b>présent</b> after <i>si</i>, then the <b>futur</b> (or futur proche), the <b>présent</b> or the <b>impératif</b>: <i>S’il pleut demain, je resterai à la maison. Si tu veux, on peut y aller. Si tu as faim, mange !</i> Never the futur or the conditionnel right after <i>si</i> here: <s>si il pleuvra</s>. Many of these sentences can also be made imaginary with si + imparfait → conditionnel (next step); both are accepted.',
      why: 'si + présent, then futur (or futur proche), présent or impératif. Never the futur right after si.',
      frames: [
        ['S’il [present@il:pleuvoir] demain, {S} [fs+fp:rester] à la maison.', 'si + présent (never the futur after si), then the futur.', { or: ['imp cond'] }],
        ['Si {S} [present:partir] maintenant, {S} [fs+fp:arriver] à l’heure.', null, { or: ['imp cond'] }],
        ['Si tu [present@tu:avoir] faim, [imper@tu:prendre] un sandwich !', 'si + présent, then an instruction → impératif.'],
        ['Si vous [present@vous:avoir] des questions, [imper@vous:appeler]-moi.', 'si + présent, then an instruction → impératif.'],
        ['Si {S} [present:travailler] bien, {S} [fs+fp:réussir] l’examen.', null, { or: ['imp cond'] }],
        ['Si on [present@on:chauffer] la glace, elle fond.', 'A general truth: si + présent, then présent.'],
        ['Si {S} [present:venir] ce soir, {S} [fs+fp:voir] Paul.', null, { S: 'P', or: ['imp cond'] }],
        ['Si le train [present@il:être] en retard, nous [fs+fp@nous:prendre] un taxi.', null, { or: ['imp cond'] }],
        ['Si tu [present@tu:vouloir], on [present+fs+fp@on:pouvoir] aller au cinéma.', 'si + présent; on peut (présent) is the most natural here, the futur works too.', { or: ['imp cond'] }],
        ['Si {S} [present:finir] tôt, {S} [fs+fp:aller] courir.', null, { or: ['imp cond'] }],
        ['Si vous [present@vous:être] en retard, [imper@vous:prévenir]-nous.', 'si + présent, then an instruction → impératif.'],
        ['Si {S} ne [present:se dépêcher] pas, {S} [fs+fp:rater] le bus.', null, { or: ['imp cond'] }],
        ['Si ça te [present@il:plaire], [imper@tu:garder]-le.', 'si + présent, then an instruction → impératif.'],
        ['Qu’est-ce que {S} [fs+fp:faire] s’il [present@il:faire] beau demain ?', 'The si clause can come second: still si + présent, futur in the other clause.', { or: ['cond imp'] }],
        ['Si tu [present@tu:sortir], [imper@tu:prendre] un parapluie.', 'si + présent, then an instruction → impératif.'],
        ['Si {S} [present:avoir] besoin d’aide, {S} [fs+fp:pouvoir] appeler Léa.', null, { S: 'P', or: ['imp cond'] }],
        ['Si {S} [present:manger] trop, {S} [fs+fp:avoir] mal au ventre.', null, { or: ['imp cond'] }],
        ['Si le magasin [present@il:être] ouvert, {S} [fs+fp:acheter] du pain.', null, { or: ['imp cond'] }],
        ['Si tu [present@tu:voir] Marie, [imper@tu:dire]-lui bonjour.', 'si + présent, then an instruction → impératif.'],
        ['Si {S} [present:prendre] la voiture, {S} [fs+fp:arriver] plus vite.', null, { or: ['imp cond'] }],
        ['S’il [present@il:neiger], les routes [fs+fp@elles:être] dangereuses.', null, { or: ['imp cond'] }],
        ['Si {S} [present:se coucher] tard, {S} [fs+fp:dormir] mal.', null, { or: ['imp cond'] }],
      ],
    },
    {
      id: 'ph-si2', lvl: 'B1', after: 'cond-irr', ts: ['imp', 'cond'], S: 'PN',
      title: 'si + imparfait → conditionnel: imagining',
      lesson: 'For something <b>imaginary or unlikely</b> now, put the <b>imparfait</b> after <i>si</i> and the <b>conditionnel</b> in the other clause: <i>Si j’avais de l’argent, j’achèterais une maison. Si j’étais toi, je partirais.</i> The order can be swapped: <i>Je partirais si j’étais toi.</i> Never the conditionnel right after <i>si</i>: <s>si j’aurais</s>. When the sentence could also be a real possibility, si + présent → futur is accepted too.',
      why: 'Imaginary or unlikely: si + imparfait, conditionnel in the other clause. Never the conditionnel right after si.',
      frames: [
        ['Si {S} [imp:avoir] des ailes, {S} [cond:voler] jusqu’en Afrique.', 'Imaginary (wings!): si + imparfait, then conditionnel.'],
        ['Je n’ai pas de voiture, mais si j’en [imp@je:avoir] une, je [cond@je:aller] au travail en voiture.', 'Contrary to the facts (no car): si + imparfait, conditionnel.'],
        ['Si j’étais toi, je [cond@je:partir|accepter|attendre].', 'Si j’étais toi: an imagined situation → conditionnel.'],
        ['Si {S} [imp:gagner] au loto, {S} [cond:faire] le tour du monde.', 'Unlikely, so si + imparfait → conditionnel (si + présent → futur is possible too).', { or: ['present fs+fp'] }],
        ['Paul ne parle pas chinois. S’il [imp@il:parler] chinois, il [cond@il:pouvoir] travailler à Pékin.', 'Contrary to the facts: si + imparfait, conditionnel.'],
        ['{S} [cond:venir] avec plaisir si {S} [imp:avoir] le temps.', 'The si clause comes second: still si + imparfait, conditionnel in the other clause.', { or: ['fs+fp present'] }],
        ['Si on [imp@on:habiter] à Paris, on [cond@on:sortir] plus souvent.', null, { or: ['present fs+fp'] }],
        ['Si Paul [imp@il:être] là, il [cond@il:savoir] quoi faire.', 'He isn’t here: si + imparfait, conditionnel.'],
        ['Il fait froid. S’il [imp@il:faire] beau, nous [cond@nous:manger] dehors.', 'It is cold, so this is imaginary: si + imparfait, conditionnel.'],
        ['Ce [cond@il:être] génial si tu [imp@tu:venir].', null, { or: ['fs present'] }],
        ['Si les gens [imp@ils:lire] plus, ils [cond@ils:connaître] mieux le monde.', null, { or: ['present fs+fp'] }],
        ['Tu ne dors pas assez. Si tu [imp@tu:dormir] plus, tu [cond@tu:avoir] plus d’énergie.', 'Contrary to the facts: si + imparfait, conditionnel.'],
        ['Si {S} [imp:vivre] à la campagne, {S} [cond:avoir] un jardin.', null, { or: ['present fs+fp'] }],
        ['Si {S} [imp:pouvoir] voler, où est-ce que {S} [cond:aller] ?', 'Imaginary: si + imparfait, conditionnel.'],
        ['Mon frère n’a pas le permis. S’il l’[imp@il:avoir], il nous [cond@il:conduire] à la plage.', 'Contrary to the facts: si + imparfait, conditionnel.'],
        ['Si j’[imp@je:être] riche, j’[cond@je:acheter] une île.', 'Imaginary: si + imparfait, conditionnel.'],
        ['Si {S} [imp:savoir] la réponse, {S} [cond:répondre].', null, { or: ['present fs+fp'] }],
        ['Il n’y a pas de bus. S’il y en [imp@il:avoir] un, {S} [cond:rentrer] en bus.', 'Contrary to the facts: si + imparfait, conditionnel.'],
        ['Si {S} [present:finir] avant six heures demain, {S} [fs+fp:passer] chez Léa.', 'A real plan for tomorrow: si + présent → futur (si + imparfait → conditionnel is possible too).', { S: 'P', or: ['imp cond'] }],
        ['Si {S} [imp:avoir] plus de temps, {S} [cond:apprendre] le piano.', null, { or: ['present fs+fp'] }],
        ['Elle ne sait pas nager. Si elle [imp@elle:savoir] nager, elle [cond@elle:venir] à la piscine.', 'Contrary to the facts: si + imparfait, conditionnel.'],
      ],
    },
    {
      id: 'ph-pqp', lvl: 'B1', after: 'pqp', ts: ['pqp', 'pc', 'imp'], S: 'PN',
      title: 'Plus-que-parfait: the past before the past',
      lesson: 'Use the <b>plus-que-parfait</b> for something that had <b>already happened before</b> another moment in the past: <i>Quand je suis arrivé, le film avait commencé.</i> It often explains something (<i>parce que</i>), and it is used in reported speech for an earlier past: <i>Il m’a dit qu’il avait fini.</i> Form: avoir or être in the imparfait + participle (<i>j’avais fini, j’étais parti</i>).',
      why: 'The earlier of two past actions → plus-que-parfait; the later one stays in the passé composé.',
      frames: [
        ['Quand {S} [pc:arriver] au cinéma, le film [pqp@il:commencer].', 'The film started before you arrived: the earlier past → plus-que-parfait.', { or: ['pc imp'] }],
        ['{S} [pc:rater] le train parce que {S} [pqp:se lever] trop tard.', 'Getting up late came first and explains it → plus-que-parfait.'],
        ['Paul m’a dit qu’il [pqp@il:finir/le travail|voir/le film|lire/le livre].', 'Reported speech: what he had done before he said it → plus-que-parfait.'],
        ['{S} [pc:retrouver] le portefeuille que {S} [pqp:perdre] la veille.', 'Lost the day before, found later: the earlier past → plus-que-parfait.'],
        ['Quand Léa [pc@elle:rentrer], les enfants [pqp@ils:se coucher].', 'They had gone to bed before she came home → plus-que-parfait.'],
        ['{S} [pc:reconnaître] Marc parce que {S} [pqp:voir] sa photo.'],
        ['Le professeur [pc@il:expliquer] le texte que nous [pqp@nous:lire] la veille.'],
        ['Hier, {S} [pc:recevoir] le colis que tu [pqp@tu:envoyer] la semaine d’avant.', null, { S: 'je|il|elle|nous|ils|elles|Paul|Léa' }],
        ['Elle était triste parce que son chat [pqp@il:mourir].', 'The cat died before she was sad → plus-que-parfait.'],
        ['{S} [pc:comprendre] trop tard que {S} [pqp:se tromper].'],
        ['Quand la police [pc@elle:arriver], les voleurs [pqp@ils:partir].', 'The thieves had already left before the police arrived.'],
        ['Le matin, {S} [pc:voir] qu’il [pqp@il:neiger] pendant la nuit.'],
        ['{S} [pc:raconter] à Marie ce qui [pqp@il:se passer].'],
        ['Paul [pc@il:dire] qu’il [pqp@il:perdre] son téléphone.', 'Reported speech: the loss came before he said it.'],
        ['Quand {S} [pc:sortir], il [pqp@il:arrêter] de pleuvoir.'],
        ['{S} [pc:avoir] une bonne note parce que {S} [pqp:travailler] dur.'],
        ['Léa [pc@elle:retourner] dans la ville où elle [pqp@elle:naître].'],
        ['{S} [pc:arriver] en retard parce que {S} [pqp:oublier] de mettre le réveil.'],
        ['Quand {S} [pc:arriver] à la fête, tout le monde [pqp@il:partir].', 'Everyone had left before you arrived.'],
        ['{S} [pc:goûter] le gâteau que Marie [pqp@elle:faire].'],
        ['Il [pc@il:répondre] au message que je lui [pqp@je:écrire].'],
      ],
    },
    {
      id: 'ph-quand', lvl: 'B1', after: 'fs-irr1', ts: ['fs', 'fp', 'present', 'imper'], S: 'PN',
      title: 'quand + futur: when it will happen',
      lesson: 'After <i>quand, lorsque, dès que, aussitôt que, le jour où, pendant que, tant que</i>, French uses the <b>futur</b> when the action is in the future, where English uses the present: <i>Quand j’arriverai, je t’appellerai</i> (when I arrive). The other clause is in the futur or the impératif. For a <b>habit</b> or a general truth, both clauses are in the <b>présent</b>: <i>Quand il pleut, je prends le bus.</i> Careful: <i>si</i> is different, never the futur after si: <i>S’il pleut demain…</i>',
      why: 'quand (dès que, lorsque…) + a future action → futur in both clauses. A habit → présent in both. After si, never the futur.',
      frames: [
        ['*Quand* {S} [fs:arriver] à Paris, {S} [fs+fp:appeler] l’hôtel.', 'A future arrival: quand + futur (English says “when I arrive”).'],
        ['*Quand* tu [fs@tu:être] grand, tu [fs@tu:comprendre].', 'In the future: quand + futur, futur.'],
        ['*Dès que* {S} [fs:recevoir] la réponse, {S} [fs+fp:prévenir] Marc.', 'Dès que + a future action → futur.'],
        ['*Quand* il [present@il:pleuvoir], {S} [present:prendre] le bus.', 'A habit, not one future event: quand + présent, présent.'],
        ['*Lorsque* {S} [fs:avoir] dix-huit ans, {S} [fs:pouvoir] voter.'],
        ['Envoie-moi un message *dès que* tu [fs@tu:être] à la gare.', 'The instruction is for later: dès que + futur.'],
        ['*Aussitôt que* le film [fs@il:finir], nous [fs+fp@nous:rentrer].'],
        ['*Si* {S} [present:avoir] le temps, {S} [fs+fp:passer] chez Marc.', 'Si + présent, never the futur after si (unlike quand).', { or: ['imp cond'] }],
        ['*Quand* {S} [fs:partir] à la retraite, {S} [fs+fp:voyager] beaucoup.'],
        ['*Quand* {S} [present:avoir] froid, {S} [present:boire] un thé.', 'Whenever it happens, a habit → présent in both clauses.'],
        ['Je te [fs@je:dire] *quand* je [fs@je:savoir].', 'Quand I know (later) → futur.'],
        ['*Quand* vous [fs@vous:voir] la mer, vous [fs@vous:comprendre] pourquoi on aime cette région.'],
        ['*Dès que* {S} [fs:trouver] un appartement, {S} [fs+fp:déménager].'],
        ['*Le jour où* {S} [fs:avoir] une maison, {S} [fs+fp:adopter] un chien.', 'Le jour où + a future day → futur.'],
        ['*Pendant que* tu [fs@tu:faire] les courses, je [fs@je:préparer] le dîner.', 'Both happen at the same time in the future → futur, futur.'],
        ['*Tant qu’*il [fs@il:pleuvoir], {S} [fs:rester] à l’intérieur.', 'Tant que (as long as) + the future → futur.'],
        ['*Quand* {S} [present:aller] à Rome, {S} [present:manger] *toujours* des glaces.', 'Toujours: every time, a habit → présent.'],
        ['*Quand* {S} [fs:venir] à Lyon l’été prochain, {S} [fs+fp:visiter] le musée.'],
        ['*S’*il [present@il:faire] beau, on [fs+fp@on:aller] à la plage ; *quand* il [fs@il:faire] nuit, on [fs+fp@on:rentrer].', 'Si + présent, but quand + futur.'],
      ],
    },
    {
      id: 'ph-condp', lvl: 'B1', after: 'condp', ts: ['condp', 'cond'], S: 'PN',
      title: 'Conditionnel passé: regrets and reproaches',
      lesson: 'The <b>conditionnel passé</b> (<i>j’aurais fait, je serais venu</i>) is for a past that <b>did not happen</b>: regrets (<i>J’aurais aimé venir</i>), reproaches (<i>Tu aurais dû me le dire ! Vous auriez pu prévenir</i>) and imagined results (<i>Sans toi, je n’aurais jamais réussi</i>). Compare the <b>conditionnel présent</b> for advice and wishes about now or later: <i>Tu devrais partir</i> (you should leave) / <i>Tu aurais dû partir</i> (you should have left). In the news it also gives unconfirmed information: <i>Le ministre aurait démissionné</i> (reportedly resigned).',
      why: 'About the past that did not happen → conditionnel passé (aurais dû, aurais aimé). About now or later → conditionnel présent (devrais, aimerais).',
      frames: [
        ['*Hier*, {S} [condp:devoir] partir plus tôt.', 'Hier: a past regret → conditionnel passé (should have).'],
        ['*Maintenant*, {S} [cond:devoir] partir.', 'Advice about now → conditionnel présent (should).'],
        ['Tu [condp@tu:pouvoir] me prévenir *hier* !', 'A reproach about the past → conditionnel passé (could have).'],
        ['J’[condp@je:aimer] venir à ta fête *samedi dernier*, mais j’étais malade.', 'A regret about the past → conditionnel passé.'],
        ['J’[cond@je:aimer] venir à ta fête *samedi prochain*.', 'A wish about the future → conditionnel présent.'],
        ['*À ta place*, je [cond@je:accepter|refuser] cette offre.', 'Advice now (if I were you) → conditionnel présent.'],
        ['Avec un peu plus de chance, {S} [condp:gagner] le match *hier*.', 'An imagined past result → conditionnel passé.'],
        ['Vous [condp@vous:devoir] réserver : *maintenant* il n’y a plus de place.', 'It is too late now: the reproach is about the past → conditionnel passé.'],
        ['Tu [cond@tu:pouvoir] nous aider *demain* ?', 'A polite request about tomorrow → conditionnel présent.'],
        ['Sans ton aide, {S} [condp:échouer].', 'An imagined past: without your help, it would have failed → conditionnel passé.'],
        ['{S} [condp:vouloir] voir ce film, *mais le cinéma était fermé*.'],
        ['*Un jour*, on [cond@on:devoir] y aller ensemble.'],
        ['Pourquoi tu n’as rien dit ? Je t’[condp@je:aider] !', 'You didn’t ask, so it didn’t happen → conditionnel passé.'],
        ['Elle [condp@elle:venir] *hier*, mais elle était malade.'],
        ['{S} [condp:préférer] rester à la maison *hier soir*.'],
        ['Il [condp@il:falloir] partir plus tôt *ce matin*.', 'Il aurait fallu: it would have been necessary (but we didn’t).'],
        ['Il [cond@il:falloir] partir *maintenant*.'],
        ['Tu [cond@tu:devoir] dormir plus, tu as l’air fatigué.', 'Advice about now → conditionnel présent.'],
        ['*Selon la presse*, le ministre [condp@il:démissionner] hier soir.', 'Unconfirmed news about the past → conditionnel passé (reportedly resigned).'],
        ['*D’après* la radio, il y [cond@il:avoir] des grèves demain.', 'Unconfirmed news about the future → conditionnel présent.'],
      ],
    },
    {
      id: 'ph-subj1', lvl: 'B1', after: 'subj-2', ts: ['subj', 'inf', 'present'], S: 'X',
      title: 'Subjonctif after il faut que, vouloir que',
      lesson: 'After <b>necessity, will and wishes</b> (<i>il faut que, il vaut mieux que, il est important que, vouloir que, aimer que, préférer que, souhaiter que, demander que, exiger que, attendre que</i>) the verb after <i>que</i> is in the <b>subjonctif</b>: <i>Il faut que tu partes. Je veux que tu viennes.</i> When <b>both verbs have the same subject</b>, use the <b>infinitive</b> instead, without que: <i>Je veux partir</i> (never <s>je veux que je parte</s>). <i>Il faut</i> + infinitive gives a general rule: <i>Il faut réserver.</i>',
      why: 'Necessity, will, wishes + que + another subject → subjonctif. Same subject → infinitive, without que.',
      frames: [
        ['*Il faut que* {S} [subj:partir] maintenant.', 'Il faut que → subjonctif.'],
        ['Mes parents *veulent que* {S} [subj:rentrer] avant minuit.', 'Vouloir que + another subject → subjonctif.', { S: 'je|tu|nous|vous|Paul|Léa|mes sœurs' }],
        ['{S} [present:vouloir] [inf:partir] tôt.', 'Same subject for both verbs → infinitive, no que.', { S: 'P' }],
        ['*Il est important que* {S} [subj:dormir] bien.'],
        ['Le professeur *demande que* {S} [subj:faire] les exercices.', 'Demander que → subjonctif.', { S: 'je|tu|nous|vous|Paul|Léa|les enfants' }],
        ['Je *préfère que* {S} [subj:venir] demain.'],
        ['{S} [present:préférer] [inf:rester] à la maison ce soir.', 'Same subject → infinitive.', { S: 'P' }],
        ['*Il faut* [inf:réserver] à l’avance.', 'A general rule, no particular subject: il faut + infinitive.'],
        ['Je *voudrais que* {S} [subj:être] là.', 'Vouloir que, even in the conditionnel → subjonctif.'],
        ['*Il faut que* {S} [subj:aller] chez le médecin.'],
        ['Mon chef *exige que* {S} [subj:finir] le rapport ce soir.', null, { S: 'je|tu|nous|vous|Paul|Léa' }],
        ['*Il vaut mieux que* {S} [subj:prendre] un taxi.'],
        ['J’*aimerais que* {S} [subj:répondre] vite.'],
        ['*Il faut que* {S} [subj:avoir] de la patience.'],
        ['Ma mère *veut que* je [subj@je:apprendre] le piano, mais moi, je [present@je:vouloir] [inf:jouer] de la guitare.', 'Her wish for me → subjonctif; my own wish → infinitive.'],
        ['*Il est nécessaire que* {S} [subj:savoir] la vérité.'],
        ['*Attends que* le feu [subj@il:passer] au vert.', 'Attendre que → subjonctif.'],
        ['Je *souhaite que* {S} [subj:réussir].'],
        ['{S} [present:aimer] [inf:voyager] en train.', 'Same subject → infinitive.', { S: 'P' }],
        ['Je *ne veux pas que* {S} [subj:partir] sans dire au revoir.'],
      ],
    },
    {
      id: 'ph-si3', lvl: 'B2', after: 'condp', ts: ['pqp', 'condp', 'cond'], S: 'PN',
      title: 'si + plus-que-parfait → conditionnel passé: if only…',
      lesson: 'To imagine a <b>different past</b>, put the <b>plus-que-parfait</b> after <i>si</i> and the <b>conditionnel passé</b> in the other clause: <i>Si j’avais su, je serais venu.</i> When the imagined result is <b>now</b>, use the <b>conditionnel présent</b>: <i>Si j’avais pris le train, je serais à Paris maintenant.</i> Si + plus-que-parfait alone expresses a regret: <i>Si seulement j’avais su !</i> Never the conditionnel right after si.',
      why: 'A past that did not happen: si + plus-que-parfait, conditionnel passé. If the result is now: conditionnel présent.',
      frames: [
        ['Si {S} [pqp:savoir], {S} [condp:venir].', 'An imagined past: si + plus-que-parfait, conditionnel passé.'],
        ['Si {S} [pqp:partir] plus tôt, {S} [condp:arriver] à l’heure.'],
        ['Si {S} [pqp:prendre] le train, {S} [cond:être] à Paris *maintenant*.', 'The cause is in the past, the result is now: si + plus-que-parfait, conditionnel présent.'],
        ['Si tu m’[pqp@tu:appeler], je t’[condp@je:aider].'],
        ['{S} [condp:réussir] l’examen si {S} [pqp:travailler] plus.', 'The si clause comes second: still si + plus-que-parfait.'],
        ['S’il [pqp@il:faire] beau hier, nous [condp@nous:aller] à la plage.'],
        ['Si {S} [pqp:se coucher] plus tôt hier, {S} [cond:avoir] moins sommeil *maintenant*.', 'Yesterday’s cause, today’s result: conditionnel présent.'],
        ['Si Paul [pqp@il:écouter] le professeur, il [condp@il:comprendre] l’exercice.'],
        ['Si {S} [pqp:acheter] cet appartement en 2010, {S} [cond:être] riche *aujourd’hui*.', 'Aujourd’hui: the result is now → conditionnel présent.', { S: 'je|tu|il|elle|Paul|Léa' }],
        ['*Si* tu [pqp@tu:voir] sa tête !', 'Si + plus-que-parfait alone: an exclamation about the past.'],
        ['*Si seulement* {S} [pqp:dire] la vérité !', 'Si seulement + plus-que-parfait: a regret about the past.'],
        ['Si le réveil [pqp@il:sonner], {S} [condp:attraper] le train.'],
        ['On [condp@on:gagner] si on [pqp@on:travailler] davantage.'],
        ['Si {S} [pqp:naître] au Japon, {S} [cond:parler] japonais.', 'Born in the past, speaking now → conditionnel présent.'],
        ['Si vous [pqp@vous:réserver], vous [condp@vous:avoir] une table.'],
        ['S’il [pqp@il:neiger], l’école [condp@elle:fermer].'],
        ['Si {S} [pqp:lire] la lettre, {S} [condp:comprendre] la situation.'],
        ['Si {S} [imp:avoir] le temps, {S} [cond:passer] *ce soir*.', 'About tonight, not the past: si + imparfait, conditionnel présent.', { or: ['present fs+fp'] }],
      ],
    },
    {
      id: 'ph-discours', lvl: 'B2', after: 'condp', ts: ['imp', 'pqp', 'cond', 'present', 'fs'], S: 'Paul|Léa|mon frère|ma sœur',
      title: 'Reported speech in the past',
      lesson: 'When the reporting verb is in the <b>past</b> (<i>il a dit que, elle m’a demandé si, il croyait que</i>), the tenses shift back: <b>présent → imparfait</b> (« Je suis malade » → <i>il a dit qu’il était malade</i>), <b>passé composé → plus-que-parfait</b> (« J’ai fini » → <i>qu’il avait fini</i>), <b>futur → conditionnel</b> (« Je viendrai » → <i>qu’il viendrait</i>). When the reporting verb is in the <b>présent</b> (<i>il dit que</i>), nothing changes. The quote is shown in brackets.',
      why: 'Reporting verb in the past: présent → imparfait, passé composé → plus-que-parfait, futur → conditionnel. Reporting verb in the présent: no change.',
      frames: [
        ['{S} *a dit* que {S} [imp:être] malade. (« Je suis malade. »)', 'Il a dit (past): présent → imparfait.'],
        ['{S} *a dit* que {S} [pqp:finir] le travail. (« J’ai fini le travail. »)', 'Il a dit (past): passé composé → plus-que-parfait.'],
        ['{S} *a dit* que {S} [cond:venir] le lendemain. (« Je viendrai demain. »)', 'Il a dit (past): futur → conditionnel.'],
        ['{S} *dit* que {S} [present:être] malade. (« Je suis malade. »)', 'Il dit (présent): no change.'],
        ['{S} *m’a demandé* si j’[imp@je:avoir] faim. (« Tu as faim ? »)', 'Il m’a demandé (past): présent → imparfait.'],
        ['{S} *a expliqué* que le train [pqp@il:partir] en retard. (« Le train est parti en retard. »)'],
        ['{S} *a promis* que {S} [cond:appeler] le soir même. (« J’appellerai ce soir. »)'],
        ['{S} *a répondu* que {S} ne [imp:savoir] pas. (« Je ne sais pas. »)'],
        ['{S} *a annoncé* que {S} [cond:se marier] en juin. (« Je me marierai en juin. »)'],
        ['{S} *a dit* que {S} [pqp:perdre] les clés. (« J’ai perdu les clés. »)'],
        ['{S} *pense* que {S} [fs:réussir]. (« Je réussirai. »)', 'Il pense (présent): the futur stays.'],
        ['{S} *croyait* que le magasin [imp@il:ouvrir] à huit heures. (« Le magasin ouvre à huit heures. »)', 'Il croyait (past): présent → imparfait.'],
        ['{S} *a écrit* que {S} [imp:habiter] désormais à Lyon. (« J’habite à Lyon maintenant. »)'],
        ['{S} *m’a dit* que {S} [pqp:voir] un film la veille. (« J’ai vu un film hier. »)', 'Passé composé → plus-que-parfait; hier → la veille.'],
        ['{S} *a demandé* si nous [cond@nous:pouvoir] l’aider. (« Est-ce que vous pourrez m’aider ? »)', 'Futur → conditionnel.'],
        ['{S} *a dit* que {S} [imp:vouloir] partir. (« Je veux partir. »)'],
        ['{S} *dit* que {S} [fs:arriver] vers midi. (« J’arriverai vers midi. »)', 'Il dit (présent): no change.'],
        ['{S} *savait* que nous [imp@nous:avoir] raison. (« Vous avez raison. »)'],
      ],
    },
    {
      id: 'ph-fa', lvl: 'B2', after: 'fa', ts: ['fa', 'fs'], S: 'PN',
      title: 'Futur antérieur: done before another future moment',
      lesson: 'The <b>futur antérieur</b> (<i>j’aurai fini, je serai parti</i>) is for something that <b>will be completed before</b> another future action or a future deadline: <i>Quand j’aurai fini, je sortirai. D’ici vendredi, j’aurai terminé. Quand tu arriveras, je serai déjà parti.</i> It is common after <i>quand, dès que, une fois que, après que</i>. When the two future actions happen <b>at the same time</b>, both are in the futur simple.',
      why: 'Completed before another future moment → futur antérieur. At the same time → futur simple.',
      frames: [
        ['*Quand* {S} [fa:finir] les devoirs, {S} [fs:pouvoir] sortir.', 'The homework will be finished first → futur antérieur.'],
        ['*Dès que* {S} [fa:recevoir] le paiement, {S} [fs:envoyer] le colis.'],
        ['*D’ici vendredi*, {S} [fa:terminer] le rapport.', 'D’ici vendredi: completed before a future deadline → futur antérieur.'],
        ['*Une fois que* tu [fa@tu:lire] le livre, tu me le [fs@tu:prêter].'],
        ['Nous [fs@nous:servir] le dîner *après que* les invités [fa@ils:arriver].', 'The guests arrive first → futur antérieur.'],
        ['*Quand* tu [fs@tu:arriver], le train [fa@il:partir] : ce sera trop tard !', 'The train leaves before you arrive → futur antérieur.'],
        ['*Avant minuit*, {S} [fa:rentrer].', 'Back before a future time → futur antérieur.'],
        ['*Quand* {S} [fs:être] à Paris, {S} [fs:visiter] le Louvre.', 'At the same time (while there) → futur simple in both.'],
        ['*Lorsque* {S} [fa:trouver] un travail, {S} [fs:chercher] un appartement.'],
        ['*Dans deux ans*, {S} [fa:finir] le master.'],
        ['Je te [fs@je:rendre] ton livre *quand* je l’[fa@je:lire].'],
        ['*Quand* vous [fa@vous:goûter] ce plat, vous [fs@vous:comprendre].'],
        ['Le film [fa@il:commencer] *quand* nous [fs@nous:arriver].', 'It will have started before we arrive → futur antérieur.'],
        ['*Une fois que* les enfants [fa@ils:se coucher], nous [fs@nous:regarder] un film.'],
        ['*Dans un an*, {S} [fa:oublier] cette histoire.'],
        ['*Après que* {S} [fa:partir], la maison [fs@elle:sembler] vide.'],
        ['*Quand* {S} [fs:avoir] le temps, {S} [fs:appeler] Marc.', 'Having time and calling go together → futur simple in both.'],
        ['*Dès que* {S} [fa:se réveiller], {S} [fs:prendre] un café.'],
      ],
    },
    {
      id: 'ph-subj2', lvl: 'B2', after: 'subj-irr', ts: ['subj', 'present', 'fs', 'fp'], S: 'X',
      title: 'Subjonctif or indicatif: feelings, doubt, opinion',
      lesson: 'Use the <b>subjonctif</b> after <b>feelings</b> (<i>être content que, être triste que, avoir peur que, regretter que, c’est dommage que, être surpris que</i>), <b>doubt and possibility</b> (<i>douter que, il est possible que, il se peut que</i>) and <b>opinions in the negative</b> (<i>je ne pense pas que, je ne crois pas que</i>). Use the <b>indicatif</b> (présent or futur, as the meaning needs) after <b>certainty and plain opinion</b>: <i>penser que, croire que, trouver que, savoir que, être sûr que, il est certain que, il est probable que, il est évident que</i>, and after <i>espérer que</i>.',
      why: 'Feelings, doubt, possibility, negative opinions → subjonctif. Certainty, plain opinion, espérer, probable → indicatif.',
      frames: [
        ['Je suis *content que* {S} [subj:venir].', 'A feeling → subjonctif.'],
        ['Je *pense que* {S} [present:avoir] raison.', 'Penser que (an opinion, affirmative) → indicatif.'],
        ['Je *ne pense pas que* {S} [subj:avoir] raison.', 'Ne pas penser que (negative opinion) → subjonctif.'],
        ['Je *suis sûr que* {S} [fs+fp:réussir].', 'Certainty → indicatif (here the futur).'],
        ['J’*ai peur que* {S} [subj:être] en retard.', 'Avoir peur que (a fear) → subjonctif.'],
        ['J’*espère que* {S} [fs+fp+present:venir] demain.', 'Espérer que → indicatif (often the futur), never the subjonctif.'],
        ['Je *doute que* {S} [subj:pouvoir] venir.', 'Doubt → subjonctif.'],
        ['*Il est possible que* {S} [subj:partir] plus tôt.', 'Possible → subjonctif.'],
        ['*Il est probable que* {S} [fs+fp+present:partir] plus tôt.', 'Probable → indicatif (unlike possible).'],
        ['Je *crois que* {S} [present:savoir] la vérité.', 'Croire que (affirmative) → indicatif.'],
        ['Je *ne crois pas que* {S} [subj:savoir] la vérité.', 'Ne pas croire que → subjonctif.'],
        ['Je *regrette que* {S} [subj:partir] si tôt.', 'Regret → subjonctif.'],
        ['Je *sais que* {S} [present:avoir] beaucoup de travail.', 'Savoir que (a fact) → indicatif.'],
        ['*C’est dommage que* {S} ne [subj:pouvoir] pas venir.', 'C’est dommage que → subjonctif.'],
        ['Je suis *surpris que* {S} [subj:connaître] Marc.', 'Surprise → subjonctif.'],
        ['*Il se peut que* {S} [subj:avoir] raison.', 'Il se peut que (maybe) → subjonctif.'],
        ['Je *trouve que* {S} [present:parler] trop vite.', 'Trouver que (an opinion) → indicatif.'],
        ['*Il est évident que* {S} [present:dire] la vérité.', 'Évident (certain) → indicatif.'],
        ['Je suis *triste que* {S} [subj:aller] vivre si loin.'],
        ['*Il est certain qu’*il [fs+fp@il:faire] beau demain.', 'Certain → indicatif.'],
      ],
    },
    {
      id: 'ph-subj3', lvl: 'B2', after: 'subj-irr', ts: ['subj', 'present', 'inf', 'pc', 'fa'], S: 'X',
      title: 'Conjunctions: subjonctif or indicatif?',
      lesson: '<b>Subjonctif</b> after <i>pour que, afin que</i> (so that), <i>bien que, quoique</i> (although), <i>avant que, jusqu’à ce que, en attendant que, à moins que, sans que, à condition que, de peur que</i>. <b>Indicatif</b> after <i>parce que, puisque, pendant que, alors que, tandis que, depuis que, après que, dès que</i>. Note <i>avant que</i> + subjonctif but <i>après que</i> + indicatif. With the <b>same subject</b>, use a preposition + <b>infinitive</b>: <i>pour partir, avant de partir, sans dire, afin de</i>.',
      why: 'pour que, bien que, avant que, jusqu’à ce que, à moins que, sans que, à condition que → subjonctif. parce que, puisque, pendant que, alors que, depuis que, après que → indicatif. Same subject → preposition + infinitive.',
      frames: [
        ['Je parle lentement *pour que* {S} [subj:comprendre].', 'Pour que (so that) → subjonctif.'],
        ['*Bien que* {S} [subj:avoir] peu de temps, {S} [present:venir] à la réunion.', 'Bien que (although) → subjonctif.'],
        ['{S} [present:rester] à la maison *parce qu’*il [present@il:pleuvoir].', 'Parce que → indicatif.'],
        ['Range ta chambre *avant que* tes parents [subj@ils:rentrer].', 'Avant que → subjonctif.'],
        ['Nous partirons *après que* tu [fa@tu:finir].', 'Après que → indicatif (here the futur antérieur), unlike avant que.'],
        ['*Pendant que* {S} [present:travailler], les enfants jouent dehors.', 'Pendant que → indicatif.'],
        ['Je t’attends *jusqu’à ce que* tu [subj@tu:revenir].', 'Jusqu’à ce que → subjonctif.'],
        ['On partira à dix heures, *à moins qu’*il [subj@il:pleuvoir].', 'À moins que (unless) → subjonctif.'],
        ['Il est parti *sans que* {S} [subj:pouvoir] lui dire au revoir.', 'Sans que → subjonctif.', { S: 'je|tu|nous|vous|Léa|mes parents' }],
        ['Je te prête la voiture *à condition que* tu [subj@tu:faire] le plein.', 'À condition que → subjonctif.'],
        ['*Puisque* {S} [present:avoir] le temps, {S} [present:pouvoir] m’aider.', 'Puisque (since) → indicatif.', { S: 'tu|vous|il|elle|ils|elles|Paul|Léa|mes parents' }],
        ['*Depuis que* {S} [present:faire] du sport, {S} [present:dormir] mieux.', 'Depuis que → indicatif.'],
        ['{S} [present:travailler] *pour* [inf:payer] le loyer.', 'Same subject → pour + infinitive (not pour que).', { S: 'P' }],
        ['{S} [present:se laver] les mains *avant de* [inf:manger].', 'Same subject → avant de + infinitive.', { S: 'P' }],
        ['Ferme la porte *pour que* le chat ne [subj@il:sortir] pas.'],
        ['*Alors qu’*il [present@il:faire] beau à Nice, il pleut à Paris.', 'Alors que (whereas) → indicatif.'],
        ['*Quoique* {S} [subj:connaître] la réponse, {S} ne [present:dire] rien.', 'Quoique (although) → subjonctif.'],
        ['Je partirai *avant que* le soleil [subj@il:se lever].'],
        ['{S} [pc:partir] *sans* [inf:dire] au revoir.', 'Same subject → sans + infinitive.', { S: 'P' }],
        ['Parle plus fort *afin que* tout le monde [subj@il:entendre].', 'Afin que → subjonctif.'],
      ],
    },
    {
      id: 'ph-subjp', lvl: 'B2', after: 'subjp', ts: ['subjp', 'subj'], S: 'X',
      title: 'Subjonctif passé or présent?',
      lesson: 'After a trigger that needs the subjonctif, use the <b>subjonctif présent</b> for something at the same time or later, and the <b>subjonctif passé</b> (<i>que j’aie fini, qu’elle soit partie</i>) for something <b>already completed</b>: <i>Je suis content que tu viennes</i> (you are coming) / <i>que tu sois venu</i> (you came). It also marks something completed before a future deadline: <i>Il faut que tu aies fini avant midi.</i>',
      why: 'Same time or later → subjonctif présent. Already completed → subjonctif passé (avoir/être in the subjonctif + participle).',
      frames: [
        ['Je suis content que {S} [subjp:venir] *hier*.', 'Hier: already happened → subjonctif passé.'],
        ['Je suis content que {S} [subj:venir] *demain*.', 'Demain: still to come → subjonctif présent.'],
        ['C’est dommage que {S} [subjp:rater] le concert *samedi dernier*.'],
        ['Il faut que {S} [subjp:finir] *avant midi*.', 'Completed before a deadline → subjonctif passé.'],
        ['Je ne pense pas que {S} [subjp:voir] ce film *l’année dernière*.'],
        ['Je regrette que {S} [subjp:partir] si tôt *hier soir*.', 'Already happened → subjonctif passé (with être, the participle agrees).'],
        ['Je regrette que {S} [subj:partir] *demain*.'],
        ['*Bien que* {S} [subjp:dormir] dix heures *cette nuit*, {S} [present:avoir] encore sommeil.'],
        ['Il est possible que Paul [subjp@il:oublier] notre rendez-vous *hier*.'],
        ['Je suis surpris que {S} [subjp:réussir] l’examen *la semaine dernière*.'],
        ['Rentre *avant que* la nuit [subj@elle:tomber].', 'Night has not fallen yet → subjonctif présent.'],
        ['Je suis désolé que {S} [subjp:attendre] si longtemps *ce matin*.'],
        ['C’est dommage que tu [subjp@tu:manquer] la fête *hier*.'],
        ['Nous sommes heureux que vous [subj@vous:être] là *ce soir*.'],
        ['Je suis triste que mes amis [subjp@ils:déménager] *le mois dernier*.'],
        ['Attends que tout le monde [subjp@il:finir] *avant de* sortir de table.', 'Everyone must have finished first → subjonctif passé.'],
        ['Je doute que {S} [subjp:comprendre] la question *hier*.'],
      ],
    },
    {
      id: 'ph-subjrel', lvl: 'C1', after: 'subj-irr', ts: ['subj', 'present', 'subjp', 'pc'], S: 'P',
      title: 'Subjonctif in relative clauses',
      lesson: 'In a relative clause (<i>qui, que</i>), use the <b>subjonctif</b> when the thing is <b>wanted but not known to exist</b>: <i>Je cherche quelqu’un qui sache parler chinois</i>; after a <b>negative</b> about its existence: <i>Il n’y a personne qui puisse m’aider</i>; and, in careful style, after a <b>superlative</b> or <i>le seul, l’unique</i>: <i>C’est le meilleur film que j’aie vu.</i> When it <b>exists and is known</b>, use the <b>indicatif</b>: <i>Je connais quelqu’un qui sait parler chinois.</i>',
      why: 'Sought but not known to exist, denied, or after a superlative / le seul → subjonctif. Exists and is known → indicatif.',
      frames: [
        ['Je *cherche* quelqu’un qui [subj@il:savoir] parler chinois.', 'Looking for someone who may not exist → subjonctif.'],
        ['Je *connais* quelqu’un qui [present@il:savoir] parler chinois.', 'This person exists and I know them → indicatif.'],
        ['*Il n’y a personne* qui [subj@il:pouvoir] m’aider.', 'Denied existence → subjonctif.'],
        ['Nous *cherchons* un appartement qui [subj@il:avoir] un balcon.', 'Wanted, not found yet → subjonctif.'],
        ['Nous *avons trouvé* un appartement qui [present@il:avoir] un balcon.', 'Found, it exists → indicatif.'],
        ['C’est *le meilleur* film que {S} [subjp:voir].', 'After a superlative → subjonctif (here passé: the seeing is over).'],
        ['C’est *le seul* restaurant qui [subj@il:être] ouvert le lundi.', 'After le seul → subjonctif.'],
        ['*Y a-t-il* un médecin qui [subj@il:parler] anglais ?', 'Asking whether one exists → subjonctif in careful style; the indicatif is also heard.', { or: ['present'] }],
        ['Je *ne connais aucun* hôtel qui [subj@il:accepter] les chiens.', 'Ne … aucun: denied existence → subjonctif.'],
        ['C’est *la plus belle* ville que {S} [subjp:visiter].', 'Superlative → subjonctif passé.'],
        ['Je *veux* une voiture qui ne [subj@elle:consommer] pas trop.', 'Wanted, not owned yet → subjonctif.'],
        ['J’*ai* une voiture qui ne [present@elle:consommer] pas trop.', 'Owned, it exists → indicatif.'],
        ['C’est *le premier* livre que {S} [subjp:lire] en français.', 'After le premier → subjonctif in careful style; the indicatif is common in speech.', { or: ['pc'] }],
        ['Il n’y a *rien* qui [subj@il:pouvoir] le consoler.', 'Nothing exists that… → subjonctif.'],
        ['Je cherche un collègue qui [subj@il:vouloir] travailler le samedi.'],
        ['Paul *a* un collègue qui [present@il:vouloir] travailler le samedi.', 'He has one: it exists → indicatif.'],
        ['C’est *l’unique* personne qui [subj@elle:comprendre] ce problème.', 'After l’unique → subjonctif.'],
        ['Trouvez-moi quelqu’un qui [subj@il:faire] mieux !', 'Someone not found yet → subjonctif.'],
      ],
    },
    {
      id: 'ph-nuance', lvl: 'C1', after: 'subj-irr', ts: ['subj', 'present', 'fs', 'pc'], S: 'X',
      title: 'Same words, different mood, different meaning',
      lesson: 'Some verbs take either mood, and the mood <b>changes the meaning</b>. <i>Dire, écrire, crier que</i> + indicatif reports a fact; + subjonctif gives an <b>order</b>: <i>Il dit que tu viens</i> (says you are coming) / <i>Il dit que tu viennes</i> (tells you to come). <i>Comprendre que</i> + indicatif = realise; + subjonctif = find it understandable. <i>Supposer que</i> = guess → indicatif; <i>supposons que</i> = imagine → subjonctif. <i>De sorte que</i> + indicatif = with the result that; + subjonctif = so that (a purpose). <i>Il me semble que</i> → indicatif, but <i>il semble que</i> → subjonctif. <i>Probable</i> → indicatif, but <i>peu probable</i> → subjonctif. <i>Quoi que, où que, qui que</i> (whatever, wherever, whoever) → subjonctif.',
      why: 'A fact → indicatif. An order, a purpose, a hypothesis or doubt → subjonctif.',
      frames: [
        ['Bonne nouvelle : Paul *dit* que tu [present@tu:venir] ce soir.', 'Dire que reporting news → indicatif.'],
        ['Paul *dit* que tu [subj@tu:venir] tout de suite : c’est un ordre.', 'Dire que giving an order → subjonctif.'],
        ['Le médecin *dit* que je [present@je:aller] mieux.', 'Reporting a fact → indicatif.'],
        ['Le médecin *dit* que je [subj@je:rester] au lit : c’est la consigne.', 'An order → subjonctif.'],
        ['Je *comprends enfin* que tu [present@tu:avoir] raison.', 'Comprendre que = realise → indicatif.'],
        ['Je *comprends* que {S} [subj:être] déçu : c’est normal.', 'Comprendre que = find understandable → subjonctif.', { S: 'tu|il|Paul' }],
        ['Il *crie* que tout le monde [subj@il:sortir] immédiatement !', 'Crier que as an order → subjonctif.'],
        ['Il *crie* qu’il [present@il:avoir] faim.', 'Crier que reporting a fact → indicatif.'],
        ['*Supposons que* {S} [subj:avoir] raison : que fait-on ?', 'Supposons que (imagine) → subjonctif.'],
        ['Je *suppose que* {S} [present:avoir] faim.', 'Je suppose que (I guess) → indicatif.'],
        ['Il a parlé fort, *de sorte que* tout le monde l’[pc@il:entendre].', 'De sorte que + a result that happened → indicatif.'],
        ['Parle fort *de sorte que* tout le monde [subj@il:entendre].', 'De sorte que + a purpose (so that) → subjonctif.'],
        ['*Il me semble* que {S} [present:avoir] raison.', 'Il me semble que → indicatif.'],
        ['*Il semble* que {S} [subj:avoir] raison.', 'Il semble que (without me) → subjonctif.'],
        ['Il est *probable* qu’il [fs@il:pleuvoir] demain.', 'Probable → indicatif.'],
        ['Il est *peu probable* qu’il [subj@il:pleuvoir] demain.', 'Peu probable → subjonctif.'],
        ['*Quoi que* {S} [subj:faire], ce sera difficile.', 'Quoi que (whatever) → subjonctif.'],
        ['*Où que* {S} [subj:aller], il fait chaud en été.', 'Où que (wherever) → subjonctif.'],
        ['Je *suis sûr* qu’il [fs@il:venir].', 'Certain → indicatif.'],
        ['Je *ne suis pas sûr* qu’il [subj@il:venir].', 'Not sure → subjonctif.'],
      ],
    },
    {
      id: 'ph-ps', lvl: 'C1', after: 'pa', ts: ['ps', 'imp', 'pa', 'pqp'], mc: true, S: 'il|elle|ils|elles|Paul|Léa|les enfants',
      title: 'Reading: passé simple, imparfait, passé antérieur',
      lesson: 'In written narration (novels, tales, history), the <b>passé simple</b> takes the place of the passé composé for the <b>events</b>: <i>Il entra, s’assit et attendit.</i> The <b>imparfait</b> still sets the scene, describes and gives habits: <i>Il faisait nuit. Il pleuvait.</i> After <i>quand, lorsque, dès que, aussitôt que, après que</i>, an event completed just before another passé simple is in the <b>passé antérieur</b>: <i>Quand il eut fini, il sortit.</i> The <b>plus-que-parfait</b> is an earlier past in the background: <i>Il avait plu toute la nuit.</i> These tenses are for reading, so here you choose the form.',
      why: 'Events → passé simple. Scene, description, habits → imparfait. Done just before an event, after quand / dès que → passé antérieur. Earlier background → plus-que-parfait.',
      frames: [
        ['Il [imp@il:faire] nuit. *Soudain*, {S} [ps:entendre] un cri.', 'The scene (imparfait), then a sudden event (passé simple).'],
        ['{S} [ps:entrer] et [ps:s’asseoir] près du feu.', 'A sequence of events → passé simple.'],
        ['Le château [imp@il:être] immense et [imp@il:dominer] la vallée.', 'A description → imparfait.'],
        ['*Quand* {S} [pa:finir] de manger, {S} [ps:sortir].', 'Done just before another event, after quand → passé antérieur.'],
        ['{S} [imp:se promener] *chaque soir* au bord de la rivière.', 'Chaque soir: a habit → imparfait.'],
        ['*Un matin*, {S} [ps:décider] de partir.', 'One event → passé simple.'],
        ['*Dès que* le roi [pa@il:mourir], la guerre [ps@elle:commencer].', 'Dès que + done just before → passé antérieur; the war starting is the event.'],
        ['La pluie [pqp@elle:tomber] toute la nuit ; *au matin*, les routes [imp@elles:être] inondées.', 'Earlier background → plus-que-parfait; the state in the morning → imparfait.'],
        ['{S} [ps:ouvrir] la lettre et [ps:pâlir].', 'Two events → passé simple.'],
        ['*Pendant que* {S} [imp:dormir], le voleur [ps@il:entrer].', 'In progress (imparfait), interrupted by an event (passé simple).'],
        ['*Aussitôt que* {S} [pa:arriver], {S} [ps:se coucher].', 'Aussitôt que + done just before → passé antérieur.'],
        ['Napoléon [ps@il:naître] en 1769.', 'A dated event in history → passé simple.'],
        ['*Après qu’*il [pa@il:parler], tout le monde [ps@il:applaudir].', 'Après que + done just before → passé antérieur.'],
        ['*Tout à coup*, la porte [ps@elle:claquer].', 'A sudden event → passé simple.'],
        ['*Autrefois*, les paysans [imp@ils:travailler] du matin au soir.', 'Autrefois: a habit → imparfait.'],
        ['*Lorsque* la nuit [pa@elle:tomber], ils [ps@ils:allumer] un feu.', 'Lorsque + done just before → passé antérieur.'],
        ['Elle [ps@elle:prendre] son manteau et [ps@elle:partir] sans un mot.', 'Events in sequence → passé simple.'],
        ['{S} [imp:avoir] peur, car la forêt [imp@elle:être] sombre.', 'Feelings and description → imparfait.'],
      ],
    },
    {
      id: 'ph-lit', lvl: 'C2', after: 'pqps', ts: ['subji', 'pqps', 'ps', 'pa'], mc: true, S: 'il|elle|Paul|Léa',
      title: 'Reading: literary subjonctifs',
      lesson: 'In classical and formal literary prose, after a main verb in a <b>past tense</b> or the conditionnel, the subjonctif follows the <i>concordance des temps</i>: the <b>subjonctif imparfait</b> (<i>qu’il fût, qu’il vînt</i>) for something at the same time or later, the <b>plus-que-parfait du subjonctif</b> (<i>qu’il eût fini, qu’il fût parti</i>) for something <b>earlier</b>. The plus-que-parfait du subjonctif also stands for the conditionnel passé in elevated style: <i>Il eût fallu partir</i> (= il aurait fallu). Watch the circumflex: <i>qu’il fût</i> (subjonctif) but <i>il fut</i> (passé simple). Modern French uses the subjonctif présent and passé instead; these are for reading.',
      why: 'Same time or later → subjonctif imparfait (qu’il fût). Earlier → plus-que-parfait du subjonctif (qu’il eût été). No que, a plain event → passé simple (il fut).',
      frames: [
        ['Il *fallait que* {S} [subji:partir] avant l’aube.', 'Past main verb, same time or later → subjonctif imparfait.'],
        ['Elle *craignait que* son fils ne [subji@il:être] malade.', 'Craindre que (past), same time → subjonctif imparfait (ne is literary, not negative).'],
        ['*Bien que* {S} [pqps:finir] son travail, {S} ne partit pas.', 'The work was finished earlier → plus-que-parfait du subjonctif.'],
        ['Il [pqps@il:falloir] partir plus tôt.', 'Il eût fallu = il aurait fallu: the plus-que-parfait du subjonctif as a conditionnel passé.'],
        ['Le roi *ordonna* qu’on [subji@on:fermer] les portes.', 'An order in the past, for later → subjonctif imparfait.'],
        ['Il *attendit* que la pluie [subji@elle:cesser].', 'Attendre que (past), later → subjonctif imparfait.'],
        ['Elle *était heureuse* que son frère [pqps@il:revenir] la veille.', 'La veille: earlier → plus-que-parfait du subjonctif.'],
        ['Il *voulait* que ses enfants [subji@ils:apprendre] le latin.', 'Vouloir que (past) → subjonctif imparfait.'],
        ['*Quoiqu’*il [subji@il:être] tard, il continua d’écrire.', 'Quoique, same time → subjonctif imparfait (fût, with the circumflex).'],
        ['Ce [ps@il:être] un hiver terrible.', 'No que, a plain past event → passé simple (fut, without circumflex).'],
        ['*Avant qu’*il [subji@il:pouvoir] répondre, elle était partie.', 'Avant que → subjonctif imparfait.'],
        ['Il *doutait* qu’elle l’[pqps@elle:comprendre].', 'Doubt about something earlier → plus-que-parfait du subjonctif.'],
        ['On *craignait* qu’il ne [pqps@il:se perdre] dans la forêt.', 'Feared to have happened already → plus-que-parfait du subjonctif.'],
        ['Il *fallut* qu’elle [subji@elle:venir] elle-même.', 'Falloir (passé simple) que, later → subjonctif imparfait.'],
        ['Ce soir-là, il [ps@il:avoir] très peur.', 'A plain past event → passé simple (eut, no circumflex).'],
        ['Il *semblait* qu’elle [pqps@elle:pleurer].', 'She had cried earlier → plus-que-parfait du subjonctif.'],
        ['Il *était temps* qu’ils [subji@ils:partir].', 'Il était temps que → subjonctif imparfait.'],
        ['*Dès qu’*il [pa@il:dîner], il [ps@il:sortir].', 'Dès que + done just before → passé antérieur (no subjonctif here).'],
      ],
    },
  ];

  // ---------- parsing ----------
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  const tensesOf = (spec) => spec.split('+');
  function parseFrame(step, f) {
    const [s, why, o = {}] = f;
    const parts = s.split(/(\{S\}|\[[^\]]+\])/).filter((x) => x !== '').map((x) => {
      if (x === '{S}') return { k: 's' };
      const m = /^\[([^:\]]+):([^\]]+)\]$/.exec(x);
      if (!m) return { k: 't', s: x };
      const [spec, at] = m[1].split('@');
      const opts = m[2].split('|').map((o) => {
        const [head, ...rest] = o.split('/');
        const [v, ax] = head.split('!');
        return { v: v.replace(/’/g, "'").trim(), ax: ax || null, cmp: rest.join('/').trim() };
      });
      return { k: 'b', ts: tensesOf(spec), at: at || null, opts };
    });
    const blanks = parts.filter((p) => p.k === 'b');
    const alts = (o.or || []).map((x) => x.split(' ').map(tensesOf));
    return { id: step.id + ':' + hash(s), step: step.id, s, why: why || step.why, S: o.S || step.S, parts, tuples: [blanks.map((b) => b.ts), ...alts],
      mc: o.mc ?? !!step.mc, mcTs: step.ts };
  }
  for (const st of STEPS) st.frames = st.frames.map((f) => parseFrame(st, f));
  const FRAME = new Map(STEPS.flatMap((st) => st.frames.map((f) => [f.id, f])));

  // ---------- one sentence from a frame ----------
  const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
  // choice: optional fixed picks { subj, opts: [index per blank] } (to rebuild a sentence for undo)
  function instantiate(frame, rnd = Math.random, choice) {
    const subj = choice?.subj ?? pick(subjects(frame.S), rnd);
    const picks = [];
    const blanks = frame.parts.filter((p) => p.k === 'b').map((part, i) => {
      const oi = choice?.opts?.[i] ?? Math.floor(rnd() * part.opts.length);
      picks.push(oi);
      const o = part.opts[oi], sk = part.at || subj, info = SUBJ[sk];
      const v = E.verb(o.v);
      const tuples = frame.tuples.map((tup) => {
        const ts = tup[i], forms = ts.map((t) => t === 'inf' ? { acc: [v.i], disp: v.i, ax: null } : E.conjFor(v, t, info.p, { g: info.g, ax: o.ax })).filter(Boolean);
        return { ts, acc: [...new Set(forms.flatMap((c) => c.acc))], disp: forms[0]?.disp || '', ax: forms[0]?.ax || null };
      });
      // multiple choice: the verb's form in each of the step's tenses, shuffled
      let choices = null;
      if (frame.mc) {
        const forms = [...new Set([...tuples.map((t) => t.acc[0]), ...frame.mcTs.map((t) => E.conjFor(v, t, info.p, { g: info.g, ax: o.ax })?.acc[0])].filter(Boolean))];
        choices = forms.map((f) => [rnd(), f]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      }
      return { v: o.v, cmp: o.cmp, sk, p: info.p, g: info.g, ax: o.ax, tuples, choices };
    });
    return { frame, subj, picks, blanks, key: frame.id + '|' + subj + '|' + picks.join(',') };
  }

  // The sentence as segments: { t: text } or { b: blank index }. With `filled` (a string per blank),
  // blanks become text and elision is applied around them; without it, only around the subject
  // (so the question does not give away whether the answer starts with a vowel).
  function segments(inst, filled) {
    const out = []; let nS = 0, bi = 0;
    for (const p of inst.frame.parts) {
      if (p.k === 't') out.push({ t: p.s });
      else if (p.k === 's') { const info = SUBJ[inst.subj]; out.push({ t: nS++ && info.pro ? info.pro : inst.subj, subj: true }); }
      else {
        const i = bi++, cmp = inst.blanks[i].cmp;
        out.push(filled ? { t: filled[i] + (cmp ? ' ' + cmp : ''), ans: true, b: i } : { b: i, cmp });
      }
    }
    // elision: je → j', que → qu', ne → n', si il → s'il
    const startOf = (k) => { const x = out[k]; return x && x.t !== undefined ? x : null; };
    for (let k = 0; k < out.length; k++) {
      const x = out[k]; if (x.t === undefined) continue;
      const nx = out[k + 1];
      // "je" (subject or text) followed by " " + a word starting with a vowel
      const tail = /(^|[\s’'(*])(je|Je|que|Que|lorsque|Lorsque|puisque|Puisque|quoique|Quoique|ne|si|Si)(\*?)\s$/.exec(x.t + (x.subj ? ' ' : ''));
      let next = null, joinSpace = false;
      if (x.subj && nx && nx.t !== undefined && nx.t.startsWith(' ')) {
        const rest = nx.t.slice(1);
        if (rest) next = rest; else if (startOf(k + 2)) next = startOf(k + 2).t;
        joinSpace = true;
      } else if (!x.subj && nx && nx.t !== undefined) next = nx.t;
      if (!tail || next == null) continue;
      const w = tail[2].toLowerCase();
      const vowel = E.startsVowel(next.replace(/^[*\s]+/, ''), false);
      const elide = (w === 'si') ? /^(il|ils)\b/.test(next) : vowel;
      if (!elide) continue;
      // a cue's closing * stays after the apostrophe: "*il faut que* elle" → "*il faut qu’*elle"
      const rep = (w === 'si' ? tail[2][0] + "’" : tail[2].slice(0, -1) + '’') + tail[3];
      if (x.subj) { x.t = rep; if (joinSpace) nx.t = nx.t.slice(1); }
      else x.t = x.t.slice(0, x.t.length - tail[2].length - tail[3].length - 1) + rep;
    }
    // capital at the start
    const first = out.find((x) => x.t !== undefined ? x.t.trim() : true);
    if (first && first.t !== undefined) first.t = first.t.replace(/^(\s*\*?)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
    return out;
  }
  const plain = (segs) => segs.map((x) => x.t ?? ('…' + (x.cmp ? ' ' + x.cmp : ''))).join('').replace(/\*/g, '').replace(/\s+/g, ' ').trim();

  // What a wrong answer was, if it is a real form of the verb: another tense, the other
  // auxiliary, a missing/extra agreement, or another person's form.
  // prefer: tenses to try first (the step's own), so "finit" in a passé simple step is not called a présent
  function diagnose(b, tuple, input, normalize, prefer = []) {
    const n = normalize(input); if (!n) return null;
    const v = E.verb(b.v), info = SUBJ[b.sk];
    const has = (c) => c && c.acc.some((f) => normalize(f) === n);
    const exp = { ts: tuple.ts, ax: tuple.ax };
    if (!exp.ts.includes('inf') && normalize(v.i) === n) return { kind: 'tense', t: 'inf' };
    for (const t of exp.ts) {
      if (t === 'inf' || !E.COMPOUND[t]) continue;
      if (has(E.conjFor(v, t, b.p, { g: info.g, ax: exp.ax === 'a' ? 'e' : 'a', force: true }))
        || has(E.conjFor(v, t, b.p, { ax: exp.ax === 'a' ? 'e' : 'a', force: true }))) return { kind: 'aux', t, ax: exp.ax };
      for (const pp of ['ms', 'mp', 'fs', 'fp']) if (has(E.conjFor(v, t, b.p, { ax: exp.ax, force: true, pp }))) return { kind: 'agree', t, ax: exp.ax };
    }
    for (const t of exp.ts) for (let p = 0; p < 6; p++) if (t !== 'inf' && p !== b.p && has(E.conjFor(v, t, p, {}))) return { kind: 'person', t };
    const order = [...prefer, ...E.TENSES.map((T) => T.id)].filter((t, k, a) => t !== 'inf' && a.indexOf(t) === k);
    for (const t of order) {
      if (exp.ts.includes(t)) continue;
      if (has(E.conjFor(v, t, b.p, { g: info.g, ax: b.ax })) || has(E.conjFor(v, t, b.p, {}))) return { kind: 'tense', t };
    }
    return null;
  }

  const api = { STEPS, FRAME, SUBJ, SETS, subjects, instantiate, segments, plain, diagnose };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Phrases = api;
})(typeof window !== 'undefined' ? window : globalThis);
