# ForkCard print typography

The self-contained local type system uses renamed subset WOFF2 derivatives:
- **ForkCard Letter** (Fraunces): warm editorial display serif, source [Fraunces Project](https://github.com/undercasetype/Fraunces), OFL 1.1.
- **ForkCard Grotesk** (DM Sans): legible geometric body, source [DM fonts](https://github.com/googlefonts/dm-fonts), OFL 1.1.
- **ForkCard Ming TC/JP/KR** and **ForkCard Sans TC/JP/KR** (Noto Serif/Sans CJK): region-specific stroke forms, source [Noto CJK](https://github.com/notofonts/noto-cjk), OFL 1.1, upstream copyright embedded in each font.

Exact license texts and attribution are adjacent: OFL-Fraunces.txt, OFL-DMSans.txt, OFL-NotoCJK.txt. The fonts remain OFL-licensed. They have been subset and renamed; the new names are independent of the upstream family names and do not imply endorsement.

The Latin files include Western-European character ranges and punctuation; CJK files include the shipped sample’s headings, body fields and localized UI labels. CSS chooses the local families first, then region-appropriate full system fonts for glyphs not included in the subset. The people of the other themes need more letters: those are cut into small files in `people/`, and `src/person-fonts.css` is loaded only when one of them is shown. Custom forks can optionally regenerate after updating their **public** profile using scripts/prepare-card-fonts.py, supplying locally obtained OFL upstream sources (FontTools with Brotli required). No runtime font CDN or third-party request is made. The file coverage.json records real glyph coverage, file sizes, and SHA-256 hashes.

The card and PNG export use the same family definitions, locale-specific weights and label hierarchy; export explicitly loads required faces before drawing. Eight optional text finishes affect the printed hero name/headline and accent rule, while small text and QR remain contrast ink. Effects approximate metallic reflection and light relief in digital output, not an assertion of physical printing.
