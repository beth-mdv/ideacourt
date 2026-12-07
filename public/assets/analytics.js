(() => {
  const origin = document.currentScript?.dataset.origin
  const publicPages = new Set(['/', '/index.html', '/jury.html', '/about.html'])
  if (location.origin !== origin || location.search || location.hash || !publicPages.has(location.pathname)
    || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return

  // A referrer from a case URL may contain an identifier even without an analytics query parameter.
  const referrer = document.referrer && new URL(document.referrer)
  if (referrer && (referrer.search || referrer.hash)) return

  window.va ||= function () { (window.vaq ||= []).push(arguments) }
  window.va('beforeSend', event => {
    if (event.type !== 'pageview') return null
    const url = new URL(event.url, origin)
    if (url.origin !== origin || !publicPages.has(url.pathname) || url.search || url.hash) return null
    return event
  })
  const script = document.createElement('script')
  script.defer = true
  script.src = '/_vercel/insights/script.js'
  document.head.append(script)
})()
