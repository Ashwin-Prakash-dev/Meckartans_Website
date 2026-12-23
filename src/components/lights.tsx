"use client"

import { useEffect, useRef } from "react"

import type { Run } from "@/components/outline"
import { MOTION_OK } from "@/lib/motion"

const DASH = 54 // length of a light, in drawing units

/**
 * Short lights that travel along the long outlines of a drawing, for ever; each waits its turn so they never move in
 * step. They are painted on a canvas: as SVG they made the browser repaint the whole drawing on every frame.
 */
export function Lights({ runs, viewBox, weight }: { runs: Run[]; viewBox: string; weight: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const g = c.getContext("2d")
    if (!g || !window.matchMedia(MOTION_OK).matches) return
    const [vx, vy, vw, vh] = viewBox.split(" ").map(Number)
    const style = getComputedStyle(c)
    const red = style.getPropertyValue("--ds-color-accent")
    const pale = style.color
    const lights = runs.map((r, i) => ({ path: new Path2D(r.d), len: r.len, wait: 1.1 + i * 0.23, time: 1.6 + r.len * 0.0042, color: i % 3 === 1 ? pale : red }))
    const fit = () => {
      const k = Math.min(devicePixelRatio, 1.5)
      c.width = Math.round(c.clientWidth * k)
      c.height = Math.round(c.clientHeight * k)
    }
    const size = new ResizeObserver(fit)
    size.observe(c)
    let near = true
    const view = new IntersectionObserver(([e]) => (near = e.isIntersecting))
    view.observe(c)
    let raf = 0
    let last = 0
    let clock = 0
    let seen = true
    let check = 0
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (now - last < 15) return // 60 a second is plenty, also on faster screens
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (now - check > 200) {
        check = now
        // nothing to do under a page transition, or once the drawing has faded out
        seen = !document.documentElement.classList.contains("covered") && (c.checkVisibility?.({ checkOpacity: true, opacityProperty: true } as CheckVisibilityOptions) ?? true)
      }
      if (!seen || !near) return
      clock += dt
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, c.width, c.height)
      const s = Math.min(c.width / vw, c.height / vh)
      g.setTransform(s, 0, 0, s, (c.width - vw * s) / 2 - vx * s, (c.height - vh * s) / 2 - vy * s)
      g.lineWidth = 2.2 * weight
      g.lineCap = g.lineJoin = "round"
      for (const l of lights) {
        const t = clock - l.wait
        const at = (t % l.time) / l.time / 0.78 // the rest of its time a light is away
        if (t < 0 || at > 1) continue
        g.strokeStyle = l.color
        g.setLineDash([DASH, l.len + 60])
        g.lineDashOffset = DASH + 3 - at * (l.len + DASH + 5)
        g.stroke(l.path)
      }
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      size.disconnect()
      view.disconnect()
    }
  }, [runs, viewBox, weight])
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full motion-reduce:hidden" aria-hidden />
}
