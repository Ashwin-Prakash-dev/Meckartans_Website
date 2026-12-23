"use client"

import { useEffect, useRef } from "react"

import { gsap } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A picture that travels with the pointer over a list, sliding to the row being pointed at.
 * Behaviour after "Hover Image Reveal" (21st.dev 55282), rebuilt on GSAP. Mouse only; decorative.
 */
export function CursorPreview({ images, active, className }: { images: (string | null)[]; active: number | null; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const last = useRef(0)
  const shown = active !== null && !!images[active]
  if (active !== null) last.current = active
  const at = last.current

  useEffect(() => {
    if (!box.current || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
    const x = gsap.quickTo(box.current, "x", { duration: 0.7, ease: "power3" })
    const y = gsap.quickTo(box.current, "y", { duration: 0.7, ease: "power3" })
    const move = (e: PointerEvent) => {
      // keep it on screen, on whichever side of the pointer has room
      const right = e.clientX < window.innerWidth * 0.62
      x(e.clientX + (right ? 210 : -210))
      y(Math.min(Math.max(e.clientY, 150), window.innerHeight - 150))
    }
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [])

  return (
    <div ref={box} aria-hidden className={cn("pointer-events-none fixed left-0 top-0 z-40 hidden h-60 w-80 -translate-x-1/2 -translate-y-1/2 [@media(hover:hover)]:lg:block", className)}>
      <div className="relative h-full w-full overflow-hidden rounded-card transition-[opacity,transform] duration-500 ease-out-expo" style={{ opacity: shown ? 1 : 0, transform: shown ? "none" : "scale(0.86)" }}>
        {images.map((src, i) =>
          src ? (
            <img key={i} src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-600 ease-out-expo" style={{ transform: `translateY(${i === at ? 0 : i < at ? -101 : 101}%)` }} />
          ) : null
        )}
      </div>
    </div>
  )
}
