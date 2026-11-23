# Deck quality checklist

Run this checklist before delivering any Lumina deck bundle.

## Structure

- [ ] File is UTF-8 Markdown with `.md` extension.
- [ ] Every deck starts with `# Deck: Name` (level-1 heading).
- [ ] Every deck has `description`, `color` and `folder` metadata comments unless intentionally omitted; nested folders use a clear path such as `STEM / Biology`.
- [ ] Colors are 6-digit hex values beginning with `#`.
- [ ] Folder names are short, human-readable and consistent across decks.
- [ ] Deck count and card count match the user's request.
- [ ] No duplicate deck names unless intentional.

## Cards

- [ ] Every card has `Front:`, `Back:` and `Tags:` fields.
- [ ] `Tags:` is the final line of the card block.
- [ ] Cards are separated by a standalone `---` line.
- [ ] No standalone `---` or `***` line appears inside any card body or code fence.
- [ ] Each card tests one idea; the question is answerable without ambiguity.
- [ ] Answers are self-contained and do not rely on unseen context.
- [ ] Fronts are concise (aim for ≤ 160 characters).
- [ ] Tags are lowercase, relevant and reused consistently (2–4 per card).

## Rich content

- [ ] LaTeX delimiters are matched (`$...$`, `$$...$$`) and backslashes are correct.
- [ ] Fenced code blocks have valid language tags.
- [ ] Mermaid fences use a supported language tag and render without a `Diagram error` panel.
- [ ] Mermaid labels are short and avoid HTML/`foreignObject`.
- [ ] Inline SVG has `xmlns`, `viewBox`, `role="img"` and a title/aria-label.
- [ ] SVG `id` values are unique across the whole file.
- [ ] No scripts, event handlers or `javascript:` URLs.
- [ ] Media URLs are reachable; no local file paths inside a bundle.
- [ ] Emoji shortcodes come from the supported list.

## Validation

- [ ] Validator reports zero errors:
      ```bash
      node .opencode/skills/lumina-deck-builder/scripts/validate-deck-bundle.mjs public/my-decks.md
      ```
- [ ] Validator warnings reviewed and resolved where appropriate.

## Import smoke test

- [ ] App starts with 0 decks; no seed data was added.
- [ ] Import page detects the multi-deck bundle.
- [ ] Preview lists every deck with the expected card count.
- [ ] Clicking **Create N decks · M cards** creates the expected decks/folders/cards.
- [ ] Dashboard totals match the file.
- [ ] Opening each deck shows formatted cards (tables, math, code, diagrams, SVG).
- [ ] Study mode reveals answers and diagrams correctly.
- [ ] Browser console has no errors.
- [ ] Test data cleared from the chosen local folder so the app remains empty by default.
