#!/usr/bin/env python3
"""Inspect actual WOFF2 bytes and measure the shipped anonymous profile's
localized display/body glyph widths. Optional local QA; npm test is JS-only."""
import json,hashlib
from pathlib import Path
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent.parent
dir=root/'src/assets/fonts'
records=json.loads((dir/'coverage.json').read_text())
profile=json.loads((root/'profile.json').read_text())
fonts={}
for r in records:
 p=dir/r['file'];f=TTFont(p)
 assert len(p.read_bytes())==r['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 assert f['name'].getDebugName(1)==r['family'] and f['name'].getDebugName(13).lower().find('open font license')>=0
 assert set(f.getBestCmap())=={int(x,16) for x in r['codepoints']}
 fonts[r['file']]=f
def width(s,size,latin,cjk):
    total=0
    for ch in s:
        cp=ord(ch)
        for name in (latin,cjk):
            f=fonts[name];glyph=f.getBestCmap().get(cp)
            if glyph:
                total+=f['hmtx'][glyph][0]/f['head'].unitsPerEm*size
                break
        else:raise AssertionError(f'profile glyph missing: U+{cp:04X} in {latin}/{cjk}')
    return total
for locale,local in profile['localized'].items():
    reg={'ja':'jp','ko':'kr'}.get(locale,'tc')
    is_cjk=locale in ['zh-TW','ja','ko']
    name=local['name'];headline=local['headline']
    namesize=84 if len(name)>16 else 90 if locale=='ja' else 98
    headsize=58 if len(headline)>20 else 68
    name_width=width(name,namesize,'letter-700.woff2' if is_cjk else 'letter-400.woff2',f'ming-{reg}-700.woff2')
    headline_width=width(headline,headsize,'letter-700.woff2',f'ming-{reg}-700.woff2')
    for field in ['alternateName','company','title','tagline','telephone','email','address']:
        if field in local:width(local[field],27,'grotesk-400.woff2',f'sans-{reg}-400.woff2')
    for val in local.get('expertise',[]):width(val,33,'grotesk-400.woff2',f'sans-{reg}-400.woff2')
    tracking=.035 if is_cjk else -.02
    assert name_width+tracking*namesize*(len(name)-1)<885 and headline_width+tracking*headsize*(len(headline)-1)<885,(locale,name_width,headline_width)
    print(locale,'name advance',round(name_width,1),'headline advance',round(headline_width,1),'of 885px', 'all card glyphs decoded')
print('Total verified WOFF2',sum(r['bytes'] for r in records),'bytes')
