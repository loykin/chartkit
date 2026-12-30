import type uPlot from 'uplot'
import type { BarSeriesConfig } from '../types'
import type { BarSegment } from './barSegments'

/**
 * uPlot draw-hook plugin that renders grouped or stacked bar charts.
 *
 * Vertical: categories on the x scale, values on the y scale.
 * Horizontal: categories on the y scale, values on the x scale.
 * BarCanvas sets up the scales and axes to match.
 */
export function barPlugin(
  series:        readonly BarSeriesConfig[],
  segments:      readonly BarSegment[][],
  categoryCount: number,
  orientation:   'vertical' | 'horizontal',
  stacked:       boolean,
): uPlot.Plugin {
  return {
    hooks: {
      draw: [(u: uPlot) => {
        const ctx = u.ctx
        const { left, top, width, height } = u.bbox
        const nS = series.length
        if (categoryCount === 0 || nS === 0) return

        const isVertical = orientation === 'vertical'
        const catScale   = isVertical ? 'x' : 'y'
        const valScale   = isVertical ? 'y' : 'x'
        const totalSize  = (isVertical ? width : height) / categoryCount * 0.8
        const barSize    = stacked ? totalSize : totalSize / nS

        ctx.save()
        ctx.beginPath()
        ctx.rect(left, top, width, height)
        ctx.clip()
        ctx.globalAlpha = 0.85

        series.forEach((s, si) => {
          const offset = stacked ? 0 : (si - (nS - 1) / 2) * barSize
          ctx.fillStyle = s.color
          segments[si].forEach((segment, ci) => {
            if (!segment) return
            const catStart = u.valToPos(ci, catScale, true) + offset - barSize / 2
            const from     = u.valToPos(segment[0], valScale, true)
            const to       = u.valToPos(segment[1], valScale, true)
            const valStart = Math.min(from, to)
            const length   = Math.abs(to - from)
            if (isVertical) ctx.fillRect(catStart, valStart, barSize, length)
            else ctx.fillRect(valStart, catStart, length, barSize)
          })
        })

        ctx.restore()
      }],
    },
  }
}
