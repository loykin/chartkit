import type uPlot from 'uplot'

const MAX_WIDTH_RATIO = 0.5
// uPlot draws axis text at 12px with a 1.5 line gap.
const FONT_SIZE = 12
const LINE_HEIGHT = 18
const DESCENDER = 2

export const COMPACT_TICK_SIZE = 6
export const COMPACT_TICK_GAP = 4

/** Fit a horizontal axis to the number of label lines instead of reserving a fixed height. */
export function makeLineAxisSize(): uPlot.Axis.Size {
  return (_chart, values) => {
    const lines = (values ?? []).reduce(
      (most, value) => Math.max(most, String(value ?? '').split('\n').length), 1,
    )
    return COMPACT_TICK_SIZE + COMPACT_TICK_GAP + (lines - 1) * LINE_HEIGHT + FONT_SIZE + DESCENDER
  }
}

/** Widen a vertical axis beyond `minSize` when its tick labels need more room. */
export function makeAxisSize(minSize: number): uPlot.Axis.Size {
  return (chart, values, axisIndex, cycle) => {
    const axis = chart.axes[axisIndex] as uPlot.Axis & { _size?: number }
    // Resizing can change the ticks, so stop after one correction to avoid oscillating.
    if (cycle > 1 && axis._size !== undefined) return axis._size
    if (!values?.length) return minSize

    const { ctx } = chart
    ctx.save()
    // uPlot replaces `font` with [device-pixel font, ...] once the chart exists.
    ctx.font = Array.isArray(axis.font) ? axis.font[0] : axis.font ?? ctx.font
    let textWidth = 0
    for (const value of values) {
      for (const line of String(value ?? '').split('\n')) {
        textWidth = Math.max(textWidth, ctx.measureText(line).width)
      }
    }
    ctx.restore()

    const tickSize = axis.ticks?.show === false ? 0 : axis.ticks?.size ?? 0
    const needed = Math.ceil(textWidth / devicePixelRatio + tickSize + (axis.gap ?? 0))
    return Math.max(minSize, Math.min(needed, Math.floor(chart.width * MAX_WIDTH_RATIO)))
  }
}
