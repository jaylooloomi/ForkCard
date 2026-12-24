#!/usr/bin/env python3
"""Generate tiny, renamed OFL-derived WOFF2 assets. Optional developer command;
the checked-in fonts are sufficient for npm build/Pages. No downloads."""
from pathlib import Path
import argparse, hashlib, json, re, shutil
from fontTools import subset
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser()
parser.add_argument('--latin-font-root',type=Path,default=Path('/usr/share/fonts/truetype/artifacts'))
parser.add_argument('--cjk-font-root',type=Path,default=Path('/usr/share/fonts/opentype/noto'))
parser.add_argument('--noto-copyright',type=Path,default=Path('/usr/share/doc/fonts-noto-cjk/copyright'))
parser.add_argument('--cjk-only',action='store_true',help='refresh only the CJK subsets after the sample text changed; keep the Latin files and licences')
parser.add_argument('--people-only',action='store_true',help='refresh only the fonts of the sample persons (src/assets/themes/*/person.json)')
parser.add_argument('--names-only',action='store_true',help='refresh only the fonts for whatever a visitor writes on the card')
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
# Characters of names come first and lie together: a name mostly needs one or two of the files.
FIRST={
 'TC':'陳林黃張李王吳劉蔡楊許鄭謝洪郭邱曾廖賴徐周葉蘇莊呂江何蕭羅高潘簡朱鍾游彭詹胡施沈余盧梁趙顏柯翁魏孫戴范方宋鄧杜傅侯曹薛丁卓馬阮董唐溫藍蔣石古紀姚連馮歐程湯田康姜汪白鄒尤巫鐘黎涂龔嚴韓袁金童陸夏柳邵錢伍倪于譚駱熊任甘秦顧毛章史官萬俞雷'
  '家豪志明俊傑建宏文雄淑芬美玲雅婷怡君佳穎欣宜惠雯心子宇承恩冠廷柏翰品睿宥翔詩涵思妤羽彤語沛瑜庭芳秀英麗華珍珠玉蘭花月春秋冬雪梅竹菊桂香鳳凰龍虎祥瑞福祿壽喜財富貴榮耀輝煌光照'
  '亘伃偲喆堃姝姮姵婕婧媗嫆嫺嬿寀彣彧旻晟歆沄渟溱潁灝煒燁珈珩琬瑀瑄瑋璇璐畇礽禕秝紘絜緁翊芃芊苡茜荺莛菀葳葶蒨蓁蕎蘅鈺鎧霈顗驊筠昀祐萱璟'
  '國際科技股份有限公司半導體電子精密工業資訊通訊系統設計研發製造工程師經理總監執行長技術顧問董事創辦人',
 'JP':'佐藤鈴木高橋田中伊渡辺山本村小林加吉松井上清斎口川崎森阿部池石前岡長谷後坂遠青西福太三原和野竹内金子大翔陽菜美結衣愛優奈莉香恵由真理直樹健一郎誠浩明隆之翼蓮悠斗颯湊株式会社技術部長課代表取締役',
 'KR':'김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지현준영수연은혜미경희숙순자호재원석철기태상승훈도예린채아율나다라빈솔별새봄가람주식회사대표'
}
def rows(codec,leads,trails):return [bytes([a,b]).decode(codec,'ignore') for a in leads for b in trails]
def names(size=110):
    """What a visitor may write in the heading face beyond the two sets above: the frequent
    characters of Big5 and JIS, kana and hangul, in small files. The page asks for
    name-fonts.css only while a card is being written or carries something written."""
    records.clear();rules.clear()
    folder=out/'names';folder.mkdir(exist_ok=True)
    for old in folder.glob('*.woff2'):old.unlink()
    wide=[*range(0xA1,0xFF)]
    common={
     'TC':''.join(rows('big5',range(0xA4,0xC7),[*range(0x40,0x7F),*wide]))[:5401],
     'JP':''.join(map(chr,[*range(0x3041,0x3097),*range(0x30A1,0x30FB),0x30FC,0x3005]))+''.join(rows('euc_jp',range(0xB0,0xD0),wide)),
     'KR':''.join(rows('euc_kr',range(0xB0,0xC9),wide))
    }
    for locale,index,key in CUTS:
        hosted=set()
        for css in ('card-fonts.css','person-fonts.css'):
            for family,ranges in re.findall(r"font-family:'([^']+)'.*?unicode-range:([^}]+)\}",(root/'src'/css).read_text(encoding='utf-8')):
                if family!=f'ForkCard Ming {locale}':continue
                for span in ranges.split(','):
                    a,_,b=span.strip()[2:].partition('-');hosted.update(range(int(a,16),int(b or a,16)+1))
        points=[q for q in dict.fromkeys(map(ord,FIRST[locale]+common[locale])) if q not in hosted]
        for i in range(0,len(points),size):
            make(args.cjk_font_root/'NotoSerifCJK-Bold.ttc',index,f'ForkCard Ming {locale}',700,f'names/ming-{locale.lower()}-700-{i//size+1}.woff2',set(points[i:i+size]))
    (root/'src/name-fonts.css').write_text('/* Generated: what a visitor may write in the heading face beyond the other two sets. */\n'+'\n'.join(rules)+'\n',encoding='utf-8',newline='\n')
    print('names WOFF2 bytes',sum(r['bytes'] for r in records))
if args.people_only:
    people();names();raise SystemExit
if args.names_only:
    names();raise SystemExit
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
records.clear();rules.clear();people();names()
