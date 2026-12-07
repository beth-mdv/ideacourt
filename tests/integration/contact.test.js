import { describe, expect, it, vi } from 'vitest'
import { createContactHandler } from '../../server/contact.js'

const origin = 'http://127.0.0.1:5173'
const env = { CONTACT_ENABLED: 'true', CONTACT_ALLOWED_ORIGIN: origin, FORMSPREE_FORM_ID: 'formTest01' }
const validForm = {
  name: 'Тестова особа', email: 'test@example.com', phone: '+380 (00) 000-00-00',
  message: 'Це вигадане повідомлення для тесту.', consent: true, website: '',
}

const post = (body, requestOrigin = origin) => new Request(`${origin}/api/contact`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: requestOrigin }, body: JSON.stringify(body),
})

describe('optional contact delivery', () => {
  it('keeps delivery off when configuration is missing and does not call the provider', async () => {
    const provider = vi.fn()
    const handler = createContactHandler({ local: true, env: {}, fetchRequest: provider })
    expect(await (await handler(new Request(`${origin}/api/contact`))).json()).toEqual({ enabled: false })
    expect((await handler(post(validForm))).status).toBe(503)
    expect(provider).not.toHaveBeenCalled()
  })

  it('rejects spoofed origins, honeypot, invalid regex fields, and extra fields before calling the provider', async () => {
    const provider = vi.fn()
    const handler = createContactHandler({ local: true, env, fetchRequest: provider })
    expect((await handler(post(validForm, 'https://external.example'))).status).toBe(403)
    for (const invalid of [
      { ...validForm, website: 'bot' },
      { ...validForm, email: 'invalid' },
      { ...validForm, phone: '++1234' },
      { ...validForm, caseText: 'private' },
    ]) expect((await handler(post(invalid))).status).toBe(400)
    expect(provider).not.toHaveBeenCalled()
  })

  it('posts allowed fields to the fixed provider and acknowledges confirmed acceptance', async () => {
    const provider = vi.fn().mockResolvedValue(Response.json({ ok: true }))
    const handler = createContactHandler({ local: true, env, fetchRequest: provider })
    expect(await (await handler(post(validForm))).json()).toEqual({ status: 'accepted' })
    const [[url, request]] = provider.mock.calls
    const { website, ...expected } = validForm
    expect(url).toBe('https://formspree.io/f/formTest01')
    expect(JSON.parse(request.body)).toEqual(expected)
    expect(request.redirect).toBe('error')
  })

  it('does not confirm malformed, rejected, rate-limited, or timed-out submissions', async () => {
    const provider = vi.fn()
      .mockResolvedValueOnce(new Response('<html>accepted?</html>'))
      .mockResolvedValueOnce(Response.json({ ok: false }))
      .mockResolvedValueOnce(Response.json({ ok: false }, { status: 429 }))
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
    const handler = createContactHandler({ local: true, env, fetchRequest: provider })
    for (const status of [502, 502, 429, 504]) {
      const response = await handler(post(validForm))
      expect(response.status).toBe(status)
      expect((await response.json()).status).toBe('error')
    }
  })

  it('returns a safe rejection for provider validation errors without echoing submitted details', async () => {
    const provider = vi.fn()
      .mockResolvedValueOnce(Response.json({ errors: [{ message: validForm.email }] }, { status: 400 }))
      .mockResolvedValueOnce(Response.json({ errors: [{ message: validForm.message }] }, { status: 422 }))
    const handler = createContactHandler({ local: true, env, fetchRequest: provider })
    for (let i = 0; i < 2; i++) {
      const response = await handler(post(validForm))
      expect(response.status).toBe(422)
      expect(await response.json()).toEqual({ status: 'error', code: 'CONTACT_REJECTED' })
    }
    expect(provider).toHaveBeenCalledTimes(2)
  })

  it('forwards a valid Retry-After without repeating a rate-limited post', async () => {
    const provider = vi.fn().mockResolvedValue(new Response('Too many submissions', {
      status: 429, headers: { 'Retry-After': '120' },
    }))
    const handler = createContactHandler({ local: true, env, fetchRequest: provider })
    const response = await handler(post(validForm))
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('120')
    expect(await response.json()).toEqual({ status: 'error', code: 'CONTACT_RATE_LIMIT' })
    expect(provider).toHaveBeenCalledOnce()
  })

  it('fails closed on network errors and ambiguous confirmations', async () => {
    const provider = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(Response.json({ ok: true, errors: { message: 'not accepted' } }))
    const handler = createContactHandler({ local: true, env, fetchRequest: provider })
    for (let i = 0; i < 2; i++) {
      const response = await handler(post(validForm))
      expect(response.status).toBe(502)
      expect(await response.json()).toEqual({ status: 'error', code: 'CONTACT_FAILED' })
    }
    expect(provider).toHaveBeenCalledTimes(2)
  })
})
