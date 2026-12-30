import type uPlot from 'uplot'
import type { BarSegment } from './barSegments'

export interface BarGeometry {
  center: number
  size: number
  from: number
  to: number
}

/** Drawing uses canvas pixels, pointer events use plot-relative CSS pixels. */
export function barLayout(
  chart: uPlot, vertical: boolean, stacked: boolean, categoryCount: number,
  seriesCount: number, categorySpan: number, canvas: boolean,
) {
  const size = categorySpan * 0.8 / categoryCount / (stacked ? 1 : seriesCount)
  const categoryAxis = vertical ? 'x' : 'y'
  const valueAxis = vertical ? 'y' : 'x'
  return (segment: NonNullable<BarSegment>, si: number, ci: number): BarGeometry => {
    const offset = stacked ? 0 : (si - (seriesCount - 1) / 2) * size
    return {
      center: chart.valToPos(ci, categoryAxis, canvas) + offset,
      size,
      from: chart.valToPos(segment[0], valueAxis, canvas),
      to: chart.valToPos(segment[1], valueAxis, canvas),
    }
  }
}
