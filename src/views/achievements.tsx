"use client"

import { useRef } from "react"
import Link from "next/link"

import { FKDC_FULL, STATS, TIMELINE } from "@/content/achievements"
import { VEHICLES } from "@/content/vehicles"
import { Backdrop, COVER } from "@/components/backdrop"
import { corner } from "@/content/art/corner"
import { Container } from "@/components/ui"
import { useReveal } from "@/lib/motion"
import { cn } from "@/lib/utils"

const vName = (slug: string) => VEHICLES.find((v) => v.slug === slug)?.name ?? slug.toUpperCase()

export default function Achievements() {
  const main = useRef<HTMLDivElement>(null)
  useReveal(main)

  return (
    <div ref={main}>
      <Backdrop art={corner} turn={-4} place={`left-1/2 bottom-0 aspect-[16/10] h-[54svh] -translate-x-[78%] md:bottom-auto ${COVER}`} />
      <section className="sheet h-svh min-h-[38rem]">
        <Container className="flex h-full flex-col pb-10 pt-28 md:justify-center md:pb-0 md:pt-[4svh]">
          <h1 className="lines t-1 max-w-[9ch]">Results, season by season</h1>
          <p className="reveal t-lead mt-6 max-w-[40ch]">
            {STATS.air1} AIR 1 finishes and {STATS.podiums} podium results across {STATS.fkdcSeasons} seasons of the {FKDC_FULL}, plus technical inspection clears at SAE eBAJA India.
          </p>
        </Container>
      </section>

      <section className="sheet py-24 lg:py-40" aria-label="Results, newest first">
        <Container>
          <p className="reveal t-lead max-w-[52ch] text-muted-foreground">Newest first. The number is the All India Rank in that event; first places are in red.</p>
          <ol className="mt-14 border-b border-border lg:mt-20">
            {TIMELINE.map((e) => (
              <li key={e.id} id={e.id} className="group scroll-mt-24 border-t border-border py-9 lg:py-14">
                <article className="grid gap-x-10 gap-y-7 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="lines t-2">{e.title}</h2>
                    <p className="reveal mt-3 flex flex-wrap gap-x-5 text-muted-foreground">
                      {e.when && <span>{e.when}</span>}
                      {e.vehicles && (
                        <span>
                          with{" "}
                          {e.vehicles.map((s, j) => (
                            <span key={s}>
                              {j > 0 && " and "}
                              <Link href={`/garage?v=${s}`} className="link text-foreground">{vName(s)}</Link>
                            </span>
                          ))}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="lg:col-span-7">
                    {e.results && (
                      <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
                        {[...e.results].sort((a, b) => a.rank - b.rank).map((r) => (
                          <li key={r.event} className="reveal flex items-end gap-4">
                            <span className={cn("wide text-[clamp(3.2rem,5.4vw,6rem)] font-[660] leading-[0.76] tracking-[-0.05em]", r.rank === 1 ? "text-accent" : r.rank === 3 && "text-muted-foreground")}>
                              <span className="sr-only">AIR </span>{r.rank}
                            </span>
                            <span className="leading-tight">{r.event}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {e.notes && (
                      <ul className={cn("reveal t-lead flex flex-col gap-1", e.results && "mt-8 text-muted-foreground")}>
                        {e.notes.map((n) => <li key={n}>{n}</li>)}
                      </ul>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </div>
  )
}
