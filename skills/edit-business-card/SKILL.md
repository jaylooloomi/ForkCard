---
name: edit-business-card
description: Configure or update this owner's fork of ForkCard; preview profile, material, theme, language, effect, links and QR before publishing.
---

# Edit a ForkCard

1. Verify authenticated GitHub identity and fork relationship to jaylooloomi/ForkCard. Work in their checkout/fork only. Preserve uncommitted work. Reuse an existing verified fork; create one only if the user requested initial setup. Never write upstream or another person's repository.
2. Read profile.json, README.md, and src/config.ts. Only choose material/theme/effect IDs actually present in the registries. DOC images show possible future designs, not installed assets.
3. For initial setup, prefill non-sensitive known facts from context/memory and the user's public profile. Do not guess missing names, employers or titles, infer private contact details, collect credentials, or submit personal data to third-party generators. Blank unknown optional fields. For existing cards, preserve confirmed details and modify only requested fields.
4. If no style preference, randomly choose a supported material and theme; with only one supported pairing, choose it. Default the separate effect to none unless requested. Only select a supported effect ID, and keep active particles clear of text/QR. Choose a supported locale from context or English. Leave githubOwner blank to derive the fork owner's profile in Pages; set it only to a verified GitHub username when needed. Leave qrUrl blank for default; accept only a valid HTTPS custom URL. Validate optional links as HTTPS. Show the proposed profile, actual QR destination, selected style and effect, and preview front/back before publication.
5. Ask once: YES to approve this exact public card, NO to revise only incorrect fields, OTHER to customize. Do not publish until approval. Explicitly identify that approved fields will be public, including optional links. If a user declines a setting, preserve it. Do not overwrite history or make private repo public without explicit authorization for that repo.
6. Run npm ci, npm test, npm run build, and preview. Verify both surfaces, keyboard/touch swipe, locale controls, text fit on mobile, actual QR payload, and WebGL rendering or honest 2D fallback. Test relative asset paths.
7. Commit approved changes to the user's fork, verify the intended remote, and use GitHub Pages with GitHub Actions (see README). Only publish the approved public profile. If Pages requires human activation, guide the exact step, then verify workflow and resulting URL. Report verified live URL and checks; do not equate a build or pending workflow with live publication.
