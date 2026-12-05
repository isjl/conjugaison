#!/usr/bin/env python3
"""Build public/verbs.json from the raw data sets (see README for sources).

    python3 -I scripts/build.py            # writes public/verbs.json
    python3 -I scripts/build.py --list     # prints the selected infinitives (for glossing)

Inputs (data/raw/, git-ignored, downloaded once):
  verbiste/verbiste-0.1.49/data/{verbs,conjugation}-fr.xml   conjugation models (GPL-2.0+)
  lexique/Lexique383.tsv                                    lemma frequencies (CC BY-SA 4.0)
  flelex/FleLex_TT.csv                                      frequencies per CEFR level (CC BY-NC-SA 4.0)
Curated inputs (data/, written by hand):
  glosses.tsv       infinitive <TAB> short English meaning
  curated.json      auxiliaries, pronominal verbs, notes
"""
import csv, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
VB = RAW / 'verbiste' / 'verbiste-0.1.49' / 'data'
N_VERBS = 3000
LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
FLELEX_MIN = 5.0          # per-million frequency a verb needs at a level to count as "met" there
# Frequency-rank bands, used to keep FLELex's textbook-based level within reach of real-world frequency.
BANDS = [(150, 0), (400, 1), (800, 2), (1400, 3), (2200, 4), (10**9, 5)]


def load_verbiste():
    verbs = {}
    for m in re.finditer(r'<v><i>([^<]+)</i>\s*<t>([^<]+)</t>\s*(<aspirate-h/>)?', (VB / 'verbs-fr.xml').read_text('utf8')):
        verbs[m.group(1)] = (m.group(2), bool(m.group(3)))
    templates = {}
    xml = (VB / 'conjugation-fr.xml').read_text('utf8')
    for m in re.finditer(r'<template name="([^"]+)">(.*?)</template>', xml, re.S):
        body = m.group(2)
        ind = re.search(r'<indicative>(.*?)</indicative>', body, re.S).group(1)
        sub = re.search(r'<subjunctive>(.*?)</subjunctive>', body, re.S).group(1)
        imp = re.search(r'<imperative>(.*?)</imperative>', body, re.S).group(1)
        cond = re.search(r'<conditional>(.*?)</conditional>', body, re.S).group(1)
        par = re.search(r'<participle>(.*?)</participle>', body, re.S).group(1)

        def six(node, tag):
            inner = re.search(rf'<{tag}>(.*?)</{tag}>', node, re.S).group(1)
            return [re.findall(r'<i>([^<]*)</i>', p) for p in re.findall(r'<p>(.*?)</p>|<p\s*/>', inner, re.S)]

        templates[m.group(1)] = {
            'present': six(ind, 'present'), 'imp': six(ind, 'imperfect'), 'fs': six(ind, 'future'),
            'subj': six(sub, 'present'), 'imper': six(imp, 'imperative-present'),
            'ps': six(ind, 'simple-past'), 'cond': six(cond, 'present'), 'subji': six(sub, 'imperfect'),
            'pp': six(par, 'past-participle'),
        }
    return verbs, templates


def load_lexique():
    freq = {}
    with open(RAW / 'lexique' / 'Lexique383.tsv', encoding='utf8') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            if r['cgram'] in ('VER', 'AUX'):
                freq[r['lemme']] = (float(r['freqlemfilms2']) + float(r['freqlemlivres'])) / 2
    return freq


def load_flelex():
    out = {}
    with open(RAW / 'flelex' / 'FleLex_TT.csv', encoding='utf8') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            if r['tag'].startswith('VER'):
                out[r['word']] = [float(r['freq_' + l]) for l in LEVELS]
    return out


def level_for(inf, rank, flelex):
    band = next(lv for limit, lv in BANDS if rank < limit)
    f = flelex.get(inf)
    fl = next((i for i, x in enumerate(f) if x >= FLELEX_MIN), None) if f else None
    if fl is None:
        # Not in learner textbooks at all (slang, technical, literary): B2 at the earliest.
        return max(band, 3)
    lv = max(band - 1, min(fl, band + 2))
    return 1 if lv == 0 and band > 1 else lv


def category(tpl):
    if tpl == 'aim:er': return 'er'
    if tpl == 'fin:ir': return 'ir'
    if tpl == 'ten:dre': return 're'
    if tpl.endswith('er') and tpl not in (':aller',): return 'er2'
    return 'irr'


def main():
    verbs, templates = load_verbiste()
    freq = load_lexique()
    flelex = load_flelex()
    ranked = sorted((v for v in freq if v in verbs), key=lambda v: -freq[v])[:N_VERBS]
    if '--list' in sys.argv:
        print('\n'.join(ranked)); return

    gloss = {}
    for line in (ROOT / 'data' / 'glosses.tsv').read_text('utf8').splitlines():
        if line.strip() and not line.startswith('#'):
            k, _, v = line.partition('\t'); gloss[k.strip()] = v.strip()
    cur = json.loads((ROOT / 'data' / 'curated.json').read_text('utf8'))
    etre, both = set(cur['aux_etre']), set(cur['aux_both'])
    pron_only = set(cur['pronominal_only'])
    pron_also = cur['pronominal_also']           # {"se lever": "gloss"}
    no_agree = set(cur['pronominal_no_agreement'])
    notes = cur['notes']

    exclude = set(cur['exclude'])
    used, out, missing = set(), [], []
    for rank, inf in enumerate(v for v in ranked if v not in exclude):
        tpl, asp = verbs[inf]
        used.add(tpl)
        lv = level_for(inf, rank, flelex)
        base = {'t': tpl, 'r': rank + 1, 'l': lv, 'c': category(tpl)}
        if asp: base['h'] = 1
        entries = []
        if inf not in pron_only:
            entries.append(dict(base, i=inf, g=gloss.get(inf), a='e' if inf in etre else 'b' if inf in both else 'a'))
        elides = re.match(r'[aeiouyéèêâîôûh]', inf) and not asp
        pid = ("s'" if elides else 'se ') + inf
        if inf in pron_only or pid in pron_also:
            g = pron_also.get(pid) or re.sub(r'\s*\((s\'|se )[^)]*\)', '', gloss.get(inf) or '')
            e = dict(base, i=pid, g=g, a='e', s=1)
            if pid in no_agree: e['n'] = 1
            entries.append(e)
        for e in entries:
            if not e['g']: missing.append(e['i'])
            if 'vulgar' in (e['g'] or ''): e['l'] = max(e['l'], 4)
            if e['i'] in cur['level_override']: e['l'] = LEVELS.index(cur['level_override'][e['i']])
            if e['i'] in notes: e['note'] = notes[e['i']]
            if e['i'] in cur['impersonal']: e['x'] = 1
            out.append(e)

    if missing:
        print(f'warning: {len(missing)} entries without a gloss, e.g. {missing[:10]}', file=sys.stderr)
    data = {
        'source': 'Conjugations: Verbiste 0.1.49 (GPL-2.0+). Frequencies: Lexique 3.83 (CC BY-SA 4.0). '
                  'CEFR levels: derived from FLELex (CC BY-NC-SA 4.0) and frequency rank.',
        'verbs': out,
        'templates': {k: templates[k] for k in sorted(used | {':avoir', ':être', ':aller'})},
    }
    dest = ROOT / 'public' / 'verbs.json'
    dest.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), 'utf8')
    from collections import Counter
    print(f'{len(out)} entries, {len(data["templates"])} templates, {dest.stat().st_size // 1024} KB')
    print('levels', sorted(Counter(LEVELS[e["l"]] for e in out).items()))
    print('categories', sorted(Counter(e["c"] for e in out).items()))


if __name__ == '__main__':
    main()
