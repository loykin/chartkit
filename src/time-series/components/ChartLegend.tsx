import type { LegendItem } from '../hooks/useLegendState'
import type { LegendColumn, LegendFormat, LegendPosition } from '../types'
import type { ChartFormatters } from '../../core'

interface ChartLegendProps {
  items:    LegendItem[]
  position: LegendPosition
  format:   LegendFormat
  columns?: readonly LegendColumn[]
  onToggle: (index: number) => void
  formatters: ChartFormatters
}

function fmt(value: number | null, item: LegendItem, formatters: ChartFormatters, decimals = 2): string {
  if (value == null) return '—'
  if (formatters.value) {
    return formatters.value(value, {
      chartType: 'timeseries', purpose: 'legend', seriesLabel: item.label, unit: item.unit,
    })
  }
  const s = Math.abs(value) >= 1000
    ? value.toLocaleString(undefined, { maximumFractionDigits: 1 })
    : value.toLocaleString(undefined, { maximumFractionDigits: decimals })
  return item.unit ? `${s} ${item.unit}` : s
}

// ─── List format ─────────────────────────────────────────────────────────────

function ListLegend({ items, position, onToggle, formatters }: Omit<ChartLegendProps, 'format' | 'columns'>) {
  const isVertical = position === 'left' || position === 'right'

  return (
    <div
      style={{
        display:        'flex',
        gap:            4,
        fontSize:       '0.75rem',
        userSelect:     'none',
        flexDirection:  isVertical ? 'column' : 'row',
        flexWrap:       isVertical ? undefined : 'wrap',
        alignItems:     isVertical ? undefined : 'center',
        padding:        isVertical ? '4px 0' : '4px',
      }}
    >
      {items.map((item) => (
        <button
          key={item.index}
          type="button"
          onClick={() => onToggle(item.index)}
          className="ck-legend-btn"
          style={{
            gap:     6,
            padding: '2px 6px',
            opacity: item.visible ? 1 : 0.35,
          }}
        >
          <Swatch color={item.color} />
          <span style={{ fontWeight: 500, color: 'var(--chartkit-foreground, #0a0a0a)' }}>
            {formatters.label?.(item.label, {
              chartType: 'timeseries', purpose: 'legend', seriesLabel: item.label,
            }) ?? item.label}
          </span>
          {item.value != null && (
            <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--chartkit-muted-foreground, #737373)' }}>
              {fmt(item.value, item, formatters)}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

// ─── Table format ─────────────────────────────────────────────────────────────

const DEFAULT_COLUMNS: readonly LegendColumn[] = ['min', 'max', 'avg', 'last']

const COLUMN_LABELS: Record<LegendColumn, string> = {
  min: 'Min', max: 'Max', avg: 'Avg', last: 'Last', total: 'Total',
}

function TableLegend({ items, columns = DEFAULT_COLUMNS, onToggle, formatters }: Omit<ChartLegendProps, 'format' | 'position'>) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', fontSize: '0.75rem', borderCollapse: 'collapse', userSelect: 'none' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--chartkit-border, #e5e7eb)', color: 'var(--chartkit-muted-foreground, #737373)' }}>
            <th style={{ padding: '4px 16px 4px 0', textAlign: 'left', fontWeight: 500 }}>Name</th>
            {columns.map((col) => (
              <th key={col} style={{ padding: '4px 8px', textAlign: 'right', fontWeight: 500, width: 80 }}>
                {COLUMN_LABELS[col]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.index}
              onClick={() => onToggle(item.index)}
              className="ck-legend-row"
              style={{
                opacity:      item.visible ? 1 : 0.35,
                borderBottom: '1px solid color-mix(in srgb, var(--chartkit-border, #e5e7eb) 50%, transparent)',
              }}
            >
              <td style={{ padding: '4px 16px 4px 0' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Swatch color={item.color} />
                  <span style={{ fontWeight: 500, color: 'var(--chartkit-foreground, #0a0a0a)' }}>
                    {formatters.label?.(item.label, {
                      chartType: 'timeseries', purpose: 'legend', seriesLabel: item.label,
                    }) ?? item.label}
                  </span>
                </span>
              </td>
              {columns.map((column) => {
                const showsCursor = column === 'last' && item.value != null
                return (
                  <td key={column} style={{
                    padding:            '4px 8px',
                    textAlign:          'right',
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight:         column === 'last' ? 500 : undefined,
                    color:              showsCursor
                      ? 'var(--chartkit-foreground, #0a0a0a)'
                      : 'var(--chartkit-muted-foreground, #737373)',
                  }}>
                    {/* Last shows the cursor value while hovering */}
                    {fmt(showsCursor ? item.value : item.stats[column], item, formatters)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Swatch ───────────────────────────────────────────────────────────────────

function Swatch({ color }: { color: string }) {
  return (
    <span
      style={{
        display:         'inline-block',
        flexShrink:      0,
        borderRadius:    2,
        width:           10,
        height:          10,
        backgroundColor: color,
      }}
    />
  )
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function ChartLegend({ items, position, format, columns, onToggle, formatters }: ChartLegendProps) {
  if (format === 'table') {
    return <TableLegend items={items} columns={columns} onToggle={onToggle} formatters={formatters} />
  }
  return <ListLegend items={items} position={position} onToggle={onToggle} formatters={formatters} />
}
