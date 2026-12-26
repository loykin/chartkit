const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

/** Apply an alpha to any CSS color. An alpha already present in the color is multiplied. */
export function withAlpha(color: string, alpha: number): string {
  if (HEX_COLOR.test(color)) {
    const digits = color.slice(1)
    const full = digits.length === 3 ? [...digits].map(digit => digit + digit).join('') : digits
    const [r, g, b] = [0, 2, 4].map(start => parseInt(full.slice(start, start + 2), 16))
    return `rgba(${r},${g},${b},${alpha})`
  }
  if (alpha >= 1) return color
  return `color-mix(in srgb, ${color} ${Number((alpha * 100).toFixed(2))}%, transparent)`
}

/**
 * Canvas ctx.strokeStyle / fillStyle cannot resolve CSS custom properties.
 * Read the computed value from the document root and return it as-is
 * (the value is already a complete color string such as `oklch(0.556 0 0)`).
 *
 * Falls back to `fallback` in SSR environments or when the variable is unset.
 */
export function resolveCssVar(variable: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const val = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim()
  return val || fallback
}
