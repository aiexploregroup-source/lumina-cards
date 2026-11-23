import { useEffect, useState } from 'react'
import DOMPurify from 'dompurify'

// Mermaid is loaded only when a card actually contains a diagram. This keeps
// the initial app bundle small while making flowcharts / diagrams available
// everywhere MarkdownView is used (editor preview, deck list and study mode).
let mermaidPromise = null
let renderCount = 0

async function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'dark',
        themeVariables: {
          background: '#0a0a12',
          primaryColor: '#2d1b5e',
          primaryTextColor: '#ffffff',
          primaryBorderColor: '#8b5cf6',
          lineColor: '#a78bfa',
          secondaryColor: '#12313d',
          tertiaryColor: '#1a1a26',
          fontSize: '15px',
          fontFamily: 'Inter, system-ui, sans-serif',
        },
        flowchart: { htmlLabels: false, curve: 'basis' },
        sequence: { useMaxWidth: true },
        gantt: { useMaxWidth: true },
      })
      return mermaid
    })
  }
  return mermaidPromise
}

function sanitizeSvg(svg) {
  return DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ['style'],
    ADD_ATTR: ['style', 'class', 'target'],
    FORBID_TAGS: ['script', 'foreignObject'],
    FORBID_ATTR: ['onload', 'onerror', 'onclick'],
  })
}

export default function Mermaid({ chart }) {
  const source = String(chart ?? '').trim()
  const [state, setState] = useState({ source: null, svg: '', error: '' })

  useEffect(() => {
    if (!source) return undefined
    let cancelled = false
    const id = `lumina-mermaid-${Date.now()}-${++renderCount}`

    getMermaid()
      .then((mermaid) => mermaid.render(id, source))
      .then(({ svg }) => {
        if (!cancelled) setState({ source, svg: sanitizeSvg(svg), error: '' })
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            source,
            svg: '',
            error: error?.message ? String(error.message).split('\n')[0] : 'Could not render diagram',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [source])

  if (!source) {
    return (
      <div className="mermaid-block my-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.07] px-4 py-3 text-xs text-rose-200">
        <span className="font-semibold">Diagram error:</span> Empty diagram
      </div>
    )
  }

  if (state.source !== source) {
    return (
      <div className="mermaid-block my-3 rounded-xl border border-violet-500/20 bg-violet-500/[0.06] px-4 py-3 text-xs text-violet-200/70">
        Rendering diagram…
      </div>
    )
  }

  if (state.error) {
    return (
      <div className="mermaid-block my-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.07] px-4 py-3 text-xs text-rose-200">
        <span className="font-semibold">Diagram error:</span> {state.error}
      </div>
    )
  }

  return (
    <div
      className="mermaid-block my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#0a0a12]/80 p-3"
      dangerouslySetInnerHTML={{ __html: state.svg }}
    />
  )
}
