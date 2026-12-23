import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"

import { whenRevealed } from "@/lib/page-transition"

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

// GSAP can't read the CSS cubic-bézier tokens; expo.out matches --ds-motion-ease-out.
export const EASE = "expo.out"
// On the opening screen the outline is drawn first and the words follow this much later (seconds).
const LEAD = 0.55
export const MOTION_OK = "(prefers-reduced-motion: no-preference)"

/**
 * Entrances for everything inside `scope`, each played once as it scrolls into view:
 *   .lines   headings: every measured line rises out of its own mask (re-split when the width changes)
 *   .wipe    pictures: uncovered from the bottom edge while the picture inside settles
 *   .reveal  the rest: a short rise
 * Reduced motion: nothing moves, everything is simply there. After a route change they wait for the sheet to lift.
 */
export function useReveal(scope: React.RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useGSAP(
    (_, contextSafe) =>
      whenRevealed(
        contextSafe!(() => {
          gsap.matchMedia().add(MOTION_OK, () => {
            const all = (q: string) => gsap.utils.toArray<HTMLElement>(q, scope.current)
            // anything already on screen plays at once: near the bottom edge it might never reach its trigger line
            const seen = (el: Element) => el.getBoundingClientRect().top < window.innerHeight && el.getBoundingClientRect().bottom > 0

            all(".lines").forEach((el) => {
              SplitText.create(el, {
                type: "lines",
                mask: "lines",
                linesClass: "ln",
                autoSplit: true,
                onSplit: (self) => {
                  gsap.set(el, { visibility: "visible" })
                  return gsap.from(self.lines, {
                    yPercent: 112, duration: 1.25, ease: EASE, stagger: 0.09, delay: Number(el.dataset.delay ?? 0) + (seen(el) ? LEAD : 0),
                    scrollTrigger: seen(el) ? undefined : { trigger: el, start: "top 90%", once: true },
                  })
                },
              })
            })

            all(".wipe").forEach((el) => {
              const tl = gsap.timeline({ defaults: { duration: 1.3, ease: EASE }, scrollTrigger: seen(el) ? undefined : { trigger: el, start: "top 88%", once: true } })
              tl.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", clearProps: "clipPath" })
              const pic = el.querySelector("img, video")
              if (pic) tl.from(pic, { scale: 1.18, duration: 1.7 }, 0)
              tl.add(() => el.classList.remove("wipe"))
            })

            const rest = all(".reveal")
            gsap.set(rest, { opacity: 0, y: 22 })
            const rise = (els: Element[], delay = 0) => gsap.to(els, { opacity: 1, y: 0, duration: 0.95, ease: EASE, stagger: 0.07, delay, overwrite: true })
            rise(rest.filter(seen), LEAD + 0.35)
            ScrollTrigger.batch(rest.filter((el) => !seen(el)), {
              start: "top 92%",
              once: true,
              onEnter: (batch) => rise(batch),
            })
          })
        })
      ),
    { scope, dependencies: deps, revertOnUpdate: true }
  )
}

export { gsap, ScrollTrigger, useGSAP }
