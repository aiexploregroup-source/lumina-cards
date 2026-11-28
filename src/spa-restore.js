// Reverse the 404.html redirect so React Router sees the original deep link.
(function () {
  var l = window.location
  if (!l.search || l.search[1] !== '/') return

  var decoded = l.search.slice(1)
    .split('&')
    .map(function (part) { return part.replace(/~and~/g, '&') })
    .join('?')

  window.history.replaceState(
    null,
    null,
    l.pathname.replace(/\/$/, '') + decoded + l.hash
  )
})()
