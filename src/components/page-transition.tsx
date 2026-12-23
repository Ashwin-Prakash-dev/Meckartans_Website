"use client"

// Route change. A slanted red edge sweeps up over the page with the next page's ground right behind it: black, or
// white for the garage. When the route is ready the sheet lifts in a single frame, because the page under it opens on
// the same colour; its outline starts to draw and the words follow.
// Links are caught in the capture phase: preventDefault() stops next/link's own navigation, and the route is pushed
// once the screen is covered. Same-page links, new tabs, downloads, other sites and reduced motion navigate as usual.
// The menu covers the screen by itself, so its links skip the sheet (components/nav.tsx).

import { useEffect, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"

import { gsap } from "@/lib/motion"
import { setCovered } from "@/lib/page-transition"

const COVER_S = 0.7
const FAILSAFE_MS = 8000 // lift anyway if the route never commits
const LAB = "/garage"

export function PageTransition() {
  const router = useRouter()
  const pathname = usePathname()
  const root = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const failsafe = useRef(0)

  const lift = () => {
    if (!busy.current) return
    busy.current = false
    window.clearTimeout(failsafe.current)
    gsap.set(root.current, { visibility: "hidden" })
    setCovered(false) // the new page's entrances play now
  }

  const start = (href: string, path: string) => {
    const el = root.current
    if (!el) return void router.push(href)
    const [edge, ground] = el.children
    busy.current = true
    setCovered(true)
    ground.classList.toggle("lab", path === LAB)
    ground.classList.toggle("ink", path !== LAB)
    router.prefetch(href)
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("ground", { detail: path !== LAB })), COVER_S * 800)
    gsap
      .timeline({
        onComplete: () => {
          failsafe.current = window.setTimeout(lift, FAILSAFE_MS)
          router.push(href)
        },
      })
      .set(el, { visibility: "visible" })
      .fromTo(edge, { yPercent: 112 }, { yPercent: 0, duration: COVER_S, ease: "power3.inOut" }, 0)
      .fromTo(ground, { yPercent: 112 }, { yPercent: 0, duration: COVER_S, ease: "power3.inOut" }, 0.09)
  }

  // the route has committed: give it a moment to paint and RouteScroll to reset the scroll
  useEffect(() => {
    const id = window.setTimeout(lift, 90)
    return () => window.clearTimeout(id)
  }, [pathname])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.("a")
      if (!(a instanceof HTMLAnchorElement) || !a.href || a.closest("dialog")) return
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
      e.preventDefault()
      if (!busy.current) start(url.pathname + url.search + url.hash, url.pathname)
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  })

  useEffect(() => () => window.clearTimeout(failsafe.current), [])

  const sheet = "absolute -inset-x-[5vw] -inset-y-[14vh] -skew-y-3"
  return (
    <div ref={root} aria-hidden className="pointer-events-none invisible fixed inset-0 z-30 overflow-hidden">
      <div className={`${sheet} bg-accent`} />
      <div className={sheet} />
    </div>
  )
}
