import { barLayout } from './barLayout'
import type uPlot from 'uplot'
import type { ChartDatumEvent } from '../../core'
import type { BarSeriesConfig } from '../types'
import type { BarSegment } from './barSegments'

const contains = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b)

export function resolveBarDatumEvent(
  chart: uPlot,
  event: MouseEvent,
  categories: readonly string[],
  series: readonly BarSeriesConfig[],
  segments: readonly BarSegment[][],
  orientation: 'vertical' | 'horizontal',
  stacked: boolean,
): ChartDatumEvent<string> | null {
  if (!categories.length || !series.length) return null
  const rect = chart.over.getBoundingClientRect()
  const pointerX = event.clientX - rect.left
  const pointerY = event.clientY - rect.top
  const nSeries = series.length
  const vertical = orientation === 'vertical'
  const layout = barLayout(chart, vertical, stacked, categories.length, nSeries, vertical ? rect.width : rect.height, false)

  for (let categoryIndex = 0; categoryIndex < categories.length; categoryIndex++) {
    for (let seriesIndex = 0; seriesIndex < nSeries; seriesIndex++) {
      const item = series[seriesIndex]
      const segment = segments[seriesIndex][categoryIndex]
      if (!segment) continue
      const { center, size, from, to } = layout(segment, seriesIndex, categoryIndex)
      const hit = contains(vertical ? pointerX : pointerY, center - size / 2, center + size / 2)
        && contains(vertical ? pointerY : pointerX, from, to)
      if (hit) {
        return {
          seriesId: item.id ?? String(seriesIndex), datumIndex: categoryIndex,
          x: categories[categoryIndex], y: item.values[categoryIndex] as number,
          clientX: event.clientX, clientY: event.clientY,
        }
      }
    }
  }

  return null
}
