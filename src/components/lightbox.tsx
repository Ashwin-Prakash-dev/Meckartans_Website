"use client"

import { useCallback, useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

import { useLenis } from "@/components/smooth-scroll"
import { EASE, gsap, MOTION_OK } from "@/lib/motion"

export type LightboxItem = { src: string; alt: string; caption?: string; w?: number; h?: number }

/** Full-screen viewer with Previous / Next / Close (brief p.7). Keyboard: arrows and Esc. Touch: swipe. */
export function Lightbox({ items, index, onIndex, onClose }: { items: LightboxItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const lenis = useLenis()
  const dialog = useRef<HTMLDialogElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const touch = useRef<number | null>(null)
  const item = items[index]
  const prev = useCallback(() => onIndex((index - 1 + items.length) % items.length), [index, items.length, onIndex])
  const next = useCallback(() => onIndex((index + 1) % items.length), [index, items.length, onIndex])

  // a modal dialog keeps focus inside, closes on Esc and gives focus back to the photo that opened it
  useEffect(() => {
    const d = dialog.current
    const opener = document.activeElement
    if (d && !d.open) d.showModal()
    lenis?.stop()
    return () => {
      d?.close()
      if (!document.querySelector("dialog[open]")) lenis?.start()
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [lenis])

  useEffect(() => {
    if (img.current && window.matchMedia(MOTION_OK).matches) gsap.fromTo(img.current, { opacity: 0, scale: 0.98 }, { opacity: 1, scale: 1, duration: 0.5, ease: EASE })
    // warm the neighbours
    ;[items[(index + 1) % items.length], items[(index - 1 + items.length) % items.length]].forEach((n) => {
      if (n) new Image().src = n.src
    })
  }, [index, items])

  if (!item) return null
  const btn = "flex size-12 items-center justify-center rounded-base bg-card text-foreground transition-colors duration-200 hover:bg-accent hover:text-on-accent"

  return (
    <dialog
      ref={dialog}
      aria-label="Image viewer"
      data-lenis-prevent
      className="ink fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none p-0 backdrop:bg-transparent"
      onCancel={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev()
        else if (e.key === "ArrowRight") next()
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return
        const dx = e.changedTouches[0].clientX - touch.current
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)()
        touch.current = null
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-6 px-(--gutter) py-5">
          <p>
            <span className="font-semibold">{item.caption}</span>
            <span className="ml-4 text-muted-foreground">{index + 1} of {items.length}</span>
          </p>
          <button type="button" autoFocus onClick={onClose} className={btn} aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center px-(--gutter)" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <img ref={img} key={item.src} src={item.src} alt={item.alt} width={item.w} height={item.h} className="h-auto max-h-full w-auto max-w-full rounded-card object-contain" />
        </div>
        <div className="flex justify-center gap-2 py-5">
          <button type="button" onClick={prev} className={btn} aria-label="Previous image"><ChevronLeft className="size-6" /></button>
          <button type="button" onClick={next} className={btn} aria-label="Next image"><ChevronRight className="size-6" /></button>
        </div>
      </div>
    </dialog>
  )
}
