// Holds a transient custom/filtered queue between the filter builder and Study.
// Intentionally in memory only: no browser storage, no persistence.

let queue = []

export const setCustomQueue = (cards) => {
  queue = Array.isArray(cards) ? cards.slice() : []
}

export const getCustomQueue = () => queue.slice()
