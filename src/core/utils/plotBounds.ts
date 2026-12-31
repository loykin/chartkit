import type uPlot from 'uplot'

/** Points have zero extent. A cell remains visible until its last edge leaves the plot. */
export function intersectsScale(scale: uPlot.Scale, center: number, size = 0) {
  return Number.isFinite(center) && center + size / 2 >= (scale.min ?? -Infinity)
    && center - size / 2 <= (scale.max ?? Infinity)
}
