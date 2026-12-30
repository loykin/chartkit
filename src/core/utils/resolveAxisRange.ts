import uPlot from 'uplot'

interface AxisRangeOptions {
  min?: number
  max?: number
  /** Bars encode value as length, so their automatic range must reach zero. */
  includeZero?: boolean
}

/** Apply explicit bounds to an automatic range without ever inverting the scale. */
export function resolveAxisBounds(
  autoMin: number,
  autoMax: number,
  min?: number,
  max?: number,
): [number, number] {
  const lower = min ?? autoMin
  const upper = max ?? autoMax
  if (lower < upper) return [lower, upper]
  if (min != null && max != null) return [autoMin, autoMax]

  // A single bound beyond the data keeps its value and opens the other side.
  const span = autoMax - autoMin || 1
  return min != null ? [min, min + span] : [upper - span, upper]
}

/** Resolve a value-scale range from the data extent, letting explicit bounds win. */
export function resolveAxisRange(
  dataMin: number | null,
  dataMax: number | null,
  { min, max, includeZero = false }: AxisRangeOptions = {},
): uPlot.Range.MinMax {
  if (min != null && max != null && min < max) return [min, max]
  if (dataMin == null || dataMax == null) return [null, null]

  const [autoMin, autoMax] = uPlot.rangeNum(
    includeZero ? Math.min(dataMin, 0) : dataMin,
    includeZero ? Math.max(dataMax, 0) : dataMax,
    0.1,
    true,
  ) as [number, number]
  return resolveAxisBounds(autoMin, autoMax, min, max)
}

/**
 * uPlot treats `scale.min` / `scale.max` as initial values that auto-ranging
 * overwrites, so persistent bounds have to go through `scale.range`.
 */
export function makeAxisRange(options: AxisRangeOptions): uPlot.Range.Function {
  return (_chart, dataMin, dataMax) => resolveAxisRange(dataMin, dataMax, options)
}
