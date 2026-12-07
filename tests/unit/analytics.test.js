import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const script = readFileSync(new URL('../../public/assets/analytics.js', import.meta.url), 'utf8')
const origin = 'https://ideacourt.example'

function loadAnalytics(url, { navigator = {}, referrer = '' } = {}) {
  const appended = []
  const window = {}
  const document = {
    currentScript: { dataset: { origin } },
    referrer,
    createElement: () => ({}),
    head: { append: element => appended.push(element.src) },
  }
  runInNewContext(script, { URL, window, document, location: new URL(url, origin), navigator })
  return { appended, beforeSend: window.vaq?.[0][1] }
}

describe('public pageview analytics', () => {
  it('loads the same-origin script and accepts only eligible pageviews', () => {
    const { appended, beforeSend } = loadAnalytics('/')
    expect(appended).toEqual(['/_vercel/insights/script.js'])
    const pageview = { type: 'pageview', url: `${origin}/jury.html` }
    expect(beforeSend(pageview)).toBe(pageview)
    expect(beforeSend({ ...pageview, url: `${origin}/courtroom.html` })).toBeNull()
    expect(beforeSend({ ...pageview, url: `${origin}/?case=123` })).toBeNull()
    expect(beforeSend({ ...pageview, url: 'https://preview.example/' })).toBeNull()
    expect(beforeSend({ ...pageview, type: 'event' })).toBeNull()
  })

  it.each([
    ['/history.html', {}],
    ['/?case=123', {}],
    ['/#case-123', {}],
    ['https://preview.example/', {}],
    ['/', { referrer: `${origin}/courtroom.html?case=123` }],
    ['/', { navigator: { globalPrivacyControl: true } }],
    ['/', { navigator: { doNotTrack: '1' } }],
  ])('does not load for %s with %j', (url, options) => {
    expect(loadAnalytics(url, options).appended).toEqual([])
  })
})
