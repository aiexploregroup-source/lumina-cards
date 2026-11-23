---
name: Lumina Deck Builder
description: Author, validate and import fully compatible flashcard deck bundles for Lumina Cards, including Markdown, LaTeX, Mermaid diagrams, inline SVG, media and emoji.
---

# Lumina Deck Builder

Use this skill whenever an agent needs to create or modify decks for **Lumina Cards** — sample decks, course decks, demo libraries, import files, or card content of any kind. Follow it exactly so generated decks import with zero errors and render correctly in the editor, deck list and study view.

## Non-negotiable rules

1. **Never seed decks into the app.** A fresh Lumina collection must stay empty. Deliver decks as `.md` bundle files in `public/` (or a user-requested path) for import.
2. **One file can create many decks.** Use the multi-deck Markdown bundle format below.
3. **Read the specs before authoring:**
   - `references/deck-format.md` — exact parser grammar and import behaviour.
   - `references/rich-content.md` — Markdown, KaTeX, Mermaid, SVG, media and emoji rules.
   - `references/quality-checklist.md` — final review checklist.
4. **Start from `templates/deck-bundle.md`** unless the user provided their own format.
5. **Validate before delivery:**
   ```bash
   node .opencode/skills/lumina-deck-builder/scripts/validate-deck-bundle.mjs public/my-decks.md
   ```
   Fix every error and every warning you agree with.
6. **Smoke-test in the app** when possible: open **Import / Export**, drop/paste the file, click **Create N decks · M cards**, open a deck, reveal cards in **Study**, and confirm no console errors. Clear the test data afterwards.

## Workflow

### 1. Clarify the assignment

Extract from the request:

- subject / domain
- number of decks and target audience
- cards per deck (default: 5–10 high-quality cards)
- languages, tone and difficulty
- whether rich content is required (math, diagrams, SVG, media)
- output path (default: `public/<topic>-decks.md`)

If the user says "all sample decks" or "complete demo", include a mix of content types: one factual deck, one math/formula deck, one code deck, and one **Diagrams & SVG** deck. Use `public/sample-decks.md` as the canonical example.

### 2. Author the bundle

Structure:

```markdown
# Deck: Deck Name
<!-- description: One clear sentence about the deck -->
<!-- color: #8b5cf6 -->
<!-- folder: Optional Folder / Subfolder -->

Front: One focused question?
Back: One focused answer, with **Markdown** and optional $LaTeX$.
Tags: tag1, tag2

---

Front: Another question?
Back: Another answer.
Tags: tag3

---
```

Rules:

- `# Deck:` must be a level-1 heading at the start of a line.
- Metadata comments must be exactly `description:`, `color:` or `folder:`.
- Colors must be 6-digit hex (`#8b5cf6`). Invalid colors are ignored.
- `folder:` may be a path such as `STEM / Biology / Cells`; each level becomes a nested folder, reusing existing names under the same parent.
- `Tags:` must be the final line of each card block.
- Separate cards with a line containing only `---`.
- Never put a bare `---` or `***` line inside a card body, including inside code fences.
- Keep one idea per card. Put detail in the answer, not the question.

Detailed grammar: `references/deck-format.md`.

### 3. Add rich content deliberately

Use `references/rich-content.md` for exact syntax. Highlights:

- Inline math: `$x^2 + y^2 = z^2$`; display math: `$$...$$`.
- Fenced Mermaid diagrams for flowcharts, sequence diagrams, class diagrams, mind maps, timelines and more.
- Raw inline `<svg>` figures for hand-authored diagrams. Always include `xmlns`, `viewBox`, `role="img"` and an accessible label.
- Images/audio/video via Markdown or sanitized HTML tags.
- Emoji shortcodes such as `:rocket:`, `:brain:`, `:check:` from `src/lib/emoji.js`.
- Scripts, event handlers and unsafe URLs are stripped by the sanitizer — do not rely on them.

### 4. Validate and fix

Run the validator, then re-read the failing cards. Common failures:

- a `Front:` or `Back:` field is empty
- `Tags:` appears before answer text
- a color is missing `#` or has 3 digits
- a card body contains a standalone `---` line
- a Mermaid fence uses an unsupported language tag
- an SVG lacks `viewBox` or `xmlns`

### 5. Import smoke test

If the dev server is running:

1. Open `http://localhost:5173/import-export`.
2. Paste or drop the bundle.
3. Confirm the **Multi-deck bundle detected** panel lists every deck with the expected card count.
4. Click **Create N decks · M cards**.
5. Open a deck and then **Study**; reveal every card type, especially diagrams and SVG.
6. Check the browser console for errors.
7. Remove the test `lumina-cards.json` from the configured local folder when finished so the app still starts empty.

## Deliverable

Return:

- the bundle file path
- deck count / card count / folder count
- validation command output summary
- any deliberate design choices (e.g. card count per deck, diagram types used)

Keep the response short. The file is the deliverable.
