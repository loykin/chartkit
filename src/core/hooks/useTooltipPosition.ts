import { useEffect, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { resolveTooltipPosition } from '../utils/tooltipPosition'

/** The element that `position: absolute` content of `element` would be placed against. */
function positionedParent(element: HTMLElement): Element | null {
  const parent = element.parentElement
  return parent && getComputedStyle(parent).position === 'static' ? parent.offsetParent : parent
}

/** Whether a viewport point is on screen and not scrolled out of an ancestor. */
function isPointVisible(container: Element, x: number, y: number): boolean {
  const { clientWidth, clientHeight } = document.documentElement
  if (x < 0 || y < 0 || x > clientWidth || y > clientHeight) return false
  for (let node: Element | null = container; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).overflow === 'visible') continue
    const rect = node.getBoundingClientRect()
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return false
  }
  return true
}

function place(element: HTMLElement, x: number, y: number) {
  // The top layer keeps ancestors with overflow or transforms from clipping the tooltip.
  // Browsers without the Popover API still get a fixed element.
  if (element.showPopover && !element.matches(':popover-open')) element.showPopover()

  const container = positionedParent(element)
  if (!container) return
  const origin = container.getBoundingClientRect()
  const anchorX = origin.left + x
  const anchorY = origin.top + y
  const { left, top } = resolveTooltipPosition({
    x: anchorX,
    y: anchorY,
    width: element.offsetWidth,
    height: element.offsetHeight,
    boundsWidth: document.documentElement.clientWidth,
    boundsHeight: document.documentElement.clientHeight,
  })
  element.style.transform = `translate(${left}px, ${top}px)`
  element.style.visibility = isPointVisible(container, anchorX, anchorY) ? 'visible' : 'hidden'
}

/** Place a tooltip beside a chart-relative point, keeping it inside the browser window. */
export function useTooltipPosition(ref: RefObject<HTMLElement | null>, x: number, y: number) {
  const anchorRef = useRef({ x, y })

  // Runs after every render because the content, and so the size, may change without a move.
  useLayoutEffect(() => {
    anchorRef.current = { x, y }
    if (ref.current) place(ref.current, x, y)
  })

  // A pinned tooltip has to follow its chart while the page scrolls.
  useEffect(() => {
    const update = () => {
      if (ref.current) place(ref.current, anchorRef.current.x, anchorRef.current.y)
    }
    window.addEventListener('scroll', update, { capture: true, passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, { capture: true })
      window.removeEventListener('resize', update)
    }
  }, [ref])
}
