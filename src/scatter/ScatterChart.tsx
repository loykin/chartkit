import { useRef } from 'react'
import { ChartEmpty, ChartError, ChartLoader, SeriesPlot, useChartFormatters } from '../core'
import { ScatterCanvas } from './components/ScatterCanvas'
import type { ScatterChartProps } from './types'

export function ScatterChart({
  series,
  legendPosition = 'none',
  height     = 300,
  xUnit,
  yUnit,
  yMin,
  yMax,
  gridStyle,
  axisStyle,
  formatters: formatterOverrides,
  isLoading,
  error,
  renderEmpty,
  renderLoading,
  renderError,
  onDatumClick,
  onDatumHover,
}: ScatterChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const formatters = useChartFormatters(formatterOverrides)

  if (error) return <ChartError message={error.message} height={height === 'fill' ? undefined : height}>{renderError?.(error)}</ChartError>

  const isEmpty = series.every(s => s.xs.length === 0)
  if (isEmpty) {
    if (isLoading) {
      return (
        <div style={{ position: 'relative', height: height === 'fill' ? '100%' : height }}>
          <ChartLoader>{renderLoading?.()}</ChartLoader>
        </div>
      )
    }
    return <ChartEmpty height={height}>{renderEmpty?.()}</ChartEmpty>
  }

  return (
    <SeriesPlot
      containerRef={containerRef}
      height={height}
      chartType="scatter"
      series={series}
      position={legendPosition}
      formatters={formatters}
    >
      {isLoading && <ChartLoader>{renderLoading?.()}</ChartLoader>}
      <ScatterCanvas
        containerRef={containerRef}
        series={series}
        height={height}
        xUnit={xUnit}
        yUnit={yUnit}
        yMin={yMin}
        yMax={yMax}
        gridStyle={gridStyle}
        axisStyle={axisStyle}
        formatters={formatters}
        onDatumClick={onDatumClick}
        onDatumHover={onDatumHover}
      />
    </SeriesPlot>
  )
}
