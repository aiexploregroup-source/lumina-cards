# Lumina Cards — Deck Bundle

Replace the bracketed placeholders below. Text before the first `# Deck:` line is ignored by the importer.

# Deck: [Deck Name]
<!-- description: [One clear sentence about this deck] -->
<!-- color: #8b5cf6 -->
<!-- folder: [Folder Name / Optional Subfolder] -->

Front: [One focused question?]
Back: [One focused answer with **Markdown**, $LaTeX$, tables or code as needed.]
Tags: [tag1], [tag2]

---

Front: [Second question?]
Back: [Second answer.]

- [Key point one]
- [Key point two]
Tags: [tag1], [tag3]

---

Front: [Third question with a diagram?]
Back: [Explanation of the diagram.]

```mermaid
flowchart LR
  A[Input] --> B[Process]
  B --> C[Output]
```

Tags: [tag4], [diagrams]

---

# Deck: [Second Deck Name]
<!-- description: [One clear sentence about this deck] -->
<!-- color: #22d3ee -->
<!-- folder: [Folder Name / Optional Subfolder] -->

Front: [Question with inline math: what is $a^2 + b^2$?]
Back: [Answer with display math.]

$$c^2 = a^2 + b^2$$

Tags: [math], [formulas]

---

Front: [Question about a hand-authored SVG figure?]
Back: [Explanation.]

<svg viewBox="0 0 300 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="[Describe the figure]">
  <title>[Describe the figure]</title>
  <rect x="10" y="20" width="100" height="50" rx="12" fill="#2d1b5e" stroke="#8b5cf6" stroke-width="2" />
  <rect x="190" y="20" width="100" height="50" rx="12" fill="#12313d" stroke="#22d3ee" stroke-width="2" />
  <text x="60" y="50" fill="#fff" font-size="14" text-anchor="middle">[Label A]</text>
  <text x="240" y="50" fill="#fff" font-size="14" text-anchor="middle">[Label B]</text>
  <path d="M110,45 L190,45" stroke="#a78bfa" stroke-width="2" fill="none" />
</svg>

Tags: [svg], [figures]

---

Front: [Final recall question?]
Back: [Final answer with a mnemonic or example. :rocket:]
Tags: [review], [memory]
