import { signedStack } from '../../core/utils/signedStack'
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
  const stack = stacked ? signedStack(categoryCount) : null

  return series.map(({ values }) => Array.from({ length: categoryCount }, (_, i): BarSegment => {
    const value = values[i]
    if (value == null || !Number.isFinite(value)) return null
    const start = stack?.(i, value) ?? 0
    return [start, start + value]
  }))
}
