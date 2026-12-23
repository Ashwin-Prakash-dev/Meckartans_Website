"use client"

import { useRef, type ReactNode } from "react"

import { Outline, type Art } from "@/components/outline"
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion"
import { cn } from "@/lib/utils"

/** On wide screens a 1440:900 drawing covers the whole screen. */
export const COVER = "md:top-1/2 md:h-auto md:min-h-full md:w-full md:min-w-[160svh] md:-translate-x-1/2 md:-translate-y-1/2"

/** The same, but upright tablets keep the drawing below the words, as phones do. */
export const COVER_LANDSCAPE = "md:landscape:bottom-auto md:landscape:top-1/2 md:landscape:h-auto md:landscape:min-h-full md:landscape:w-full md:landscape:min-w-[160svh] md:landscape:-translate-x-1/2 md:landscape:-translate-y-1/2"

/**
 * The outline behind a page. It fills the opening screen, leans toward the pointer, and then stays behind the rest of
 * the page, faint and slowly turning as it scrolls. `place` sizes and positions it; the kart drawing is 512:690, all
 * others are drawn on a 1440:900 sheet (`COVER` lets one fill a wide screen). Children are drawn on the same sheet.
 */
export function Backdrop({ art, place, turn = 14, rest = 0.16, children }: { art: Art; place: string; turn?: number; rest?: number; children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const screen = { trigger: document.body, start: 0, end: () => window.innerHeight * 0.95, scrub: true }
        gsap.fromTo(".b-dim", { opacity: 1 }, { opacity: rest, ease: "none", scrollTrigger: screen })
        gsap.to(".b-turn", { rotation: turn, ease: "none", scrollTrigger: { trigger: document.body, start: 0, end: "max", scrub: 0.6 } })
        if (!window.matchMedia("(hover: hover)").matches) return
        const rx = gsap.quickTo(".b-lean", "rotationX", { duration: 1.1, ease: "power3" })
        const ry = gsap.quickTo(".b-lean", "rotationY", { duration: 1.1, ease: "power3" })
        const move = (e: PointerEvent) => {
          rx((0.5 - e.clientY / window.innerHeight) * 9)
          ry((e.clientX / window.innerWidth - 0.5) * 11)
        }
        window.addEventListener("pointermove", move, { passive: true })
        return () => window.removeEventListener("pointermove", move)
      })
      gsap.matchMedia().add("(prefers-reduced-motion: reduce)", () => {
        const dim = () => gsap.set(".b-dim", { opacity: window.scrollY > window.innerHeight * 0.5 ? rest : 1 })
        window.addEventListener("scroll", dim, { passive: true })
        return () => window.removeEventListener("scroll", dim)
      })
    },
    { scope: root }
  )
  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <div className="b-dim h-full w-full will-change-[opacity] [perspective:1400px]">
        <div className="b-lean h-full w-full">
          <div className="b-turn h-full w-full will-change-transform">
            <div className={cn("absolute", place)}>
              <Outline {...art} className="h-full w-full" />
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
