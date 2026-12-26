import { beforeAll, describe, expect, it, vi } from 'vitest'
import type uPlot from 'uplot'
import { thresholdPlugin } from './thresholdPlugin'

function labelAt(y: number) {
  const ctx = {
    save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, moveTo() {}, lineTo() {}, stroke() {}, setLineDash() {},
    fillText: vi.fn(), lineWidth: 1, textBaseline: '',
  }
  const chart = { ctx, bbox: { left: 0, top: 20, width: 200, height: 100 }, valToPos: () => y } as unknown as uPlot
  const draw = thresholdPlugin([{ value: 1, color: 'red', label: 'limit', width: 2 }]).hooks.draw as ((u: uPlot) => void)[]
  draw[0](chart)
  return { y: ctx.fillText.mock.calls[0][2], baseline: ctx.textBaseline }
}

describe('threshold labels', () => {
  beforeAll(() => { vi.stubGlobal('devicePixelRatio', 1) })

  it('sits above the line, or below it near the top of the plot', () => {
    expect(labelAt(70)).toEqual({ y: 67, baseline: 'bottom' })
    expect(labelAt(25)).toEqual({ y: 28, baseline: 'top' })
  })
})
