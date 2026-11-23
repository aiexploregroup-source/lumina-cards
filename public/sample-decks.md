# Lumina Cards — Sample Deck Bundle

Import this file from **Import / Export → Drop your file here** and Lumina will create every deck below automatically, including its folders, subfolders, descriptions, colours, tags and cards. Nothing else is required.

Each deck starts with a `# Deck: Name` line. Optional metadata lives in an HTML comment right below it:

    # Deck: My Deck
    <!-- description: What this deck is about -->
    <!-- color: #8b5cf6 -->
    <!-- folder: My Folder / Subfolder -->

Cards use `Front:` / `Back:` / `Tags:` blocks separated by a `---` line. Markdown, LaTeX (`$...$` and `$$...$$`), tables, fenced code, lists, blockquotes, `:emoji_shortcodes:`, Mermaid diagrams and inline SVG all work inside card fields.

Happy studying 🚀

# Deck: Mathematics
<!-- description: Core formulas, identities and problem patterns -->
<!-- color: #8b5cf6 -->
<!-- folder: STEM / Mathematics -->

Front: What is the **quadratic formula**? Solve $ax^2 + bx + c = 0$.
Back: $$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$

The discriminant $\Delta = b^2 - 4ac$ tells you the nature of the roots:

| $\Delta$ | Roots |
| --- | --- |
| $> 0$ | Two distinct real roots |
| $= 0$ | One repeated real root |
| $< 0$ | Two complex roots |
Tags: math, algebra, formulas

---

Front: State the three core **derivative rules** for $f(x)$ and $g(x)$.
Back: 1. **Product rule:** $(fg)' = f'g + fg'$
2. **Quotient rule:** $\left(\frac{f}{g}\right)' = \frac{f'g - fg'}{g^2}$
3. **Chain rule:** $(f \circ g)' = (f' \circ g) \cdot g'$

> Remember: "low d-high minus high d-low, over the square of what's below."
Tags: math, calculus, formulas

---

Front: What does the **Pythagorean theorem** say?
Back: In a right triangle with legs $a$, $b$ and hypotenuse $c$:

$$a^2 + b^2 = c^2$$

A classic integer triple is $(3, 4, 5)$ because $9 + 16 = 25$.
Tags: math, geometry

---

Front: Write the formal **$\varepsilon$–$\delta$ definition** of $\lim_{x \to a} f(x) = L$.
Back: For every $\varepsilon > 0$ there exists a $\delta > 0$ such that

$$0 < |x - a| < \delta \quad \Longrightarrow \quad |f(x) - L| < \varepsilon.$$

In words: $f(x)$ can be made arbitrarily close to $L$ by taking $x$ sufficiently close to $a$.
Tags: math, calculus, analysis

---

Front: How do you multiply an $m \times n$ matrix $A$ by an $n \times p$ matrix $B$?
Back: The result $C = AB$ is $m \times p$, with each entry

$$c_{ij} = \sum_{k=1}^{n} a_{ik} \, b_{kj}.$$

That is: **row $i$ of $A$ dotted with column $j$ of $B$**. Matrix multiplication is associative but *not* commutative.
Tags: math, linear-algebra

---

# Deck: Biology
<!-- description: Living systems, from cells to ecosystems -->
<!-- color: #34d399 -->
<!-- folder: STEM / Biology -->

Front: Name the **three domains** of life.
Back: 1. **Bacteria** — prokaryotic, peptidoglycan cell walls 🧫
2. **Archaea** — prokaryotic, distinct membrane lipids
3. **Eukaryota** — cells with a membrane-bound nucleus

> Domains sit *above* kingdoms in modern taxonomy.
Tags: biology, taxonomy

---

Front: What are the inputs and outputs of **photosynthesis**?
Back: $$6 CO_2 + 6 H_2O + \text{light} \rightarrow C_6H_{12}O_6 + 6 O_2$$

- **Inputs:** carbon dioxide, water, light energy ☀️
- **Outputs:** glucose, oxygen
- **Site:** chloroplasts (thylakoid then stroma)
Tags: biology, plants, energy

---

Front: List the **four phases of mitosis** in order.
Back: **PMAT** 🧬

1. **Prophase** — chromosomes condense, spindle forms
2. **Metaphase** — chromosomes line up at the equator
3. **Anaphase** — sister chromatids separate
4. **Telophase** — nuclei reform, cell divides (cytokinesis)
Tags: biology, cells, memory-aid

---

Front: Which nitrogenous bases pair in DNA, and how many hydrogen bonds?
Back: | Base pair | Hydrogen bonds |
| --- | --- |
| Adenine – Thymine (A–T) | 2 |
| Cytosine – Guanine (C–G) | 3 |

Because C–G has three bonds, GC-rich DNA has a **higher melting temperature**.
Tags: biology, genetics

---

Front: What determines the **ABO blood type**?
Back: The ABO gene encodes enzymes that add sugars to red-cell surface proteins:

- **Type A** — A antigen, anti-B antibodies
- **Type B** — B antigen, anti-A antibodies
- **Type AB** — both antigens, no antibodies
- **Type O** — no antigens, both antibodies

> Type O is the universal donor; AB is the universal recipient. 🩸
Tags: biology, genetics, medicine

---

# Deck: Computer Science
<!-- description: Algorithms, code and systems every developer should know -->
<!-- color: #22d3ee -->
<!-- folder: STEM / Computer Science -->

Front: What does **Big-O notation** measure?
Back: Big-O describes the **upper bound** of an algorithm's growth rate as input size $n$ grows.

| Notation | Example |
| --- | --- |
| $O(1)$ | Array index |
| $O(\log n)$ | Binary search |
| $O(n)$ | Linear scan |
| $O(n \log n)$ | Merge sort |
| $O(n^2)$ | Nested loops |
Tags: cs, algorithms, complexity

---

Front: What does this JavaScript print?

```js
function counter() {
  let n = 0
  return () => ++n
}
const next = counter()
console.log(next(), next())
```

Back: `1 2`

The returned arrow function **closes over** `n`, so it keeps access to the variable after `counter()` has finished. Each call increments the same captured binding. 🧠
Tags: cs, javascript, closures

---

Front: What is the difference between `INNER JOIN` and `LEFT JOIN` in SQL?
Back: - **INNER JOIN** — only rows with a match in *both* tables.
- **LEFT JOIN** — every row from the left table, with `NULL` where no right-hand match exists.

```sql
SELECT u.name, o.total
FROM users u
LEFT JOIN orders o ON o.user_id = u.id;
```
Tags: cs, sql, databases

---

Front: What do these **HTTP status codes** mean?
Back: | Code | Meaning |
| --- | --- |
| 200 | OK |
| 201 | Created |
| 301 | Moved permanently |
| 400 | Bad request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not found |
| 500 | Internal server error |

> Mnemonic: 2xx ✅ · 3xx ➡️ · 4xx 😕 · 5xx 💥
Tags: cs, web, networking

---

Front: Write the **binary search** invariant and its complexity.
Back: Invariant: if the target exists, it lies in the closed interval `[lo, hi]`.

```js
while (lo <= hi) {
  const mid = lo + Math.floor((hi - lo) / 2)
  if (a[mid] === target) return mid
  if (a[mid] < target) lo = mid + 1
  else hi = mid - 1
}
return -1
```

Time $O(\log n)$, space $O(1)$. The array must be **sorted**.
Tags: cs, algorithms, searching

---

# Deck: World History
<!-- description: Turning points that shaped the modern world -->
<!-- color: #f59e0b -->
<!-- folder: Humanities / History -->

Front: What were the **four great ancient civilizations** of the river valleys?
Back: | Civilization | River | Region |
| --- | --- | --- |
| Mesopotamian | Tigris & Euphrates | Modern Iraq |
| Egyptian | Nile | North Africa |
| Indus Valley | Indus | Modern Pakistan/India |
| Shang (Chinese) | Yellow River | Modern China |

> Rivers provided water, fertile silt and transport — the recipe for cities. 🏛️
Tags: history, ancient, geography

---

Front: When and how did the **Western Roman Empire** fall?
Back: The traditional date is **476 CE**, when the Germanic king Odoacer deposed Romulus Augustulus.

Key pressures:
- Economic strain and heavy taxation
- Political instability and short-lived emperors
- Migration and invasions by Goths, Vandals and Huns
- Splitting of the empire into east and west

The **Eastern** (Byzantine) Empire continued for nearly a thousand more years.
Tags: history, rome, middle-ages

---

Front: What made the **Renaissance** a turning point?
Back: Roughly 1400–1600, the Renaissance revived classical learning and shifted focus toward human potential 🎨.

- **Humanism** — study of grammar, rhetoric, history and moral philosophy
- **Art** — perspective, realism, masters like Leonardo and Michelangelo
- **Science** — observation and experiment begin to challenge authority
- **Technology** — printing press spreads ideas rapidly
Tags: history, renaissance, culture

---

Front: Name three major causes of the **Industrial Revolution**.
Back: 1. **Coal and iron** — new energy and materials ⚙️
2. **Steam engine** — reliable power for factories and transport
3. **Textile innovations** — spinning jenny, water frame, power loom

Began in **Britain around 1760**, then spread across Europe and North America. It transformed work, cities and daily life.
Tags: history, industrial, technology

---

Front: What were the two main alliances of **World War II**?
Back: - **Allies:** United States, Soviet Union, United Kingdom, France, China and others
- **Axis:** Germany, Italy, Japan and others

The war ran **1939–1945** and ended with the defeat of the Axis, the founding of the United Nations and the beginning of the Cold War. 🕊️
Tags: history, wwii, global

---

# Deck: Japanese Basics
<!-- description: First words and grammar for absolute beginners -->
<!-- color: #f472b6 -->
<!-- folder: Languages / Japanese Basics -->

Front: How do you say **hello**, **thank you** and **goodbye** in Japanese?
Back: | English | Romaji | Japanese |
| --- | --- | --- |
| Hello | konnichiwa | こんにちは |
| Thank you | arigatou gozaimasu | ありがとうございます |
| Goodbye | sayounara | さようなら |

> A casual "thanks" is just **arigatou** 🙏
Tags: japanese, greetings, beginner

---

Front: What are the Japanese numbers **1 through 10**?
Back: 1 **ichi** (一) · 2 **ni** (二) · 3 **san** (三) · 4 **shi/yon** (四) · 5 **go** (五) · 6 **roku** (六) · 7 **nana/shichi** (七) · 8 **hachi** (八) · 9 **kyuu** (九) · 10 **juu** (十)

> 4 and 7 have two readings because of traditional superstitions.
Tags: japanese, numbers, beginner

---

Front: What are the days of the week in Japanese?
Back: | English | Japanese | Romaji |
| --- | --- | --- |
| Monday | 月曜日 | getsuyoubi |
| Tuesday | 火曜日 | kayoubi |
| Wednesday | 水曜日 | suiyobi |
| Thursday | 木曜日 | mokuyobi |
| Friday | 金曜日 | kinyobi |
| Saturday | 土曜日 | doyoubi |
| Sunday | 日曜日 | nichiyobi |

> The kanji come from the classical "seven luminaries": Moon, Fire, Water, Wood, Metal, Earth, Sun 🌙
Tags: japanese, time, beginner

---

Front: What do the particles **は**, **を** and **に** do?
Back: - **は** (*wa*) — marks the **topic**: 私は学生です (*watashi wa gakusei desu*) = "As for me, I'm a student."
- **を** (*o*) — marks the **direct object**: 本を読みます (*hon o yomimasu*) = "I read a book."
- **に** (*ni*) — marks **destination / time / indirect object**: 学校に行きます = "I go to school."

> は is pronounced **wa** when used as a particle!
Tags: japanese, grammar, particles

---

Front: What do these **kanji** mean?
Back: | Kanji | Reading | Meaning |
| --- | --- | --- |
| 日 | hi / nichi | sun, day ☀️ |
| 本 | hon | book, origin 📖 |
| 人 | hito | person 🧑 |
| 学 | gaku | study, learning 🎓 |
| 生 | sei / i | life, birth 🌱 |

> Combining them creates new words: 日本人 (*nihonjin*, Japanese person), 学生 (*gakusei*, student).
Tags: japanese, kanji, vocabulary

---

# Deck: Markdown & Emoji Showcase
<!-- description: A tour of everything a Lumina card can do -->
<!-- color: #a3e635 -->
<!-- folder: Product Tour / Markdown & Emoji -->

Front: Which **emoji shortcodes** can I type in a card? 🚀
Back: Type a shortcode between colons and Lumina renders the emoji on the card:

- `:rocket:` → :rocket:
- `:books:` → :books:
- `:brain:` → :brain:
- `:fire:` → :fire:
- `:check:` → :check:
- `:trophy:` → :trophy:
- `:sparkles:` → :sparkles:
- `:heart:` → :heart:

You can also paste any emoji directly with the **Emoji** button in the card editor. ✨
Tags: showcase, emoji, markdown

---

Front: How do **tables** render in a card?
Back: | Feature | Syntax | Supported |
| --- | --- | --- |
| Bold | `**text**` | ✅ |
| Italic | `*text*` | ✅ |
| Code | `` `code` `` | ✅ |
| Math | `$x^2$` | ✅ |
| Strikethrough | `~~text~~` | ✅ |

Tables are styled automatically to match the dark theme.
Tags: showcase, markdown, tables

---

Front: Can cards contain **syntax-highlighted code**?
Back: Yes — use a fenced block with a language:

```python
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
```

Inline code works too: `npm run dev`. 💻
Tags: showcase, markdown, code

---

Front: How do **blockquotes and callouts** look?
Back: > **Pro tip:** Spaced repetition works best when you answer *out loud* before revealing the card.

- Review every day 🗓️
- Rate honestly 😄
- Keep cards small ✂️

> A card that takes more than 30 seconds to answer probably wants splitting.
Tags: showcase, markdown, tips

---

Front: What **media** can I embed in a flashcard?
Back: - **Images** — paste, drop, or use `![alt](https://example.com/pic.png)`
- **Audio** — `<audio controls src="https://example.com/clip.mp3"></audio>`
- **Video** — `<video controls src="https://example.com/clip.mp4"></video>`

When you paste an image into the editor, Lumina compresses it and saves it as a real file inside the `media/` folder next to your `lumina-cards.json`. 🎬
Tags: showcase, media, markdown

---

# Deck: Diagrams & SVG
<!-- description: Mermaid flowcharts, diagrams and hand-authored SVG figures -->
<!-- color: #60a5fa -->
<!-- folder: Product Tour / Diagrams & SVG -->

Front: How do you draw a **flowchart** in Lumina?
Back: Use a fenced code block tagged `mermaid`. Lumina renders it as a sanitized vector diagram:

```mermaid
flowchart TD
  A[Question shown] --> B{Do you know it?}
  B -- Yes --> C[Answer confidently]
  B -- No --> D[Reveal explanation]
  D --> C
```

You can also use `flowchart`, `graph`, `sequencediagram`, `classdiagram`, `erdiagram`, `statediagram`, `gantt`, `pie`, `journey`, `timeline` or `mindmap` as the fence language.
Tags: showcase, diagrams, mermaid, flowchart

---

Front: What does a **sequence diagram** look like?
Back: ```mermaid
sequenceDiagram
  participant Learner
  participant Card
  participant Scheduler
  Learner->>Card: Reveal answer
  Card-->>Learner: Answer + explanation
  Learner->>Scheduler: Rate Good
  Scheduler-->>Card: Schedule next review
```

Sequence diagrams are useful for modelling interactions between people, cards and the scheduler. 🔁
Tags: showcase, diagrams, sequence

---

Front: Can a card contain a **UML class diagram**?
Back: Yes — Mermaid renders structural diagrams too:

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

Tags: showcase, diagrams, uml

---

Front: How do you sketch a **mind map** for spaced repetition?
Back: ```mermaid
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

Tags: showcase, diagrams, mindmap

---

Front: How do you embed a **hand-authored SVG figure**?
Back: Paste or write raw SVG directly in a card. Scripts, event handlers and unsafe URLs are stripped automatically.

<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Encoding to retrieval loop">
  <defs>
    <marker id="svg-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L0,6 L7,3 z" fill="#a78bfa" />
    </marker>
  </defs>
  <rect x="10" y="45" width="100" height="55" rx="14" fill="#2d1b5e" stroke="#8b5cf6" stroke-width="2" />
  <rect x="245" y="45" width="105" height="55" rx="14" fill="#12313d" stroke="#22d3ee" stroke-width="2" />
  <text x="60" y="77" fill="#ffffff" font-size="14" text-anchor="middle">Encode</text>
  <text x="297" y="77" fill="#ffffff" font-size="14" text-anchor="middle">Retrieve</text>
  <path d="M110,72 L245,72" stroke="#a78bfa" stroke-width="2.5" fill="none" marker-end="url(#svg-arrow)" />
  <text x="178" y="60" fill="#ddd6fe" font-size="12" text-anchor="middle">review</text>
</svg>

Use `role="img"`, `<title>` / `aria-label`, and a `viewBox` so the figure stays accessible and responsive.
Tags: showcase, svg, figures
