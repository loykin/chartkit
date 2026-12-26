import type { CSSProperties } from 'react'

/**
 * Bounds a built-in legend so it scrolls instead of outgrowing the chart or
 * squeezing the plot. Below a fixed-height plot it keeps its natural height,
 * because `height` then describes the canvas only.
 */
export function legendBoxStyle(
  placement: 'side' | 'stacked',
  height: number | 'fill',
): CSSProperties {
  if (placement === 'side') {
    return {
      flexShrink: 0,
      maxWidth: '50%',
      maxHeight: height === 'fill' ? '100%' : height,
      overflow: 'auto',
    }
  }
  return height === 'fill'
    ? { flexShrink: 0, maxHeight: '40%', overflow: 'auto' }
    : { flexShrink: 0 }
}
