import { roleSymbols } from './role-symbols.js'

const SVG_NS = 'http://www.w3.org/2000/svg'
const shapes = {
  jury: 'M6 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM2 17a4 4 0 0 1 8 0m4 0a4 4 0 0 1 8 0',
  verdict: 'M7 3h7l4 4v14H7V3Zm7 0v5h4m-8 6 2 2 3-3',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  down: 'M12 4v15m-6-6 6 6 6-6',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2m-9-9h2m14 0h2M6 6l1 1m10 10 1 1M6 18l1-1M17 7l1-1',
  moon: 'M20 15a8.4 8.4 0 0 1-11-11A8.4 8.4 0 1 0 20 15Z',
  activity: 'M3 12h4l2-5 4 10 2-5h6',
  edit: 'M4 6h8M4 11h7M4 16h4m11-9 2 2-8 8-3 1 1-3 8-8Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
}

export function icon(name, className = 'icon') {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.5')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.setAttribute('class', className)
  for (const [tag, attributes] of roleSymbols[name] ?? [['path', { d: shapes[name] ?? shapes.verdict }]]) {
    const element = document.createElementNS(SVG_NS, tag)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
    svg.append(element)
  }
  return svg
}

export function el(tag, options = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(options)) {
    if (value === null || value === undefined || value === false) continue
    if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2), value)
    } else {
      node.setAttribute(key, value === true ? '' : String(value))
    }
  }
  node.append(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false))
  return node
}

export function button(label, options = {}, ...extra) {
  const { class: className = '', href, ...attributes } = options
  return el(href ? 'a' : 'button', {
    class: `button ${className}`, ...(href ? { href } : { type: 'button' }), ...attributes,
  }, label, extra)
}

export function pageIntro(title, subtitle) {
  return el('header', { class: 'page-intro' },
    el('h1', { class: 'page-title' }, title),
    el('p', { class: 'muted' }, subtitle))
}

export function field(label, control, extra) {
  return el('div', { class: 'field' }, el('label', { for: control.id }, label), control, extra)
}

export function section(title, ...children) {
  return el('section', { class: 'section' },
    el('h2', { class: 'section-title mb-4' }, title), children)
}

export function notice(message, tone, attrs = {}) {
  return el('p', { class: 'notice breakable', 'data-tone': tone, ...attrs }, message)
}

export function badge(label, tone) {
  return el('span', { class: 'badge', 'data-tone': tone }, label)
}
