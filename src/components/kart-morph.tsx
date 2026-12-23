"use client"

import { useEffect, useRef, useState } from "react"

import { kart } from "@/content/art/kart"
import { Outline } from "@/components/outline"
import { Container } from "@/components/ui"
import { EASE, gsap, MOTION_OK, useGSAP } from "@/lib/motion"
import type { KartMorph as Engine } from "@/lib/kart/engine"
import { cn } from "@/lib/utils"

// The drawing is 690 units tall at 363.4 units a metre. These sizes put it exactly over the 3D one (FLAT in lib/kart/engine.ts).
const SHEET = "absolute left-1/2 top-1/2 aspect-[500/690] h-[min(78.46cqh,118.67cqw)] -translate-x-1/2 -translate-y-1/2 min-[860px]:left-[70%]"

/** The garage's opening: the kart drawing rises off the page and becomes the 3D kart (lib/kart/engine.ts). */
export function KartMorph({ title, intro }: { title: string; intro: string }) {
  const track = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const engine = useRef<Engine | null>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  const [flat, setFlat] = useState(false) // no 3D here: the drawing fades to a picture of the kart instead

  useEffect(() => {
    let live = true
    const abort = new AbortController()
    const el = canvas.current!
    const drop = () => {
      engine.current?.dispose()
      engine.current = null
      el.style.visibility = "hidden"
      sheet.current?.classList.remove("opacity-0")
    }
    const lost = () => {
      drop()
      setFlat(true)
    }
    const load = async () => {
      try {
        const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
        const light = window.matchMedia("(pointer: coarse)").matches || memory <= 4
        const get = (name: string) =>
          fetch(`/media/kart/${name}`, { signal: abort.signal }).then((r) => {
            if (!r.ok) throw new Error(`${name}: ${r.status}`)
            return r.arrayBuffer()
          })
        const files = Promise.all([get(light ? "kart-s.glb" : "kart.glb"), get("studio.bin")])
        files.catch(() => {}) // reported below, where it is awaited
        // setting up the renderer holds the browser up, so the drawing and the words come first
        const [{ KartMorph: Engine }] = await Promise.all([import("@/lib/kart/engine"), new Promise((r) => window.setTimeout(r, 2100))])
        if (!live) return
        const gl = el.getContext("webgl2", { alpha: true, antialias: false, stencil: false, powerPreference: "high-performance" })
        if (!gl) {
          abort.abort()
          console.info("3D graphics are switched off in this browser, so the kart is shown as a picture")
          return setFlat(true)
        }
        el.addEventListener("webglcontextlost", lost, { once: true })
        engine.current = new Engine(el, gl, track.current!, box.current!, (on) => sheet.current?.classList.toggle("opacity-0", on))
        await engine.current.load(...(await files), kart.strokes)
      } catch (e) {
        if (!live) return
        console.error("The 3D kart could not load", e)
        lost()
      }
    }
    load()
    return () => {
      live = false
      abort.abort()
      el.removeEventListener("webglcontextlost", lost)
      drop()
    }
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: track.current, start: "top top", end: "bottom bottom", scrub: true } })
        tl.to(".k-open", { yPercent: () => (window.innerWidth < 860 ? -4 : -35), autoAlpha: 0, duration: 0.13, ease: "power1.in" }, 0.03)
          .fromTo(".k-room", { opacity: 0 }, { opacity: 1, duration: 0.45 }, 0.3)
          .set({}, {}, 1)
        if (flat) tl.fromTo(sheet.current, { clipPath: "inset(-5% -5% -5% -5%)" }, { clipPath: "inset(105% -5% -5% -5%)", duration: 0.35 }, 0.1).fromTo(".k-flat", { opacity: 1, clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.35 }, 0.42)
        gsap.fromTo(".k-name > *", { yPercent: 115 }, { yPercent: 0, duration: 1, ease: EASE, stagger: 0.08, scrollTrigger: { trigger: track.current, start: () => `top+=${(track.current!.offsetHeight - window.innerHeight) * 0.86} top`, toggleActions: "play none none reverse" } })
      })
      mm.add("(prefers-reduced-motion: reduce)", () => {
        const cut = () => {
          const r = track.current!.getBoundingClientRect()
          const far = -r.top / Math.max(1, r.height - window.innerHeight) >= 0.3
          gsap.set(".k-open", { autoAlpha: far ? 0 : 1 })
          gsap.set(".k-name, .k-room, .k-flat", { opacity: far ? 1 : 0 })
          if (flat) gsap.set(sheet.current, { opacity: far ? 0 : 1 })
        }
        cut()
        window.addEventListener("scroll", cut, { passive: true })
        return () => window.removeEventListener("scroll", cut)
      })
    },
    { scope: track, dependencies: [flat], revertOnUpdate: true }
  )

  return (
    <section ref={track} className="relative h-[420svh] motion-reduce:h-[200svh]">
      <div
        ref={box}
        className="sticky top-0 h-svh min-h-[36rem] touch-pan-y select-none overflow-hidden [container-type:size]"
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as Element).closest("a, button")) return
          from.current = { x: e.clientX, y: e.clientY }
          engine.current?.hold(true)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!from.current) return
          engine.current?.drag(e.clientX - from.current.x, e.pointerType === "mouse" ? e.clientY - from.current.y : 0) // a finger moving up or down scrolls
          from.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={() => ((from.current = null), engine.current?.hold(false))}
        onPointerCancel={() => ((from.current = null), engine.current?.hold(false))}
      >
        <div className="k-room lab-room absolute inset-0 opacity-0" aria-hidden />
        <div ref={sheet} className={cn(SHEET, "transition-opacity duration-150")}>
          <Outline {...kart} viewBox="828 107 500 690" className="h-full w-full" />
        </div>
        <canvas
          ref={canvas}
          tabIndex={0}
          role="img"
          aria-label="3D model of the MK E3 kart. Use the left and right arrow keys to turn it."
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") engine.current?.nudge(e.key === "ArrowRight" ? 1 : -1)
          }}
          className="absolute inset-0 h-full w-full cursor-grab outline-offset-[-6px] active:cursor-grabbing"
          style={{ visibility: "hidden" }}
        />
        {flat && <img src="/media/kart/mke3.webp" alt="The MK E3 kart" className="k-flat absolute inset-0 h-full w-full object-contain opacity-0 min-[860px]:left-[12%]" />}

        <Container className="k-open pointer-events-none absolute inset-0 flex flex-col justify-between pb-10 pt-28 min-[860px]:justify-end min-[860px]:pb-16">
          <h1 className="lines t-1 max-w-[7ch] max-[859px]:max-w-none">{title}</h1>
          <p className="reveal t-lead mt-6 max-w-[36ch] text-pretty">{intro}</p>
        </Container>
        <Container className="pointer-events-none absolute inset-x-0 bottom-0 pb-10 min-[860px]:pb-16">
          <div className="k-name overflow-hidden"><p className="t-1 pb-[0.12em]">MK E3</p></div>
          <div className="k-name overflow-hidden"><p className="t-lead">Kart number 113.{!flat && " Drag to turn it."}</p></div>
        </Container>
      </div>
    </section>
  )
}
