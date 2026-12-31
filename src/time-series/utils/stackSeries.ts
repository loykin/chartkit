import { signedStack } from '../../core/utils/signedStack'
import type { AlignedData, SeriesConfig } from '../types'

/** One mapping for drawing, visibility, pointer events and tooltip selection. */
export function seriesLayout(series: SeriesConfig[], barStack: boolean) {
  const indices = series.map((_, i) => i)
  const isStacked = (i: number) => barStack && series[i]?.type === 'bars'
  const bars = indices.filter(isStacked)
  // Cumulative tops draw back to front. Lines and points stay above the bars.
  const order = bars.length ? [...bars].reverse().concat(indices.filter(i => !isStacked(i))) : indices
  const chartIndices: number[] = []
  order.forEach((input, i) => { chartIndices[input] = i + 1 })

  function project(data: AlignedData, visible: readonly boolean[]) {
    if (!bars.length) return data
    const columns = data.slice(1)
    const totals = new Map<string, ReturnType<typeof signedStack>>()
    for (const index of bars) {
      const axis = series[index].yAxis ?? 'left'
      const stack = totals.get(axis) ?? signedStack(data[0].length)
      totals.set(axis, stack)
      const values = data[index + 1]
      columns[index] = Array.from({ length: data[0].length }, (_, i) => {
        const value = values?.[i]
        if (visible[index] === false || value == null || !Number.isFinite(value)) return null
        return stack(i, value) + value
      })
    }
    return [data[0], ...order.map(i => columns[i])] as AlignedData
  }

  return {
    ordered: order.map(i => series[i]),
    isStacked,
    toChartSeriesIndex: (input: number) => chartIndices[input],
    toInputSeriesIndex: (chartIndex: number) => order[chartIndex - 1],
    project,
  }
}

export type SeriesLayout = ReturnType<typeof seriesLayout>
