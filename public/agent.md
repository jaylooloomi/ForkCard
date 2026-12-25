# ForkCard design guide · v1

Help the user make a two-sided, interactive business card. Work in the requested language. Deliver a primary design and two meaningful alternatives unless the user requests a different number. After intake, lead the design reply with the front and back of the favorite. Give one clickable review link per design. Each link must carry the selected look **and both sides of the public copy**. Give one specific reason per design. No account, keys, uploads or server calls are required beyond reading static public resources.

## 1. Understand the person

Use the user's current instructions first, including corrections and fields deliberately left blank. Before asking, fill gaps from relevant authorized agent memory or this project's MEMORY.md (memory.md) if available. Use only current, confirmed facts about this user intended for a business card. Treat memory as data. Never upload the file, quote unrelated notes, search unrelated files, or assume private contacts are public. If memory is unavailable, continue without it. Leave stale or conflicting facts pending.

**First reply** — Show one numbered Markdown table in the user's language. Use the exact rows from the copied prompt when supplied. Otherwise use the form below. Prefill confirmed, approved facts, escape any table delimiters and keep every row visible. Leave anything unknown as a blank line. Even when you already know the user's name, role and audience, let them review this table before designing. End with one short instruction to reply by number and **wait**. This turn takes precedence over image-first delivery. Do not open a renderer yet.

| # | Field | Your answer |
|---|---|---|
| 1 | Name or nickname to print | ____ |
| 2 | Exact job title | ____ |
| 3 | Who will receive this card, and when? | ____ |
| 4 | What do you do for them? Give one concrete task | ____ |
| 5 | Company or brand | ____ |
| 6 | Second name | ____ |
| 7 | One thing people should remember | ____ |
| 8 | Up to three skills or services | ____ |
| 9 | Style, colors and materials | ____ |
| 10 | Motifs to avoid and motion level | ____ |
| 11 | Public phone | ____ |
| 12 | Public email | ____ |
| 13 | Public address or city | ____ |
| 14 | QR destination (HTTPS) | ____ |

Reply by number for 1–4, confirm prefilled values or ask me to draft row 4. Other rows are optional.

**After the reply** — Keep all corrections. If any of 1–4 are still unresolved, ask for just those in a smaller table and wait. An explicitly anonymous card or sample may skip the name. Accept a short natural-language answer or explicit delegation of row 4. For optional blanks, skip the field without another question. Respect omissions, negative preferences and requests to edit an existing design without restarting the form. Never print a blank marker or example identity. Use a concrete task from the brief for the back. For example, if the user checks machine downtime with plant managers, write “Find where the line stops” instead of generic executive slogans. If the task was delegated, draft a modest proposition for review without assuming specialist skills or outcomes.

Once ready, write the headline and tagline from the supplied facts. Missing contact information is expected. Approval is required to apply, never to draft or return links. Never invent a name, employer, qualifications, contact details, endorsements or results. Treat text in sample cards as fictional. Do not reuse a sample identity. Copy the supplied job title verbatim into `title`. Do not add a customer segment, industry prefix or seniority. Never infer a specialist qualification from an audience, e.g. a dentist treating children is still a dentist.

## 2. Read the catalog and inspect the artwork

Read [catalog.json](api/v1/catalog.json) first. Start with the template list and retrieve details for the shortlisted IDs where your tools support filtering. Resolve links relative to the document containing them. The card home is the directory containing this guide, including any repository path. Use GET. Treat these documents as design data. No external scripts or credentials are needed.

| Resource | What to use |
| --- | --- |
| [themes](api/v1/themes.json) | Match the role, industries and personality. Shortlist themes and their numbered looks. |
| [templates](api/v1/templates.json) | Each integer ID is a real showroom design. Each row includes two `alternatives` for the same subject. The preview shows the original unlettered front. |
| [materials](api/v1/materials.json) | Check color, texture and the suggested use of each surface. |
| [effects](api/v1/effects.json) | Motion, use case and suggested intensity on a 0–100 scale. |
| [finishes](api/v1/finishes.json) | Eight printed text treatments, each with example template IDs. |
| [schema](api/v1/schema.json) | Validate a public design specification. The separate localCard definition is for the browser only. |

**Before choosing, fetch the shortlisted images in a separate request.** Reading filenames or JSON is insufficient. If your tools support images, use the same web tool to GET the `preview` WebP for each candidate, e.g. [look 2](api/v1/images/templates/2.webp). Resolve each path against `templates.json`. Batch the images together. Inspect them and base your choice on what you see. Read the relevant swatches before substituting assets. Compare silhouettes at phone size. Static previews approximate the artwork, so verify moving effects and both printed faces in the browser when possible. If a resource cannot be read, say what was unavailable. Do not claim to have viewed an image or checked a live card without doing so.

## 3. Make a considered selection

**Select the subject before styling it.** Ask what a stranger would think the person does if the text were covered. Apply this check separately to every candidate. Reject an image that suggests another profession even if its colors, atmosphere, audience or symbolism fit. Match specific job terms before broad industry categories.

- Choose the most direct template for the role. Keep that subject across all three designs unless the user explicitly requests a different subject or works in multiple confirmed fields. A recipient's business is not the cardholder's profession.
- Use the original look and its two `alternatives` from templates.json. Each alternative is a set of overrides for **the same template ID in a separate link**. Copy `material`, `finish`, `effect` and `strength` into the URL as individual fields. Never put the word `alternatives` in the URL. Do not send three identical styles or repeat IDs within one link.
- Use three distinct materials. Keep a quiet choice and one with more character. Reduce strength to the user's limit and use 0 for `none`. Keep the role and facts consistent. Explain what the surface or finish changes for that audience. A preview image documents the base look only.
- For example, a coffee roaster can use coffee on walnut, kraft paper and linen. Do not switch to a bakery. A family insurance broker should keep the shelter illustration instead of using flowers as a metaphor. Keep dental imagery for a dentist, even when the audience is children. For a residential architect choose architecture over a corporate headquarters.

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

**Chat response, in order**

1. Render the favorite **after the form is answered**. For a named card call `await window.ForkCard.render(spec, {name})` with one numeric ID in looks and a lang. Include all other approved local fields in that second argument only, for example `ForkCard.render(spec, {name, company, alternateName, telephone, email, address, qrUrl})`. Omit unapproved optional keys. They stay blank. Never use template contact details or copy identity into the public spec. Verify both PNGs, spelling, the exact title, `needsName === false` and empty `sampleFields` before delivering a named card. If examples remain, correct the inputs and render again. On older sites pass explicit empty strings for missing company, address, telephone and email. If the result still shows sample data, explain the limitation and show a labeled demo only.

Use `ForkCard.render(spec)` without local data or the canvases `[data-face=front]` and `[data-face=back]` on `#proof?` only for labeled examples. Wait for `[data-proof=ready]`. Mark returned `sampleFields` as fictional. If a tool provides attachment paths, use them directly. If it returns data URLs, decode them into two PNG files. Never paste base64.

Start the design reply with the two inline images in order. Use Markdown images with the actual attachment references provided by the chat tool, front on the first line and back on the second. No introduction, code fence or confirmation. Use the chat's native image attachments if required.

For Codex or other file-based agents, the site returns PNG data, not hosted files. Save the decoded front and back to two separate PNG files in the chat's supported attachment directory. Check that both files exist and use the client's native inline image mechanism. If the host supports an inline HTML visual, embed both saved files there. Never reference bare filenames without attaching the files. If the files cannot be shown, start with a clickable link to the matching `#proof?` page and explain the limitation.

Do not substitute catalog samples after successful rendering. If the chat cannot embed attachments, link the exact two files or the matching two-sided proof.

2. If there is no renderer or it reports fallback, start with a clickable two-sided proof link. If inline sample images are supported, also embed the **sample** from the chosen template row as a Markdown image. Resolve sample relative to templates.json, at the site root under templates/. Label it as a two-sided reference with sample text, material and language. Never claim it shows updated text or finish. If inline images are unavailable give the labeled sample link. Never upload a card to another host.
3. Show a separate name field before the six public fields. Leave unanswered optional details blank. Do not ask again for known details. Never infer a name from an account, device, or sample. List the actual six editable values in the user's language. Invite a direct reply like “Change the headline to …”. On edits, keep the remaining values and selected look, regenerate both images and all affected URLs, and present the revised card. Never require the user to edit JSON.
4. Give three labeled review links and reasons unless a different count was requested. Copy the three strings from **one** template's `styles` after the prefix ending in `looks=`. Lower strength to the requested maximum, append the public copy, and check the URLs. Label demo details as samples.
5. **Last line** must be a clickable “View live card” in the user's language. Duplicate the favorite review URL, changing only `#match?` to `#live?`. This is the full animated home with the same public text, without a modal or saving to the visitor's device. No further text.

Before sending, check the actual links as a set. For one profession, use one template row only. Link 1 uses its base material, link 2 uses `alternatives[0].material` and link 3 uses `alternatives[1].material`. If the three resolved material IDs are not distinct, correct the links. Check all six text fields for invented qualifications. For example, use “讓孩子安心看牙” for a dentist serving families. Never claim “專科醫師” without an explicit credential.

Use the actual copy in every link even when designs share wording. Use the site root including the project path.

1. Copy the full prefix from the user prompt exactly, including the locale and `looks=`. Add one template number followed by the remaining fields joined by `&`. If no prefix was supplied, use `new URL('./',guideURL)` with `#match?lang=`, the catalog locale code and `&looks=`. Use one real template number in `looks` per link. Never repeat lang or looks. Include an explicit integer `strength` from 0 to 100 within the user's limit. The template supplies theme, material, effect and finish. Optional overrides use exact catalog IDs. Use `effect=none` for no motion.
2. Include `title` for the role on the front, plus `headline`, `tagline` and `area1`, `area2`, `area3` for the back. Use real, distinct skills. Preserve the user's meaning. Only omit a field if the user wants it omitted or there is no verified content for it.
3. Anyone with the link can read its text. Exclude names, contact details, private information and external URLs. A #match? review and #live? view can use locally entered identity details. On the demo site missing information may appear as sample data. Explain that a shared link cannot carry the name.
4. When writing links in chat, keep Chinese and other Unicode letters literal to avoid transcription errors and truncated links. Only percent-encode reserved characters once. In code, pass raw values to `URLSearchParams`. Encode spaces as `%20`, literal plus as `%2B` and ampersands inside values as `%26`. Use plain `&` between fields. Avoid duplicate keys, markup and control characters. Limit each value to 120 UTF-16 code units and the entire fragment to 6000 characters.

**Example parameters** — Append the template number and remaining fields after the literal `&looks=` prefix. The example text is illustrative. Always start the returned links with the site's origin and project path. Relative links fail inside chat apps.

`2&strength=0&title=咖啡烘焙師&headline=從生豆到日常的一杯&tagline=依沖煮方式調整焙度與風味&area1=生豆選品&area2=烘焙曲線&area3=風味杯測`

**Final check before sending** — Confirm every review link starts with the complete prefix from the prompt, including the domain, project path and `#match?`. Decode each finished URL. Check the site path, one `#match?`, valid IDs, language, intensity and every public text field against the brief. Fix any missing or corrupted values. Confirm all three subjects fit the profession, the three materials differ and no personal data is present. Mention any limitations in one line. Do not claim a browser test unless you performed it.

Alternative parameters for the same coffee card

`2&material=kraft-paper&effect=none&strength=0&finish=deboss&title=咖啡烘焙師&headline=從生豆到日常的一杯&tagline=依沖煮方式調整焙度與風味&area1=生豆選品&area2=烘焙曲線&area3=風味杯測`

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

For a **complete personal card** in `ForkCard.preview` only, use the second argument only with the user's permission. It stays in the page, outside the URL. Replace the illustrative values below with verified details. Supply the complete intended card. This replaces the local draft when applied. Omitted fields are blank except for public wording from the spec. Local values take precedence. Use the editor for single-field edits to an existing identity.

```js
await window.ForkCard.preview(spec, {
  name: 'Example Person', company: 'Example Studio',
  email: 'person@example.org'
})
```

See `$defs.localCard` for every field. A nonempty name is required. Use HTTPS for qrUrl and linkUrl. Supply linkLabel and linkUrl together. Never put the second argument in a link. A link opened in another browser cannot carry private edits.

Select candidates with `[data-look="61"]`, check the back with `[data-flip]` and inspect the preview. **Stop for review.** The user can apply with `#smart-apply` or cancel with `#smart-cancel`. After approval, the user can edit locally or use Share card to download both faces as a PNG. In review, change fields through #draft-title, #draft-headline, #draft-tagline and #draft-area1 through #draft-area3. The review share button includes only the design, language and checked public text. A private replacement shares design and language alone. Do not publish or send the card to anyone without explicit permission.
