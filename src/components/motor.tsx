"use client"

import { useEffect, useRef, useState } from "react"

import { Outline, type Art } from "@/components/outline"
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion"

const REST = 0.2 // strength once the words and cards are over it

/**
 * The MK E3's motor, cut open, behind the garage's list of vehicles. Put it first in a `relative` section: it draws
 * itself as the section arrives, then stays pinned to the screen, faint, while the list scrolls over it. The drawing is
 * fetched on the way down.
 */
export function Motor() {
  const root = useRef<HTMLDivElement>(null)
  const [art, setArt] = useState<Art | null>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = root.current!
    const fetching = new IntersectionObserver(([e]) => e.isIntersecting && (fetching.disconnect(), import("@/content/art/motor").then((m) => setArt(m.motor))), { rootMargin: "150% 0px" })
    const drawing = new IntersectionObserver(([e]) => e.isIntersecting && (drawing.disconnect(), setSeen(true)), { rootMargin: "0px 0px -22% 0px" })
    fetching.observe(el)
    drawing.observe(el)
    return () => {
      fetching.disconnect()
      drawing.disconnect()
    }
  }, [])

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const small = window.innerWidth < 768 // the words come over it sooner there
        gsap.fromTo(".m-dim", { opacity: 1 }, { opacity: REST, ease: "none", scrollTrigger: { trigger: root.current, start: small ? "top 68%" : "top 40%", end: small ? "top 32%" : "top 0%", scrub: true } })
        gsap.fromTo(".m-turn", { rotation: -1.5 }, { rotation: 5, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } })
      })
    },
    { scope: root }
  )

  return (
    <div ref={root} className="pointer-events-none absolute inset-0" aria-hidden>
      <div className="sticky top-0 h-svh overflow-hidden [mask-image:linear-gradient(transparent,black_16%,black_88%,transparent)]">
        <div className="m-dim h-full w-full will-change-[opacity]" style={{ opacity: REST }}>
          <div className="m-turn h-full w-full will-change-transform">
            <div className="absolute left-1/2 top-1/2 aspect-[16/10] h-[66svh] -translate-x-[62%] -translate-y-1/2 md:h-auto md:min-h-[106%] md:w-[106%] md:min-w-[170svh] md:-translate-x-1/2">
              {art && seen && <Outline {...art} className="h-full w-full" />}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
