interface TooltipBox {
  /** Cursor position within the bounds. */
  x: number
  y: number
  width: number
  height: number
  boundsWidth: number
  boundsHeight: number
}

const CURSOR_GAP = 12
const CURSOR_RISE = 8

/** Place a tooltip right of the cursor, flipping left or clamping to stay inside the bounds. */
export function resolveTooltipPosition(
  { x, y, width, height, boundsWidth, boundsHeight }: TooltipBox,
): { left: number; top: number } {
  const right = x + CURSOR_GAP
  const flipped = x - CURSOR_GAP - width
  const fitsRight = right + width <= boundsWidth
  const left = fitsRight || flipped < 0
    ? Math.min(right, boundsWidth - width)
    : flipped
  return {
    left: Math.max(0, left),
    top: Math.max(0, Math.min(y - CURSOR_RISE, boundsHeight - height)),
  }
}
