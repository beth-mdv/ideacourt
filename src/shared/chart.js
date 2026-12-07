const CDN = 'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js'
const INTEGRITY = 'sha384-jb8JQMbMoBUzgWatfe6COACi2ljcDdZQ2OxczGA3bGNeWe+6DChMTBJemed7ZnvJ'
let library
let drawn

function loadChart() {
  if (globalThis.Chart) return Promise.resolve(globalThis.Chart)
  library ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = CDN
    script.integrity = INTEGRITY
    script.crossOrigin = 'anonymous'
    script.onload = () => globalThis.Chart ? resolve(globalThis.Chart) : reject(new Error('Chart.js'))
    script.onerror = () => reject(new Error('Chart.js'))
    document.head.append(script)
  })
  return library
}

function chartColors() {
  const style = getComputedStyle(document.documentElement)
  return ['--solid-accent', '--muted', '--line'].map(name => style.getPropertyValue(name).trim())
}

export async function drawChart(container, canvas, labels, scores) {
  drawn?.destroy()
  drawn = null
  try {
    const Chart = await loadChart()
    if (!container.isConnected) return
    const [accent, muted, line] = chartColors()
    container.hidden = false
    drawn = new Chart(canvas, {
      type: 'bar',
      data: { labels, datasets: [{ data: scores, backgroundColor: accent, borderRadius: 5, maxBarThickness: 26 }] },
      options: {
        indexAxis: 'y',
        maintainAspectRatio: false,
        responsive: true,
        animation: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { min: 0, max: 100, ticks: { color: muted }, grid: { color: line } },
          y: { ticks: { color: muted, callback(value) {
            const label = this.getLabelForValue(value)
            return label.length <= 15 ? label : `${label.slice(0, 14)}…`
          } }, grid: { display: false } },
        },
      },
    })
  } catch {
    container.hidden = true
  }
}

document.addEventListener('ideacourt:theme', () => {
  if (!drawn?.canvas?.isConnected) return
  const [accent, muted, line] = chartColors()
  drawn.data.datasets[0].backgroundColor = accent
  drawn.options.scales.x.ticks.color = muted
  drawn.options.scales.x.grid.color = line
  drawn.options.scales.y.ticks.color = muted
  drawn.update('none')
})
