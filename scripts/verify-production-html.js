import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const directory = process.argv[2] ?? 'dist'
const origin = new URL(process.env.IDEACOURT_PUBLIC_ORIGIN)
assert(origin.protocol === 'https:' && origin.origin === process.env.IDEACOURT_PUBLIC_ORIGIN)

const pages = ['index.html', 'courtroom.html', 'history.html', 'jury.html', 'about.html']
const analyticsPages = ['index.html', 'jury.html', 'about.html']
const shareImage = new URL('/assets/brand/og.png', origin).href
const image = readFileSync(join(directory, 'assets', 'brand', 'og.png'))
assert.equal(image.readUInt32BE(16), 1200)
assert.equal(image.readUInt32BE(20), 630)

for (const page of pages) {
  const html = readFileSync(join(directory, page), 'utf8')
  const url = new URL(page === 'index.html' ? '/' : page, origin).href
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(match => match[1])
  assert.deepEqual(canonical, [url], `${page}: canonical link`)
  for (const [property, value] of [['og:url', url], ['og:image', shareImage]]) {
    assert(html.includes(`<meta property="${property}" content="${value}">`), `${page}: ${property}`)
  }
  assert.equal(html.match(/<main\b/g)?.length, 1, `${page}: main landmark`)
  const analyticsExpected = process.env.IDEACOURT_PUBLIC_ANALYTICS === 'true' && analyticsPages.includes(page)
  assert.equal(html.includes('src="/assets/analytics.js"'), analyticsExpected, `${page}: analytics opt-in`)
}

console.log(`Canonical and Open Graph metadata verified for ${pages.length} pages.`)
