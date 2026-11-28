<div align="center">

<img src="public/logo.png" alt="Lumina Cards logo" width="148" />

# Lumina Cards

### Remember everything. Beautifully.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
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
- [Production deployment](#-production-deployment)
  - [GitHub Pages](#github-pages)
  - [Android app](#android-app)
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

![System architecture](docs/diagrams/architecture.svg)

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

![The study loop](docs/diagrams/study-loop.svg)

Keyboard-first review: `Space` flips, `1`–`4` grade, `←` flips back.

### Per-deck daily counts

In **Settings → Study → Per-deck daily card count**, choose a deck from the dropdown and enter how many cards you want to review per day. Leave the count blank for unlimited. The study queue is ordered by SRS priority — most overdue first, then cards with more lapses and lower stability — and cards already reviewed today reduce the remaining allowance. `/study/all` adds up each deck’s allowance; “Study all anyway” is an explicit bypass.

### Filtered study

**Filtered study** builds one-off sessions by deck, tag, learning stage, order (SRS priority / oldest due / random), and card count. Preview the queue before starting it.

### Stats & goals

**Stats & goals** shows daily goal progress, streaks, average ratings, study time, a 14-day activity chart, a 12-week heatmap, a 7-day review forecast, memory stages, and limit-aware per-deck breakdowns.

---

## 🌳 Nested knowledge structure

Folders are real tree nodes. Decks can live at any depth, and paths like `STEM / Biology` are created automatically on import.

![Nested folder and deck structure](docs/diagrams/folder-tree.svg)

`ensureFolderPath()` reuses folders case-insensitively under the same parent, so repeated imports never create duplicates.

---

## 🧩 Card rendering pipeline

Every card is authored in Markdown and rendered through a sanitized, diagram-aware pipeline.

![Card rendering pipeline](docs/diagrams/card-pipeline.svg)

Supported content includes:

- **KaTeX** math: `$x^2$` and `$$x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$$`
- **Mermaid** diagrams: flowcharts, sequence, class, state, mind maps, timelines and more
- **Inline SVG**: gradients, markers, filters and accessible labels — `.svg` paste/drop stays vector
- **Media**: images, audio and video embedded from your local media folder
- **Emoji**: picker plus `:rocket:`, `:books:`, `:brain:` shortcodes
- **GFM**: tables, task lists, fenced code and strikethrough

---

## 📥 Import / export flow

![Import and export flow](docs/diagrams/import-export.svg)

A single Markdown bundle can create dozens of decks, nested folders, colors, descriptions, tags and cards in one click.

---

## 💾 Local-first persistence

![Local-first persistence flow](docs/diagrams/local-persistence.svg)

Nothing is stored in `localStorage` or `IndexedDB`. Only a reconnect hint is remembered; your collection itself stays as real files on disk.

---

## 🚀 Quick start

**Windows (easiest):** extract the ZIP, then double-click **`RUN.bat`**. On first launch it installs dependencies automatically and opens the app in your browser. You need [Node.js 20.19+](https://nodejs.org/) installed (22 LTS recommended).

**Manual / any OS:**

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
npm run check          # lint + unit tests + deck validation + production build
npm run audit          # npm audit (expect 0 vulnerabilities)
npm run preview        # local preview at http://localhost:4173
```

The dev server and local preview bind to `127.0.0.1` only. The local disk bridge (`/api/local/*`) requires a same-origin `X-Lumina-Local: 1` header and rejects cross-origin requests; it is for local use, not a public multi-user API.

To restrict which folders the local bridge may use, set `LUMINA_DATA_ROOTS` to one or more absolute paths separated by your OS path delimiter (`;` on Windows, `:` on macOS/Linux) before starting Vite. When unset, any folder path is allowed.

---

## 🚀 Production deployment

`npm run build` emits a static SPA in `dist/`. Deploy the folder as-is; no server-side runtime is required for the static app. Because routes such as `/app` and `/deck/:id` are real URLs, configure your host to rewrite unknown paths to `/index.html`.

Included configurations:

| Host | File | Notes |
|---|---|---|
| Netlify / Cloudflare Pages | `public/_redirects`, `public/_headers` | Copied into `dist/` during build; SPA fallback + security headers |
| Vercel | `vercel.json` | SPA rewrite + security headers |
| Nginx | `deploy/nginx.conf` | `try_files $uri /index.html` + security headers |
| GitHub Pages | `.github/workflows/deploy-pages.yml`, `public/404.html` | Actions deployment, subpath base, SPA deep-link fallback |

If your app is served below a subpath (for example `/cards/`), build with `VITE_BASE=/cards/ npm run build` instead of editing `vite.config.js`.

Security headers should include:

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
X-Frame-Options: DENY
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

> Do not expose the Vite dev/preview server with `--host 0.0.0.0`. It includes the local disk bridge, which is intentionally local-only.

### GitHub Pages

**Live site:** https://aiexploregroup-source.github.io/lumina-cards/

Pages is enabled with **GitHub Actions** as its source. Every push to `main` runs [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml), which verifies the app, builds it with `VITE_BASE=/lumina-cards/`, and publishes `dist/` with `actions/deploy-pages`. `public/404.html` and `public/spa-restore.js` make deep links such as `/lumina-cards/study/buuqewyvzqij` work on a project site.

The hosted build starts in browser storage so studying works immediately across reloads. Chrome/Edge users can optionally switch to a local folder from Settings; the localhost app keeps the full local-disk experience. Use **Import / Export** for portable backups.

### Android app

[`android/`](android/) contains a native WebView wrapper that opens this hosted app on Android. It supports deep links, keeps external links in the browser, and enables DOM storage so cards persist inside the app. Build it in Android Studio or with `gradle -p android assembleDebug`; the **Android APK** workflow publishes a downloadable debug APK on every push.

---

## 📦 Sample bundle

[`public/sample-decks.md`](public/sample-decks.md) is a ready-to-import showcase: **7 decks / 35 cards / 11 folder nodes**, including Mermaid diagrams and inline SVG. [`public/amines-decks.md`](public/amines-decks.md) is a **96-card Amines master deck** with section-based tags, KaTeX equations and Mermaid pathways. [`public/amines.json`](public/amines.json) is the same deck as a full Lumina backup (96 cards, folder tree and daily limit), also downloadable from https://aiexploregroup-source.github.io/lumina-cards/amines.json. A fresh library always starts empty — import either bundle or restore the JSON backup whenever you want.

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
├── docs/
│   └── diagrams/                # committed static SVG diagram assets
├── public/
│   ├── _headers                 # Netlify / Cloudflare security headers
│   ├── _redirects               # SPA fallback for Netlify / Cloudflare
│   ├── logo.png                 # custom brand logo + favicon
│   ├── amines-decks.md          # 96-card Amines master bundle
│   ├── amines.json              # same deck as a Lumina backup
│   └── sample-decks.md          # 7-deck / 35-card showcase bundle
├── deploy/nginx.conf            # production Nginx SPA + headers example
├── vercel.json                  # Vercel SPA rewrite + headers
├── RUN.bat                      # one-click launcher for Windows
├── src/
│   ├── components/              # Logo, Sidebar, Topbar, MarkdownView, CardEditor, Mermaid
│   ├── lib/                     # scheduler, stats, importers, exporters, media, folders, disk
│   ├── pages/                   # Landing, Dashboard, DeckPage, Study, Filtered, Stats, Folders, ImportExport, Settings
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
