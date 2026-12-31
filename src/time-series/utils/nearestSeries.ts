import type uPlot from 'uplot'
import type { AlignedData } from '../types'

export interface StackSource {
  /** Original values; the chart itself holds cumulative stack tops. */
  data: AlignedData
  isStacked: (input: number) => boolean
  toInputSeriesIndex: (chartSeriesIndex: number) => number
}

/**
 * Find the visible series closest to `top` (plot CSS pixels) at `datumIndex`.
 * A stacked bar occupies the segment between its baseline and tip, so a pointer inside
 * the segment is at distance zero.
 */
export function findNearestChartSeries(
  chart: uPlot,
  datumIndex: number,
  top: number,
  stack?: StackSource,
): number | undefined {
  let nearest: number | undefined
  let nearestDistance = Number.POSITIVE_INFINITY
  let nearestHeight = 0
  for (let chartIndex = 1; chartIndex < chart.series.length; chartIndex++) {
    const { scale, show } = chart.series[chartIndex]
    const value = chart.data[chartIndex]?.[datumIndex]
    if (!scale || show === false || typeof value !== 'number' || !Number.isFinite(value)) continue

    const end = chart.valToPos(value, scale)
    let start = end
    if (stack?.isStacked(stack.toInputSeriesIndex(chartIndex))) {
      const own = stack.data[stack.toInputSeriesIndex(chartIndex) + 1]?.[datumIndex]
      if (typeof own !== 'number' || !Number.isFinite(own)) continue
      start = chart.valToPos(value - own, scale)
    }

    const height = Math.abs(end - start)
    const distance = Math.max(Math.min(start, end) - top, top - Math.max(start, end), 0)
    // On a shared edge an empty segment must not win over a drawn one.
    if (distance < nearestDistance || (distance === nearestDistance && height > nearestHeight)) {
      nearestDistance = distance
      nearestHeight = height
      nearest = chartIndex
    }
  }
  return nearest
}
