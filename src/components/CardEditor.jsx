import { useRef, useState } from 'react'
import MDEditor from '@uiw/react-md-editor'
import {
  Image as ImageIcon,
  Mic,
  Video,
  Sigma,
  Code2,
  Bold,
  Italic,
  Link2,
  Smile,
  Workflow,
  Shapes,
  X,
} from 'lucide-react'
import { fileToMarkdown } from '../lib/media'
import { EMOJI_GROUPS } from '../lib/emoji'

const toolButtonClass =
  'rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-xs transition text-white/70 hover:text-white'

const DIAGRAM_TEMPLATE = `\`\`\`mermaid
flowchart TD
  A[Question] --> B{Do you know it?}
  B -- Yes --> C[Answer confidently]
  B -- No --> D[Review the explanation]
\`\`\`
`

const SVG_TEMPLATE = `<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Example flow">
  <defs>
    <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L0,6 L7,3 z" fill="#a78bfa" />
    </marker>
  </defs>
  <rect x="10" y="45" width="90" height="48" rx="12" fill="#2d1b5e" stroke="#8b5cf6" />
  <rect x="205" y="45" width="100" height="48" rx="12" fill="#12313d" stroke="#22d3ee" />
  <text x="55" y="74" fill="#fff" font-size="14" text-anchor="middle">Input</text>
  <text x="255" y="74" fill="#fff" font-size="14" text-anchor="middle">Output</text>
  <path d="M100,69 L205,69" stroke="#a78bfa" stroke-width="2" marker-end="url(#arrow)" />
</svg>
`

export default function CardEditor({
  value = '',
  onChange,
  placeholder = '',
  minHeight = 260,
  label,
}) {
  const editorRef = useRef(null)
  const fileInputRef = useRef(null)
  const selectionRef = useRef({ start: value.length, end: value.length })
  const [accept, setAccept] = useState('image/*')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [emojiGroup, setEmojiGroup] = useState(0)

  const getSelection = () => {
    const textarea = editorRef.current?.textarea
    if (textarea && typeof textarea.selectionStart === 'number') {
      return { start: textarea.selectionStart, end: textarea.selectionEnd }
    }
    return { start: value.length, end: value.length }
  }

  const insert = (text, selection = getSelection()) => {
    const { start, end } = selection
    onChange?.((value ?? '').slice(0, start) + text + (value ?? '').slice(end))
    requestAnimationFrame(() => {
      const textarea = editorRef.current?.textarea
      if (!textarea) return
      textarea.focus()
      const caret = Math.min(start + text.length, textarea.value.length)
      textarea.setSelectionRange(caret, caret)
    })
  }

  const insertFiles = async (files, selection = getSelection()) => {
    if (!files.length) return
    try {
      const snippets = await Promise.all(files.map(fileToMarkdown))
      const block = snippets.map((snippet) => `\n\n${snippet.trim()}\n\n`).join('')
      insert(block, selection)
    } catch (error) {
      console.error('Could not embed media file', error)
    }
  }

  const openFilePicker = (kind) => {
    selectionRef.current = getSelection()
    setAccept(kind === 'image' ? 'image/*' : kind === 'audio' ? 'audio/*' : 'video/*')
    requestAnimationFrame(() => fileInputRef.current?.click())
  }

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    insertFiles(files, selectionRef.current)
  }

  const handlePaste = (event) => {
    const files = Array.from(event.clipboardData?.files || []).filter((file) =>
      /^(image|audio|video)\//.test(file.type),
    )
    if (!files.length) return
    event.preventDefault()
    insertFiles(files, getSelection())
  }

  const handleDrop = (event) => {
    const files = Array.from(event.dataTransfer?.files || []).filter((file) =>
      /^(image|audio|video)\//.test(file.type),
    )
    if (!files.length) return
    event.preventDefault()
    insertFiles(files, getSelection())
  }

  const wrapSelection = (before, after, fallback = '') => {
    const { start, end } = getSelection()
    const selected = value.slice(start, end) || fallback
    insert(before + selected + after, { start, end })
  }

  const insertMath = () => {
    const { start, end } = getSelection()
    const selected = value.slice(start, end)
    insert(selected ? `$$ ${selected} $$` : '$$\n\n$$\n', { start, end })
  }

  const insertCode = () => {
    const { start, end } = getSelection()
    const selected = value.slice(start, end) || 'code'
    const fence = ['```', selected, '```', ''].join('\n')
    insert(fence, { start, end })
  }

  const insertDiagram = () => {
    const { start, end } = getSelection()
    const selected = value.slice(start, end)
    insert(selected
      ? `\`\`\`mermaid\n${selected}\n\`\`\`\n`
      : DIAGRAM_TEMPLATE, { start, end })
  }

  const insertSvg = () => {
    const { start, end } = getSelection()
    insert(SVG_TEMPLATE, { start, end })
  }

  return (
    <div data-color-mode="dark" className="w-full">
      {label && <span className="label">{label}</span>}

      <div className="relative mb-2 flex flex-wrap items-center gap-1.5">
        <button type="button" title="Insert image" className={toolButtonClass} onClick={() => openFilePicker('image')}>
          <ImageIcon size={13} className="inline mr-1 -mt-0.5" /> Image
        </button>
        <button type="button" title="Insert audio" className={toolButtonClass} onClick={() => openFilePicker('audio')}>
          <Mic size={13} className="inline mr-1 -mt-0.5" /> Audio
        </button>
        <button type="button" title="Insert video" className={toolButtonClass} onClick={() => openFilePicker('video')}>
          <Video size={13} className="inline mr-1 -mt-0.5" /> Video
        </button>
        <span className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />
        <button type="button" title="Insert LaTeX math block" className={toolButtonClass} onClick={insertMath}>
          <Sigma size={13} className="inline mr-1 -mt-0.5" /> Math
        </button>
        <button type="button" title="Insert fenced code block" className={toolButtonClass} onClick={insertCode}>
          <Code2 size={13} className="inline mr-1 -mt-0.5" /> Code
        </button>
        <button type="button" title="Insert Mermaid diagram" className={toolButtonClass} onClick={insertDiagram}>
          <Workflow size={13} className="inline mr-1 -mt-0.5" /> Diagram
        </button>
        <button type="button" title="Insert inline SVG figure" className={toolButtonClass} onClick={insertSvg}>
          <Shapes size={13} className="inline mr-1 -mt-0.5" /> SVG
        </button>
        <span className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />
        <button type="button" title="Bold" className={toolButtonClass} onClick={() => wrapSelection('**', '**', 'bold text')}>
          <Bold size={13} />
        </button>
        <button type="button" title="Italic" className={toolButtonClass} onClick={() => wrapSelection('*', '*', 'italic text')}>
          <Italic size={13} />
        </button>
        <button type="button" title="Insert link" className={toolButtonClass} onClick={() => wrapSelection('[', '](https://)', 'link text')}>
          <Link2 size={13} />
        </button>
        <button
          type="button"
          title="Insert emoji"
          className={`${toolButtonClass} ${emojiOpen ? '!border-violet-400/60 !text-violet-200' : ''}`}
          onClick={() => setEmojiOpen((v) => !v)}
        >
          <Smile size={13} className="inline mr-1 -mt-0.5" /> Emoji
        </button>

        {emojiOpen && (
          <div className="absolute left-0 top-11 z-30 w-72 rounded-2xl border border-white/10 bg-[#12121c] p-3 shadow-2xl">
            <div className="mb-2 flex items-center gap-1 border-b border-white/5 pb-2">
              {EMOJI_GROUPS.map((group, i) => (
                <button
                  key={group.name}
                  type="button"
                  onClick={() => setEmojiGroup(i)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                    emojiGroup === i ? 'bg-violet-500/20 text-violet-200' : 'text-white/40 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {group.name}
                </button>
              ))}
              <button type="button" title="Close" onClick={() => setEmojiOpen(false)} className="ml-auto rounded-lg p-1 text-white/40 hover:bg-white/10 hover:text-white">
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-10 gap-1">
              {EMOJI_GROUPS[emojiGroup].items.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  title={`Insert ${emoji}`}
                  onClick={() => { insert(emoji); setEmojiOpen(false) }}
                  className="grid h-7 w-7 place-items-center rounded-lg text-base transition hover:bg-white/10 hover:scale-110"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <p className="mt-2 border-t border-white/5 pt-2 text-[10px] text-white/35">
              Tip: type <code className="text-violet-300">:rocket:</code> or <code className="text-violet-300">:books:</code> for shortcuts.
            </p>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <MDEditor
        ref={editorRef}
        value={value ?? ''}
        onChange={(next) => onChange?.(next || '')}
        preview="live"
        height={minHeight}
        visibleDragbar={false}
        textareaProps={{ placeholder, onPaste: handlePaste, onDrop: handleDrop }}
      />

      <p className="mt-2 text-[11px] text-white/35">
        Markdown, LaTeX, Mermaid diagrams and SVG supported. Paste or drop images/audio/video/SVG.
      </p>
    </div>
  )
}
