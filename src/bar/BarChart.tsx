import { useRef } from 'react'
import { ChartEmpty, ChartError, ChartLoader, SeriesPlot, useChartFormatters } from '../core'
import { BarCanvas } from './components/BarCanvas'
import type { BarChartProps } from './types'

export function BarChart({
  categories,
  series,
  legendPosition = 'none',
  showValues = false,
  height      = 300,
  orientation = 'vertical',
  stacked     = false,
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
}: BarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const formatters = useChartFormatters(formatterOverrides)

  if (error) return <ChartError message={error.message} height={height === 'fill' ? undefined : height}>{renderError?.(error)}</ChartError>

  if (!categories.length && !isLoading) {
    return <ChartEmpty height={height}>{renderEmpty?.()}</ChartEmpty>
  }

  return (
    <SeriesPlot
      containerRef={containerRef}
      height={height}
      chartType="bar"
      series={series}
      position={legendPosition}
      formatters={formatters}
    >
      {isLoading && <ChartLoader>{renderLoading?.()}</ChartLoader>}
      <BarCanvas
        containerRef={containerRef}
        categories={categories}
        series={series}
        orientation={orientation}
        stacked={stacked}
        showValues={showValues}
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
