import json, csv, sys, subprocess, os, collections
S=os.environ.get('SFX_WORK', '/tmp/sfx/sfx_work')
OUT=os.path.expanduser('~/apps/history-maps/assets/sfx')
rows=[]
for l in open(S+'/meta.tsv'):
    f,c,d,desc,url,ident,path=l.rstrip('\n').split('\t')
    year=ident.split('-')[2]
    pack=path.split('/')[0]
    rows.append(dict(file=f,category=c,duration=round(float(d),2),description=desc,
        source=f'Sonniss #GameAudioGDC {year} bundle - {pack}', source_url=url,
        license='Sonniss GDC Bundle EULA (royalty-free, commercial OK, no attribution required)'))
for extra in json.load(open(S+'/extras.json')):
    rows.append(extra)
cat_order=['whoosh','impact','riser','paper_quill','fire','sword_battle','crowd_army','horses_chariot','sea_ships','wind_desert','earthquake','map_ui','clock_tick','stamp_thud','heartbeat','drone']
rows.sort(key=lambda r:(cat_order.index(r['category']), r['file']))
json.dump(rows, open(OUT+'/index.json','w'), ensure_ascii=False, indent=1)
cnt=collections.Counter(r['category'] for r in rows)
L=['# SFX licences','',
'All files here are 48 kHz / 24-bit WAV, silence-trimmed, peak-normalised to -1 dBTP. Long ambiences are excerpts (<=30 s) with fades. Full metadata: `index.json`.','',
'## Licences used','',
'- **Sonniss #GameAudioGDC Bundle EULA** (files fetched from the archive.org mirrors of the official free bundles, items `sonniss-gdc-<year>-game-audio-bundle-normalized`). Grants a worldwide, non-exclusive, royalty-free licence; commercial use and modification allowed **without attribution**; sync with video (YouTube/Douyin) allowed. Restrictions: do not resell/redistribute the sounds as-is (i.e. do not publish this folder as a sound pack), do not claim authorship of the original recording, and **no AI training** with them. Full text: `SONNISS_LICENSE.txt`.',
'- **Self-made (CC0)**: synthesised locally with numpy for this project; no restrictions.','',
'No attribution is legally required for anything in this folder. Optional courtesy credit: "Sound effects: Sonniss #GameAudioGDC bundle".','',
'## Counts','']
for c in cat_order: L.append(f'- {c}: {cnt[c]}')
L+=['','## Per-file sources','','| file | source | licence |','|---|---|---|']
for r in rows:
    lic='Sonniss EULA' if r['license'].startswith('Sonniss') else r['license']
    src=f"[{r['source']}]({r['source_url']})" if r.get('source_url') else r['source']
    L.append(f"| `{r['file']}` | {src} | {lic} |")
open(OUT+'/LICENSES.md','w').write('\n'.join(L)+'\n')
print(cnt, len(rows))
