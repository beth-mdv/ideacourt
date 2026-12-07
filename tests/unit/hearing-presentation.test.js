import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import cases from '../../public/demo/campus-repair-uk.json' with { type: 'json' }
import { createHearingPresentation } from '../../src/shared/hearing-presentation.js'

const { verdict: _verdict, ...detailedTranscript } = cases.detailed
const partial = count => ({ ...detailedTranscript, status: 'partial', speeches: cases.detailed.speeches.slice(0, count) })
const hearingOrder = result => [...result.speeches.map(speech => speech.roleId), 'judge']

function setup(reducedMotion) {
  const order = []
  const onText = vi.fn()
  const onChange = vi.fn(() => {
    if (controller.speaker && order.at(-1) !== controller.speaker) order.push(controller.speaker)
    if (controller.speaker === 'judge') expect([...controller.shown]).toEqual(hearingOrder(cases[mode]).slice(0, -1))
  })
  const controller = createHearingPresentation({ onChange, onText, reducedMotion })
  let mode = 'detailed'
  return { controller, order, onText, useMode(value) { mode = value } }
}

describe('courtroom presentation of validated responses', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it.each(['quick', 'detailed'])('presents %s speakers individually, with the Judge last', mode => {
    const { controller, order, onText, useMode } = setup()
    useMode(mode)
    const result = cases[mode]
    controller.receive(result)
    expect(controller.speaker).toBe('prosecutor')
    expect(controller.shown.size).toBe(0)
    vi.advanceTimersByTime(48)
    const [role, firstChunk] = onText.mock.calls[0]
    expect(role).toBe('prosecutor')
    expect(firstChunk.split(/\s+/).filter(Boolean).length).toBeGreaterThan(1)
    expect(firstChunk.length).toBeLessThan(result.speeches[0].summary.length)
    vi.runAllTimers()
    expect(order).toEqual(hearingOrder(result))
    expect([...controller.shown]).toEqual(order)
    expect(onText.mock.calls.at(-1)).toEqual(['judge', result.verdict.summary])
    expect(controller.speaker).toBeUndefined()
  })

  it('reveals received Detailed work while later responses are pending and queues a batched jury once', () => {
    const { controller, order } = setup()
    controller.receive(partial(1))
    vi.runAllTimers()
    expect([...controller.shown]).toEqual(['prosecutor'])
    controller.receive(partial(2))
    controller.receive(partial(6))
    controller.receive(cases.detailed)
    expect(controller.speaker).toBe('defense')
    expect(controller.shown.has('judge')).toBe(false)
    vi.runAllTimers()
    expect(order).toEqual(hearingOrder(cases.detailed))
  })

  it('keeps validated partial work after interruption and resumes animation for new work on retry', () => {
    const { controller, order, onText } = setup()
    controller.receive(partial(2))
    controller.flush()
    vi.runAllTimers()
    expect([...controller.shown]).toEqual(['prosecutor', 'defense'])
    expect(onText).not.toHaveBeenCalled()
    expect(controller.speaker).toBeUndefined()
    controller.receive(partial(6))
    vi.runAllTimers()
    expect(order).toEqual(['prosecutor', ...cases.detailed.juryIds])
    expect(controller.shown.has('judge')).toBe(false)
  })

  it('skips only the animation and reveals future validated work without a timer', () => {
    const { controller, onText } = setup()
    controller.receive(partial(1))
    controller.skip()
    expect([...controller.shown]).toEqual(['prosecutor'])
    expect(controller.shown.has('judge')).toBe(false)
    controller.receive(cases.detailed)
    expect([...controller.shown]).toEqual(hearingOrder(cases.detailed))
    expect(vi.getTimerCount()).toBe(0)
    expect(onText).not.toHaveBeenCalled()
  })

  it('honors reduced motion initially and when the preference changes during the hearing', () => {
    let reduce = true
    const { controller, onText } = setup(() => reduce)
    controller.receive(partial(1))
    expect([...controller.shown]).toEqual(['prosecutor'])
    expect(vi.getTimerCount()).toBe(0)
    reduce = false
    controller.receive(cases.detailed)
    expect(controller.speaker).toBe('defense')
    reduce = true
    vi.runAllTimers()
    expect([...controller.shown]).toEqual(hearingOrder(cases.detailed))
    expect(onText).not.toHaveBeenCalled()
  })

  it('does not render stale text after the hearing is replaced', () => {
    const { controller, onText } = setup()
    controller.receive(partial(1))
    controller.dispose()
    vi.runAllTimers()
    expect(onText).not.toHaveBeenCalled()
  })
})
