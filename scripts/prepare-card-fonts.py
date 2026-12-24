#!/usr/bin/env python3
"""Generate tiny, renamed OFL-derived WOFF2 assets. Optional developer command;
the checked-in fonts are sufficient for npm build/Pages. No downloads."""
from pathlib import Path
import argparse, hashlib, json, shutil
from fontTools import subset
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser()
parser.add_argument('--latin-font-root',type=Path,default=Path('/usr/share/fonts/truetype/artifacts'))
parser.add_argument('--cjk-font-root',type=Path,default=Path('/usr/share/fonts/opentype/noto'))
parser.add_argument('--noto-copyright',type=Path,default=Path('/usr/share/doc/fonts-noto-cjk/copyright'))
parser.add_argument('--cjk-only',action='store_true',help='refresh only the CJK subsets after the sample text changed; keep the Latin files and licences')
parser.add_argument('--people-only',action='store_true',help='refresh only the fonts of the sample persons (src/assets/themes/*/person.json)')
args=parser.parse_args()
out=root/'src/assets/fonts';out.mkdir(parents=True,exist_ok=True)
latin=set(range(0x20,0x250))|set(range(0x300,0x370))|set(range(0x2000,0x2070))|set(range(0x20a0,0x20d0))|{0x2190,0x2192,0x2713}
# Include only the public demo/localization CJK glyphs, Japanese kana and common
# CJK punctuation. Forks with arbitrary names use locale-aware system fallbacks.
profile=json.loads((root/'profile.json').read_text(encoding='utf-8'))
localized=profile.get('localized',{})
ui_sources=[(root/'src/locales/strings.ts').read_text(encoding='utf-8'),(root/'src/settings.ts').read_text(encoding='utf-8')]
if (root/'src/contact-card.ts').exists():ui_sources.append((root/'src/contact-card.ts').read_text(encoding='utf-8'))
punct={0x3000,0x3001,0x3002,0x30fb,0xff08,0xff09,0xff01,0xff1a,0xff1f}
# Names/heads and body have independent subsets; custom names use the OS's
# appropriate localized full font. This avoids shipping unused thousands of glyphs.
def flatten(value):
    if isinstance(value,str):return value
    if isinstance(value,list):return ' '.join(flatten(x) for x in value)
    if isinstance(value,dict):return ' '.join(flatten(x) for x in value.values())
    return ''
def cjk_chars(value):return {ord(c) for c in value if ord(c)>=0x2e80}|punct
common=cjk_chars(flatten({k:profile.get(k,'') for k in ('name','alternateName','company')}))
def regional(locale):
    item=localized.get(locale,{})
    headings=cjk_chars(flatten([item.get('name',''),item.get('headline',''),'個人資料プロフィール프로필']))|common
    ui=' '.join(line for source in ui_sources for line in source.splitlines() if line.lstrip().startswith((locale+':',"'"+locale+"':",'"'+locale+'":')))
    body=cjk_chars(flatten(item)+ui)|common
    return headings,body

records=[]
rules=[]
def face(family,filename,weight,points):
    return "@font-face{font-family:'%s';src:url('./assets/fonts/%s') format('woff2');font-style:normal;font-weight:%d;font-display:swap;unicode-range:%s}"%(family,filename,weight,compress_ranges(points))
def rename(font,family,weight):
    style='Bold' if weight==700 else 'Regular'
    post=family.replace(' ','')+'-'+style
    table=font['name']
    labels={1:family,2:style,3:post+' ForkCard OFL subset',4:family+' '+style,6:post,16:family,17:style}
    for rec in list(table.names):
        if rec.nameID in labels:
            table.setName(labels[rec.nameID],rec.nameID,rec.platformID,rec.platEncID,rec.langID)
    for idx,value in labels.items():table.setName(value,idx,3,1,0x409)
    if 'CFF ' in font:
        cff=font['CFF '].cff
        cff.fontNames[0]=post
        for top in cff.topDictIndex:
            top.FullName=family+' '+style;top.FamilyName=family
    return post
def compress_ranges(points):
    spans=[]
    for p in sorted(points):
        if not spans or p>spans[-1][1]+1:spans.append([p,p])
        else:spans[-1][1]=p
    return ','.join('U+%X'%a if a==b else 'U+%X-%X'%(a,b) for a,b in spans)
def make(source,index,family,weight,filename,points):
    f=TTFont(source,fontNumber=index) if index is not None else TTFont(source)
    original=f['name'].getDebugName(1);copyright=f['name'].getDebugName(0)
    license_info=f['name'].getDebugName(13) or ''
    assert 'Open Font License' in license_info and '1.1' in license_info
    supported=set(f.getBestCmap())&points
    options=subset.Options()
    options.name_IDs=['*'];options.name_languages=['*'];options.layout_features=['*'] if index is None else ['kern','ccmp','mark','mkmk']
    options.hinting=True;options.recalc_timestamp=False
    sub=subset.Subsetter(options=options);sub.populate(unicodes=supported);sub.subset(f)
    rename(f,family,weight)
    f.flavor='woff2';f.save(out/filename);f.close()
    actual=TTFont(out/filename)
    assert actual['name'].getDebugName(1)==family and set(actual.getBestCmap())==supported
    record={'file':filename,'family':family,'weight':weight,'original':original,'copyright':copyright,'bytes':(out/filename).stat().st_size,'glyphs':len(supported),'codepoints':[hex(q) for q in sorted(supported)],'sha256':hashlib.sha256((out/filename).read_bytes()).hexdigest()}
    records.append(record)
    rules.append(face(family,filename,weight,supported))
    print(filename,record['bytes'],record['glyphs'])
CUTS=[('TC',3,'zh-TW'),('JP',0,'ja'),('KR',1,'ko')]
def people():
    """Each theme's sample person needs some fifty characters which the card of profile.json does not have.
    Characters of more than one shelf of seven persons share a file and every shelf has its own, so a
    visitor who tries another theme loads a small part. The page asks for person-fonts.css only then."""
    base={r['file']:{int(q,16) for q in r['codepoints']} for r in json.loads((out/'coverage.json').read_text(encoding='utf-8'))}
    # In the order of the catalogue, where related trades stand together.
    order=list(json.loads((root/'src/locales/works/en.json').read_text(encoding='utf-8'))['themes'])
    cards=[json.loads(file.read_text(encoding='utf-8'))['localized'] for file in (root/'src/assets/themes'/theme/'person.json' for theme in order) if file.exists()]
    folder=out/'people';folder.mkdir(exist_ok=True)
    for old in folder.glob('*.woff2'):old.unlink()
    # A card in a language of Latin letters shows the Chinese name on its second line.
    second=lambda card:[text['alternateName'] for language,text in card.items() if language not in ('zh-TW','ja','ko')]
    for locale,index,key in CUTS:
        for stem,family,source,weight,fields in [('ming','Ming','NotoSerifCJK-Bold.ttc',700,['name','headline']),('sans','Sans','NotoSansCJK-Bold.ttc',700,['title']),('sans','Sans','NotoSansCJK-Regular.ttc',400,['alternateName','company','tagline','address','expertise'])]:
            name=f'{stem}-{locale.lower()}-{weight}';shelves={}
            for at,card in enumerate(cards):
                for q in cjk_chars(flatten([card[key][field] for field in fields]+(second(card) if locale=='TC' and weight==400 else [])))-punct-base[name+'.woff2']:shelves.setdefault(q,set()).add(at//7)
            for shelf in ['all',*range(-(-len(cards)//7))]:
                points={q for q,at in shelves.items() if (len(at)>1 if shelf=='all' else at=={shelf})}
                if points:make(args.cjk_font_root/source,index,f'ForkCard {family} {locale}',weight,f'people/{name}-{shelf if shelf=="all" else shelf+1}.woff2',points)
    (root/'src/person-fonts.css').write_text('/* Generated: what the sample persons need beyond card-fonts.css. */\n'+'\n'.join(rules)+'\n',encoding='utf-8',newline='\n')
    print('people WOFF2 bytes',sum(r['bytes'] for r in records))
if args.people_only:
    people();raise SystemExit
if args.cjk_only:
    for r in json.loads((out/'coverage.json').read_text(encoding='utf-8')):
        if r['file'].startswith(('letter','grotesk')):
            records.append(r);rules.append(face(r['family'],r['file'],r['weight'],{int(q,16) for q in r['codepoints']}))
else:
  for source_dir,basename,family,stem in [('fraunces','Fraunces','ForkCard Letter','letter'),('dm-sans','DMSans','ForkCard Grotesk','grotesk')]:
    for weight,style in [(400,'Regular'),(700,'Bold')]:
        make(args.latin_font_root/source_dir/f'{basename}_{weight}{style}.ttf',None,family,weight,f'{stem}-{weight}.woff2',latin)
for locale,index,key in CUTS:
    heading,body=regional(key)
    make(args.cjk_font_root/'NotoSerifCJK-Bold.ttc',index,f'ForkCard Ming {locale}',700,f'ming-{locale.lower()}-700.woff2',heading)
    for weight,style in [(400,'Regular'),(700,'Bold')]:
        make(args.cjk_font_root/f'NotoSansCJK-{style}.ttc',index,f'ForkCard Sans {locale}',weight,f'sans-{locale.lower()}-{weight}.woff2',body)
# Exact original license documents are bundled alongside derivatives.
if not args.cjk_only:
    shutil.copyfile(args.latin_font_root/'fraunces'/'OFL.txt',out/'OFL-Fraunces.txt')
    shutil.copyfile(args.latin_font_root/'dm-sans'/'OFL.txt',out/'OFL-DMSans.txt')
    source=args.noto_copyright.read_text(encoding='utf-8')
    start=source.index('License: SIL-1.1\n -----------------------------------------------------------')
    end=source.index('\nLicense:',start+1) if '\nLicense:' in source[start+1:] else len(source)
    body=source[start:end].splitlines()[1:]
    lic='\n'.join('' if t.strip()=='.' else t[1:] if t.startswith(' ') else t for t in body)
    copyrights=sorted({r['copyright'] for r in records if r['file'].startswith(('ming','sans'))})
    (out/'OFL-NotoCJK.txt').write_text('\n'.join(copyrights)+'\nCopyright: 2010-2012 Google Corporation\n\n'+lic+'\n',encoding='utf-8',newline='\n')
(root/'src/card-fonts.css').write_text('/* Generated local, renamed OFL subsets; no external font service. */\n'+'\n'.join(rules)+'\n',encoding='utf-8',newline='\n')
(out/'coverage.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
print('total WOFF2 bytes',sum(r['bytes'] for r in records))
# The persons' files leave out what the files above hold, so they are cut again after them.
records.clear();rules.clear();people()
