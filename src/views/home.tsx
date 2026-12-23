"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"

import { STATS, TIMELINE, type Entry } from "@/content/achievements"
import { SITE } from "@/content/site"
import { VEHICLES } from "@/content/vehicles"
import { Backdrop } from "@/components/backdrop"
import { kart } from "@/content/art/kart"
import { useCurrentYear } from "@/components/current-year"
import { CursorPreview } from "@/components/cursor-preview"
import { Container, Roll } from "@/components/ui"
import { gsap, MOTION_OK, ScrollTrigger, useGSAP, useReveal } from "@/lib/motion"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------ hero */
function Hero() {
  return (
    <section className="sheet h-svh min-h-[38rem]">
      <h1 className="t-hero">
        <span className="lines block px-(--gutter) pt-[max(6.5rem,13svh)] sm:pt-[max(7.5rem,14svh)]">Built by hand.</span>{" "}
        <span className="absolute inset-x-0 bottom-0 mx-auto block max-w-[1760px] px-(--gutter) pb-[13.5rem] text-right sm:pb-36 lg:pb-32"><span className="lines block" data-delay="0.12">Run at speed.</span></span>
      </h1>
      <div className="absolute inset-x-0 bottom-0">
        <Container className="flex flex-col justify-between gap-5 pb-6 sm:flex-row sm:items-end sm:pb-8">
          <p className="reveal max-w-[44ch] sm:max-w-[48ch]">
            Karts and all-terrain vehicles, designed, built and raced since {SITE.established} by the students of {SITE.college}, {SITE.city}.
          </p>
          <div className="reveal flex shrink-0 items-center gap-6">
            <Link href="/support" className="btn btn-red roll-on"><Roll>Support us</Roll></Link>
            <Link href="/garage" className="link font-semibold">Open the garage</Link>
          </div>
        </Container>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ film: a small window that opens to the whole screen */
function Film() {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState<string | undefined>()
  useEffect(() => {
    const v = video.current
    if (!v) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSrc((s) => s ?? (window.matchMedia("(max-width: 767px)").matches ? "/media/hero-720.mp4" : "/media/hero-1080.mp4"))
          if (window.matchMedia(MOTION_OK).matches) v.play().catch(() => {})
        } else v.pause()
      },
      { rootMargin: "20% 0px" }
    )
    io.observe(v)
    return () => io.disconnect()
  }, [src])

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top 55%", end: "bottom bottom", scrub: true }, defaults: { ease: "none" } })
          .fromTo(".f-win", { clipPath: "inset(34% 31% 34% 31% round 6px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.62, ease: "power1.inOut" }, 0)
          .fromTo("video", { scale: 1.25 }, { scale: 1, duration: 0.62 }, 0)
          .from(".f-say", { opacity: 0, y: 40, duration: 0.16 }, 0.6)
      })
    },
    { scope: root }
  )
  return (
    <section ref={root} className="sheet h-[230svh]">
      <div className="f-win ink sticky top-0 h-svh overflow-hidden">
        <video ref={video} src={src} poster="/media/hero-poster.jpg" muted loop playsInline preload="none" className="h-full w-full object-cover" aria-label="Footage of the team building and racing" />
        <div className="scrim absolute inset-0" />
        <Container className="absolute inset-x-0 bottom-0 pb-12 lg:pb-16">
          <h2 className="f-say t-1 max-w-[16ch] text-foreground">From a sketch to a grid slot, everything in-house.</h2>
        </Container>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ results */
const PHOTO: Record<string, string> = {
  "sae-ebaja": "/media/gallery/14-l.webp",
  "fkdc-8": "/media/gallery/151-l.webp",
  "fkdc-7": "/media/gallery/123-l.webp",
  "fkdc-1": "/media/gallery/183-l.webp",
}
const line = (e: Entry) =>
  e.results ? [...e.results].sort((a, b) => a.rank - b.rank).map((r) => `AIR ${r.rank} ${r.event}`).join(", ") : (e.notes ?? []).join(", ")

function Results() {
  const [active, setActive] = useState<number | null>(null)
  const majors = TIMELINE.filter((e) => e.major)
  const year = useCurrentYear()
  const stats = [
    { n: year - SITE.established, label: "years of building and racing" },
    { n: VEHICLES.length, label: "vehicles, from MK1 to MKeX1" },
    { n: STATS.podiums, label: `podium results in ${STATS.fkdcSeasons} seasons of the Formula Kart Design Challenge` },
    { n: STATS.air1, label: "of them AIR 1, first in all India" },
  ]
  return (
    <section className="sheet py-24 lg:py-40">
      <Container>
        <h2 className="lines t-1 max-w-[15ch]">On the podium, season after season</h2>
        <dl className="mt-16 grid grid-cols-2 gap-x-8 gap-y-12 lg:mt-28 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end gap-4">
              <dt className="reveal max-w-[24ch] text-muted-foreground">{s.label}</dt>
              <dd className="lines t-num">{s.n}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-20 border-t border-border lg:mt-32" onMouseLeave={() => setActive(null)}>
          {majors.map((e, i) => (
            <li key={e.id} className="reveal border-b border-border" onMouseEnter={() => setActive(i)}>
              <Link href={`/achievements#${e.id}`} className="roll-on grid items-baseline gap-x-10 gap-y-1 py-6 lg:grid-cols-12 lg:py-8">
                <span className="t-2 lg:col-span-6"><Roll>{e.title}</Roll></span>
                <span className="text-muted-foreground lg:col-span-6">{line(e)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/achievements" className="btn roll-on reveal mt-12"><Roll>See every result</Roll></Link>
      </Container>
      <CursorPreview images={majors.map((e) => PHOTO[e.id] ?? null)} active={active} />
    </section>
  )
}

/* ------------------------------------------------------------------ every MK, side by side */
// Scrolling down moves the line of karts sideways. On touch screens and with reduced motion it is an ordinary
// sideways scroller.
const CAD = new Set(["mk1", "mk12a"]) // drawings on white, shown whole

function Lineage() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLUListElement>(null)
  const cars = VEHICLES.filter((v) => v.image)
  useGSAP(
    () => {
      gsap.matchMedia().add(`${MOTION_OK} and (hover: hover) and (min-width: 860px)`, () => {
        const el = root.current!
        const t = track.current!
        const far = () => t.scrollWidth - document.documentElement.clientWidth
        const size = () => (el.style.height = `${far() + window.innerHeight}px`)
        size()
        ScrollTrigger.addEventListener("refreshInit", size)
        gsap.to(t, { x: () => -far(), ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true } })
        return () => {
          ScrollTrigger.removeEventListener("refreshInit", size)
          el.style.height = ""
        }
      })
    },
    { scope: root }
  )
  return (
    <section ref={root} className="sheet lab" aria-label="Every MK since 2013">
      <div className="flex flex-col justify-center gap-10 overflow-hidden py-24 lg:sticky lg:top-0 lg:h-svh lg:gap-[5svh] lg:py-0 lg:pt-20">
        <Container className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="lines t-1">Every MK since {SITE.established}</h2>
          <Link href="/garage" className="link mb-3 font-semibold">Open the garage</Link>
        </Container>
        <ul ref={track} className="flex w-full items-end gap-4 overflow-x-auto px-(--gutter) pb-2 [scrollbar-width:none] lg:w-max lg:gap-6 lg:overflow-visible">
          {cars.map((v, i) => (
            <li key={v.slug} className="shrink-0">
              <Link href={`/garage?v=${v.slug}`} className="roll-on group block">
                <span className={cn("block h-[46svh] overflow-hidden rounded-card bg-muted", CAD.has(v.slug) ? "aspect-[5/4]" : ["aspect-[4/3]", "aspect-[3/4]", "aspect-[6/5]"][i % 3])}>
                  <img src={`/media/vehicles/${v.slug}.webp`} alt="" loading="lazy" className={cn("h-full w-full transition-transform duration-1000 ease-out-expo group-hover:scale-[1.04]", CAD.has(v.slug) ? "bg-white object-contain" : "object-cover", v.slug === "mk7" && "object-left")} />
                </span>
                <span className="mt-4 flex items-baseline justify-between gap-6">
                  <span className="t-3"><Roll>{v.name}</Roll></span>
                  {v.year && <span className="text-muted-foreground">{v.year}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ page */
export default function Home() {
  const main = useRef<HTMLDivElement>(null)
  useReveal(main)
  return (
    <div ref={main}>
      <Backdrop art={kart} turn={-9} place="left-1/2 top-[47%] aspect-[512/690] h-[min(62svh,118vw)] -translate-x-1/2 -translate-y-1/2 md:top-[48%] md:h-[min(58vw,94svh)] md:rotate-90" />
      <Hero />

      <section className="sheet py-[22svh] lg:py-[30svh]">
        <Container>
          <div className="lg:w-[62%]">
            <p className="lines t-say">Students from every engineering discipline, turning classroom concepts into karts and ATVs that pass scrutineering and race at national level.</p>
            <Link href="/about" className="link reveal mt-10 inline-block font-semibold">About the team</Link>
          </div>
        </Container>
      </section>

      <Film />
      <Results />
      <Lineage />

      <section className="sheet flag py-24 lg:py-36">
        <Container>
          <h2 className="lines t-hero">Fuel the next MK</h2>
          <div className="mt-14 flex flex-col justify-between gap-8 sm:flex-row sm:items-end lg:mt-24">
            <p className="reveal t-lead max-w-[34ch]">Back the build through crowdfunding, or partner with us as a sponsor.</p>
            <div className="reveal flex flex-wrap gap-3">
              <Link href="/support" className="btn btn-red roll-on"><Roll>Support our journey</Roll></Link>
              <Link href="/support#sponsorship" className="btn btn-line roll-on"><Roll>Sponsorship portal</Roll></Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  )
}
