"use client"

import { useRef, useState } from "react"
import Link from "next/link"

import track from "@/content/drawing-track.json"
import { ABOUT, SITE, SOCIALS, WORKSHOPS } from "@/content/site"
import { Backdrop, COVER_LANDSCAPE } from "@/components/backdrop"
import { side } from "@/content/art/side"
import { CursorPreview } from "@/components/cursor-preview"
import { Outline } from "@/components/outline"
import { Pending } from "@/components/pending"
import { Container, Head, Roll } from "@/components/ui"
import { gsap, MOTION_OK, useGSAP, useReveal } from "@/lib/motion"

const FACTS = [
  ["Established", String(SITE.established)],
  ["College", `${SITE.collegeShort}, ${SITE.city}`],
  ["Competitions", "SAE eBAJA India and FKDC"],
  ["Builds", "IC karts, electric karts and ATVs"],
]

const PILLARS = [
  { title: "Design", text: "Concepts, CAD and analysis: chassis geometry, powertrain packaging and ergonomics, defended at design and CAE events.", img: null },
  { title: "Manufacture", text: "Frames cut, notched and welded in-house, then assembled into a running vehicle by the team.", img: "/media/gallery/18-l.webp" },
  { title: "Validate", text: "Testing on campus before every competition, then technical inspection, skidpad, autocross and endurance on event day.", img: "/media/hero/band-track.webp" },
]

const SOCIAL_ROWS = [
  { label: "Instagram", handle: "@teammeckartans", href: SOCIALS.instagram },
  { label: "LinkedIn", handle: "Team Meckartans", href: SOCIALS.linkedin },
  { label: "YouTube", handle: "@teammeckartans", href: SOCIALS.youtube },
  { label: "Facebook", handle: "teammeckartans", href: SOCIALS.facebook },
  { label: "Email", handle: SITE.email, href: `mailto:${SITE.email}` },
]

/** The next panel slides over this one, which sinks back a little as it goes. */
function Pillars() {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const panels = gsap.utils.toArray<HTMLElement>(".p-panel")
        panels.slice(0, -1).forEach((p, i) => {
          gsap.to(p.firstElementChild, { yPercent: -14, ease: "none", scrollTrigger: { trigger: panels[i + 1], start: "top bottom", end: "top top", scrub: true } })
        })
      })
    },
    { scope: root }
  )
  return (
    <div ref={root} className="sheet">
      <h2 className="sr-only">What we do</h2>
      {PILLARS.map((p) => (
        <section key={p.title} className="p-panel ink sticky top-0 h-svh overflow-hidden">
          <div className="absolute inset-0">
            {p.img ? (
              <>
                <img src={p.img} alt="" loading="lazy" className="h-full w-full object-cover" />
                <div className="scrim absolute inset-0" />
              </>
            ) : (
              <div className="absolute left-1/2 top-1/2 aspect-[16/10] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2"><Outline strokes={track} viewBox="0 0 1440 900" weight={1.4} className="h-full w-full" /></div>
            )}
          </div>
          <Container className="absolute inset-x-0 bottom-0 pb-12 lg:pb-16">
            <h3 className="lines t-hero">{p.title}</h3>
            <p className="reveal t-lead mt-5 max-w-[46ch]">{p.text}</p>
          </Container>
        </section>
      ))}
    </div>
  )
}

export default function About() {
  const main = useRef<HTMLDivElement>(null)
  const [workshop, setWorkshop] = useState<number | null>(null)
  useReveal(main)

  return (
    <div ref={main}>
      <Backdrop art={side} turn={3} place={`left-1/2 bottom-[4svh] aspect-[16/10] w-[150vw] -translate-x-[62.4%] ${COVER_LANDSCAPE}`}>
        {/* the big arc comes out of the dark, clear of the words */}
        <div className="absolute inset-y-0 -left-[10%] hidden w-[52%] bg-linear-to-r from-background from-35% to-transparent md:landscape:block" />
      </Backdrop>
      <section className="sheet h-svh min-h-[38rem]">
        <Container className="flex h-full flex-col pb-10 pt-28 md:landscape:justify-center md:landscape:pb-0 md:landscape:pt-[4svh]">
          <h1 className="lines t-1 md:max-w-[52vw]">Team Meckartans</h1>
          <p className="reveal t-lead mt-6 max-w-[40ch]">
            The official student motorsport team of {SITE.college}, {SITE.city}. Established in {SITE.established}.
          </p>
        </Container>
      </section>

      <section className="sheet py-[14svh] md:py-[20svh]">
        <Container>
          <p className="lines t-say md:w-[70%]">{ABOUT[0]}</p>
        </Container>
      </section>

      <section className="sheet py-24 lg:py-36">
        <Container className="grid gap-x-10 gap-y-14 lg:grid-cols-12">
          <dl className="grid content-start gap-x-8 gap-y-6 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:gap-y-8">
            {FACTS.map(([k, v]) => (
              <div key={k} className="reveal min-w-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="t-3 mt-1">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="t-lead flex max-w-[62ch] flex-col gap-7 lg:col-span-7 lg:col-start-6">
            {ABOUT.slice(1).map((p) => <p key={p.slice(0, 20)} className="reveal">{p}</p>)}
          </div>
        </Container>
      </section>

      <Pillars />

      {/* workshops & events (brief p.11) */}
      <section id="workshops" className="sheet py-24 lg:py-40">
        <Container>
          <Head title="Sharing the craft">Workshops, outreach programmes, college events and expos conducted by Team Meckartans.</Head>
          <ul className="mt-14 border-t border-border lg:mt-20" onMouseLeave={() => setWorkshop(null)}>
            {WORKSHOPS.map((w, i) => (
              <li key={w.name} onMouseEnter={() => setWorkshop(i)} className="reveal grid items-baseline gap-x-10 gap-y-3 border-b border-border py-6 md:grid-cols-12 lg:py-8">
                <h3 className="t-2 md:col-span-8">{w.name}</h3>
                <div className="md:col-span-4 md:justify-self-end">{w.summary ? <p className="text-muted-foreground">{w.summary}</p> : <Pending what="Details" />}</div>
                {w.image && <img src={w.image} alt="" loading="lazy" className="mt-2 aspect-[3/2] w-full rounded-card object-cover [@media(hover:hover)]:lg:hidden md:col-span-6" />}
              </li>
            ))}
          </ul>
          <CursorPreview images={WORKSHOPS.map((w) => w.image)} active={workshop} />
        </Container>
      </section>

      <section id="socials" className="sheet py-24 lg:py-36">
        <Container className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <h2 className="lines t-1">Find us online</h2>
            <a href={SOCIALS.linktree} target="_blank" rel="noreferrer" className="link reveal mt-8 inline-block font-semibold">All links on Linktree</a>
          </div>
          <ul className="min-w-0 border-t border-border lg:col-span-7">
            {SOCIAL_ROWS.map(({ label, handle, href }) => (
              <li key={label} className="reveal border-b border-border">
                <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="roll-on flex flex-wrap items-baseline justify-between gap-x-6 py-5">
                  <span className="t-3"><Roll>{label}</Roll></span>
                  <span className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">{handle}</span>
                </a>
              </li>
            ))}
            <li className="reveal flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border py-5">
              <span className="t-3">WhatsApp community</span>
              {SOCIALS.whatsapp ? <a href={SOCIALS.whatsapp} className="link">Join</a> : <Pending what="Link" />}
            </li>
          </ul>
        </Container>
      </section>

      <section className="sheet">
        <Link href="/team" className="group relative block overflow-hidden">
          <div className="wipe h-[90svh] overflow-hidden">
            <img src="/media/hero/home-3.webp" alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-1000 ease-out-expo group-hover:scale-[1.03]" />
          </div>
          <span className="ink pointer-events-none absolute inset-0 flex items-end bg-transparent">
            <span className="scrim absolute inset-0" />
            <Container className="relative pb-12 lg:pb-16"><span className="lines t-1 block max-w-[14ch]">Meet the people behind the MK series</span></Container>
          </span>
        </Link>
      </section>
    </div>
  )
}
