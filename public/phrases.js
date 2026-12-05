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
//   [t@il:verb]    the blank's subject is written in the sentence ("le train"); @il gives its
//                  person and gender (any key of SUBJ).
//   [t:a|b|c]      the verb is picked from a list; "verb/complement" puts words after it:
//                  [pc:aller/au cinéma|rester/à la maison]. "sortir!a" forces avoir.
//   *quand*        the cue word, underlined in the sentence.
//
// Frame entries are [sentence, why?, options?]. Options:
//   S:  subject set for this frame: letters of SETS (e.g. 'PN') or a list 'je|nous'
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
    return { id: step.id + ':' + hash(s), step: step.id, s, why: why || step.why, S: o.S || step.S, parts, tuples: [blanks.map((b) => b.ts), ...alts] };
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
        const ts = tup[i], forms = ts.map((t) => E.conjFor(v, t, info.p, { g: info.g, ax: o.ax })).filter(Boolean);
        return { ts, acc: [...new Set(forms.flatMap((c) => c.acc))], disp: forms[0]?.disp || '', ax: forms[0]?.ax || null };
      });
      return { v: o.v, cmp: o.cmp, sk, p: info.p, g: info.g, ax: o.ax, tuples };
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
      const tail = /(^|[\s’'(])(je|Je|que|Que|ne|si|Si)\s$/.exec(x.t + (x.subj ? ' ' : ''));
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
      const rep = (w === 'si' ? tail[2][0] + "’" : tail[2].slice(0, -1) + '’');
      if (x.subj) { x.t = rep; if (joinSpace) nx.t = nx.t.slice(1); }
      else x.t = x.t.slice(0, x.t.length - tail[2].length - 1) + rep;
    }
    // capital at the start
    const first = out.find((x) => x.t !== undefined ? x.t.trim() : true);
    if (first && first.t !== undefined) first.t = first.t.replace(/^(\s*\*?)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
    return out;
  }
  const plain = (segs) => segs.map((x) => x.t ?? ('…' + (x.cmp ? ' ' + x.cmp : ''))).join('').replace(/\*/g, '').replace(/\s+/g, ' ').trim();

  // What a wrong answer was, if it is a real form of the verb: another tense, the other
  // auxiliary, a missing/extra agreement, or another person's form.
  function diagnose(b, tuple, input, normalize) {
    const n = normalize(input); if (!n) return null;
    const v = E.verb(b.v), info = SUBJ[b.sk];
    const has = (c) => c && c.acc.some((f) => normalize(f) === n);
    const exp = { ts: tuple.ts, ax: tuple.ax };
    for (const t of exp.ts) {
      if (!E.COMPOUND[t]) continue;
      if (has(E.conjFor(v, t, b.p, { g: info.g, ax: exp.ax === 'a' ? 'e' : 'a', force: true }))
        || has(E.conjFor(v, t, b.p, { ax: exp.ax === 'a' ? 'e' : 'a', force: true }))) return { kind: 'aux', t, ax: exp.ax };
      for (const pp of ['ms', 'mp', 'fs', 'fp']) if (has(E.conjFor(v, t, b.p, { ax: exp.ax, force: true, pp }))) return { kind: 'agree', t, ax: exp.ax };
    }
    for (const t of exp.ts) for (let p = 0; p < 6; p++) if (p !== b.p && has(E.conjFor(v, t, p, {}))) return { kind: 'person', t };
    for (const T of E.TENSES) {
      if (exp.ts.includes(T.id)) continue;
      if (has(E.conjFor(v, T.id, b.p, { g: info.g, ax: b.ax })) || has(E.conjFor(v, T.id, b.p, {}))) return { kind: 'tense', t: T.id };
    }
    return null;
  }

  const api = { STEPS, FRAME, SUBJ, SETS, subjects, instantiate, segments, plain, diagnose };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Phrases = api;
})(typeof window !== 'undefined' ? window : globalThis);
