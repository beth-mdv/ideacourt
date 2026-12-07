import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import cases from '../../public/demo/campus-repair-uk.json' with { type: 'json' }

async function observeSpeakers(page) {
  await page.evaluate(() => {
    window.presentedRoles = []
    const observe = () => {
      const speaker = document.querySelector('.hearing-role[data-active]')?.dataset.role
      if (speaker && window.presentedRoles.at(-1) !== speaker) window.presentedRoles.push(speaker)
    }
    new MutationObserver(observe).observe(document.querySelector('main'), {
      subtree: true, childList: true, attributes: true, attributeFilter: ['data-active'],
    })
  })
}

test('courtroom presentation keeps Quick Live to one request and reveals the Judge after the desktop debate', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 })
  await page.route('**/chart.umd.min.js', route => route.abort())
  await page.route('**/api/config', route => route.fulfill({ json: { liveEnabled: true, accessRequired: true, searchEnabled: false } }))
  const requests = []
  let finishGeneration
  const generation = new Promise(resolve => { finishGeneration = resolve })
  await page.route('**/api/trial', async route => {
    const request = route.request().postDataJSON()
    requests.push(request)
    await generation
    await route.fulfill({ json: { ...cases.quick, source: 'live', id: request.runId, provider: 'gemini', model: 'mock-model' } })
  })

  try {
    await page.goto('/courtroom.html')
    await observeSpeakers(page)
    await page.getByTestId('example-campus-repair').click()
    await page.locator('#trial-code').fill('x'.repeat(43))
    await page.locator('#trial-privacy').check()
    await page.getByTestId('trial-live').click()
    await expect(page.getByTestId('trial-current-stage')).toContainText('Gemini генерує')
    await expect(page.getByTestId('verdict')).toHaveCount(0)
    const sides = await page.locator('.hearing-opponents article').evaluateAll(cards => cards.map(card => {
      const { x, y, width } = card.getBoundingClientRect()
      return { x, y, width }
    }))
    expect(sides[0].y).toBe(sides[1].y)
    expect(sides[0].width).toBe(sides[1].width)
    expect(sides[0].x).toBeLessThan(sides[1].x)
    await expect(page.getByTestId('trial-jury-panel').locator('article')).toHaveCount(3)
    await expect(page.getByTestId('trial-progress').locator('ol li')).toHaveCount(4)

    finishGeneration()
    await expect(page.getByTestId('verdict-table')).toBeVisible()
    expect(await page.evaluate(() => window.presentedRoles)).toEqual(['prosecutor', 'defense', ...cases.quick.juryIds, 'judge'])
    expect(requests).toHaveLength(1)
    expect(requests[0].input.locale).toBe('uk')
    await expect(page.locator('#verdict .verdict-summary p[lang="uk"]')).toContainText(cases.quick.verdict.summary)
    await expect(page.getByTestId('trial-current-stage')).not.toContainText('Gemini генерує')

    for (const [control, extension] of [['verdict-txt', 'txt'], ['verdict-md', 'md']]) {
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId(control).click()])
      expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`))
      const content = await readFile(await download.path(), 'utf8')
      expect(content).toContain('Вердикт IdeaCourt')
      expect(content).toContain(`${cases.quick.verdict.score}/100`)
    }
    await page.goto('/history.html')
    await expect(page.getByTestId('history-item')).toHaveCount(1)
    await page.getByTestId('history-appeal').click()
    await expect(page.locator('#case-text')).toHaveValue(/майстерню/i)
  } finally {
    finishGeneration()
  }
})

test('courtroom presentation keeps Detailed Demo vertical on mobile and respects skip and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('**/chart.umd.min.js', route => route.abort())
  let liveRequests = 0
  await page.route('**/api/trial', route => { liveRequests += 1; return route.abort() })
  await page.goto('/courtroom.html?example=campus-repair')
  await page.locator('#trial-mode').selectOption('detailed')
  await page.getByTestId('trial-demo').click()
  await expect(page.getByText('ДЕМО-РЕЖИМ', { exact: true })).toBeVisible()
  await page.getByTestId('trial-skip-animation').press('Enter')
  await expect(page.getByTestId('verdict')).toBeVisible()
  const cards = await page.locator('.hearing-statements article, #verdict').evaluateAll(nodes => nodes.map(node => ({
    role: node.dataset.role, top: node.getBoundingClientRect().top,
  })))
  expect(cards.map(({ role }) => role)).toEqual(['prosecutor', 'defense', ...cases.detailed.juryIds, 'judge'])
  expect(cards.map(({ top }) => top)).toEqual([...new Set(cards.map(({ top }) => top))].sort((left, right) => left - right))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/courtroom.html?example=campus-repair')
  await observeSpeakers(page)
  await page.getByTestId('trial-demo').click()
  await expect(page.getByTestId('verdict')).toBeVisible()
  await expect(page.getByTestId('trial-skip-animation')).toBeHidden()
  expect(await page.evaluate(() => window.presentedRoles)).toEqual([])
  expect(liveRequests).toBe(0)
})
