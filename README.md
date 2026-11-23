<div align="center">

<img src="public/logo.png" alt="Lumina Cards logo" width="148" />

# Lumina Cards

### Remember everything. Beautifully.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/Zustand-4-764ABC)](https://zustand.docs.pmnd.rs/)
[![FSRS-inspired](https://img.shields.io/badge/FSRS--inspired-4.5-8B5CF6)](src/lib/scheduler.js)
[![Local-first](https://img.shields.io/badge/Local--first-100%25-22D3EE)](src/lib/disk.js)

**A cinematic, local-first spaced repetition studio with nested decks, rich Markdown cards, Mermaid diagrams, inline SVG, and an FSRS-style scheduler.**

> Looking for the concise original documentation? See [`README.original.md`](README.original.md).

</div>

---

## 🧭 Table of contents

- [Why Lumina?](#-why-lumina)
- [System architecture](#-system-architecture)
- [The memory model](#-the-memory-model)
- [The study loop](#-the-study-loop)
- [Nested knowledge structure](#-nested-knowledge-structure)
- [Card rendering pipeline](#-card-rendering-pipeline)
- [Import / export flow](#-import--export-flow)
- [Local-first persistence](#-local-first-persistence)
- [Quick start](#-quick-start)
- [Sample bundle](#-sample-bundle)
- [Agent skill](#-agent-skill)
- [Keyboard shortcuts](#-keyboard-shortcuts)
- [Repository layout](#-repository-layout)

---

## ✨ Why Lumina?

<table>
  <tr>
    <td align="center" width="25%"><b>🎬 3D landing</b><br/>Parallax hero, floating glass cards and animated gradients.</td>
    <td align="center" width="25%"><b>🧠 Smart reviews</b><br/>Stability, difficulty and retrievability drive every interval.</td>
    <td align="center" width="25%"><b>🌳 Any hierarchy</b><br/>Folder → subfolder → deck, infinitely nested.</td>
    <td align="center" width="25%"><b>🔐 Your disk</b><br/>Plain JSON and media files in a folder you choose.</td>
  </tr>
</table>

| Metric | Value |
|---|---:|
| Seed decks on first launch | **0** |
| Sample decks available on demand | **7** |
| Sample cards / folder nodes | **35 / 11** |
| Rating buttons | **Again · Hard · Good · Easy** |
| Card content stored in browser | **Nothing** |
| Import formats | **CSV · TSV · MD · JSON · ZIP · Anki TSV · text** |

---

## 🏗 System architecture

```mermaid
flowchart LR
  A["Landing page<br/><code>/</code>"] -->|"Get started"| B["Folder gate"]
  B --> C["App shell<br/><code>/app</code>"]
  C --> D1["Dashboard"]
  C --> D2["Deck page"]
  C --> D3["Study session"]
  C --> D4["Folders"]
  C --> D5["Import / Export"]
  C --> D6["Settings"]

  D1 --> S["Zustand store"]
  D2 --> S
  D3 --> S
  D4 --> S
  D5 --> S
  D6 --> S

  S --> FS["FSRS-style scheduler"]
  S --> MD["Markdown renderer"]
  S --> BR["Local disk bridge"]
  BR --> DISK["Your folder<br/><code>lumina-cards.json</code><br/><code>media/</code>"]

  classDef entry fill:#8b5cf6,stroke:#c4b5fd,color:white,stroke-width:2px;
  classDef core fill:#22d3ee,stroke:#67e8f9,color:#082f49,stroke-width:2px;
  classDef disk fill:#34d399,stroke:#6ee7b7,color:#052e2b,stroke-width:2px;
  class A,B entry;
  class S,FS,MD,BR core;
  class DISK disk;
```

The landing page is a pure entry point. All study state lives behind `/app`, and every mutation flows through one store before being autosaved to your chosen local folder.

---

## 🧠 The memory model

Lumina uses a standalone **FSRS-4.5-inspired** engine in [`src/lib/scheduler.js`](src/lib/scheduler.js). Three latent variables describe each card:

| Symbol | Meaning | Intuition |
|---|---|---|
| $S$ | Stability | How long the memory lasts |
| $D$ | Difficulty | How hard the card is to recall |
| $R$ | Retrievability | Chance of recall right now |

### Retrievability decays over time

$$
R(t;S)=\left(1+\frac{t}{9S}\right)^{-1}
$$

### Interval for a desired retention target

Given a target retention $R_{\text{target}}$ (default $0.9$), the next review interval is:

$$
I=9S\left(R_{\text{target}}^{-1}-1\right)
$$

### Stability grows after successful recall

A simplified view of the update (the engine uses additional rating and difficulty terms):

$$
S_{n+1}=
\begin{cases}
S_n\left(1+\alpha(1-R_n)\right), & \text{successful recall} \\
\beta S_n, & \text{lapse}
\end{cases}
$$

| Rating | Effect |
|---|---|
| **Again** | Lapse: stability drops, learning step resets |
| **Hard** | Small stability gain, difficulty rises slightly |
| **Good** | Normal stability gain toward the retention target |
| **Easy** | Large stability gain, longer interval |

> These formulas describe the conceptual model behind the engine. Lumina is inspired by FSRS-4.5 and intentionally implemented as a dependency-free scheduler.

---

## 🔁 The study loop

```mermaid
flowchart TD
  Start([Open deck]) --> Due["Collect due cards"]
  Due --> Empty{"Any cards due?"}
  Empty -- No --> Done([Session complete])
  Empty -- Yes --> Show["Show question"]
  Show --> Reveal["Reveal answer"]
  Reveal --> Grade{"Rate recall"}
  Grade -- Again --> R1["Reset step<br/>short interval"]
  Grade -- Hard --> R2["Small gain<br/>difficulty +"]
  Grade -- Good --> R3["Target interval"]
  Grade -- Easy --> R4["Large gain<br/>long interval"]
  R1 --> Schedule["Update S, D, R<br/>compute next due date"]
  R2 --> Schedule
  R3 --> Schedule
  R4 --> Schedule
  Schedule --> More{"More cards?"}
  More -- Yes --> Show
  More -- No --> Summary([Session summary])

  classDef good fill:#34d399,stroke:#6ee7b7,color:#052e2b,stroke-width:2px;
  classDef bad fill:#fb7185,stroke:#fda4af,color:#4c0519,stroke-width:2px;
  class R3,R4,Done,Summary good;
  class R1 bad;
```

Keyboard-first review: `Space` flips, `1`–`4` grade, `←` flips back.

---

## 🌳 Nested knowledge structure

Folders are real tree nodes. Decks can live at any depth, and paths like `STEM / Biology` are created automatically on import.

```mermaid
flowchart TD
  Library["Library"] --> STEM["STEM"]
  Library --> Humanities["Humanities"]
  Library --> Languages["Languages"]
  Library --> Tour["Product Tour"]

  STEM --> Math["Mathematics"]
  STEM --> Bio["Biology"]
  STEM --> CS["Computer Science"]

  Math --> QF["Quadratic Formula"]
  Bio --> Cells["Cell Structure"]
  CS --> Algo["Algorithms"]

  Humanities --> History["World History"]
  Languages --> Japanese["Japanese Basics"]
  Tour --> Diagrams["Diagrams and SVG"]

  classDef folder fill:#8b5cf6,stroke:#c4b5fd,color:white,stroke-width:2px;
  classDef deck fill:#22d3ee,stroke:#67e8f9,color:#082f49,stroke-width:2px;
  class STEM,Humanities,Languages,Tour,Math,Bio,CS,History,Japanese folder;
  class QF,Cells,Algo,Diagrams deck;
```

`ensureFolderPath()` reuses folders case-insensitively under the same parent, so repeated imports never create duplicates.

---

## 🧩 Card rendering pipeline

Every card is authored in Markdown and rendered through a sanitized, diagram-aware pipeline.

```mermaid
flowchart LR
  MD["Markdown source"] --> GFM["remark-gfm<br/>tables · tasks · strikethrough"]
  GFM --> MATH["remark-math + rehype-katex<br/>$inline$ and $$block$$"]
  MATH --> RAW["rehype-raw<br/>media tags"]
  RAW --> DIAG["Mermaid + inline SVG"]
  DIAG --> PURIFY["DOMPurify allowlist"]
  PURIFY --> VIEW["Card preview / study view"]

  classDef code fill:#22d3ee,stroke:#67e8f9,color:#082f49,stroke-width:2px;
  classDef safe fill:#34d399,stroke:#6ee7b7,color:#052e2b,stroke-width:2px;
  class GFM,MATH,RAW,DIAG code;
  class PURIFY,VIEW safe;
```

Supported content includes:

- **KaTeX** math: `$x^2$` and `$$x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$$`
- **Mermaid** diagrams: flowcharts, sequence, class, state, mind maps, timelines and more
- **Inline SVG**: gradients, markers, filters and accessible labels — `.svg` paste/drop stays vector
- **Media**: images, audio and video embedded from your local media folder
- **Emoji**: picker plus `:rocket:`, `:books:`, `:brain:` shortcodes
- **GFM**: tables, task lists, fenced code and strikethrough

---

## 📥 Import / export flow

```mermaid
flowchart LR
  IN["CSV · TSV · MD<br/>JSON · ZIP · Anki TSV · text"] --> DETECT["Format detector"]
  DETECT --> PARSE["Parser"]
  PARSE --> BUNDLE["Deck + folder bundle"]
  BUNDLE --> ENSURE["ensureFolderPath()"]
  ENSURE --> STORE["Zustand store"]
  STORE --> OUT["Exporters<br/>MD · CSV · Anki TSV · JSON backup"]

  classDef in fill:#8b5cf6,stroke:#c4b5fd,color:white,stroke-width:2px;
  classDef out fill:#34d399,stroke:#6ee7b7,color:#052e2b,stroke-width:2px;
  class IN,DETECT,PARSE in;
  class STORE,OUT out;
```

A single Markdown bundle can create dozens of decks, nested folders, colors, descriptions, tags and cards in one click.

---

## 💾 Local-first persistence

```mermaid
sequenceDiagram
  participant U as You
  participant A as Lumina app
  participant S as Store
  participant B as Local bridge
  participant D as Your folder

  U->>A: Choose a local folder
  A->>B: /api/local/choose
  B->>D: Verify and create media/
  D-->>B: Ready
  B-->>A: Folder path
  A->>S: Load lumina-cards.json
  S-->>A: Folders, decks, cards, reviews
  U->>S: Create / edit / review
  S->>B: Autosave JSON + media
  B->>D: Write files
  D-->>B: OK
  B-->>A: Saved
```

Nothing is stored in `localStorage` or `IndexedDB`. Only a reconnect hint is remembered; your collection itself stays as real files on disk.

---

## 🚀 Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:5173> for the landing page, then click **Get Started** to enter `/app`.

On first app launch:

- **Chrome / Edge:** pick a folder with the native folder picker.
- **Other browsers / preview:** type a full folder path such as `C:\Users\You\Documents\Lumina Cards`.

Production build and checks:

```bash
npm run lint
npm run validate:decks
npm run build
npm run preview
```

---

## 📦 Sample bundle

[`public/sample-decks.md`](public/sample-decks.md) is a ready-to-import showcase: **7 decks / 35 cards / 11 folder nodes**, including Mermaid diagrams and inline SVG. A fresh library always starts empty — import it whenever you want a full demo.

````markdown
# Deck: Linear Algebra
<!-- description: Vectors, matrices and transformations -->
<!-- color: #8b5cf6 -->
<!-- folder: STEM / Mathematics -->

Front: What is the determinant of a 2×2 matrix?
Back: For $\begin{pmatrix}a&b\\c&d\end{pmatrix}$, the determinant is $ad-bc$.
Tags: math, linear-algebra

---

Front: Draw a simple recall loop.
Back:
```mermaid
flowchart LR
  Learn --> Review --> Remember --> Learn
```
Tags: diagrams
````

Import it from **Import / Export** and click **Create 7 decks · 35 cards**.

---

## 🤖 Agent skill

[`.opencode/skills/lumina-deck-builder/`](.opencode/skills/lumina-deck-builder/) is a complete project-local skill for AI agents. It documents the bundle grammar, rich-content syntax, quality checks, a starter template and a zero-dependency validator.

```bash
node .opencode/skills/lumina-deck-builder/scripts/validate-deck-bundle.mjs public/my-decks.md
```

Agents should load the skill, author a `.md` bundle, validate it, then smoke-test the import — never seed decks into the app directly.

---

## ⌨️ Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` / `Enter` | Flip card / Good |
| `1` | Again |
| `2` | Hard |
| `3` | Good |
| `4` | Easy |
| `←` | Flip back |
| `Ctrl/Cmd + K` | Search all cards |

---

## 📁 Repository layout

```text
lumina-cards/
├── public/
│   ├── logo.png                 # custom brand logo + favicon
│   └── sample-decks.md          # 7-deck / 35-card showcase bundle
├── src/
│   ├── components/              # Logo, Sidebar, Topbar, MarkdownView, CardEditor, Mermaid
│   ├── lib/                     # scheduler, stats, importers, exporters, media, folders, disk
│   ├── pages/                   # Landing, Dashboard, DeckPage, Study, Folders, ImportExport, Settings
│   ├── store/                   # Zustand store
│   ├── App.jsx                  # landing + app routing
│   └── index.css                # glass UI + 3D landing styles
├── .opencode/skills/lumina-deck-builder/
├── README.md                    # this showcase README
└── README.original.md           # original concise documentation
```

---

<div align="center">

<img src="public/logo.png" alt="Lumina Cards logo" width="64" />

**Lumina Cards** · FSRS-powered spaced repetition · Saved to a folder you own.

</div>
