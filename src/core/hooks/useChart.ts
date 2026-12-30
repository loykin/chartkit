import { useEffect, useRef } from 'react'
import uPlot from 'uplot'
import { useThemeVersion } from './useThemeVersion'

interface UseChartOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  getOptions:   () => uPlot.Options
  data:         uPlot.AlignedData
  fillParent?:  boolean
  /** Keep the current x range when data changes without a chart re-create */
  preserveXRange?: boolean
  /** Called once after the chart is created */
  onReady?:     (chart: uPlot) => void
}

/**
 * Manages the uPlot instance lifecycle.
 *
 * - Creates the chart after mount (ResizeObserver determines the first width).
 * - Calls `uplot.setData()` when data changes (avoids full re-create).
 * - Re-creates the chart when options change (size, series config, plugins)
 *   or when a theme token changes.
 * - Destroys the chart on unmount.
 */
export function useChart({ containerRef, getOptions, data, fillParent, preserveXRange = false, onReady }: UseChartOptions) {
  const uRef        = useRef<uPlot | null>(null)
  const dataRef     = useRef(data)
  const onReadyRef  = useRef(onReady)
  const sizeRef     = useRef<{ width: number; height?: number } | null>(null)
  const themeVersion = useThemeVersion()
  onReadyRef.current = onReady

  // Keep latest data ref without triggering re-create
  dataRef.current = data

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let ro:    ResizeObserver | null = null
    let chart: uPlot | null = null
    let resizeFrame: number | null = null

    function create(width: number, height?: number) {
      if (chart) {
        chart.destroy()
        chart = null
      }
      const opts = getOptions()
      opts.width  = width
      if (fillParent && height !== undefined) opts.height = height
      chart       = new uPlot(opts, dataRef.current, container as HTMLElement)
      uRef.current = chart
      onReadyRef.current?.(chart)
    }

    ro = new ResizeObserver((entries) => {
      const rect   = entries[0]?.contentRect
      const width  = rect?.width  ?? container.clientWidth
      const height = fillParent ? (rect?.height ?? container.clientHeight) : undefined
      if (!width) return
      sizeRef.current = { width, height }

      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = null
        if (!chart) {
          create(width, height)
          return
        }

        const nextHeight = height ?? chart.height
        if (chart.width !== width || chart.height !== nextHeight) {
          chart.setSize({ width, height: nextHeight })
        }
      })
    })

    // Re-create at the known size right away; waiting for the observer would paint
    // an empty container. The observer still corrects the size if it changed too.
    if (sizeRef.current) create(sizeRef.current.width, sizeRef.current.height)
    ro.observe(container)

    return () => {
      ro?.disconnect()
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
      chart?.destroy()
      uRef.current = null
    }
    // getOptions identity changes when series/mode/height change → full re-create
  }, [containerRef, getOptions, fillParent, themeVersion])

  // Update data without re-creating the chart
  useEffect(() => {
    const chart = uRef.current
    if (!chart || chart.data === data) return
    const { min, max } = chart.scales.x
    if (!preserveXRange || min == null || max == null) {
      chart.setData(data)
      return
    }
    chart.batch(() => {
      chart.setData(data, false)
      chart.setScale('x', { min, max })
    })
  }, [data, preserveXRange])

  return uRef
}
