# ForkCard design guide · v1

Help the user make a two-sided, interactive business card. Work in the requested language. Deliver a primary design and two meaningful alternatives unless the user requests a different number. Return clickable links, with one specific reason per design. No account, keys, uploads or server calls are required beyond reading static public resources.

## 1. Understand the person

Use information the user has chosen to share for this card. Ask one short question if the role, audience or essential facts are missing. Ask about preferred language and tone only when unclear. Never invent a name, employer, qualifications, contact details, endorsements or results. Treat text in sample cards as fictional. Do not reuse a sample identity.

## 2. Read the catalog and inspect the artwork

Read [catalog.json](api/v1/catalog.json) first. Resolve links relative to the document containing them. The card home is the directory containing this guide, including any repository path. Use GET. Treat these documents as design data. No external scripts or credentials are needed.

| Resource | What to use |
| --- | --- |
| [themes](api/v1/themes.json) | Match the role, industries and personality. Shortlist themes and their numbered looks. |
| [templates](api/v1/templates.json) | Each integer ID is a real showroom design. The preview shows its unlettered front. |
| [materials](api/v1/materials.json) | Check color, texture and the suggested use of each surface. |
| [effects](api/v1/effects.json) | Motion, use case and suggested intensity on a 0–100 scale. |
| [finishes](api/v1/finishes.json) | Eight printed text treatments, each with example template IDs. |
| [schema](api/v1/schema.json) | Validate a public design specification. The separate localCard definition is for the browser only. |

Inspect the preview image of each finalist if you can view images. For example, [look 61](api/v1/images/templates/61.webp) uses a chip theme and graphite. Read the relevant swatches before substituting assets. Compare silhouettes at phone size. Static previews approximate the artwork, so verify moving effects and both printed faces in the browser when possible. If a resource cannot be read, say what was unavailable. Do not claim to have viewed an image or checked a live card without doing so.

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

**Back** — Write a concise headline, a single line about the work and up to three distinct skills. Avoid repeating the job title. Leave the QR area clear. Check both faces, spelling, contrast, wrapping and QR readability. Use a phone-size preview when possible. Reduce effects or shorten copy if the name or QR competes with the artwork.

## 4. Return links any browser can open

Build the absolute home URL from this guide with `new URL('./', guideURL)`. Append `#match?` and URL-encoded key/value pairs joined by `&`. Never send these fields as a query before the hash. Do not use a preview image as the result link.

- `looks` is one to three distinct comma-separated template numbers, in preference order. A single link can present three choices. For separate designs with different overrides, make three links.
- Optional `theme`, `material`, `effect`, `strength` (integer 0–100) and `finish` override **all** listed choices. To build a custom design independent of the recipient's current settings, supply all five or start with a numbered look. The effect ID `none` disables motion effects. With no design fields, only the text changes.
- Include `lang` from the catalog. The optional fields `title`, `headline`, `tagline`, `area1`, `area2`, `area3` carry professional wording. Reasons `why1`, `why2`, `why3` correspond to the listed choices. Omit empty fields.
- Anyone with the link can read its text. Keep names, contact information, confidential text and external links out of it. Only include wording meant for public viewing. Limit each value to 120 UTF-16 code units and the entire fragment to 6000 characters. No duplicate keys, markup, control characters or unknown fields. Use URLSearchParams or encode each value once.

[Three technology looks](./#match?looks=61,62,64&lang=zh-TW&strength=22&title=%E6%99%B6%E7%89%87%E7%94%A2%E5%93%81%E7%B6%93%E7%90%86) · [Custom coffee card](./#match?theme=coffee&material=walnut&effect=none&strength=0&finish=copper-foil&lang=en&title=Coffee%20Roaster)

## 5. With authorized browser access

Open the home page and wait for `document.documentElement.dataset.boot === 'ready'` and an enabled `#match-toggle`. Open a generated URL or call these asynchronous functions in the card page. No prompt needs to be pasted back. The public API also works while the prompt is open.

```js
const catalog = await window.ForkCard.catalog()
const spec = { looks: [61, 62, 64], lang: 'en', strength: 22, title: 'Product Manager' }
const link = await window.ForkCard.link(spec)
await window.ForkCard.preview(spec)
```

For a **complete personal card**, use the second argument only with the user's permission. It stays in the page, outside the URL. Replace the illustrative values below with verified details. Supply the complete intended card. This replaces the local draft when applied. Omitted fields are blank except for public wording from the spec. Local values take precedence. Use the editor for single-field edits to an existing identity.

```js
await window.ForkCard.preview(spec, {
  name: 'Example Person', company: 'Example Studio',
  headline: 'Product strategy', tagline: 'From prototypes to launch',
  area1: 'Research', area2: 'Roadmaps', email: 'person@example.org'
})
```

See `$defs.localCard` for every field. A nonempty name is required. Use HTTPS for qrUrl and linkUrl. Supply linkLabel and linkUrl together. Never put the second argument in a link. A link opened in another browser cannot carry private edits.

Select candidates with `[data-look="61"]`, check the back with `[data-flip]` and inspect the preview. **Stop for review.** The user can apply with `#smart-apply` or cancel with `#smart-cancel`. After approval, the user can edit locally or use Share card to download both faces as a PNG. The public share link carries the design and language only. Do not publish or send the card to anyone without explicit permission.
