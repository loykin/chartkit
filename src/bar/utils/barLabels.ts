import type uPlot from 'uplot'
import { formatNum } from '../../core'
import type { ChartFormatters } from '../../core'
import type { BarSeriesConfig } from '../types'
import type { BarSegment } from './barSegments'
import type { BarGeometry } from './barLayout'

export interface BarLabelOptions {
  format?: ChartFormatters['value']
  unit?: string
  min: number
  max: number
  fixedMin: boolean
  fixedMax: boolean
}

interface BarLabel {
  text: string
  width: number
  height: number
  negative: boolean
}

export const labelFont = (ratio: number) => `500 ${12 * ratio}px system-ui, sans-serif`

export function measureBarLabels(
  ctx: CanvasRenderingContext2D, series: readonly BarSeriesConfig[], segments: readonly BarSegment[][],
  vertical: boolean, options: BarLabelOptions, ratio: number,
) {
  ctx.save()
  ctx.font = labelFont(ratio)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let before = 0, after = 0, lowest = Infinity, highest = -Infinity
  const labels = segments.map((row, si) => row.map((segment, ci): BarLabel | null => {
    if (!segment) return null
    const item = series[si]
    const value = item.values[ci]!
    const text = options.format?.(value, {
      chartType: 'bar', purpose: 'label', seriesId: item.id, seriesLabel: item.label,
      axis: vertical ? 'y' : 'x', unit: options.unit,
    }) ?? formatNum(value, options.unit)
    if (!text) return null
    const metrics = ctx.measureText(text)
    const width = Math.max(metrics.width, 2 * Math.max(metrics.actualBoundingBoxLeft ?? 0, metrics.actualBoundingBoxRight ?? 0))
    const height = 2 * Math.max(metrics.actualBoundingBoxAscent ?? 6 * ratio, metrics.actualBoundingBoxDescent ?? 6 * ratio)
    const needed = (vertical ? height : width) + 6 * ratio
    if (value >= options.min && value <= options.max) {
      if (value < 0) {
        before = Math.max(before, needed)
        lowest = Math.min(lowest, value)
      } else {
        after = Math.max(after, needed)
        highest = Math.max(highest, value)
      }
    }
    return { text, width, height, negative: value < 0 }
  }))
  ctx.restore()
  return { labels, before, after, lowest, highest }
}

/** Reserve pixels on automatic sides only. Keep at least half the plot for data. */
export function labelRange(
  options: BarLabelOptions, span: number,
  { before, after, lowest, highest }: Omit<ReturnType<typeof measureBarLabels>, 'labels'>,
) {
  const { min, max, fixedMin, fixedMax } = options
  const low = fixedMin ? 0 : Math.min(before, span / 4)
  const high = fixedMax ? 0 : Math.min(after, span / 4)
  if (span <= 0 || (!low && !high)) return { min, max }
  const units = (max - min) / (span - low - high)
  return {
    min: low ? Math.min(min, lowest - low * units) : min,
    max: high ? Math.max(max, highest + high * units) : max,
  }
}

/** Disjoint category lanes and stack segments prevent collisions without pairwise comparisons. */
export function placeBarLabel(
  label: BarLabel, bar: BarGeometry, bbox: uPlot.BBox, vertical: boolean, stacked: boolean, ratio: number,
) {
  const { size, center, from, to } = bar
  const { width, height, negative } = label
  const along = vertical ? height : width
  const across = vertical ? width : height
  const gap = 3 * ratio
  if (across + (stacked ? 2 * gap : ratio) > size) return null
  if (stacked && along + 2 * gap > Math.abs(to - from)) return null
  const edge = vertical ? bbox.top : bbox.left
  if (!stacked && (to < edge || to > edge + (vertical ? bbox.height : bbox.width))) return null
  const direction = (vertical ? -1 : 1) * (negative ? -1 : 1)
  const position = stacked ? (from + to) / 2 : to + direction * (along / 2 + gap)
  const x = vertical ? center : position
  const y = vertical ? position : center
  const inset = stacked ? gap : ratio
  if (x - width / 2 < bbox.left + inset || x + width / 2 > bbox.left + bbox.width - inset ||
      y - height / 2 < bbox.top + inset || y + height / 2 > bbox.top + bbox.height - inset) return null
  return { text: label.text, x, y }
}
