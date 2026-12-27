#!/usr/bin/env python3
"""Write <episode>/avail.json: which illustrations exist right now (01_ugarit_letter falls back to the _old file)."""
import json, sys
from pathlib import Path
ep = Path(sys.argv[1]); d = ep / "public" / "illus"
names = [j["name"] for j in json.load(open(d / "prompts.json"))]
out = {}
for n in names:
    if (d / f"{n}.png").exists(): out[n] = f"illus/{n}.png"
    elif (d / f"{n}_old.png").exists(): out[n] = f"illus/{n}_old.png"
    else: out[n] = None
for n in names:
    if (d / 'layers' / f'{n}_fg.png').exists():
        out[f'{n}@fg'] = f'illus/layers/{n}_fg.png'; out[f'{n}@bg'] = f'illus/layers/{n}_bg.png'
(ep / "avail.json").write_text(json.dumps(out, indent=1))
print(sum(v is not None for v in out.values()), "of", len(out), "ready; missing:", [k for k, v in out.items() if v is None])
