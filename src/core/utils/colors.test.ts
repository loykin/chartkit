import { describe, expect, it } from 'vitest'
import { withAlpha } from './colors'

describe('withAlpha', () => {
  it('converts short and full hex colors', () => {
    expect(withAlpha('#ff8000', 0.5)).toBe('rgba(255,128,0,0.5)')
    expect(withAlpha('#f80', 0.5)).toBe('rgba(255,136,0,0.5)')
  })

  it.each(['hsl(258, 90%, 66%)', 'oklch(0.7 0.1 200)', 'rgba(1, 2, 3, 0.5)', 'tomato', '#ff800080'])(
    'applies alpha to %s',
    color => expect(withAlpha(color, 0.15)).toBe(`color-mix(in srgb, ${color} 15%, transparent)`),
  )

  it('returns an opaque color unchanged', () => {
    expect(withAlpha('tomato', 1)).toBe('tomato')
  })
})
