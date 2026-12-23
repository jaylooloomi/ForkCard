"""Crop only the artwork rectangles of the three original 50-item design boards.
The generated WebP atlases contain 50 numbered cells each, read left-to-right,
top-to-bottom matching the catalog's canonical number (1-based). Original
artwork is never recreated. Keep labels as live HTML for accessibility.
Usage: python scripts/crop-swatches.py [path-to-docs-design-board-directory]
"""
import hashlib
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "docs"
DEST = HERE / "src/assets/swatches"
DEST.mkdir(parents=True, exist_ok=True)
W,H = 144,112
CATALOG = Path(sys.argv[2]) if len(sys.argv)>2 else HERE/"src/assets/catalog.ts"
catalogue = CATALOG.read_text()
# Manually checked against all 150 printed board labels.
# Starts/ends follow actual artwork panels rather than a uniform rough grid.
BOARDS = {
  "materials": ("50-materials.png",
    [11,171,322,473,625,776,924,1070,1223,1375],
    [165,316,467,619,770,917,1064,1217,1369,1525],
    [150,329,506,673,835],
    [278,454,625,785,957]),
  "themes": ("50-themes.png",
    [16,171,323,472,622,774,925,1077,1228,1380],
    [163,316,465,616,766,917,1070,1220,1371,1526],
    [143,328,515,696,868],
    [279,463,646,821,986]),
  "effects": ("50-animated-elements.png",
    [16,172,322,474,624,775,926,1078,1231,1382],
    [160,311,462,613,762,913,1067,1219,1369,1525],
    [160,341,519,684,853],
    [270,451,619,781,953])
}
manifest={}
for axis,(filename,xs,xe,ys,ye) in BOARDS.items():
    source=SRC / filename
    im=Image.open(source).convert("RGB")
    assert im.size == (1536,1024), (filename,im.size)
    sheet=Image.new("RGB",(10*W,5*H),"#e7dfd4")
    cells=[]
    block=catalogue.split(f"export const {axis}:",1)[1].split("\n]",1)[0]
    data=re.findall(r'\{number:(\d+),id:"([^"]+)",title:"([^"]+)"',block)
    assert len(data)==50, axis
    for row in range(5):
        for col in range(10):
            rect=(xs[col],ys[row],xe[col],ye[row])
            crop=im.crop(rect)
            # Preserve full artwork, no distortion. Small matching neutral border.
            crop=ImageOps.contain(crop,(W,H),Image.Resampling.LANCZOS)
            sheet.paste(crop,(col*W+(W-crop.width)//2,row*H+(H-crop.height)//2))
            number=row*10+col+1
            n,asset,label=data[number-1]
            assert int(n)==number
            cells.append({"number":number,"id":asset,"title":label,"sourceCrop":rect})
    out=DEST / f"{axis}.webp"
    sheet.save(out,format="WEBP",quality=88,method=6)
    manifest[axis]={"source":"docs/"+filename,"sourceSha256":hashlib.sha256(source.read_bytes()).hexdigest(),
        "atlas":out.name,"atlasSha256":hashlib.sha256(out.read_bytes()).hexdigest(),
        "tileSize":[W,H],"grid":[10,5],"cells":cells}
(DEST/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
