// Emoji support for flashcards: a curated picker set plus :shortcode: rendering.

export const EMOJI_GROUPS = [
  {
    name: 'Smileys',
    items: ['😀', '😃', '😄', '😁', '😊', '🙂', '😍', '🥰', '😘', '😎', '🤓', '🧐', '🤔', '🤯', '😴', '🥳', '😭', '😤', '🙌', '👏'],
  },
  {
    name: 'Study',
    items: ['📚', '📖', '📝', '✏️', '🧠', '🎓', '🏫', '🔍', '💡', '🎯', '⭐', '🏆', '📌', '📎', '📐', '📏', '🧮', '💻', '⌨️', '🔬'],
  },
  {
    name: 'Objects & Nature',
    items: ['🔥', '✨', '🌈', '🌞', '🌙', '⚡', '💎', '🚀', '🌍', '🌱', '🍎', '☕', '🎨', '🎵', '🎬', '📷', '🔔', '🧩', '🧭', '🗝️'],
  },
  {
    name: 'Symbols',
    items: ['✅', '❌', '❓', '❗', '⚠️', '💯', '❤️', '💚', '💙', '💜', '🧡', '💛', '🤝', '👀', '👍', '👎', '🙋', '🤷', '⏰', '🔁'],
  },
]

// Shortcodes that can be typed directly into any card (front or back).
export const EMOJI_SHORTCUTS = {
  smile: '😄', grin: '😁', joy: '😂', wink: '😉', heart_eyes: '😍',
  thinking: '🤔', mind_blown: '🤯', sleepy: '😴', party: '🥳', cry: '😭',
  fire: '🔥', star: '⭐', sparkles: '✨', bulb: '💡', rocket: '🚀',
  books: '📚', book: '📖', memo: '📝', pencil: '✏️', brain: '🧠',
  graduation: '🎓', school: '🏫', target: '🎯', trophy: '🏆', medal: '🏅',
  check: '✅', cross: '❌', question: '❓', exclamation: '❗', warning: '⚠️',
  heart: '❤️', green_heart: '💚', blue_heart: '💙', purple_heart: '💜',
  thumbsup: '👍', thumbsdown: '👎', clap: '👏', raised_hands: '🙌', eyes: '👀',
  globe: '🌍', earth: '🌍', sun: '🌞', moon: '🌙', lightning: '⚡',
  computer: '💻', microscope: '🔬', triangle: '🔺', compass: '🧭', puzzle: '🧩',
  hundred: '💯', clock: '⏰', repeat: '🔁', key: '🗝️', pin: '📌',
}

/** Replace supported :shortcodes: with their emoji, leaving unknown ones intact. */
export function withEmojis(text) {
  if (text == null) return ''
  return String(text).replace(/:([a-z0-9_+-]+):/g, (match, name) => EMOJI_SHORTCUTS[name] || match)
}

export const ALL_EMOJIS = EMOJI_GROUPS.flatMap((g) => g.items)
