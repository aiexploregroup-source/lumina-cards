# Deck bundle format (exact contract)

This document describes how `src/lib/importers.js` and `src/pages/ImportExport.jsx` interpret a Markdown deck bundle. Match it exactly.

## File-level shape

A bundle is a plain UTF-8 `.md` file. Text before the first `# Deck:` heading is documentation and is ignored by the importer. It is useful for explaining the file to humans.

```markdown
# Lumina Cards — My Bundle

Human-readable notes here.

# Deck: First Deck
...
# Deck: Second Deck
...
```

## Deck sections

Deck headers are detected by this case-insensitive pattern:

```regex
^#\s+Deck\s*:\s*(.+?)\s*$
```

- Must be a **level-1** heading (`#`), not `##`.
- The deck name is everything after `Deck:` on that line.
- Each section runs until the next `# Deck:` line or EOF.
- A section with zero parsed cards is skipped silently.

### Metadata comments

Inside a section, these HTML comments set deck properties:

```markdown
<!-- description: Shown below the deck title -->
<!-- color: #8b5cf6 -->
<!-- folder: STEM -->
```

Rules:

| Key | Required | Validation | Effect |
| --- | --- | --- | --- |
| `description` | No | any text | Sets `deck.description`. If omitted, importer uses `Imported from Markdown deck bundle`. |
| `color` | No | `/^#[0-9a-f]{6}$/i` | Invalid values are ignored; importer falls back to `#8b5cf6`. |
| `folder` | No | folder path | Creates/reuses each folder in the path (case-insensitive match at each level). Empty means unfiled. |

Metadata comments are removed before card parsing, so they never appear on cards. Other HTML comments are left in place and sanitized normally.

**Nested folders are supported.** Separate levels with `/`, `>`, `\`, `|` or `›`. `folder: Science/Biology/Cells` creates `Science` → `Biology` → `Cells`, reusing any segment that already exists under the same parent. A plain `folder: STEM` still creates a single top-level folder.

## Card blocks

Card blocks are separated by lines containing only `---` or `***`:

```markdown
---
```

The preferred card grammar is explicit fields:

```markdown
Front: What is the quadratic formula?
Back: $$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$
Tags: math, algebra, formulas
```

- `Front:` (aliases `Question:`, `Q:`) starts the question.
- `Back:` (aliases `Answer:`, `A:`) starts the answer.
- `Tags:` (alias `Tag:`) **must be the first line after the answer begins** in the current importer and is stripped from the answer. In practice, always put it as the final line of the card block.
- Tags are split on commas or spaces. Use lowercase `snake_case` or `kebab-case`.
- Front and back are trimmed. Empty fields are invalid.

### Critical separator rule

Because `---` and `***` are block separators, **never write either as a standalone line inside a card body** — including inside fenced code blocks, Mermaid diagrams or SVG. If you need a visual rule, use a horizontal line with spaces such as `- - -`, a Unicode line (`─────`), or a Markdown blockquote/hr alternative.

Table separator rows like `| --- | --- |` are safe because they are not standalone.

Mermaid arrows such as `-->` are safe because the line is not exactly `---`.

### Fallback formats (supported but avoid)

For non-bundle Markdown files, the parser also accepts:

- `## Heading` as front, following text as back.
- Inline `Question :: Answer` or `Question -> Answer` lines.
- A whole file split into two paragraphs.

Do not use these in generated decks — explicit `Front:` / `Back:` / `Tags:` is deterministic and easiest to validate.

## How import behaves

`parseFile()` returns:

```js
{ cards: [], decks: [...] }
```

for bundle files. `parseMarkdownDecks()` wins over flat-card parsing: if any valid `# Deck:` section is found, the whole file is treated as a bundle.

On import, Lumina:

1. Creates every folder in each `folder` path that does not already exist (matched case-insensitively under the same parent), producing nested subfolders automatically.
2. Creates a new deck for each bundle section with a fresh ID.
3. Adds every parsed card to that deck.
4. Shows a toast: `Created N decks with M cards`.

Duplicate deck names are allowed and produce duplicate decks. Avoid them unless intentional.

## Other import formats (context)

- CSV/TSV: header names `Front,Back,Tags` (or common aliases).
- JSON: array of objects, or `{ "cards": [...] }`.
- Anki text export: tab-separated as `.txt`.
- ZIP: archives containing `.md`, `.csv`, `.tsv`, `.json`, `.txt` are scanned as flat cards; bundle parsing is not applied inside ZIP members.
- `.apkg` is recognized but not readable in-browser; explain this to users rather than trying to parse it.

## Export formats

Lumina can export Markdown, CSV, Anki TSV and JSON. Exported Markdown is a single-deck file using `## 1. Front` headings, not the bundle format. To make a reusable bundle, author it with this spec or convert exports into `# Deck:` sections.
