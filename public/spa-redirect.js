// GitHub Pages fallback for a project-site SPA.
// A request like /lumina-cards/deck/abc becomes /lumina-cards/?/deck/abc,
// which index.html loads successfully; spa-restore.js then fixes the URL.
(function () {
  var pathSegmentsToKeep = 1
  var l = window.location
  var parts = l.pathname.split('/')
  var base = parts.slice(0, 1 + pathSegmentsToKeep).join('/')
  var rest = parts.slice(1 + pathSegmentsToKeep).join('/').replace(/&/g, '~and~')
  var query = l.search.slice(1).replace(/&/g, '~and~')

  l.replace(
    l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') +
    base + '/?/' + rest +
    (query ? '&' + query : '') +
    l.hash
  )
})()
