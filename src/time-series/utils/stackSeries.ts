import type { AlignedData } from '../types'

/**
 * Convert series to cumulative tops in reverse draw order (background first).
 * Hidden series contribute nothing, so the remaining stack closes the gap.
 */
export function stackSeries(data: AlignedData, visible: readonly boolean[] = []): AlignedData {
  const totals = new Array<number>(data[0].length).fill(0)
  const stacked = data.slice(1).map((values, seriesIndex) => {
    if (visible[seriesIndex] !== false) {
      for (let i = 0; i < totals.length; i++) totals[i] += values[i] ?? 0
    }
    return [...totals]
  })
  return [data[0], ...stacked.reverse()] as AlignedData
}
