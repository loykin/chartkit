import { useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useTooltipPosition } from '../hooks/useTooltipPosition'

export interface ChartTooltipProps {
  /** Chart-relative anchor from the `renderTooltip` payload. */
  x: number
  y: number
  /** Let the content receive pointer events, usually the payload's `pinned`. Default false. */
  interactive?: boolean
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/**
 * Positions custom tooltip content beside a chart point, inside the browser window
 * and outside clipping containers. Appearance is left to `className` and `style`.
 */
export function ChartTooltip({ x, y, interactive = false, className, style, children }: ChartTooltipProps) {
  const ref = useRef<HTMLDivElement>(null)
  useTooltipPosition(ref, x, y)

  return (
    <div
      ref={ref}
      popover="manual"
      className={className}
      style={{
        boxSizing:     'border-box',
        maxWidth:      '100vw',
        maxHeight:     '100vh',
        overflow:      'auto',
        zIndex:        30,
        ...style,
        position:      'fixed',
        inset:         '0 auto auto 0',
        margin:        0,
        pointerEvents: interactive ? 'auto' : 'none',
      }}
    >
      {children}
    </div>
  )
}
