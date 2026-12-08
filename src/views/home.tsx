"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { animate, useInView, type AnimationPlaybackControls } from "motion/react"
import { ArrowRight, ArrowUpRight } from "lucide-react"

import { STATS, TIMELINE } from "@/content/achievements"
import { NAV, SITE } from "@/content/site"
import { VEHICLES } from "@/content/vehicles"
import { useCurrentYear } from "@/components/current-year"
import { MkAccordion } from "@/components/mk-accordion"
import { MkPlanes } from "@/components/mk-planes"
import { useGoContact } from "@/components/nav"
import { SplitText } from "@/components/split-text"
import { Container, Eyebrow, PhotoBand, Rank, SectionHeading } from "@/components/ui"
import { ABOUT_HERO_PHOTO, morphToHero } from "@/lib/hero-morph"
import { EASE, gsap, MOTION_OK, ScrollTrigger, useGSAP, useReveal } from "@/lib/motion"
import { whenRevealed } from "@/lib/page-transition"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------ hero slideshow */
const SLIDES: ({ kind: "video" } | { kind: "photo"; src: string; pos?: string })[] = [
  { kind: "video" },
  { kind: "photo", src: "/media/hero/home-1.webp", pos: "50% 45%" }, // MK9 team
  { kind: "photo", src: "/media/hero/home-2.webp", pos: "50% 40%" }, // MKX01 team
  { kind: "photo", src: "/media/hero/home-3.webp", pos: "50% 40%" }, // MK8 team at FKDC
  { kind: "photo", src: "/media/hero/home-4.webp", pos: "50% 40%" }, // MK2 team
]
const SLIDE_MS = 7000

const SHORTCUT_IMG: Record<string, string> = {
  "/about": "/media/hero/about.webp",
  "/team": "/media/hero/team.webp",
  "/gallery": "/media/gallery-reel-poster.jpg",
  "/garage": "/media/hero/garage.webp",
  "/achievements": "/media/hero/achievements.webp",
  "/support": "/media/hero/support.webp",
  "#contact": "/media/hero/band-track.webp",
}


function Hero() {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hoveredNav, setHoveredNav] = useState<number | null>(null)
  const [indicator, setIndicator] = useState<{ top: number; height: number; opacity: number }>({ top: 0, height: 0, opacity: 0 })
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const goContact = useGoContact()
  const [src, setSrc] = useState<string | undefined>()
  useEffect(() => setSrc(window.matchMedia("(max-width: 767px)").matches ? "/media/hero-720.mp4" : "/media/hero-1080.mp4"), [])

  // advance; reduced motion = no autoplay (manual dots only)
  useEffect(() => {
    if (paused || hoveredNav !== null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setTimeout(() => setActive((a) => (a + 1) % SLIDES.length), SLIDE_MS)
    return () => window.clearTimeout(id)
  }, [active, paused, hoveredNav])

  // video plays only while it is the visible slide, hero is on screen, and no nav item preview is hovered
  useEffect(() => {
    const v = video.current
    if (!v) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && active === 0 && hoveredNav === null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {})
      else v.pause()
    })
    io.observe(v)
    return () => io.disconnect()
  }, [active, src, hoveredNav])

  // update sliding indicator on left index rail
  useEffect(() => {
    if (hoveredNav !== null && itemRefs.current[hoveredNav]) {
      const el = itemRefs.current[hoveredNav]
      if (el) {
        setIndicator({
          top: el.offsetTop,
          height: el.offsetHeight,
          opacity: 1,
        })
      }
    } else {
      setIndicator((prev) => ({ ...prev, opacity: 0 }))
    }
  }, [hoveredNav])

  // after a route transition, the intro waits for the overlay to open (lib/page-transition.ts)
  useGSAP(
    (_, contextSafe) =>
      whenRevealed(
        contextSafe!(() => {
          gsap.set(root.current, { visibility: "visible" }) // server-rendered: hidden by .fouc until the intro starts
          gsap.matchMedia().add(MOTION_OK, () => {
            gsap
              .timeline({ defaults: { ease: EASE } })
              .from(".h-media", { opacity: 0, scale: 1.1, duration: 2.6, ease: "power2.out" }, 0)
              .from(".h-title", { opacity: 0, letterSpacing: "0.22em", duration: 1.8 }, 0.45)
              .from(".h-fade", { opacity: 0, y: 18, duration: 1, stagger: 0.1 }, 1)
              .from(".h-index li", { opacity: 0, x: -14, duration: 0.8, stagger: 0.06 }, 1.2)

            // curtain: the hero stays pinned while the page rises over it
            gsap
              .timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=100%", pin: true, pinSpacing: false, scrub: 0.6 } })
              .to(".h-content", { y: -120, opacity: 0, duration: 0.5, ease: "power1.in" }, 0)
              .to(".h-side", { opacity: 0, duration: 0.3 }, 0)
              .to(".h-media", { scale: 1.12, duration: 1, ease: "none" }, 0)
              .to(".h-dim", { opacity: 0.8, duration: 1, ease: "none" }, 0)
          })
        })
      ),
    { scope: root }
  )

  return (
    <section ref={root} className="fouc relative z-0 isolate h-svh min-h-[640px] overflow-hidden bg-background" aria-label="Team Meckartans">
      {/* slides */}
      <div className="h-media absolute inset-0 -z-10" aria-hidden>
        {SLIDES.map((s, i) => (
          <div key={i} className={cn("absolute inset-0 transition-opacity duration-[1400ms]", i === active ? "opacity-100" : "opacity-0")}>
            {s.kind === "video" ? (
              <video ref={video} className="h-full w-full object-cover" src={src} poster="/media/hero-poster.jpg" muted loop playsInline preload="auto" />
            ) : (
              <img
                src={s.src}
                alt=""
                loading={i === 1 ? "eager" : "lazy"}
                className={cn("h-full w-full object-cover", i === active && "animate-[kenburns_9s_ease-out_forwards]")}
                style={{ objectPosition: s.pos }}
              />
            )}
          </div>
        ))}

        {/* index hover preview overlay */}
        {NAV.map((n, i) => {
          const imgSrc = SHORTCUT_IMG[n.to]
          if (!imgSrc) return null
          const isCurrent = hoveredNav === i
          return (
            <div
              key={n.to}
              className={cn(
                "absolute inset-0 transition-all duration-700 ease-out",
                isCurrent ? "opacity-100 scale-100" : "pointer-events-none opacity-0 scale-105"
              )}
            >
              <img src={imgSrc} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-background/55 backdrop-blur-[1px]" />
              <div className="photo-scrim absolute inset-0" />
            </div>
          )
        })}

        <div className="absolute inset-0 bg-background/50" />
        <div className="photo-scrim absolute inset-0" />
        <div className="h-dim absolute inset-0 bg-background opacity-0" />
      </div>

      {/* page shortcuts / index navigation */}
      <div className="h-side pointer-events-none absolute left-6 2xl:left-12 top-1/2 z-20 hidden -translate-y-1/2 xl:block">
        <div>
          <nav aria-label="Sections" className="pointer-events-auto w-fit">
            <ol
              className="h-index relative flex flex-col gap-3.5 border-l border-foreground/20 pl-6"
              onMouseLeave={() => setHoveredNav(null)}
            >
              {/* Dynamic sliding red rail indicator */}
              <div
                className="pointer-events-none absolute -left-[1.5px] w-[3px] rounded-full bg-accent transition-all duration-300 ease-(--ease-out-expo)"
                style={{
                  top: indicator.top,
                  height: indicator.height > 0 ? indicator.height : 26,
                  opacity: indicator.opacity,
                }}
              />
              {NAV.map((n, i) => {
                const isHovered = hoveredNav === i
                const isAnyHovered = hoveredNav !== null
                return (
                  <li
                    key={n.label}
                    ref={(el) => {
                      itemRefs.current[i] = el
                    }}
                    onMouseEnter={() => setHoveredNav(i)}
                    onFocus={() => setHoveredNav(i)}
                    onBlur={() => setHoveredNav(null)}
                    className="group relative cursor-pointer"
                  >
                    {n.to.startsWith("#") ? (
                      <a href="#contact" onClick={goContact} className="block">
                        <IndexItem
                          n={i}
                          label={n.label}
                          blurb={n.blurb}
                          isHovered={isHovered}
                          isAnyHovered={isAnyHovered}
                        />
                      </a>
                    ) : (
                      <Link href={n.to} className="block">
                        <IndexItem
                          n={i}
                          label={n.label}
                          blurb={n.blurb}
                          isHovered={isHovered}
                          isAnyHovered={isAnyHovered}
                        />
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>
        </div>
      </div>

      {/* Editorial race-cover composition */}
      <div className="h-content hero-cover relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-6 pb-28 pt-32 sm:px-10 lg:px-16 lg:pb-32 xl:pl-[22%]">
        <p className="h-fade hero-kicker font-mono text-[10px] uppercase tracking-[0.24em] text-white/80 sm:text-xs">
          <span className="hero-kicker-dot" /><span>Student motorsport collective</span><span className="text-white/40">/</span><span>Est. {SITE.established}</span>
        </p>
        <h1 className="h-title hero-title mt-6 font-display font-black uppercase">
          <span>Made to</span>
          <span className="hero-title-outline">race<span className="text-accent">.</span></span>
        </h1>
        <div className="h-fade hero-bottom mt-8 flex max-w-4xl flex-col gap-7 border-t border-white/30 pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-lg font-bold uppercase tracking-[0.1em] sm:text-xl">Team Meckartans <span className="text-accent">/</span> {SITE.collegeShort}</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">{SITE.intro}</p>
          </div>
          <Link href="/about" className="hero-discover group inline-flex shrink-0 items-center gap-6 self-start font-mono text-[11px] uppercase tracking-[0.18em] sm:self-end">
            Discover our story <span className="hero-discover-arrow"><ArrowUpRight className="size-5 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden /></span>
          </Link>
        </div>
      </div>
      <div className="h-side hero-coordinate" aria-hidden>ENGINEERED BY STUDENTS <span>/</span> DRIVEN BY PURPOSE</div>

      {/* slide controls */}
      <div className="h-side absolute bottom-6 left-6 z-10 flex items-center gap-2 sm:left-10 lg:left-16">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === active}
            className="relative h-8 w-8 sm:w-10"
          >
            <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 overflow-hidden bg-foreground/25">
              <span
                className={cn("absolute inset-0 origin-left bg-foreground", i === active ? (paused ? "scale-x-100" : "animate-[slidefill_7s_linear_forwards]") : "scale-x-0", i < active && "scale-x-100")}
              />
            </span>
          </button>
        ))}
        <button type="button" onClick={() => setPaused((p) => !p)} className="ml-2 font-mono text-[10px] uppercase tracking-[0.2em] text-foreground/70 hover:text-foreground">
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </section>
  )
}

function IndexItem({
  n,
  label,
  blurb,
  isHovered,
  isAnyHovered,
}: {
  n: number
  label: string
  blurb: string
  isHovered: boolean
  isAnyHovered: boolean
}) {
  return (
    <div
      className={cn(
        "transition-all duration-300 ease-(--ease-out-expo)",
        isHovered && "translate-x-1.5",
        isAnyHovered && !isHovered && "opacity-35"
      )}
    >
      <span
        className={cn(
          "flex items-baseline gap-2 font-display text-sm uppercase tracking-[0.08em] transition-colors duration-200",
          isHovered ? "font-black text-foreground" : "font-bold text-foreground/75"
        )}
      >
        <span
          className={cn(
            "font-mono text-xs transition-colors duration-200",
            isHovered ? "font-bold text-accent drop-shadow-[0_0_8px_rgba(229,32,46,0.6)]" : "text-accent"
          )}
        >
          0{n + 1}
        </span>
        <span>{label}</span>
      </span>
      <span
        className={cn(
          "block overflow-hidden font-mono text-[11px] leading-snug tracking-wider text-muted-foreground transition-all duration-300 ease-(--ease-out-expo)",
          isHovered ? "mt-1 max-h-12 opacity-100 text-foreground/80" : "max-h-0 opacity-0"
        )}
      >
        {blurb}
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------ stats */
function Stats() {
  const ref = useRef<HTMLDivElement>(null)
  const year = useCurrentYear()
  const stats = [
    { value: year - SITE.established, suffix: "+", label: "Years racing", sub: `Since ${SITE.established}` },
    { value: VEHICLES.length, suffix: "", label: "Vehicles built", sub: "IC karts · EV karts · ATVs" },
    { value: STATS.fkdcSeasons, suffix: "", label: "FKDC seasons", sub: "Formula Kart Design Challenge" },
    { value: STATS.air1, suffix: "×", label: "AIR 1 finishes", sub: `${STATS.podiums} podium results at FKDC` },
  ]
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>(".count").forEach((el) => {
          const o = { v: 0 }
          ScrollTrigger.create({
            trigger: el, start: "top 90%", once: true,
            onEnter: () => gsap.to(o, {
              v: Number(el.dataset.value), duration: 1.6, ease: "power2.out",
              onUpdate: () => (el.textContent = String(Math.round(o.v))),
            }),
          })
        })
      })
    },
    { scope: ref }
  )
  return (
    <div ref={ref} className="grid grid-cols-2 border-t border-border lg:grid-cols-4">
      {stats.map((s, i) => (
        <div key={s.label} className={cn("reveal flex flex-col gap-1.5 py-6 pr-4", i % 2 === 1 && "border-l border-border pl-5 lg:pl-8", i >= 2 && "border-t border-border lg:border-t-0", i === 2 && "lg:border-l lg:pl-8")}>
          <span className="font-display text-[clamp(2.4rem,4.4vw,4rem)] font-black leading-none">
            <span className="count" data-value={s.value}>{s.value}</span>
            <span className="text-accent">{s.suffix}</span>
          </span>
          <span className="font-display text-base font-extrabold uppercase">{s.label}</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{s.sub}</span>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ intro photo */
// Wipes up into view (hidden by `.js .clip-reveal` until then) while the photo settles from a slight zoom.
// "About the team" grows it into the About hero (lib/hero-morph.ts).
function IntroPhoto({ imgRef }: { imgRef: React.RefObject<HTMLImageElement | null> }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" })
  useEffect(() => {
    const el = ref.current
    if (!inView || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let controls: AnimationPlaybackControls[] = []
    const cancel = whenRevealed(() => {
      controls = [
        animate(el, { clipPath: ["inset(100% 0% 0% 0%)", "inset(0% 0% 0% 0%)"] }, { duration: 1.4, ease: [0.16, 1, 0.3, 1] }),
        animate(el.querySelector("img")!, { scale: [1.25, 1] }, { duration: 1.8, ease: [0.16, 1, 0.3, 1] }),
      ]
    })
    return () => {
      cancel()
      controls.forEach((c) => c.stop())
    }
  }, [inView])

  return (
    <figure className="relative">
      <div ref={ref} className="clip-reveal relative aspect-[4/5] overflow-hidden rounded-card border border-border bg-muted">
        <img
          ref={imgRef}
          src={ABOUT_HERO_PHOTO.src}
          alt="A team driver in a teal MKE1 electric kart at the paddock"
          loading="lazy"
          className="h-full w-full object-cover"
          style={{ objectPosition: ABOUT_HERO_PHOTO.position }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" aria-hidden />
      </div>
      <figcaption className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        <span>MKE1 · Electric kart</span>
        <span className="text-accent">Paddock · {SITE.collegeShort}</span>
      </figcaption>
    </figure>
  )
}

/* ------------------------------------------------------------------ MK garage teaser */
// 3D planes you fly through on scroll; reduced motion keeps the hover accordion.
function MkStrip() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), [])
  if (!reduced) return <MkPlanes />

  return (
    <section className="relative py-16 lg:py-24">
      <Container className="mb-8 flex items-end justify-between gap-6">
        <div>
          <Eyebrow>MK Garage</Eyebrow>
          <h2 className="mt-4 font-display text-[clamp(1.75rem,3.3vw,3.1rem)] font-black uppercase leading-[0.95]">
            Every <span className="text-accent">MK</span>, since 2013
          </h2>
        </div>
        <Link href="/garage" className="hidden shrink-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/80 hover:text-accent sm:flex">
          Open the garage <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Container>
      <Container>
        <MkAccordion className="reveal" />
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ page */
export default function Home() {
  const main = useRef<HTMLDivElement>(null)
  const introPhoto = useRef<HTMLImageElement>(null)
  const router = useRouter()
  useReveal(main)
  const majors = TIMELINE.filter((e) => e.major)

  return (
    <>
      <Hero />
      <div ref={main} className="relative z-10 bg-background">
        <div className="race-ticker" aria-label="Team Meckartans: designed, built and raced by students">
          <div aria-hidden="true"><span>DESIGNED BY STUDENTS</span><b>?</b><span>BUILT FOR THE TRACK</span><b>?</b><span>DRIVEN TO GO FURTHER</span><b>?</b><span>DESIGNED BY STUDENTS</span><b>?</b><span>BUILT FOR THE TRACK</span><b>?</b><span>DRIVEN TO GO FURTHER</span><b>?</b></div>
        </div>

        {/* intro (words split in on scroll) + photo, then stats */}
        <section className="home-intro py-20 lg:py-32">
          <Container>
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                <Eyebrow className="reveal">Since {SITE.established} · {SITE.collegeShort}</Eyebrow>
                <SplitText
                  className="mt-8 font-display text-[clamp(1.8rem,3.6vw,4rem)] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
                  parts={[
                    { text: "Students from every engineering discipline, turning classroom concepts into karts and ATVs" },
                    { text: "that pass scrutineering and race at national level.", className: "text-muted-foreground" },
                  ]}
                />
                <Link
                  href="/about"
                  onClick={(e) => morphToHero(e, introPhoto.current, router.push)}
                  className="reveal mt-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/80 hover:text-accent"
                >
                  About the team <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
              <div className="sm:mx-auto sm:w-3/5 lg:col-span-5 lg:w-full">
                <IntroPhoto imgRef={introPhoto} />
              </div>
            </div>
            <div className="mt-12 lg:mt-14">
              <Stats />
            </div>
          </Container>
        </section>

        {/* major achievements (brief p.9: "add major achievements in the home page") */}
        <section className="home-results border-t border-border bg-card py-20 lg:py-32">
          <Container>
            <SectionHeading
              eyebrow="Major achievements"
              title={<>On the podium, <span className="text-accent">season after season</span></>}
              aside={<>Highlights from the Formula Kart Design Challenge and SAE eBAJA India. <Link href="/achievements" className="text-foreground underline decoration-accent underline-offset-4">See every result →</Link></>}
            />
            <div className="grid gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((e) => {
                const best = [...(e.results ?? [])].sort((a, b) => a.rank - b.rank)[0]
                return (
                  <article key={e.id} className="result-card reveal flex flex-col gap-3 bg-card p-6 lg:p-8">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{e.title}</span>
                      {best && <Rank rank={best.rank} size="lg" />}
                    </div>
                    <h3 className="font-display text-xl font-black uppercase leading-tight">
                      {best ? best.event : e.notes?.[0]}
                    </h3>
                    <ul className="mt-auto flex flex-col gap-2 text-sm text-muted-foreground">
                      {(e.results ?? []).filter((r) => r !== best).map((r) => (
                        <li key={r.event} className="flex items-center gap-2"><Rank rank={r.rank} /> {r.event}</li>
                      ))}
                      {best && e.notes?.map((n) => <li key={n}>{n}</li>)}
                      {!best && e.notes?.slice(1).map((n) => <li key={n}>{n}</li>)}
                    </ul>
                  </article>
                )
              })}
            </div>
          </Container>
        </section>

        <MkStrip />

        {/* explore: shortcuts to every page */}
        <section className="home-explore border-t border-border py-20 lg:py-32">
          <Container>
            <SectionHeading eyebrow="Explore" title={<>Inside <span className="text-accent">Meckartans</span></>} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {NAV.filter((n) => SHORTCUT_IMG[n.to]).map((n, i) => (
                <Link key={n.to} href={n.to} className="explore-card reveal group relative isolate flex aspect-[2/1] flex-col justify-end overflow-hidden rounded-card border border-border p-5 sm:aspect-[4/3] lg:aspect-[16/10]">
                  <img src={SHORTCUT_IMG[n.to]} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60 transition-[transform,opacity] duration-[1.2s] ease-(--ease-out-expo) group-hover:scale-105 group-hover:opacity-80" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/40 to-transparent" />
                  <span className="font-mono text-xs text-accent">0{i + 1}</span>
                  <span className="mt-1.5 flex items-center justify-between font-display text-2xl font-black uppercase">
                    {n.label}
                    <ArrowUpRight className="size-6 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden />
                  </span>
                  <span className="mt-1 text-sm text-foreground/75">{n.blurb}</span>
                </Link>
              ))}
            </div>
          </Container>
        </section>

        <PhotoBand image="/media/hero/band-track.webp">
          <Container className="text-center">
            <Eyebrow className="reveal justify-center">Support us</Eyebrow>
            <h2 className="reveal mx-auto mt-5 max-w-4xl font-display text-[clamp(2rem,4.4vw,4rem)] font-black uppercase leading-[0.92]">
              Fuel the <span className="text-accent">next MK</span>
            </h2>
            <p className="reveal mx-auto mt-6 max-w-xl text-foreground/85">Back the build through crowdfunding, or partner with us as a sponsor.</p>
            <div className="reveal mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/support" className="bg-accent px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] text-on-accent transition-colors hover:bg-accent-dim">Support our journey</Link>
              <Link href="/support#sponsorship" className="border border-foreground/40 px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] transition-colors hover:border-accent">Sponsorship portal</Link>
            </div>
          </Container>
        </PhotoBand>
      </div>
    </>
  )
}
