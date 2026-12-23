"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"

import helmet from "@/content/drawing-helmet.json"
import runs from "@/content/runs-helmet.json"
import photos from "@/content/gallery.json"
import { DepthField } from "@/components/depth-field"
import { Outline, type Stroke } from "@/components/outline"
import { Lightbox, type LightboxItem } from "@/components/lightbox"
import { useLenis } from "@/components/smooth-scroll"
import { Container } from "@/components/ui"
import { EASE, gsap, MOTION_OK, useGSAP, useReveal } from "@/lib/motion"
import { cn, SHELL } from "@/lib/utils"

type Photo = { id: number; cat: string; w: number; h: number; label: string; featured: boolean }
const ALL = photos as Photo[]

// Brief p.7: ALL | VEHICLES | MANUFACTURING | TESTING | COMPETITIONS | WORKSHOPS | TEAM | EVENTS
const FILTERS = ["all", "vehicles", "manufacturing", "testing", "competitions", "workshops", "team", "events"] as const
type Filter = (typeof FILTERS)[number]

// "field": the 3D depth field (components/depth-field.tsx), the default. "grid": the brief's mixed-size grid,
// the default for reduced motion and the fallback without WebGL. Kept in the URL as ?view= once chosen.
type View = "field" | "grid"

const caption = (p: Photo) => `${p.label}, ${p.cat}`

// the visor of the helmet drawing, on its 1440 x 900 sheet
const VISOR = { d: (helmet as Stroke[])[23].d, x: 724, y: 342, w: 369, h: 219 }
const pc = (n: number, of: number) => `${(n / of) * 100}%`

/** The team's footage plays inside the helmet's visor; scrolling goes in through it until the footage fills the screen. */
function Hero() {
  const root = useRef<HTMLElement>(null)
  const [src, setSrc] = useState<string | undefined>()
  useReveal(root)
  useEffect(() => {
    if (window.matchMedia(MOTION_OK).matches) setSrc(window.matchMedia("(max-width: 767px)").matches ? "/media/gallery-reel-720.mp4" : "/media/gallery-reel-1080.mp4")
  }, [])
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const box = root.current!.querySelector<HTMLElement>(".v-box")!
        // from where the visor is now to the middle of the screen
        const off = (axis: "x" | "y") => {
          const v = axis === "x" ? box.offsetLeft + box.offsetWidth * ((VISOR.x + VISOR.w / 2) / 1440) : box.offsetTop + box.offsetHeight * ((VISOR.y + VISOR.h / 2) / 900)
          return (axis === "x" ? window.innerWidth : window.innerHeight) / 2 - v
        }
        const fill = () => Math.max(window.innerWidth / (box.offsetWidth * 0.17), window.innerHeight / (box.offsetHeight * 0.15))
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true }, defaults: { ease: "none" } })
          .to(box, { x: () => off("x"), y: () => off("y"), duration: 0.7, ease: "power2.inOut" }, 0)
          .to(box, { scale: fill, duration: 1, ease: "power3.in" }, 0)
          .to(".v-line", { opacity: 0, duration: 0.35 }, 0.5)
          .to(".v-words", { opacity: 0, y: -60, duration: 0.3 }, 0.08)
      })
    },
    { scope: root }
  )
  return (
    <section ref={root} className="relative motion-safe:h-[230svh]">
      <div className="sticky top-0 h-svh min-h-[38rem] overflow-hidden">
        <svg width="0" height="0" className="absolute" aria-hidden>
          <clipPath id="visor" clipPathUnits="objectBoundingBox">
            <path d={VISOR.d} transform={`scale(${1 / VISOR.w} ${1 / VISOR.h}) translate(${-VISOR.x} ${-VISOR.y})`} />
          </clipPath>
        </svg>
        <div className="v-box absolute left-1/2 top-[2svh] ml-[-73svh] aspect-[16/10] h-[62svh] max-md:ml-[-72svh] md:left-0 md:top-1/2 md:ml-[-13vw] md:mt-[-37.5vw] md:h-auto md:w-[120vw]" style={{ transformOrigin: `${pc(VISOR.x + VISOR.w / 2, 1440)} ${pc(VISOR.y + VISOR.h / 2, 900)}` }}>
          <div className="reveal absolute" style={{ left: pc(VISOR.x, 1440), top: pc(VISOR.y, 900), width: pc(VISOR.w, 1440), height: pc(VISOR.h, 900) }}>
            <video src={src} poster="/media/gallery-reel-poster.jpg" muted loop playsInline autoPlay className="h-full w-full object-cover [clip-path:url(#visor)]" aria-label="Clips of the team's karts and buggies" />
          </div>
          <div className="v-line absolute inset-0"><Outline strokes={helmet} runs={runs} layer="helmet" viewBox="0 0 1440 900" weight={1.1} className="h-full w-full" /></div>
        </div>
        <Container className="v-words absolute inset-x-0 bottom-0 pb-12 lg:pb-16">
          <h1 className="lines t-1 max-w-[9ch]">Every build, every race</h1>
          <p className="reveal t-lead mt-6 max-w-[38ch]">Vehicles, manufacturing, testing and competitions: photos of every MK and the team behind them.</p>
        </Container>
      </div>
    </section>
  )
}

export default function Gallery() {
  return (
    <div className="sheet">
      <Hero />
      <Suspense fallback={<GalleryBody filter="all" view={null} />}>
        <GalleryFromUrl />
      </Suspense>
    </div>
  )
}

function GalleryFromUrl() {
  const params = useSearchParams()
  const raw = params.get("c") as Filter | null
  const filter: Filter = raw && FILTERS.includes(raw) ? raw : "all"
  const v = params.get("view")
  return <GalleryBody filter={filter} view={v === "field" || v === "grid" ? v : null} />
}

function GalleryBody({ filter, view: chosen }: { filter: Filter; view: View | null }) {
  const [open, setOpen] = useState<number | null>(null)
  const [reduced, setReduced] = useState(false)
  const [noWebGL, setNoWebGL] = useState(false)
  const grid = useRef<HTMLDivElement>(null)
  const start = useRef<HTMLDivElement>(null)
  const lenis = useLenis()
  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), [])
  const view: View = noWebGL ? "grid" : (chosen ?? (reduced ? "grid" : "field"))

  const list = useMemo(() => (filter === "all" ? ALL : ALL.filter((p) => p.cat === filter)), [filter])
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f, f === "all" ? ALL.length : ALL.filter((p) => p.cat === f).length])), [])
  const items: LightboxItem[] = useMemo(
    () => list.map((p) => ({ src: `/media/gallery/${p.id}-l.webp`, alt: `${p.label}, ${p.cat}`, caption: caption(p), w: p.w, h: p.h })),
    [list]
  )

  // re-run the entrance whenever the category (or the view) changes
  useGSAP(
    () => {
      if (!grid.current) return // field view: no grid
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".g-item", { opacity: 0, y: 24, duration: 0.7, ease: EASE, stagger: { each: 0.025, from: "start" }, clearProps: "all" })
      })
    },
    { scope: grid, dependencies: [filter, view], revertOnUpdate: true }
  )

  // shallow URL update: Next keeps useSearchParams in sync with history.replaceState (no reload, no scroll)
  const go = (next: { c?: Filter; view?: View }) => {
    const q = new URLSearchParams()
    const c = next.c ?? filter
    if (c !== "all") q.set("c", c)
    const v = next.view ?? chosen
    if (v) q.set("view", v)
    const qs = q.toString()
    window.history.replaceState(null, "", qs ? `/gallery?${qs}` : "/gallery")
  }
  const switchView = (v: View) => {
    if (v === view) return
    go({ view: v })
    // the two views are very different heights: land at the start of the photos
    requestAnimationFrame(() => {
      if (!start.current) return
      if (lenis) lenis.scrollTo(start.current, { immediate: true })
      else start.current.scrollIntoView()
    })
  }

  const filters = <Filters filter={filter} counts={counts} onChoose={(c) => go({ c })} />

  if (view === "field")
    return (
      <>
        <div ref={start} />
        <DepthField photos={list} onOpen={(p) => setOpen(list.findIndex((q) => q.id === p.id))} onUnsupported={() => setNoWebGL(true)}>
          <div className={cn(SHELL, "absolute inset-x-0 bottom-6 flex flex-wrap items-center justify-between gap-3")}>
            <div className="pointer-events-auto min-w-0 max-w-full rounded-card bg-background px-2">{filters}</div>
            <div className="pointer-events-auto"><ViewToggle view={view} onChange={switchView} /></div>
          </div>
        </DepthField>
        {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
      </>
    )

  return (
    <>
      <section className="pb-28 pt-10" aria-label="Photo gallery">
        <div ref={start} />
        {/* filters */}
        <div className="sticky top-0 z-30 bg-background">
          <Container className="flex items-center justify-between gap-4">
            <div className="min-w-0">{filters}</div>
            {!noWebGL && <ViewToggle view={view} onChange={switchView} />}
          </Container>
        </div>

        {/* grid: mixed tile sizes (featured 2×2, portraits 1×2), reflows 2 / 3 / 4 columns */}
        <Container className="mt-8">
          <div ref={grid} className="grid grid-flow-dense auto-rows-[150px] grid-cols-2 gap-2.5 sm:auto-rows-[190px] md:grid-cols-3 lg:auto-rows-[210px] xl:grid-cols-4 sm:gap-3">
            {list.map((p, i) => {
              const portrait = p.h > p.w * 1.1
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setOpen(i)}
                  className={cn(
                    "g-item group relative overflow-hidden rounded-card bg-muted focus-visible:outline-offset-2",
                    p.featured ? "col-span-2 row-span-2" : portrait ? "row-span-2" : ""
                  )}
                  aria-label={`Open photo: ${caption(p)}`}
                >
                  <img
                    src={`/media/gallery/${p.id}-s.webp`}
                    srcSet={`/media/gallery/${p.id}-s.webp 720w, /media/gallery/${p.id}-l.webp 2000w`}
                    sizes={p.featured ? "(min-width: 1280px) 50vw, 100vw" : "(min-width: 1280px) 25vw, 50vw"}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={p.w}
                    height={p.h}
                    onLoad={(e) => e.currentTarget.classList.add("opacity-100")}
                    className="h-full w-full object-cover opacity-0 transition-[opacity,transform] duration-700 ease-(--ease-out-expo) group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-background px-4 py-2.5 text-left transition-transform duration-500 ease-out-expo group-hover:translate-y-0 group-focus-visible:translate-y-0">
                    {caption(p)}
                  </span>
                </button>
              )
            })}
          </div>
          {list.length === 0 && <p className="py-24 text-center text-muted-foreground">No photos in this category yet.</p>}
        </Container>
      </section>

      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

function Filters({ filter, counts, onChoose }: { filter: Filter; counts: Record<string, number>; onChoose: (f: Filter) => void }) {
  return (
    <div role="toolbar" aria-label="Filter photos by category" className="-mx-1 flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
      {FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => onChoose(f)}
          aria-pressed={filter === f}
          className={cn(
            "min-h-11 shrink-0 rounded-base px-4 font-semibold capitalize transition-colors duration-200",
            filter === f ? "bg-foreground text-background" : "hover:bg-muted"
          )}
        >
          {f} <span className={cn("ml-1 font-normal", filter === f ? "opacity-70" : "text-muted-foreground")}>{counts[f]}</span>
        </button>
      ))}
    </div>
  )
}

function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div role="group" aria-label="Gallery view" className="flex shrink-0 rounded-card bg-background p-2">
      {(["field", "grid"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={view === v}
          className={cn(
            "min-h-11 whitespace-nowrap rounded-base px-4 font-semibold transition-colors duration-200",
            view === v ? "bg-foreground text-background" : "hover:bg-muted"
          )}
        >
          {v === "field" ? "3D field" : "Grid"}
        </button>
      ))}
    </div>
  )
}
