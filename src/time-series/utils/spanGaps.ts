import type uPlot from 'uplot'

type PixelRange = [from: number, to: number]

/** Pixel ranges to leave unconnected: neighbouring observations more than `maxSeconds` apart. */
export function findDisconnectedRanges(
  times: ArrayLike<number>,
  values: ArrayLike<number | null | undefined>,
  first: number,
  last: number,
  maxSeconds: number,
  toPixel: (time: number) => number,
): PixelRange[] {
  // Compare whole milliseconds so float error cannot move a point across the limit.
  const limit = Math.round(maxSeconds * 1000)
  const ranges: PixelRange[] = []
  let previous: number | undefined
  for (let i = first; i <= last; i++) {
    if (values[i] == null) continue
    const time = times[i]
    if (previous !== undefined && Math.round(time * 1000) - Math.round(previous * 1000) > limit) {
      ranges.push([toPixel(previous), toPixel(time)])
    }
    previous = time
  }
  return ranges
}

export function resolveSpanGaps(
  spanGaps: boolean | number | undefined,
): Pick<uPlot.Series, 'spanGaps' | 'gaps'> {
  if (typeof spanGaps !== 'number') return { spanGaps: spanGaps ?? false }
  return {
    spanGaps: false,
    gaps: (chart, seriesIndex, first, last) => findDisconnectedRanges(
      chart.data[0],
      chart.data[seriesIndex],
      first,
      last,
      spanGaps,
      time => chart.valToPos(time, 'x', true),
    ),
  }
}
