import { barLayout } from './barLayout'
import { resolveCssVar } from '../../core'
import { labelFont, labelRange, measureBarLabels, placeBarLabel } from './barLabels'
import type { BarLabelOptions } from './barLabels'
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
  values?:       BarLabelOptions,
): uPlot.Plugin {
  const isVertical = orientation === 'vertical'
  const foreground = values && resolveCssVar('--chartkit-foreground', '#0a0a0a')
  const background = values && resolveCssVar('--chartkit-background', '#fff')
  let measured: ReturnType<typeof measureBarLabels> | undefined
  let formatter: BarLabelOptions['format']
  let ratio = 0
  let span = 0
  let destroyed = false

  function prepare(chart: uPlot) {
    if (!values) return
    const nextSpan = isVertical ? chart.bbox.height : chart.bbox.width
    if (!measured || ratio !== devicePixelRatio || formatter !== values.format) {
      formatter = values.format
      ratio = devicePixelRatio
      measured = measureBarLabels(chart.ctx, series, segments, isVertical, values, ratio)
    } else if (span === nextSpan) return
    span = nextSpan
    if (stacked) return
    const axis = isVertical ? 'y' : 'x'
    const range = labelRange(values, span, measured)
    if (chart.scales[axis].min === range.min && chart.scales[axis].max === range.max) return
    // uPlot publishes the final plot box during its size commit. Apply once after that commit.
    const current = measured
    queueMicrotask(() => {
      if (!destroyed && nextSpan === span && measured === current) chart.setScale(axis, range)
    })
  }

  return {
    hooks: {
      drawClear: values ? [prepare] : [],
      destroy: values ? [() => { destroyed = true }] : [],
      draw: [(u: uPlot) => {
        const ctx = u.ctx
        const { left, top, width, height } = u.bbox
        const nS = series.length
        if (categoryCount === 0 || nS === 0) return

        const layout = barLayout(u, isVertical, stacked, categoryCount, nS, isVertical ? width : height, true)
        ctx.save()
        ctx.beginPath()
        ctx.rect(left, top, width, height)
        ctx.clip()
        ctx.globalAlpha = 0.85

        const labels: NonNullable<ReturnType<typeof placeBarLabel>>[] = []
        series.forEach((s, si) => {
          ctx.fillStyle = s.color
          segments[si].forEach((segment, ci) => {
            if (!segment) return
            const bar = layout(segment, si, ci)
            const start = bar.center - bar.size / 2
            const length = bar.to - bar.from
            if (isVertical) ctx.fillRect(start, bar.from, bar.size, length)
            else ctx.fillRect(bar.from, start, length, bar.size)
            const label = measured?.labels[si][ci]
            if (label) {
              const placed = placeBarLabel(label, bar, u.bbox, isVertical, stacked, ratio)
              if (placed) labels.push(placed)
            }
          })
        })
        if (labels.length && foreground && background) {
          ctx.globalAlpha = 1
          ctx.font = labelFont(ratio)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillStyle = foreground
          ctx.strokeStyle = background
          ctx.lineWidth = 3 * ratio
          ctx.lineJoin = 'round'
          for (const { text, x, y } of labels) {
            if (stacked) ctx.strokeText(text, x, y)
            ctx.fillText(text, x, y)
          }
        }
        ctx.restore()
      }],
    },
  }
}
