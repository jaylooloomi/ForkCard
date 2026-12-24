#!/usr/bin/env python3
"""Inspect actual WOFF2 bytes and check that they hold every character of the
shipped anonymous profile. Optional local QA; npm test is JS-only and measures
the layout itself (tests/card-layout.test.ts)."""
import json,hashlib
from pathlib import Path
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent.parent
dir=root/'src/assets/fonts'
records=json.loads((dir/'coverage.json').read_text(encoding='utf-8'))
profile=json.loads((root/'profile.json').read_text(encoding='utf-8'))
fonts={}
for r in records:
 p=dir/r['file'];f=TTFont(p)
 assert len(p.read_bytes())==r['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 assert f['name'].getDebugName(1)==r['family'] and f['name'].getDebugName(13).lower().find('open font license')>=0
 assert set(f.getBestCmap())=={int(x,16) for x in r['codepoints']}
 fonts[r['file']]=f
def covered(text,latin,cjk):
    for ch in text:
        assert any(ord(ch) in fonts[name].getBestCmap() for name in (latin,cjk)),f'profile glyph missing: U+{ord(ch):04X} in {latin}/{cjk}'
for locale,local in profile['localized'].items():
    reg={'ja':'jp','ko':'kr'}.get(locale,'tc')
    is_cjk=locale in ['zh-TW','ja','ko']
    covered(local['name'],'letter-700.woff2' if is_cjk else 'letter-400.woff2',f'ming-{reg}-700.woff2')
    covered(local['headline'],'letter-700.woff2',f'ming-{reg}-700.woff2')
    covered(local['title'],'grotesk-700.woff2',f'sans-{reg}-700.woff2')
    for text in [*(local.get(field,profile.get(field,'')) for field in ['alternateName','company','tagline','telephone','email','address']),*local.get('expertise',[])]:covered(text,'grotesk-400.woff2',f'sans-{reg}-400.woff2')
    print(locale,'all card glyphs decoded')
print('Total verified WOFF2',sum(r['bytes'] for r in records),'bytes')
