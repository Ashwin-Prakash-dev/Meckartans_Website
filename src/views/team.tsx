"use client"

import { useRef } from "react"

import { COMMITTEE, COMMITTEE_PENDING_ROLES, COMMITTEE_SEASON, FACULTY, type Member } from "@/content/team"
import { SITE } from "@/content/site"
import { Pending } from "@/components/pending"
import { Backdrop } from "@/components/backdrop"
import { helmet } from "@/content/art/helmet"
import { Container, Head } from "@/components/ui"
import { gsap, MOTION_OK, useGSAP, useReveal } from "@/lib/motion"
import { cn } from "@/lib/utils"

/** Brief p.6: each card shows Photo, Name, Position and LinkedIn. */
function Person({ m, className }: { m: Member; className?: string }) {
  return (
    <article className={cn("group min-w-0", className)}>
      {/* the supplied portraits are cut to a circle on a coloured square; a 5:7 crop sits entirely inside that circle */}
      <div className="wipe relative aspect-[5/7] overflow-hidden rounded-card bg-muted">
        {m.photo && (
          <img
            src={m.photo}
            alt={m.name}
            loading="lazy"
            className="absolute left-1/2 top-[-11.5%] h-auto w-[176%] max-w-none -translate-x-1/2 grayscale transition-[filter] duration-700 group-hover:grayscale-0"
          />
        )}
      </div>
      <h3 className="t-3 mt-5">{m.name}</h3>
      <p className="text-muted-foreground">{m.role}</p>
      <div className="mt-2">
        {m.linkedin ? <a href={m.linkedin} target="_blank" rel="noreferrer" className="link">LinkedIn<span className="sr-only">, {m.name}</span></a> : <Pending what="LinkedIn" />}
      </div>
    </article>
  )
}

export default function Team() {
  const main = useRef<HTMLDivElement>(null)
  useReveal(main)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.to(".t-photo", { yPercent: 14, scale: 1.06, ease: "none", scrollTrigger: { trigger: ".t-hero-box", start: "top bottom", end: "bottom top", scrub: true } })
      })
    },
    { scope: main }
  )

  return (
    <div ref={main}>
      {/* the helmet looks the other way here, out over the headline */}
      <Backdrop art={helmet} turn={-8} place="left-1/2 top-[-4svh] aspect-[16/10] h-[70svh] -translate-x-[73%] md:left-auto md:right-[-19vw] md:top-[46%] md:h-[min(132svh,82vw)] md:translate-x-0 md:-translate-y-1/2" />
      <section className="sheet h-svh min-h-[38rem]">
        <Container className="absolute inset-x-0 bottom-0 pb-12 lg:pb-16">
          <h1 className="lines t-1 max-w-[13ch]">The people behind the build</h1>
          <p className="reveal t-lead mt-6 max-w-[36ch]">Faculty advisors and the student executive committee who lead Team Meckartans.</p>
        </Container>
      </section>

      <section className="t-hero-box sheet">
        <div className="wipe h-[92svh] overflow-hidden">
          <img src="/media/hero/home-2.webp" alt="The team with the MKX01 buggy, number 12, on a dirt track" className="t-photo h-full w-full object-cover object-[50%_30%]" />
        </div>
      </section>

      <section className="sheet py-24 lg:py-40">
        <Container>
          <Head title="Guiding us beyond the finish line">Our faculty advisors at {SITE.college}.</Head>
          <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:mt-24 lg:grid-cols-12">
            {FACULTY.map((m, i) => <Person key={m.name} m={m} className={cn("lg:col-span-3", i === 0 && "lg:col-start-4")} />)}
          </div>
        </Container>
      </section>

      <section className="sheet py-24 lg:py-40">
        <Container>
          <Head title={`Executive committee, ${COMMITTEE_SEASON}`}>The student leadership that runs design, manufacturing, operations and outreach for the season.</Head>
          <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:mt-24 lg:grid-cols-12">
            {COMMITTEE.map((m) => <Person key={m.name} m={m} className="lg:col-span-3" />)}
            <ul className="flex flex-col justify-end sm:col-span-2 lg:col-span-5 lg:col-start-8">
              {COMMITTEE_PENDING_ROLES.map((role) => (
                <li key={role} className="reveal flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-border py-6 last:border-b">
                  <h3 className="t-3">{role}</h3>
                  <Pending what="Name, photo and LinkedIn" />
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>
    </div>
  )
}
