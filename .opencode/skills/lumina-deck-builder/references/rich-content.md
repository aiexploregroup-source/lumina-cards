# Rich card content (compatibility reference)

All card fronts and backs are rendered by `MarkdownView` with this plugin order:

```text
remark-gfm → remark-math → rehype-raw → rehype-sanitize → rehype-katex
```

Mermaid code blocks are rendered by `Mermaid.jsx` with `securityLevel: 'strict'`, a dark theme and `flowchart.htmlLabels: false`. Output is sanitized with DOMPurify before insertion. Raw HTML/SVG in card text is sanitized with an extended `rehype-sanitize` schema.

## Markdown (GFM)

Supported and styled:

- headings (`##`, `###`), emphasis (`**bold**`, `*italic*`), strikethrough (`~~text~~`)
- ordered/unordered lists, nested lists, task lists (`- [x] done`)
- tables with aligned columns
- fenced code blocks with a language tag; inline code with backticks
- blockquotes (`> tip`) and links
- horizontal rules, but remember: **a bare `---` line separates cards**. Use `- - -` inside a card if you need one.

Example:

```markdown
| Term | Meaning |
| --- | --- |
| FSRS | Free Spaced Repetition Scheduler |
```

## LaTeX / KaTeX

Inline math uses single dollar signs; display math uses double dollar signs.

```markdown
Pythagoras: $a^2 + b^2 = c^2$.

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$
```

In the actual `.md` file, write a single backslash (`\frac`, `\sqrt`). Only JSON/JS string literals need escaping. KaTeX CSS is bundled. Display math scrolls horizontally on small screens.

## Mermaid diagrams

Use a fenced code block with one of these language tags (case-insensitive):

```text
mermaid, diagram, flowchart, graph,
sequencediagram, classdiagram, erdiagram, statediagram,
gantt, pie, journey, timeline, mindmap
```

Recommended: always use `mermaid` unless the user asks for a specific diagram type.

### Flowchart

````markdown
```mermaid
flowchart TD
  A[Question shown] --> B{Do you know it?}
  B -- Yes --> C[Answer confidently]
  B -- No --> D[Reveal explanation]
  D --> C
```
````

### Sequence diagram

````markdown
```mermaid
sequenceDiagram
  participant Learner
  participant Card
  participant Scheduler
  Learner->>Card: Reveal answer
  Card-->>Learner: Answer + explanation
  Learner->>Scheduler: Rate Good
  Scheduler-->>Card: Schedule next review
```
````

### Class diagram

````markdown
```mermaid
classDiagram
  class Deck {
    +String name
    +String color
    +addCard()
  }
  class Card {
    +String front
    +String back
    +review()
  }
  Deck "1" *-- "many" Card
```
````

### Mind map

````markdown
```mermaid
mindmap
  root((Spaced repetition))
    Encoding
      Active recall
      Small cards
    Retrieval
      Daily reviews
      Honest grading
    Consolidation
      Increasing intervals
      Sleep
```
````

### State diagram, timeline and pie

````markdown
```mermaid
stateDiagram-v2
  [*] --> New
  New --> Learning : First review
  Learning --> Review : Pass
  Review --> Relearning : Lapse
  Relearning --> Review : Recover
```
````

````markdown
```mermaid
timeline
  title Study session
  0 min : Open deck
  10 min : First pass
  25 min : Break
  40 min : Reviews
```
````

````markdown
```mermaid
pie showData
  title Review ratings
  "Again" : 15
  "Hard" : 30
  "Good" : 120
  "Easy" : 35
```
````

### Mermaid constraints

- Do not use HTML labels, `<br>` tags or `foreignObject`; `htmlLabels` is disabled and foreign objects are stripped.
- Do not rely on custom `%%{init: ...}%%` directives; global theme settings are already configured.
- Keep labels short so they fit on mobile.
- Never place a standalone `---` line inside a diagram body.
- Invalid syntax shows a small `Diagram error` panel; it does not crash the app. Validate diagrams before delivery.

## Inline SVG figures

Raw SVG is supported directly in card text:

````markdown
<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Encoding to retrieval loop">
  <title>Encoding to retrieval loop</title>
  <rect x="10" y="45" width="100" height="55" rx="14" fill="#2d1b5e" stroke="#8b5cf6" stroke-width="2" />
  <text x="60" y="77" fill="#fff" font-size="14" text-anchor="middle">Encode</text>
</svg>
````

Requirements for compatible SVG:

- Include `xmlns="http://www.w3.org/2000/svg"` and a `viewBox`.
- Include `role="img"` plus `<title>` or `aria-label`.
- Use inline presentation attributes (`fill`, `stroke`, `stroke-width`, `font-size`, `transform`, gradients, markers, filters). A broad SVG attribute allowlist is configured.
- Prefix `id` values with the card or topic slug (for example `id="ph-arrow"`). Several cards can be rendered on one page, so generic IDs such as `arrow` can collide.
- Avoid `<script>`, `onload`, `onclick`, `javascript:` URLs and external `xlink:href` references. They are stripped.
- Prefer `width: 100%` behaviour via `viewBox`; Lumina scales inline SVG to the card width.

Pasting or dropping an `.svg` file into the card editor inserts its **vector source** (not a rasterized image). MarkdownView sanitizes it automatically.

## Images, audio and video

Markdown images:

```markdown
![Circuit diagram](https://example.com/circuit.svg)
![Inline PNG](data:image/png;base64,iVBORw0KGgo...)
```

HTML media:

```markdown
<audio controls src="https://example.com/pronunciation.mp3"></audio>
<video controls width="100%" src="https://example.com/demo.mp4"></video>
<iframe src="https://www.youtube.com/embed/VIDEO_ID" width="100%" height="315" allowfullscreen></iframe>
```

Compatibility notes:

- `img` `src` allows `http`, `https`, `data` and `blob`.
- `audio` / `video` `src` and controls/autoplay/loop/muted/poster/width/height are allowed.
- `iframe` is allowed but should be used sparingly; it is forced to a 16:9 responsive frame.
- When a user pastes ordinary images/audio/video into the editor, Lumina writes real files to the chosen local folder's `media/` directory and stores data URLs in the JSON card.
- A Markdown bundle cannot reference a local file path and expect it to be packaged. Use a remote URL or a data URL, or add media manually in the editor.

## Emoji shortcodes

Type `:shortcode:` in any front or back. Unknown shortcodes are left as text.

```text
smile grin joy wink heart_eyes thinking mind_blown sleepy party cry
fire star sparkles bulb rocket books book memo pencil brain graduation
school target trophy medal check cross question exclamation warning
heart green_heart blue_heart purple_heart thumbsup thumbsdown clap
raised_hands eyes globe earth sun moon lightning computer microscope
triangle compass puzzle hundred clock repeat key pin
```

Prefer a few meaningful emoji over decorating every line. The editor also has a visual emoji picker.

## Raw HTML

Allowed elements include common text/semantic tags, `div`, `span`, tables, `input` (checkboxes), `audio`, `video`, `source`, `iframe`, KaTeX nodes and the SVG set described above. `style` attributes are allowed for SVG/diagram styling; `<style>` elements are only allowed inside `<svg>`.

Everything is sanitized. Never depend on scripts, event handlers, forms, or arbitrary external CSS.
