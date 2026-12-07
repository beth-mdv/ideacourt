// The queue only receives validated responses. It neither starts nor waits on requests.
export function createHearingPresentation({ onChange, onText, reducedMotion = () => false }) {
  const pending = []
  const shown = new Set()
  let received = 0
  let current = null
  let text = ''
  let timer
  let instant = false

  function flush() {
    clearTimeout(timer)
    if (current) shown.add(current.roleId)
    for (const entry of pending.splice(0)) shown.add(entry.roleId)
    current = null
    text = ''
    onChange()
  }

  function next() {
    if (instant || reducedMotion()) {
      flush()
      return
    }
    current = pending.shift() ?? null
    text = ''
    onChange()
    if (!current) return

    const { roleId, summary } = current
    const words = summary.match(/\s+|\S+\s*/gu) ?? []
    const chunkSize = Math.max(2, Math.ceil(words.length / 10))
    let offset = 0
    function reveal() {
      if (reducedMotion()) {
        flush()
        return
      }
      text += words.slice(offset, offset + chunkSize).join('')
      offset += chunkSize
      onText(roleId, text)
      if (offset < words.length) timer = setTimeout(reveal, 48)
      else {
        shown.add(roleId)
        next()
      }
    }
    timer = setTimeout(reveal, 48)
  }

  return {
    receive(result) {
      pending.push(...result.speeches.slice(received))
      received = result.speeches.length
      if (result.verdict) pending.push({ roleId: 'judge', summary: result.verdict.summary })
      if (current) onChange()
      else next()
    },
    flush,
    skip() {
      instant = true
      flush()
    },
    dispose() { clearTimeout(timer) },
    shown,
    get speaker() { return current?.roleId },
    get text() { return text },
    get instant() { return instant || reducedMotion() },
  }
}
