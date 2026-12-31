import type uPlot from 'uplot'
import type { BinResult } from '../types'

export function binRange({ edges, binWidth }: BinResult): [number, number] {
  return [edges[0], edges[0] + edges.length * binWidth]
}

/** Left-inclusive bins, with the maximum included in the final bin. */
export function binIndex(bins: BinResult, value: number) {
  const [min, max] = binRange(bins)
  if (value < min || value > max) return -1
  const index = Math.min(Math.floor((value - min) / bins.binWidth), bins.edges.length - 1)
  return value < bins.edges[index] ? index - 1 : value >= bins.edges[index + 1] ? index + 1 : index
}

/** Quantize vertical edges once in CSS pixels before projecting them onto the canvas. */
export function binRect(chart: uPlot, bins: BinResult, index: number) {
  const { edges, counts, binWidth } = bins
  const left = chart.valToPos(edges[index], 'x')
  const right = chart.valToPos(edges[index + 1] ?? edges[index] + binWidth, 'x')
  const baseline = Math.round(chart.valToPos(0, 'y'))
  const value = Math.round(chart.valToPos(counts[index], 'y'))
  return { left, right, top: Math.min(baseline, value), bottom: Math.max(baseline, value) }
}
