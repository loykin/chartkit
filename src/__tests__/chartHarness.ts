import { act } from 'react'
import type { ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import type uPlot from 'uplot'

export const drawArc = vi.fn<CanvasRenderingContext2D["arc"]>()
export const pathRect = vi.fn<Path2D["rect"]>()
export const drawText = vi.fn<CanvasRenderingContext2D["fillText"]>()
export const observers = new Map<Element, (width: number, height: number) => void>()
const { charts } = vi.hoisted(() => ({ charts: [] as uPlot[] }))

vi.mock('uplot', async (importOriginal) => {
  const { default: Real } = await importOriginal<{ default: typeof uPlot }>()
  function Spy(...args: ConstructorParameters<typeof uPlot>) {
    const chart = new Real(...args)
    charts.push(chart)
    return chart
  }
  return { default: Object.assign(Spy, Real) }
})

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const settle = () => act(async () => {
  // A theme change can schedule chart creation on the following frame.
  await nextFrame()
  await nextFrame()
})
const latest = () => charts[charts.length - 1]
const yRange = () => [latest().scales.y.min, latest().scales.y.max]

let root: Root
let host: HTMLElement
let modules: typeof import('../index')

beforeAll(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('Path2D', class {
    rect = pathRect
    moveTo() {} lineTo() {} arcTo() {} arc() {} closePath() {} addPath() {} bezierCurveTo() {}
  })
  vi.stubGlobal('ResizeObserver', class {
    constructor(private callback: (entries: unknown[]) => void) {}
    private targets = new Set<Element>()
    observe(target: Element) {
      this.targets.add(target)
      const resize = (width: number, height: number) => this.callback([{ target, contentRect: { width, height } }])
      observers.set(target, resize)
      resize(400, 200)
    }
    disconnect() {
      this.targets.forEach(target => observers.delete(target))
      this.targets.clear()
    }
  })
  Object.defineProperties(HTMLCanvasElement.prototype, {
    offsetWidth: { configurable: true, get: () => 400 },
    offsetHeight: { configurable: true, get: () => 200 },
  })
  const context = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) => key in target ? target[key]
      : key === 'arc' ? drawArc
      : key === 'fillText' ? drawText
      : key === 'measureText' ? (text: string) => ({ width: String(text).length * 6 }) : () => undefined,
  })
  HTMLCanvasElement.prototype.getContext = (() => context) as never
  modules = await import('../index')
})

beforeEach(() => {
  charts.length = 0
  observers.clear()
  drawText.mockClear()
  drawArc.mockClear()
  pathRect.mockClear()
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  document.documentElement.removeAttribute('style')
})

async function render(element: ReactElement) {
  await act(async () => root.render(element))
  await settle()
}

export { charts, host, latest, modules, render, root, settle, yRange }
