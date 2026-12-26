import type uPlot from 'uplot'

const DRAG_THRESHOLD = 4

/** Report plot-area clicks in plot CSS pixels, ignoring the click that ends a drag selection. */
export function clickPlugin(onClick: (chart: uPlot, left: number, top: number) => void): uPlot.Plugin {
  let start: { x: number; y: number } | null = null
  let click: ((event: MouseEvent) => void) | undefined
  const down = (event: MouseEvent) => { start = { x: event.clientX, y: event.clientY } }

  return {
    hooks: {
      init: (chart: uPlot) => {
        click = (event) => {
          const dragged = start !== null
            && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= DRAG_THRESHOLD
          start = null
          if (dragged) return
          const rect = chart.over.getBoundingClientRect()
          onClick(chart, event.clientX - rect.left, event.clientY - rect.top)
        }
        chart.over.addEventListener('mousedown', down)
        chart.over.addEventListener('click', click)
      },
      destroy: (chart: uPlot) => {
        chart.over.removeEventListener('mousedown', down)
        if (click) chart.over.removeEventListener('click', click)
      },
    },
  }
}
