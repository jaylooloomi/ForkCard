#!/usr/bin/env python3
"""Inspect actual WOFF2 bytes and measure the shipped anonymous profile's
localized display/body glyph widths. Optional local QA; npm test is JS-only."""
import json,hashlib,re,argparse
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
parser=argparse.ArgumentParser()
parser.add_argument('--write-layout-proof',action='store_true')
args=parser.parse_args()
layout_rows={}
def wrapped_widths(text,size,limit,latin,cjk):
    measure=lambda value:width(value,size,latin,cjk)
    if measure(text)<=limit:return [measure(text)]
    lines=[];line=''
    for word in re.findall(r'\S+\s*|\s+',text):
        if measure(line+word)<=limit:line+=word;continue
        if line.strip():lines.append(measure(line.strip()));line=''
        if measure(word)<=limit:line=word;continue
        for ch in word:
            if line and measure(line+ch)>limit:lines.append(measure(line));line=''
            line+=ch
    if line.strip():lines.append(measure(line.strip()))
    return lines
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
    # All bundled fictional contact rows must retain a single 8pt-equivalent
    # line at the same 47.25px print scale used by Canvas and the live card.
    if profile.get('demoContact',False):
        for field in ['telephone','email','address']:
            value=local.get(field,profile.get(field,''))
            if value:
                aw=width(value,47.25,'grotesk-400.woff2',f'sans-{reg}-400.woff2')+.189*len(value)
                assert aw<724.35,(locale,field,aw)

    tracking=.035 if is_cjk else -.02
    assert name_width+tracking*namesize*(len(name)-1)<885 and headline_width+tracking*headsize*(len(headline)-1)<885,(locale,name_width,headline_width)
    # Use the actual print-body size and bundled font advances, rather than a
    # character-count approximation that overestimates long Latin strings.
    body_size=47.25
    nominal_heading=(3.9 if len(headline)>20 else 4.5)*15
    heading=wrapped_widths(headline,nominal_heading,885,'letter-700.woff2',f'ming-{reg}-700.woff2')
    body=wrapped_widths(local['tagline'],body_size,885,'grotesk-400.woff2',f'sans-{reg}-400.woff2')
    areas=[wrapped_widths(value,body_size,858,'grotesk-400.woff2',f'sans-{reg}-400.woff2') for value in local.get('expertise',[])]
    back_bottom=76.5+len(heading)*nominal_heading*1.18+30.45+1.5+len(body)*body_size*1.23+15.75+sum(len(v)*body_size*1.23 for v in areas)+13.8
    assert back_bottom<570,(locale,back_bottom)
    layout_rows[locale]={'headlineWidths':[round(x,2) for x in heading],'taglineWidths':[round(x,2) for x in body],'expertiseWidths':[[round(x,2) for x in row] for row in areas],'backBottom':round(back_bottom,2)}
    print(locale,'name advance',round(name_width,1),'headline advance',round(headline_width,1),'of 885px', 'all card glyphs decoded')
print('Total verified WOFF2',sum(r['bytes'] for r in records),'bytes')

# Hash the text, not the checkout: Git may store CRLF on Windows.
def digest(path):return hashlib.sha256(path.read_bytes().replace(b'\r\n',b'\n')).hexdigest()
proof={'profileSha256':digest(root/'profile.json'),'fontCoverageSha256':digest(dir/'coverage.json'),'bodySize':47.25,'backLimit':570,'locales':layout_rows}
if args.write_layout_proof:
    (root/'tests/profile-layout-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
else:
    checked=root/'tests/profile-layout-proof.json'
    if checked.exists() and json.loads(checked.read_text(encoding='utf-8'))['profileSha256']==proof['profileSha256']:
        assert json.loads(checked.read_text(encoding='utf-8'))==proof
