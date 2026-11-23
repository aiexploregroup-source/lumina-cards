import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeKatex from 'rehype-katex'
import Mermaid from './Mermaid'
import { withEmojis } from '../lib/emoji'

// Order of rehype plugins is RAW -> SANITIZE -> KATEX. Extend the default
// sanitize schema instead of replacing it so ordinary Markdown keeps working.
const mediaAttributes = ['src', 'controls', 'autoPlay', 'loop', 'muted', 'poster', 'width', 'height', 'type', 'alt', 'title']

const svgTags = [
  'svg', 'g', 'defs', 'title', 'desc', 'symbol', 'use', 'marker', 'pattern',
  'clipPath', 'mask', 'filter', 'linearGradient', 'radialGradient', 'stop',
  'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'textPath', 'image', 'foreignObject', 'style', 'switch',
  'view', 'animate', 'animateTransform', 'animateMotion', 'mpath',
  'feGaussianBlur', 'feOffset', 'feMerge', 'feMergeNode', 'feColorMatrix',
  'feComponentTransfer', 'feFuncR', 'feFuncG', 'feFuncB', 'feFuncA',
  'feBlend', 'feComposite', 'feFlood', 'feDropShadow', 'feMorphology',
  'feTile', 'feTurbulence', 'feDisplacementMap', 'fePointLight',
  'feSpotLight', 'feSpecularLighting', 'feDiffuseLighting',
]

const svgAttributes = [
  'xmlns', 'xmlnsXlink', 'viewBox', 'preserveAspectRatio', 'version',
  'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'width', 'height', 'd', 'points', 'transform',
  'fill', 'fillOpacity', 'fillRule', 'stroke', 'strokeWidth', 'strokeLinecap',
  'strokeLinejoin', 'strokeDasharray', 'strokeDashoffset', 'strokeOpacity',
  'opacity', 'color', 'fontFamily', 'fontSize', 'fontStyle', 'fontWeight',
  'textAnchor', 'dominantBaseline', 'alignmentBaseline', 'letterSpacing',
  'wordSpacing', 'textDecoration', 'paintOrder', 'vectorEffect',
  'markerStart', 'markerMid', 'markerEnd', 'markerWidth', 'markerHeight',
  'markerUnits', 'refX', 'refY', 'orient', 'clipPath', 'clipRule', 'mask',
  'filter', 'filterUnits', 'primitiveUnits', 'gradientUnits',
  'gradientTransform', 'spreadMethod', 'fx', 'fy', 'offset', 'stopColor',
  'stopOpacity', 'floodColor', 'floodOpacity', 'stdDeviation', 'dx', 'dy',
  'result', 'in', 'in2', 'operator', 'type', 'values', 'attributeName',
  'begin', 'dur', 'repeatCount', 'path', 'href', 'xlinkHref', 'target',
  'rel', 'systemLanguage',
]

const customSchema = {
  ...defaultSchema,
  ancestors: {
    ...(defaultSchema.ancestors || {}),
    style: ['svg'],
    foreignObject: ['svg'],
  },
  tagNames: [
    ...(defaultSchema.tagNames || []),
    ...svgTags,
    'video',
    'audio',
    'source',
    'iframe',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'katex',
    'annotation',
    'span',
    'div',
    'input',
  ],
  attributes: {
    ...defaultSchema.attributes,
    '*': [
      ...(defaultSchema.attributes?.['*'] || []),
      'className',
      'id',
      'style',
      'role',
      'ariaLabel',
      'ariaLabelledBy',
      'ariaHidden',
      'focusable',
      /^data-/,
      ...svgAttributes,
    ],
    img: [...(defaultSchema.attributes?.img || []), ...mediaAttributes],
    video: [...mediaAttributes, 'className', 'id', 'style', /^data-/],
    audio: [...mediaAttributes, 'className', 'id', 'style', /^data-/],
    source: [...mediaAttributes, 'className', 'id', 'style', /^data-/],
    iframe: ['src', 'width', 'height', 'allow', 'allowFullScreen', 'allowfullscreen', 'frameborder', 'className', 'id', 'style', /^data-/],
    input: ['type', 'checked', 'disabled', 'className', 'id', 'style', /^data-/],
    katex: ['className', 'style', /^data-/],
    annotation: ['encoding', 'className', 'style', /^data-/],
  },
  // rehype-sanitize v7 uses an object keyed by attribute name.
  // Data URLs are how embedded images/audio/video are stored in cards.
  protocols: {
    ...Object.fromEntries(
      Object.entries(defaultSchema.protocols || {}).map(([key, values]) => [
        key,
        [...new Set([...(Array.isArray(values) ? values : []), 'http', 'https'])],
      ])
    ),
    src: [...new Set([...(defaultSchema.protocols?.src || []), 'http', 'https', 'data', 'blob'])],
    href: [...new Set([...(defaultSchema.protocols?.href || []), 'http', 'https', 'mailto'])],
    xlinkHref: ['http', 'https'],
  },
}

const DIAGRAM_LANGUAGES = new Set([
  'mermaid', 'diagram', 'flowchart', 'graph',
  'sequencediagram', 'classdiagram', 'erdiagram', 'statediagram',
  'gantt', 'pie', 'journey', 'timeline', 'mindmap',
])

function languageOf(value) {
  const match = String(value || '').match(/language-([\w-]+)/i)
  return match?.[1]?.toLowerCase() || ''
}

function isDiagramNode(node) {
  const element = node?.children?.[0]
  const className = element?.properties?.className || element?.properties?.class
  const language = Array.isArray(className)
    ? className.map(languageOf).find(Boolean)
    : languageOf(className)
  return DIAGRAM_LANGUAGES.has(language)
}

const components = {
  a: ({ node: _node, ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer" />
  ),
  img: ({ node: _node, ...props }) => (
    <img {...props} className="max-w-full rounded-xl border border-white/10 my-2" loading="lazy" />
  ),
  video: ({ node: _node, ...props }) => (
    <video {...props} className="max-w-full rounded-xl border border-white/10 my-2" controls playsInline />
  ),
  audio: ({ node: _node, ...props }) => (
    <audio {...props} className="w-full my-2" controls />
  ),
  iframe: ({ node: _node, ...props }) => (
    <iframe {...props} className="w-full rounded-xl border border-white/10 my-2 aspect-video" allowFullScreen />
  ),
  pre: ({ node, children, ...props }) => {
    const first = React.Children.toArray(children)[0]
    if (first?.type === Mermaid || isDiagramNode(node)) return <>{children}</>
    return <pre {...props}>{children}</pre>
  },
  code: ({ node: _node, className, children, ...props }) => {
    const language = languageOf(className)
    if (DIAGRAM_LANGUAGES.has(language)) {
      return <Mermaid chart={String(children).replace(/\n$/, '')} />
    }
    return <code {...props} className={className}>{children}</code>
  },
}

export default function MarkdownView({ content, className = '' }) {
  if (content === null || content === undefined || String(content).trim() === '') {
    return <div className={`md ${className}`} />
  }

  return (
    <div className={`md ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, customSchema], rehypeKatex]}
        components={components}
      >
        {withEmojis(content)}
      </ReactMarkdown>
    </div>
  )
}
