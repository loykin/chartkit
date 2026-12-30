import type { BarSeriesConfig } from '../types'

/** Value-axis start and end of one bar; null when there is nothing to draw. */
export type BarSegment = readonly [start: number, end: number] | null

/**
 * Resolve every bar as `segments[seriesIndex][categoryIndex]`.
 * Stacked positives grow up from zero and negatives grow down, so bars never overlap.
 */
export function resolveBarSegments(
  series: readonly BarSeriesConfig[],
  categoryCount: number,
  stacked: boolean,
): BarSegment[][] {
  const positive = new Array<number>(categoryCount).fill(0)
  const negative = new Array<number>(categoryCount).fill(0)

  return series.map(({ values }) => Array.from({ length: categoryCount }, (_, i): BarSegment => {
    const value = values[i]
    if (value == null || !Number.isFinite(value)) return null
    if (!stacked) return [0, value]
    const totals = value < 0 ? negative : positive
    const start = totals[i]
    totals[i] += value
    return [start, totals[i]]
  }))
}
