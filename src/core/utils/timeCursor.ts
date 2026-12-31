import type uPlot from 'uplot'

/** uPlot time data is sorted. A sliding window can move the sample to a new index. */
export function timestampIndex(times: ArrayLike<number>, timestamp: number, previousIndex: number) {
  if (times[previousIndex] === timestamp) return previousIndex
  let lo = 0, hi = times.length - 1
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (times[mid] === timestamp) return mid
    if (times[mid] < timestamp) lo = mid + 1
    else hi = mid - 1
  }
  return -1
}

export function clearTimeCursor(chart: uPlot) {
  chart.setCursor({ left: -10, top: -10 })
}
