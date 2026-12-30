import { useCallback, useEffect, useMemo, useRef } from 'react'
import uPlot from 'uplot'
import { useChart, resolveAxisBounds, resolveAxisStyles, makeAxisBorderPlugin, makeAxisSize, CHART_DEFAULT_LINE_WIDTH, formatNum } from '../../core'
import type { AxisConfig, ChartFormatters, LineStyle } from '../../core'
import { heatmapPaths } from '../utils/heatmapPaths'
import { GRAD_METAL } from '../utils/palette'
import type { HeatmapBinnedData } from '../utils/binData'

interface HeatmapCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  binned:       HeatmapBinnedData
  xBinSize:     number
  yBinSize:     number
  height:       number | 'fill'
  xTime?:       boolean
  locale?:      string
  yUnit?:       string
  yMin?:        number
  yMax?:        number
  palette?:     string[]
  gridStyle?:   LineStyle | false
  axisStyle?:   AxisConfig | false
  formatters:   ChartFormatters
}

export function HeatmapCanvas({
  containerRef,
  binned,
  xBinSize,
  yBinSize,
  height,
  xTime = true,
  locale,
  yUnit,
  yMin,
  yMax,
  palette = GRAD_METAL,
  gridStyle,
  axisStyle,
  formatters,
}: HeatmapCanvasProps) {
  const formattersRef = useRef(formatters)
  formattersRef.current = formatters
  const getOptions = useCallback((): uPlot.Options => {
    const { mutedFgColor, axisColor, resolvedGrid, resolvedTicks, axisLineStyle } =
      resolveAxisStyles(gridStyle, axisStyle)

    // Scale to cell edges even when a dimension has just one bin.
    const cellRange = (size: number, lower?: number, upper?: number): uPlot.Range.Function =>
      (_chart, min, max) => min == null || max == null
        ? [null, null]
        : resolveAxisBounds(min - size / 2, max + size / 2, lower, upper)

    const yAxisValues: uPlot.Axis['values'] = (_u, values) => values.map(value => value == null ? '' : (
      formattersRef.current.value?.(value, {
        chartType: 'heatmap', purpose: 'axis', axis: 'y', unit: yUnit,
      }) ?? formatNum(value, yUnit)
    ))

    return {
      width:  300,
      height: height === 'fill' ? 300 : height,
      mode:   2 as uPlot.Mode,
      legend: { show: false },
      cursor: { drag: { x: true, y: true }, points: { show: false } },
      scales: {
        x: { time: xTime, range: cellRange(xBinSize) },
        y: { auto: true, range: cellRange(yBinSize, yMin, yMax) },
      },
      axes: [
        {
          space:  xTime ? 80 : 60,
          size:   40,
          stroke: mutedFgColor,
          ticks:  resolvedTicks,
          grid:   resolvedGrid,
          ...(xTime
            ? {
                values: (_u: uPlot, splits: number[]) =>
                  splits.map(s =>
                    s == null ? '' : formattersRef.current.time?.(s, {
                      chartType: 'heatmap', purpose: 'axis', axis: 'x', locale,
                    }) ?? new Date(s * 1000).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
                  ),
              }
            : {
                values: (_u: uPlot, splits: number[]) => splits.map(value => value == null ? '' : (
                  formattersRef.current.value?.(value, {
                    chartType: 'heatmap', purpose: 'axis', axis: 'x',
                  }) ?? formatNum(value)
                )),
              }),
        },
        {
          size:   makeAxisSize(54),
          stroke: mutedFgColor,
          values: yAxisValues,
          ticks:  resolvedTicks,
          grid:   resolvedGrid,
        },
      ],
      series: [
        {},
        {
          paths:  heatmapPaths(palette, xBinSize, yBinSize),
          points: { show: false },
          facets: [
            { scale: 'x', auto: true, sorted: 1 },
            { scale: 'y', auto: true },
          ],
        },
      ],
      plugins: [
        makeAxisBorderPlugin(axisLineStyle, axisColor, CHART_DEFAULT_LINE_WIDTH),
      ],
    }
  }, [height, xBinSize, yBinSize, xTime, locale, yUnit, yMin, yMax, palette, gridStyle, axisStyle])

  // mode: 2 data layout: [null, [xs, ys, counts]]
  const data = useMemo(
    () => [null, [binned.xs, binned.ys, binned.counts]] as unknown as uPlot.AlignedData,
    [binned],
  )

  const chartRef = useChart({ containerRef, getOptions, data, fillParent: height === 'fill' })
  useEffect(() => { chartRef.current?.redraw(true, true) }, [chartRef, formatters])

  return null
}
