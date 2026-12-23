"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { NAV, SITE } from "@/content/site"
import { SOCIAL_LINKS } from "@/components/footer"
import { useLenis } from "@/components/smooth-scroll"
import { Roll } from "@/components/ui"
import { EASE, gsap, useGSAP } from "@/lib/motion"
import { setCovered } from "@/lib/page-transition"
import { cn, SHELL } from "@/lib/utils"

/** Scrolls to the footer contact block from any page. */
export function useGoContact() {
  const lenis = useLenis()
  return (e?: React.MouseEvent) => {
    e?.preventDefault()
    const el = document.getElementById("contact")
    if (!el) return
    if (lenis) lenis.scrollTo(el, { duration: 1.4 })
    else el.scrollIntoView()
  }
}

const Logo = ({ dark }: { dark: boolean }) => (
  <img src={`/media/brand/logo-${dark ? "light" : "dark"}.png`} alt={SITE.name} width={605} height={449} className="h-12 w-auto sm:h-14" />
)

export function Nav() {
  const bar = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const [dark, setDark] = useState(true)
  const pathname = usePathname()
  const goContact = useGoContact()

  // Clear over the top of a page, on its own ground once scrolled. Leaves on the way down, returns on the way up,
  // and takes the light or dark colours of whatever is under it.
  useEffect(() => {
    let last = window.scrollY
    let hidden = false
    let queued = 0
    const look = () => {
      queued = 0
      const y = window.scrollY
      const hide = y > last && y > 240
      if (Math.abs(y - last) > 3 && hide !== hidden) {
        hidden = hide
        gsap.to(bar.current, { yPercent: hide ? -105 : 0, duration: 0.55, ease: EASE, overwrite: true })
      }
      last = y
      setSolid(y > 60)
      const under = document.elementsFromPoint(window.innerWidth / 2, 40).find((e) => !bar.current?.contains(e) && !e.closest("dialog"))
      // behind the open menu nothing can be found: keep the colours the page starts with
      if (under) setDark(under.closest(".lab, .ink, .flag")?.classList.contains("lab") !== true)
    }
    const on = () => (queued ||= requestAnimationFrame(look))
    setDark(pathname !== "/garage")
    look()
    const later = [120, 700].map((ms) => window.setTimeout(on, ms)) // a new page has just been put in
    window.addEventListener("scroll", on, { passive: true })
    const ground = (e: Event) => (setSolid(false), setDark((e as CustomEvent<boolean>).detail)) // the transition sheet is passing under
    window.addEventListener("ground", ground)
    return () => {
      window.removeEventListener("ground", ground)
      window.removeEventListener("scroll", on)
      later.forEach(clearTimeout)
      cancelAnimationFrame(queued)
    }
  }, [pathname])

  return (
    <>
      <header
        ref={bar}
        onFocusCapture={() => gsap.to(bar.current, { yPercent: 0, duration: 0.3 })}
        className={cn("fixed inset-x-0 top-0 z-50 text-foreground transition-[background-color] duration-300", !dark && "lab")}
        style={{ backgroundColor: solid ? "var(--ds-color-background)" : "transparent" }}
      >
        <div className={cn(SHELL, "flex h-20 items-center justify-between gap-6 sm:h-24")}>
          <Link href="/" aria-label={`${SITE.name}, home`} className="shrink-0">
            <Logo dark={dark} />
          </Link>
          <div className="flex items-center gap-6 sm:gap-8">
            <Link href="/support" className="link link-quiet hidden font-semibold sm:inline">Support us</Link>
            <a href="#contact" onClick={goContact} className="link link-quiet hidden font-semibold sm:inline">Contact</a>
            <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="btn roll-on min-h-12 px-6">
              <Roll>Menu</Roll>
            </button>
          </div>
        </div>
      </header>
      {open && <FullMenu onClosed={() => setOpen(false)} />}
    </>
  )
}

const PREVIEW: Record<string, string> = {
  "/about": "/media/gallery/18-l.webp",
  "/team": "/media/hero/home-2.webp",
  "/gallery": "/media/gallery/168-l.webp",
  "/garage": "/media/vehicles/mk8.webp",
  "/achievements": "/media/hero/achievements.webp",
  "/support": "/media/hero/support.webp",
  "#contact": "/media/gallery/69-l.webp",
}

/**
 * Full-screen menu. A native modal <dialog>, so focus stays inside and Esc works without extra code.
 * The clip-path opening follows "Immersive Full Screen Navigation" (21st.dev 27229), rebuilt here.
 */
function FullMenu({ onClosed }: { onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const lenis = useLenis()
  const router = useRouter()
  const pathname = usePathname()
  const from = useRef(pathname)
  const leaving = useRef(false)
  const [active, setActive] = useState(() => Math.max(0, NAV.findIndex((n) => n.to === pathname)))
  const goContact = useGoContact()

  const { contextSafe } = useGSAP(
    () => {
      const d = dialog.current!
      if (!d.open) d.showModal()
      lenis?.stop()
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (calm) return
      gsap
        .timeline({ defaults: { ease: EASE } })
        .fromTo(d, { clipPath: "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)" }, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", duration: 0.8, ease: "power4.inOut" })
        .from(".m-line > *", { yPercent: 110, duration: 1, stagger: 0.045 }, 0.42)
        .from(".m-fade", { opacity: 0, duration: 0.7, stagger: 0.08 }, 0.7)
    },
    { scope: dialog }
  )

  const close = contextSafe((then?: () => void) => {
    if (leaving.current && !then) return
    const d = dialog.current
    if (!d) return
    const done = () => {
      d.close()
      lenis?.start()
      then?.()
      onClosed()
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done()
    gsap.killTweensOf(d)
    gsap.fromTo(d, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)" }, { clipPath: "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)", duration: 0.7, ease: "power4.inOut", onComplete: done })
  })

  // The menu already covers the screen, so the page changes under it and it closes onto the new one.
  const visit = (e: React.MouseEvent, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (leaving.current) return
    if (to === pathname) return close()
    leaving.current = true
    setCovered(true)
    router.push(to)
  }
  useEffect(() => {
    if (from.current === pathname) return
    const id = window.setTimeout(() => {
      setCovered(false)
      close(() => {})
    }, 120)
    return () => window.clearTimeout(id)
  }, [pathname])
  useEffect(() => () => { if (leaving.current) setCovered(false) }, [])

  return (
    <dialog
      ref={dialog}
      aria-label="Menu"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      data-lenis-prevent
      className="ink fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain p-0"
    >
      <div className={cn(SHELL, "flex min-h-full flex-col")}>
        <div className="flex h-20 shrink-0 items-center justify-between sm:h-24">
          <Link href="/" onClick={(e) => visit(e, "/")} aria-label={`${SITE.name}, home`}>
            <Logo dark />
          </Link>
          <button type="button" onClick={() => close()} className="btn roll-on min-h-12 px-6">
            <Roll>Close</Roll>
          </button>
        </div>
        <div className="grid flex-1 items-center gap-10 py-6 lg:grid-cols-12">
          <nav aria-label="Primary" className="lg:col-span-7">
            <ul className="flex flex-col">
              {NAV.map((n, i) => (
                <li key={n.to} className="m-line overflow-hidden">
                  <a
                    href={n.to}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={(e) => (n.to.startsWith("#") ? (e.preventDefault(), close(() => goContact())) : visit(e, n.to))}
                    aria-current={pathname === n.to ? "page" : undefined}
                    className={cn("roll-on wide block py-[0.09em] text-[clamp(2.1rem,min(6vw,8.6vh),6.2rem)] font-[640] leading-[1.02] tracking-[-0.04em] transition-colors duration-300", i === active ? "text-foreground" : "text-foreground lg:text-muted-foreground/70")}
                  >
                    <Roll>{n.label}</Roll>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="m-fade relative hidden aspect-[4/5] max-h-[62vh] w-full overflow-hidden rounded-card lg:col-span-4 lg:col-start-9 lg:block" aria-hidden>
            {NAV.map((n, i) => (
              <img
                key={n.to}
                src={PREVIEW[n.to]}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out-expo"
                style={{ transform: `translateY(${i === active ? 0 : i < active ? -101 : 101}%)` }}
              />
            ))}
          </div>
        </div>
        <div className="m-fade flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 pb-8 pt-2 text-muted-foreground">
          <p>{NAV[active].blurb}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.label}>
                <a href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="link link-quiet text-foreground">{s.label}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  )
}
