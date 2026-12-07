import { expect, test } from '@playwright/test'
import cases from '../../public/demo/campus-repair-uk.json' with { type: 'json' }

const routes = ['/', '/courtroom.html', '/history.html', '/jury.html', '/about.html']

test('all five pages load directly, persist locale and theme, and fit mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  const themeBefore = await page.locator('html').getAttribute('class')
  await page.getByTestId('theme-toggle').click()
  const themeAfter = await page.locator('html').getAttribute('class')
  expect(themeAfter).not.toBe(themeBefore)
  await page.getByTestId('locale-toggle').click()
  for (const route of routes) {
    const response = await page.goto(route)
    expect(response.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('class', themeAfter ?? '')
    await expect(page.locator('main h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321)
  }
})

test('explicit Detailed demo creates a searchable result with a table and appeal', async ({ page }) => {
  let requests = 0
  await page.route('**/api/trial', route => { requests += 1; return route.abort() })
  await page.route('**/chart.umd.min.js', route => route.abort())
  await page.goto('/courtroom.html')
  await page.getByTestId('example-campus-repair').click()
  await page.locator('#trial-mode').selectOption('detailed')
  await page.getByTestId('trial-demo').click()
  await expect(page.getByTestId('verdict')).toBeVisible()
  await expect(page.getByTestId('verdict-table')).toBeVisible()
  expect(requests).toBe(0)

  await page.goto('/history.html')
  await expect(page.getByTestId('history-item')).toHaveCount(1)
  await page.locator('#history-search').fill('незбіг')
  await expect(page.getByTestId('history-item')).toHaveCount(0)
  await page.locator('#history-search').fill('')
  await page.getByTestId('history-appeal').click()
  await expect(page.locator('#case-text')).toHaveValue(/майстерню/i)
})

test('arbitrary text does not get a demo verdict', async ({ page }) => {
  await page.goto('/courtroom.html')
  await page.getByTestId('example-campus-repair').click()
  await page.locator('#case-text').fill('Довільна ідея для перевірки відокремлення готової демосправи.')
  await expect(page.getByTestId('trial-demo')).toBeDisabled()
  await expect(page.getByTestId('verdict')).not.toBeVisible()
})

test('contact draft validates email and never claims delivery', async ({ page }) => {
  const outgoing = []
  page.on('request', request => { if (request.method() === 'POST') outgoing.push(request.url()) })
  await page.goto('/about.html')
  const submit = page.getByRole('button', { name: 'Перевірити чернетку' })
  await page.locator('#contact-name').fill('Тестова особа')
  await page.locator('#contact-email').fill('invalid')
  await submit.click()
  await expect(page.locator('#contact-email')).toHaveAttribute('aria-invalid', 'true')
  await page.locator('#contact-email').fill('example@example.com')
  await page.locator('#contact-message').fill('Чернетка для перевірки локального режиму.')
  await page.locator('#contact-consent').check()
  await submit.click()
  await expect(page.getByTestId('contact-status')).toHaveText(/Повідомлення не надіслано/)
  await expect(page.getByRole('button', { name: 'Зберегти TXT' })).toBeEnabled()
  expect(outgoing).toEqual([])
})

test('Detailed keeps a partial transcript and retries only the failed step', async ({ page }) => {
  const modes = { quick: { jurors: 3, calls: 1 }, detailed: { jurors: 4, calls: 4 } }
  await page.route('**/api/config', route => route.fulfill({
    json: { liveEnabled: true, accessRequired: true, searchEnabled: false, modes, maxInputChars: 6000 },
  }))
  await page.route('**/chart.umd.min.js', route => route.abort())
  const requests = []
  let runId
  const complete = { ...cases.detailed, source: 'live', provider: 'gemini', model: 'gemini-3.5-flash-lite' }
  const limits = { start: [1, 'defense'], defense: [2, 'jury'], jury: [6, 'judge'] }
  await page.route('**/api/trial', async route => {
    const input = route.request().postDataJSON()
    const step = input.step ?? 'start'
    requests.push(step)
    if (step === 'start') runId = input.runId
    if (step === 'defense' && requests.length === 2) {
      await route.fulfill({
        status: 429,
        headers: { 'Retry-After': '0' },
        json: { error: { code: 'QUOTA_EXCEEDED', retryable: true } },
      })
      return
    }
    if (step === 'judge') return route.fulfill({ json: { ...complete, id: runId } })
    const [count, nextStep] = limits[step]
    const { verdict, ...partial } = complete
    await route.fulfill({
      json: {
        ...partial, id: runId, speeches: partial.speeches.slice(0, count),
        status: 'partial', nextStep, continuation: `mock-${nextStep}`,
      },
    })
  })
  await page.goto('/courtroom.html')
  await page.getByTestId('example-campus-repair').click()
  await page.locator('#trial-mode').selectOption('detailed')
  await page.locator('#trial-code').fill('x'.repeat(43))
  await page.locator('#trial-privacy').check()
  await page.getByTestId('trial-live').click()
  await expect(page.getByTestId('trial-partial')).toBeVisible()
  await expect(page.getByTestId('trial-elapsed')).toHaveText(/Тривалість \d+:\d{2}/u)
  await expect(page.getByTestId('verdict')).not.toBeVisible()
  expect(requests).toEqual(['start', 'defense'])
  await page.getByTestId('trial-retry-step').click()
  await expect(page.getByTestId('verdict-table')).toBeVisible()
  expect(requests).toEqual(['start', 'defense', 'defense', 'jury', 'judge'])
})

for (const scenario of ['cancellation', 'retry exhaustion']) {
  test(`Detailed keeps the first speech and offers an editable new hearing after ${scenario}`, async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({
      json: { liveEnabled: true, accessRequired: true, searchEnabled: false },
    }))
    const requests = []
    let releaseDefense
    const defenseGate = new Promise(resolve => { releaseDefense = resolve })
    await page.route('**/api/trial', async route => {
      const input = route.request().postDataJSON()
      requests.push(input.step ?? 'start')
      if (!input.step) {
        const { verdict, ...base } = cases.detailed
        return route.fulfill({ json: {
          ...base, id: input.runId, source: 'live', provider: 'gemini', model: 'gemini-3.5-flash-lite',
          status: 'partial', speeches: base.speeches.slice(0, 1), nextStep: 'defense', continuation: 'mock-defense',
        } })
      }
      if (scenario === 'cancellation') {
        await defenseGate
        return route.abort().catch(() => {})
      }
      return route.fulfill({
        status: 502, json: { error: { code: 'INVALID_PROVIDER_OUTPUT', retryable: requests.length === 2 } },
      })
    })
    try {
      await page.goto('/courtroom.html')
      await page.getByTestId('example-campus-repair').click()
      await page.locator('#trial-mode').selectOption('detailed')
      await page.locator('#trial-code').fill('x'.repeat(43))
      await page.locator('#trial-privacy').check()
      await page.getByTestId('trial-live').click()
      await expect(page.getByTestId('trial-partial')).toContainText(cases.detailed.speeches[0].summary)
      await expect.poll(() => requests).toEqual(['start', 'defense'])
      if (scenario === 'cancellation') {
        await page.getByTestId('trial-cancel').click()
        await expect(page.getByTestId('trial-status')).toContainText('скасовано')
      } else {
        await page.getByTestId('trial-retry-step').click()
        await expect.poll(() => requests).toEqual(['start', 'defense', 'defense'])
      }
      await expect(page.getByTestId('trial-retry-step')).toHaveCount(0)
      await expect(page.getByTestId('trial-partial')).toContainText(cases.detailed.speeches[0].summary)
      const setup = page.getByTestId('trial-new')
      await expect(setup).toBeVisible()
      await setup.press('Enter')
      await page.locator('#case-text').fill('Нове вигадане засідання для перевірки шляху після зупинки.')
      await expect(page.getByTestId('trial-live')).toBeEnabled()
      await expect(page.getByTestId('trial-partial')).toBeVisible()
      expect(requests).toHaveLength(scenario === 'cancellation' ? 2 : 3)
    } finally {
      releaseDefense()
    }
  })
}

test('language buttons have visible labels in their accessible names', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'UK — Українська' })).toHaveAttribute('aria-pressed', 'true')
  const english = page.getByRole('button', { name: 'EN — English' })
  await english.press('Enter')
  await expect(english).toHaveAttribute('aria-pressed', 'true')
  await expect(english).toBeFocused()
})

test('mobile navigation and Home setup transfer an unpublished case locally', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/')
  const menu = page.getByTestId('mobile-nav-toggle')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Присяжні' })).toBeVisible()
  await menu.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')

  const text = 'Вигаданий застосунок для пошуку вільних велосипедів на кампусі.'
  await page.locator('#home-case-text').fill(text)
  await page.locator('#home-trial-mode').selectOption('detailed')
  await page.locator('#home-jury-mode').selectOption('manual')
  await page.getByTestId('home-start').click()
  await expect(page.locator('#case-text')).toHaveValue(text)
  await expect(page.locator('#trial-mode')).toHaveValue('detailed')
  await expect(page.locator('#trial-auto-jury')).toBeVisible()
  expect(page.url()).not.toContain(encodeURIComponent(text))
})
