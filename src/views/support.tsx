"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy } from "lucide-react"

import { SITE } from "@/content/site"
import { BANK, CROWDFUNDING, SPONSORSHIP } from "@/content/support"
import { Backdrop } from "@/components/backdrop"
import { helmet } from "@/content/art/helmet"
import { Outline } from "@/components/outline"
import { Pending } from "@/components/pending"
import { Container, Head, Roll } from "@/components/ui"
import { gsap, useReveal } from "@/lib/motion"

function CopyRow({ label, value }: { label: string; value: string | null }) {
  const [done, setDone] = useState(false)
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 border-b border-border py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-2 font-semibold">
        {value ? (
          <>
            <span className="[overflow-wrap:anywhere]">{value}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(value)
                setDone(true)
                setTimeout(() => setDone(false), 1200)
              }}
              className="flex size-11 items-center justify-center rounded-base hover:bg-muted"
              aria-label={done ? `${label} copied` : `Copy ${label}`}
            >
              {done ? <Check className="size-4" /> : <Copy className="size-4" />}
            </button>
          </>
        ) : (
          <Pending />
        )}
      </dd>
    </div>
  )
}

/** The helmet draws itself, then its eye line follows the pointer. */
/** The helmet on its sheet; the red eye line follows the pointer up and down. */
function Helmet() {
  const eye = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!eye.current || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
    const turn = gsap.quickTo(eye.current, "rotation", { duration: 0.9, ease: "power3" })
    const move = (e: PointerEvent) => turn((0.5 - e.clientY / window.innerHeight) * 26)
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [])
  // a 1440 x 900 sheet that covers the screen; narrow screens see its right half, above the words
  return (
    <Backdrop art={helmet} turn={7} place="left-1/2 top-0 aspect-[16/10] h-[62svh] -translate-x-[73%] md:h-auto md:min-h-full md:w-full md:min-w-[160svh] md:-translate-x-1/2">
      <div className="absolute inset-0 opacity-60"><Outline strokes={helmet.strokes} layer="track" viewBox="0 0 1440 900" className="h-full w-full" /></div>
      <div ref={eye} className="absolute inset-0 origin-[65.18%_48.1%]"><Outline strokes={helmet.strokes} layer="guide" viewBox="0 0 1440 900" className="h-full w-full" /></div>
    </Backdrop>
  )
}

function Hero() {
  return (
    <section className="sheet h-svh min-h-[40rem]">
      <Container className="absolute inset-x-0 bottom-0 pb-10 md:pb-16">
        <h1 className="lines t-1 max-w-[8ch]">Fuel the next MK</h1>
        <p className="reveal t-lead mt-6 max-w-[42ch]">Every vehicle is designed, fabricated and tested by students. Back the journey through crowdfunding, or partner with us as a sponsor.</p>
        <div className="reveal mt-8 flex flex-wrap gap-3">
          <a href="#journey" className="btn btn-red roll-on"><Roll>Support our journey</Roll></a>
          <a href="#sponsorship" className="btn btn-line roll-on"><Roll>Sponsorship portal</Roll></a>
        </div>
      </Container>
    </section>
  )
}

export default function Support() {
  const main = useRef<HTMLDivElement>(null)
  useReveal(main)
  const mail = `mailto:${SITE.email}?subject=${encodeURIComponent(SPONSORSHIP.mailSubject)}`

  return (
    <div ref={main}>
      <Helmet />
      <Hero />

      <section id="journey" className="sheet py-24 lg:py-40">
        <Container>
          <Head title="Join the drive">{CROWDFUNDING.pitch}</Head>
          <div className="mt-14 grid gap-x-10 gap-y-14 lg:mt-20 lg:grid-cols-12">
            <div className="ink wipe relative aspect-video self-start overflow-hidden rounded-card lg:col-span-7">
              {CROWDFUNDING.cfrVideoUrl ? (
                CROWDFUNDING.cfrVideoUrl.includes("youtube") ? (
                  <iframe src={CROWDFUNDING.cfrVideoUrl} title="Team Meckartans CFR video" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" />
                ) : (
                  <video src={CROWDFUNDING.cfrVideoUrl} poster="/media/gallery-reel-poster.jpg" controls playsInline className="h-full w-full object-cover" />
                )
              ) : (
                <>
                  <img src="/media/gallery-reel-poster.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="scrim absolute inset-0" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 p-6">
                    <p className="t-3">Team CFR video</p>
                    <Pending what="Video" className="border-foreground/60 text-foreground" />
                  </div>
                </>
              )}
            </div>
            <div className="flex flex-col gap-14 lg:col-span-5">
              <div className="reveal">
                <h3 className="t-3">Crowdfunding</h3>
                <p className="mt-3 max-w-[48ch] text-muted-foreground">Contribute through our crowdfunding campaign. Every contribution goes into building and racing the next vehicle.</p>
                <div className="mt-5">
                  {CROWDFUNDING.campaignUrl ? (
                    <a href={CROWDFUNDING.campaignUrl} target="_blank" rel="noreferrer" className="btn btn-red roll-on"><Roll>Back our team</Roll></a>
                  ) : (
                    <Pending what="Campaign link" />
                  )}
                </div>
              </div>
              <div className="reveal">
                <h3 className="t-3">Bank transfer</h3>
                <dl className="mt-4 border-t border-border">
                  {BANK.map((b) => <CopyRow key={b.label} label={b.label} value={b.value} />)}
                </dl>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section id="sponsorship" className="sheet flag py-24 lg:py-36">
        <Container className="grid items-end gap-x-10 gap-y-14 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <h2 className="lines t-1">Partner with Meckartans</h2>
            <p className="reveal t-lead mt-8 max-w-[40ch]">Your brand on our vehicles, kit and channels, at national student motorsport events. Get in touch with the sponsorship wing.</p>
            <a href={mail} className="btn btn-red roll-on reveal mt-10 max-w-full"><Roll>Email the sponsorship wing</Roll></a>
            <p className="reveal mt-3 [overflow-wrap:anywhere]">{SITE.email}</p>
          </div>
          {/* the panels a sponsor's name goes on */}
          <div className="lab wipe min-w-0 overflow-hidden rounded-card lg:col-span-5">
            <img src="/media/kart/mke3-side.webp" alt="The MK E3 kart from the side, showing its bodywork panels" loading="lazy" className="aspect-[5/4] w-full object-cover object-[50%_70%]" />
          </div>
        </Container>
      </section>

      <section className="sheet py-20 lg:py-28">
        <Container className="grid gap-x-10 gap-y-14 md:grid-cols-3">
          <div className="reveal min-w-0">
            <h3 className="t-3">Sponsorship wing</h3>
            <ul className="mt-5 flex flex-col gap-6">
              {SPONSORSHIP.wing.map((p) => (
                <li key={p.role} className="flex flex-col items-start gap-1.5">
                  <p className="text-muted-foreground">{p.role}</p>
                  <p className="font-semibold">{p.name ?? <Pending what="Name" />}</p>
                  {p.phone ? <a href={`tel:${p.phone}`} className="link">{p.phone}</a> : <Pending what="Phone" />}
                  {p.email && <a href={`mailto:${p.email}`} className="link">{p.email}</a>}
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal min-w-0">
            <h3 className="t-3">Brochure</h3>
            <p className="mt-5 max-w-[36ch] text-muted-foreground">Download the sponsorship brochure, or write to us and we’ll send the current deck.</p>
            <div className="mt-5">
              {SPONSORSHIP.brochureUrl ? <a href={SPONSORSHIP.brochureUrl} download className="btn roll-on"><Roll>Brochure (PDF)</Roll></a> : <Pending what="Brochure PDF" />}
            </div>
          </div>
          <div className="reveal min-w-0">
            <h3 className="t-3">Our sponsors</h3>
            {SPONSORSHIP.history.length ? (
              <ul className="mt-5 grid grid-cols-2 gap-3">
                {SPONSORSHIP.history.map((s) => (
                  <li key={s.name} className="flex aspect-[3/2] items-center justify-center rounded-card bg-card p-4 text-center">
                    {s.logo ? <img src={s.logo} alt={s.name} className="max-h-full" /> : s.name}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="mt-5 text-muted-foreground">Sponsor history, season by season.</p>
                <Pending what="Sponsor list and logos" className="mt-5" />
              </>
            )}
          </div>
        </Container>
      </section>
    </div>
  )
}
