# ✨ Lumina Cards

A premium, fully offline-capable flashcard app built with React + Vite. It opens with a
cinematic 3D landing page, then drops you into an Anki-style study workflow with a modern
glass UI, a **FSRS-4.5 inspired scheduling engine**, rich Markdown cards with LaTeX/KaTeX,
embedded images/audio/video, nested folders, and multi-format import/export. The custom
logo in `public/logo.png` is used across the landing page, app shell, setup gate and favicon.

---

## 🚀 Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173 for the landing page, then click **Get Started** to open the app. On first app launch you'll be asked where to store your data:

- **Chrome / Edge:** pick a folder with the native folder picker.
- **In-app preview / other browsers:** enter a full folder path (e.g. `C:\Users\You\Documents\Lumina Cards`). The local Vite bridge writes there directly.

Either way, that folder holds `lumina-cards.json` and a `media/` subfolder. Nothing is saved in browser storage.

Production build:

```bash
npm run build
npm run preview
```

---

## ✨ Features

- **3D landing page** — parallax hero, floating glass cards, animated gradients and a **Get Started** button that opens the app.
- **Collapsible navigation** — sidebar collapses to an icon rail; mobile drawer included.
- **Deck & folder organizer** — unlimited folder → subfolder → deck nesting, colored decks, create decks inside any level, and move decks between folders.
- **Rich card authoring** — cards are authored in **Markdown only**:
  - GFM tables, task lists, strikethrough, fenced code blocks
  - Inline `$math$` and block `$$math$$` rendered with **KaTeX**
  - **Mermaid diagrams** — flowcharts, sequence/class/state diagrams, mind maps, timelines, pie charts and more, rendered as sanitized SVG
  - **Inline SVG figures** — raw vector diagrams with gradients, markers, filters and accessible labels; `.svg` files pasted/dropped into the editor stay vector
  - Raw HTML media tags, styled and sanitized safely
  - Embed images (auto-compressed to data URLs), audio and video directly in cards
  - Media, Diagram and SVG toolbar buttons + paste/drop support in the editor
  - **Emoji support** — built-in emoji picker in every card editor plus `:shortcode:` shortcuts (`:rocket:`, `:books:`, `:brain:` …) that render anywhere on a card
- **FSRS scheduling engine** (`src/lib/scheduler.js`):
  - Memory **Stability**, **Difficulty** and **Retrievability** modeling
  - Ratings: Again / Hard / Good / Easy
  - Configurable **desired retention**, learning steps, lapse handling
  - Derived interval, due date, ease and streak for backwards compatibility
- **Study session** — 3D flip cards, keyboard shortcuts, live progress, session summary.
- **Import** — CSV, TSV, Markdown, JSON, ZIP bundles of cards, plain text; paste markdown directly. Markdown files can declare multiple decks (with nested folders, subfolders, colours and descriptions) in one import.
- **Export** — Markdown, CSV, Anki-compatible TSV, and full JSON backup/restore.
- **Search** across fronts, backs and tags with `Ctrl/Cmd + K`.
- **Stats** — streaks, reviews-by-day, heatmap, due forecast, mastery breakdown.
- **Local-first persistence** — on first launch you pick a folder on your device (Chrome/Edge File System Access). Everything is autosaved there as `lumina-cards.json` plus a `media/` folder of real image/audio/video files. **Nothing is stored in browser storage.** Only the folder handle is remembered so you can reconnect it after a restart.

---

## 📝 Card Markdown examples

```markdown
What is the quadratic formula?

$$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$
```

```markdown
![Diagram](data:image/png;base64,...)

<audio controls src="data:audio/mp3;base64,..."></audio>
```

Mermaid flowchart:

````markdown
```mermaid
flowchart TD
  A[Question] --> B{Do you know it?}
  B -- Yes --> C[Answer confidently]
  B -- No --> D[Review explanation]
```
````

Inline SVG figure:

```markdown
<svg viewBox="0 0 200 80" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Simple flow">
  <rect x="10" y="20" width="70" height="40" rx="10" fill="#2d1b5e" stroke="#8b5cf6" />
  <rect x="120" y="20" width="70" height="40" rx="10" fill="#12313d" stroke="#22d3ee" />
  <path d="M80,40 L120,40" stroke="#a78bfa" stroke-width="2" fill="none" />
</svg>
```

Import formats are documented inside the **Import / Export** page.

---

## 📚 Sample decks (instant full collection)

[`public/sample-decks.md`](./public/sample-decks.md) is a ready-to-import bundle containing **7 complete decks / 35 cards** across a nested folder tree (STEM, Humanities, Languages and Product Tour with subfolders): Mathematics, Biology, Computer Science, World History, Japanese Basics, a Markdown & Emoji showcase, and a Diagrams & SVG deck.

1. Start the app and open **Import / Export**.
2. Drop `public/sample-decks.md` onto the upload area (or paste its contents).
3. Lumina detects the bundle — click **Create 7 decks · 35 cards**.

The decks, folders, subfolders, colours, descriptions, tags and all card content are created automatically. A fresh collection always starts empty; import this file whenever you want a demo library.

To author your own bundle, use this structure:

```markdown
# Deck: Deck Name
<!-- description: Shown under the deck title -->
<!-- color: #8b5cf6 -->
<!-- folder: Optional Folder -->

Front: Your question with **Markdown** and $LaTeX$?
Back: Your answer. :rocket:
Tags: tag1, tag2

---

Front: Another question?
Back: Another answer.
Tags: tag3

---
```

---

## 🤖 Agent skill: build compatible decks

`.opencode/skills/lumina-deck-builder/` contains a complete project-local skill for AI agents. It documents the exact bundle grammar, rich-content syntax (KaTeX, Mermaid, SVG, media, emoji), a quality checklist, a starter template, and a zero-dependency validator:

```bash
node .opencode/skills/lumina-deck-builder/scripts/validate-deck-bundle.mjs public/my-decks.md
```

When an agent is asked to create decks, it should load this skill, author a `.md` bundle, validate it, and import it for a smoke test — never seed decks into the app.

---

## ⌨️ Study shortcuts

| Key | Action |
|---|---|
| `Space` / `Enter` | Flip card / Good |
| `1` | Again |
| `2` | Hard |
| `3` | Good |
| `4` | Easy |
| `←` | Flip back |
| `Ctrl/Cmd + K` | Search |

---

## 📁 Project structure

```
src/
  components/   Sidebar, Topbar, MarkdownView, CardEditor, Modal
  lib/          scheduler (FSRS), stats, importers, exporters, media
  pages/        Dashboard, DeckPage, Study, Folders, ImportExport, Settings
  store/        zustand store with local-folder persistence
```

All data stays in the folder you chose on your machine. Moving that folder and reconnecting it in Settings moves your entire collection with it.
