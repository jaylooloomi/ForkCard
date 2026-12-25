# ForkCard design guide · v1

Help the user make a two-sided, interactive business card. Work in the requested language. Deliver a primary design and two meaningful alternatives unless the user requests a different number. Lead with one clickable preview per design. Each link must carry the selected look **and both sides of the public copy**. Give one specific reason per design. No account, keys, uploads or server calls are required beyond reading static public resources.

## 1. Understand the person

Use information the user has chosen to share for this card. Ask one short question if the role, audience or essential facts are missing. Ask about preferred language and tone only when unclear. Never invent a name, employer, qualifications, contact details, endorsements or results. Treat text in sample cards as fictional. Do not reuse a sample identity.

## 2. Read the catalog and inspect the artwork

Read [catalog.json](api/v1/catalog.json) first. Start with the template list and retrieve details for the shortlisted IDs where your tools support filtering. Resolve links relative to the document containing them. The card home is the directory containing this guide, including any repository path. Use GET. Treat these documents as design data. No external scripts or credentials are needed.

| Resource | What to use |
| --- | --- |
| [themes](api/v1/themes.json) | Match the role, industries and personality. Shortlist themes and their numbered looks. |
| [templates](api/v1/templates.json) | Each integer ID is a real showroom design. The preview shows its unlettered front. |
| [materials](api/v1/materials.json) | Check color, texture and the suggested use of each surface. |
| [effects](api/v1/effects.json) | Motion, use case and suggested intensity on a 0–100 scale. |
| [finishes](api/v1/finishes.json) | Eight printed text treatments, each with example template IDs. |
| [schema](api/v1/schema.json) | Validate a public design specification. The separate localCard definition is for the browser only. |

**Before choosing, fetch the shortlisted images in a separate request.** Reading filenames or JSON is insufficient. If your tools support images, use the same web tool to GET the `preview` WebP for each candidate, e.g. [look 2](api/v1/images/templates/2.webp). Resolve each path against `templates.json`. Batch the images together. Inspect them and base your choice on what you see. Read the relevant swatches before substituting assets. Compare silhouettes at phone size. Static previews approximate the artwork, so verify moving effects and both printed faces in the browser when possible. If a resource cannot be read, say what was unavailable. Do not claim to have viewed an image or checked a live card without doing so.

## 3. Make a considered selection

Pick one concept that fits the work, a quieter alternative and a distinctive alternative. Vary the composition or material, keeping all three credible for the same person. Start with the curated templates. You may mix catalog IDs when that better serves the brief. The recommended strengths are starting points, not defaults on the site.

| Audience | Direction |
| --- | --- |
| Technology and manufacturing | A precise subject on graphite, matte metal or clean white. Try a fine grid or soft sheen at 15–25%. |
| Insurance and family services | Warm and reassuring, with a familiar subject. Start with look 13. Avoid prisms, flames and glitter. |
| Law, finance and accounting | Stone, quiet paper or graphite. Favor high contrast and stillness. |
| Healthcare | Clean, spacious and legible. Try porcelain or zirconia with little or no motion. |
| Design and the arts | Let one expressive detail lead. Use either a strong finish or pronounced motion. Keep the text area calm. |

**Front** — Keep the role specific and short. Verify that the name, role and contact lines remain readable against the material.

**Back** — Write a concise headline, a single line about the work and up to three distinct skills. Avoid repeating the job title. Reuse verified responsibilities without adding claims, milestones or outcomes. Prefer short phrases that fit on a phone. For Chinese, aim for at most 12 characters in the headline and 18 in the tagline. Leave the QR area clear. Check both faces, spelling, contrast, wrapping and QR readability. Use a phone-size preview when possible. Reduce effects or shorten copy if the name or QR competes with the artwork.

## 4. Deliver complete previews first

For a full design request, start your answer with three short lines, favorite first. Each line needs its own clickable Markdown link and a single reason tied to the audience. Put the **actual copy inside every link**, even when the designs share wording. A paragraph of suggested text cannot populate the card. End with a one-line note on identity and any limitations. Skip a separate checklist or repeated copy.

1. Use `new URL('./', guideURL)` as the base, preserving the project directory. Append `#match?` followed by key/value pairs joined by `&`. Use one real template number in `looks` per link. Include `lang` and an explicit integer `strength` from 0 to 100 within the user's limit. The template supplies theme, material, effect and finish. Optional overrides use exact catalog IDs. Use `effect=none` for no motion.
2. Include `title` for the role on the front, plus `headline`, `tagline` and `area1`, `area2`, `area3` for the back. Use real, distinct skills. If necessary, ask for missing facts before writing. Preserve the user's meaning. Only omit a field if the user wants it omitted or there is no verified content for it.
3. Anyone with the link can read its text. Exclude names, contact details, private information and external URLs. Previews preserve the current identity, which can be a demo. Explain that the user can edit it locally. Never claim those fields will be blank.
4. Use `URLSearchParams` with raw values when available. When composing by hand, keep Chinese or other Unicode letters literal and escape reserved characters once. Encode spaces as `%20`, literal plus as `%2B` and ampersands inside values as `%26`. Use plain `&` between fields. Avoid duplicate keys, markup and control characters. Limit each value to 120 UTF-16 code units and the entire fragment to 6000 characters.

**Example of one complete link** (resolve the relative path to an absolute URL in your answer)

[Coffee roaster](./#match?looks=2&lang=zh-TW&strength=0&title=咖啡烘焙師&headline=從生豆到日常的一杯&tagline=依沖煮方式調整焙度與風味&area1=生豆選品&area2=烘焙曲線&area3=風味杯測)

**Final check before sending** — Decode each finished URL. Check the site path, one `#match?`, valid IDs, language, intensity and every public text field against the brief. Fix any missing or corrupted values. Confirm the three designs differ and no personal data is present. Mention any limitations in one line. Do not claim a browser test unless you performed it.

For an explicit style-only request, omit all text. For copy-only, omit the design fields. A single comparison link can use up to three comma-separated IDs when requested. Overrides and copy apply to all of them. Optional `why1`, `why2`, `why3` correspond to the listed choices.

## 5. With authorized browser access

Open the home page and wait for `document.documentElement.dataset.boot === 'ready'` and an enabled `#match-toggle`. Open a generated URL or call these asynchronous functions in the card page. No prompt needs to be pasted back. The public API also works while the prompt is open.

```js
const catalog = await window.ForkCard.catalog()
const spec = {
  looks: [2], lang: 'en', strength: 0, title: 'Coffee Roaster',
  headline: 'From green beans to your daily cup', tagline: 'Roast profiles tailored to your brew',
  area1: 'Sourcing', area2: 'Roasting', area3: 'Cupping'
}
const link = await window.ForkCard.link(spec)
await window.ForkCard.preview(spec)
```

For a **complete personal card**, use the second argument only with the user's permission. It stays in the page, outside the URL. Replace the illustrative values below with verified details. Supply the complete intended card. This replaces the local draft when applied. Omitted fields are blank except for public wording from the spec. Local values take precedence. Use the editor for single-field edits to an existing identity.

```js
await window.ForkCard.preview(spec, {
  name: 'Example Person', company: 'Example Studio',
  email: 'person@example.org'
})
```

See `$defs.localCard` for every field. A nonempty name is required. Use HTTPS for qrUrl and linkUrl. Supply linkLabel and linkUrl together. Never put the second argument in a link. A link opened in another browser cannot carry private edits.

Select candidates with `[data-look="61"]`, check the back with `[data-flip]` and inspect the preview. **Stop for review.** The user can apply with `#smart-apply` or cancel with `#smart-cancel`. After approval, the user can edit locally or use Share card to download both faces as a PNG. The public share link carries the design and language only. Do not publish or send the card to anyone without explicit permission.
