"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

import photos from "@/content/gallery.json"
import { CATEGORY_LABEL, VEHICLES, type Category, type Vehicle } from "@/content/vehicles"
import { KartMorph } from "@/components/kart-morph"
import { Motor } from "@/components/motor"
import { Lightbox, type LightboxItem } from "@/components/lightbox"
import { Pending, Val } from "@/components/pending"
import { useLenis } from "@/components/smooth-scroll"
import { Container, Roll } from "@/components/ui"
import { EASE, gsap, MOTION_OK, ScrollTrigger, useGSAP, useReveal } from "@/lib/motion"
import { cn } from "@/lib/utils"

type Photo = { id: number; cat: string; w: number; h: number; label: string }
const TABS: ("all" | Category)[] = ["all", "ic", "electric", "atv"]
const KIND: Record<Category, string> = { ic: "IC kart", electric: "Electric kart", atv: "ATV" }

function Detail({ v, onClose }: { v: Vehicle; onClose: () => void }) {
  const lenis = useLenis()
  const dialog = useRef<HTMLDialogElement>(null)
  const [lb, setLb] = useState<number | null>(null)
  const strip = useMemo(() => (v.galleryLabel ? (photos as Photo[]).filter((p) => p.label === v.galleryLabel) : []), [v])
  const items: LightboxItem[] = strip.map((p) => ({ src: `/media/gallery/${p.id}-l.webp`, alt: v.name, caption: `${v.name}, ${p.cat}`, w: p.w, h: p.h }))

  useEffect(() => {
    const d = dialog.current
    const opener = document.activeElement
    if (d && !d.open) d.showModal()
    lenis?.stop()
    return () => {
      d?.close()
      lenis?.start()
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [lenis])

  const { contextSafe } = useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".d-shade", { opacity: 0, duration: 0.5 })
        gsap.from(".d-panel", { xPercent: 102, duration: 0.9, ease: EASE })
        gsap.from(".d-fade", { opacity: 0, y: 24, duration: 0.8, ease: EASE, stagger: 0.06, delay: 0.3 })
      })
    },
    { scope: dialog, dependencies: [v.slug], revertOnUpdate: true }
  )
  const close = contextSafe(() => {
    if (!window.matchMedia(MOTION_OK).matches) return onClose()
    gsap.to(".d-shade", { opacity: 0, duration: 0.4 })
    gsap.to(".d-panel", { xPercent: 102, duration: 0.45, ease: "power3.in", onComplete: onClose })
  })

  const L = v.leadership ?? {}
  const people = [["Captain", L.captain], ["Vice Captain", L.viceCaptain], ["Manager", L.manager], ["Technical Head", L.technicalHead]].filter(([, n]) => n)

  return (
    <dialog
      ref={dialog}
      aria-label={`${v.name} details`}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-foreground backdrop:bg-transparent"
    >
      <button type="button" tabIndex={-1} className="d-shade absolute inset-0 h-full w-full bg-foreground/60" onClick={close} aria-label="Close details" />
      <div className="d-panel absolute inset-y-0 right-0 w-full max-w-[54rem] overflow-y-auto overscroll-contain bg-background" data-lenis-prevent>
        <div className="relative">
          {v.image ? (
            <img src={v.image} alt={v.name} className={cn("aspect-[16/10] w-full", v.imageKind === "slide" ? "bg-white object-contain" : "object-cover")} />
          ) : (
            <div className="flex aspect-[16/7] w-full items-center justify-center bg-muted"><Pending what="Photo" /></div>
          )}
          <button type="button" autoFocus onClick={close} className="btn roll-on absolute right-5 top-5 min-h-12 px-6"><Roll>Close</Roll></button>
        </div>
        <div className="flex flex-col gap-14 px-6 pb-16 pt-8 sm:px-10">
          <header className="d-fade flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 className="t-1">{v.name}</h2>
            <p className="t-lead mb-2">{KIND[v.category]}, {v.year ?? <Pending what="Year" />}</p>
          </header>
          {v.imageKind === "slide" && <p className="d-fade -mt-10 text-muted-foreground">Picture from the MK-series spec sheet.</p>}
          {v.imageKind === "model" && <p className="d-fade -mt-10 text-muted-foreground">This is the 3D kart you see on the site, modelled from photographs.</p>}

          <section className="d-fade">
            <h3 className="t-3">Specifications</h3>
            <dl className="mt-4 border-t border-border">
              {[["Engine", v.engine], ["Chassis", v.chassis?.replaceAll(" · ", ", ")], ["Weight", v.weight]].map(([k, val]) => (
                <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-border py-3.5 sm:grid-cols-[12rem_1fr]">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold"><Val v={val} /></dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="d-fade">
            <h3 className="t-3">Events</h3>
            {v.events.length ? (
              <ul className="mt-4 border-t border-border">
                {v.events.map((e) => (
                  <li key={e.name} className="border-b border-border py-3.5">
                    <p className="font-semibold">{e.name}</p>
                    {e.results && <p className="text-muted-foreground">{e.results.join(", ")}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <Pending what="Events" className="mt-4" />
            )}
            {v.fkdcSeason && <Link href={`/achievements#fkdc-${v.fkdcSeason}`} onClick={onClose} className="link mt-5 inline-block font-semibold">FKDC Season {v.fkdcSeason} results</Link>}
          </section>

          {people.length > 0 && (
            <section className="d-fade">
              <h3 className="t-3">Team leadership</h3>
              <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {people.map(([k, n]) => (
                  <div key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-semibold">{n}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {strip.length > 0 && (
            <section className="d-fade">
              <h3 className="t-3">{strip.length === 1 ? "One photo" : `${strip.length} photos`}</h3>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {strip.map((p, i) => (
                  <button key={p.id} type="button" onClick={() => setLb(i)} className="group aspect-square overflow-hidden rounded-base bg-muted" aria-label={`Open ${v.name} photo ${i + 1}`}>
                    <img src={`/media/gallery/${p.id}-t.webp`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      {lb !== null && <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} />}
    </dialog>
  )
}

// shallow URL update (?v=slug): Next keeps useSearchParams in sync with history.replaceState (no reload, no scroll)
const openVehicle = (slug: string | null) => window.history.replaceState(null, "", slug ? `/garage?v=${slug}` : "/garage")

/** Reads ?v= (Suspense boundary: the list around it still renders on the server). */
function SelectedVehicle() {
  const params = useSearchParams()
  const selected = VEHICLES.find((v) => v.slug === params.get("v")) ?? null
  return selected ? <Detail v={selected} onClose={() => openVehicle(null)} /> : null
}

const PLACEHOLDER = "/media/kart/plan.svg"

/** One vehicle on the bench: its picture is lowered in from above as the card comes into view. */
function Card({ v }: { v: Vehicle }) {
  return (
    <li className="g-card border-t border-foreground pt-4">
      <button type="button" onClick={() => openVehicle(v.slug)} aria-label={`${v.name}, details`} className="roll-on group block w-full text-left">
        <span className="flex items-baseline justify-between gap-4">
          <span className="t-2"><Roll>{v.name}</Roll></span>
          <span className="text-muted-foreground">{v.year ?? <Pending what="Year" />}</span>
        </span>
        <span className="mt-4 block aspect-[4/3] overflow-hidden rounded-card bg-card">
          {v.image ? (
            <img src={v.image} alt="" loading="lazy" className={cn("g-pic h-full w-full", v.imageKind === "slide" && v.slug !== "mk3" ? "bg-white object-contain" : "object-cover")} />
          ) : (
            <span className="g-pic flex h-full w-full items-center justify-center gap-6">
              <img src={PLACEHOLDER} alt="" loading="lazy" className="h-[74%] opacity-45" />
              <Pending what="Photo" />
            </span>
          )}
        </span>
        <span className="mt-4 flex flex-col text-muted-foreground">
          <span className="font-semibold text-foreground">{KIND[v.category]}</span>
          <span>{[v.engine, v.weight].filter(Boolean).join(", ") || <Pending what="Specifications" />}</span>
        </span>
      </button>
    </li>
  )
}

export default function Garage() {
  const main = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLUListElement>(null)
  const [tab, setTab] = useState<"all" | Category>("all")
  useReveal(main)
  const list = useMemo(() => VEHICLES.filter((v) => tab === "all" || v.category === tab), [tab])

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.set(".g-pic", { yPercent: -102 })
        ScrollTrigger.batch(".g-card", {
          start: "top 82%",
          once: true,
          onEnter: (cards) => gsap.to(cards.map((c) => c.querySelector(".g-pic")), { yPercent: 0, duration: 1.25, ease: EASE, stagger: 0.12, clearProps: "transform" }),
        })
      })
    },
    { scope: grid, dependencies: [tab], revertOnUpdate: true }
  )

  return (
    <div ref={main} className="lab lab-page sheet">
      <KartMorph title="Every MK since 2013" intro={`${VEHICLES.length} vehicles designed, built and raced by the team. Scroll, and the drawing becomes the kart.`} />

      <section className="relative pb-24 pt-[24svh] lg:pb-40 lg:pt-[34svh]" aria-label="Vehicles">
        <Motor />
        <Container className="relative">
          <h2 className="lines t-1 max-w-[14ch]">The ones that led to it</h2>
          <div role="tablist" aria-label="Vehicle category" className="reveal -ml-5 mt-10 flex flex-wrap gap-2 lg:mt-16">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn("min-h-11 rounded-base px-5 font-semibold transition-colors duration-200", tab === t ? "bg-foreground text-background" : "hover:bg-muted")}
              >
                {t === "all" ? "All vehicles" : CATEGORY_LABEL[t]}{" "}
                <span className="font-normal opacity-70">{t === "all" ? VEHICLES.length : VEHICLES.filter((v) => v.category === t).length}</span>
              </button>
            ))}
          </div>
          <ul ref={grid} className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-24">
            {list.map((v) => <Card key={v.slug} v={v} />)}
          </ul>
        </Container>
      </section>

      <Suspense fallback={null}>
        <SelectedVehicle />
      </Suspense>
    </div>
  )
}
