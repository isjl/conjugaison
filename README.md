# Conjugaison

Practise French conjugation: the 3,000 most frequent verbs (plus ~120 common pronominal ones such as *se lever*), each tagged with an estimated CEFR level (A1–C2), in 16 tenses: the twelve of everyday French (présent, passé composé, imparfait, plus-que-parfait, futur proche, futur simple, futur antérieur, conditionnel présent and passé, subjonctif présent and passé, impératif) and the four literary ones, for reading (passé simple, passé antérieur, subjonctif imparfait and plus-que-parfait du subjonctif). A roadmap of small steps takes you through them in teaching order. A second roadmap, Phrases, practises choosing the tense, auxiliary and agreement in sentences (depuis + présent, avoir or être, imparfait or passé composé, si clauses, the plus-que-parfait…).

Plain HTML, CSS and JS, with no build step at runtime. Progress lives in the browser's localStorage, so clearing site data resets it (the Progrès page can export and import a backup; each export is timestamped).

Live at <https://longkutoy.com/conjugaison/>.

## Layout

- `public/`: the deployed site
  - `engine.js`: builds every form from `verbs.json` (simple tenses from templates; compound tenses, agreement, pronominal pronouns, elision and impératif in code)
  - `app.js`: drill, tableau, verb browser and progress views, plus the spaced-repetition logic
  - `roadmap.js`: the study roadmap, 36 small steps (one tense × a few verbs, one verb per conjugation pattern) in teaching order, each with a rough CEFR level
  - `phrases.js`: the Phrases roadmap: steps, lessons and sentence frames (a frame has slots for the subject and verb, so each rule comes back in many different sentences; the engine builds the answers)
  - `verbs.json`: generated, do not edit by hand
- `scripts/build.py`: generates `public/verbs.json`
- `scripts/check_phrases.js`: builds every sentence of every frame and reports any that has no valid answer (`node scripts/check_phrases.js --show 5` also prints samples)
- `data/glosses.tsv`: English meanings (hand-written)
- `data/curated.json`: être verbs, pronominal verbs, impersonal verbs, level overrides, notes
- `data/raw/`: downloaded sources (git-ignored, see below)

## Data sources

| Data | Source | License |
| --- | --- | --- |
| Conjugation templates | [Verbiste](http://sarrazip.com/dev/verbiste.html) 0.1.49 (`verbs-fr.xml`, `conjugation-fr.xml`; from the Debian mirror) | GPL-2.0-or-later |
| Verb frequencies (which 3,000 verbs) | [Lexique 3.83](http://www.lexique.org/) (`Lexique383.tsv`) | CC BY-SA 4.0 |
| CEFR levels | [FLELex](https://cental.uclouvain.be/cefrlex/flelex/) (`FleLex_TT.csv`), François, Gala, Watrin & Fairon, LREC 2014 | CC BY-NC-SA 4.0 |

CEFR level = the first level at which FLELex sees the verb at ≥ 5 per million, kept within one level below / two above a frequency-rank band. Verbs absent from FLELex start at B2, vulgar verbs at C1, and `level_override` in `curated.json` fixes the rest by hand. The levels are estimates.

To rebuild `verbs.json`, put the three files under `data/raw/` (`verbiste/verbiste-0.1.49/data/`, `lexique/`, `flelex/`) and run:

```bash
python3 -I scripts/build.py
```

## Run and deploy

```bash
python3 -m http.server 8765 --directory public
```

Deploy (S3 + CloudFront, touches only `/conjugaison/`):

```bash
./deploy.sh --dryrun
./deploy.sh
```
