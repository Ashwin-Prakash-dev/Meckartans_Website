import type { ReactNode } from "react"

import { cn, SHELL } from "@/lib/utils"

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn(SHELL, className)}>{children}</div>
}

/** A word that rolls over to a copy of itself while its link or button (.roll-on) is hovered. */
export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden>{children}</span>
    </span>
  )
}

/** Heading on the left, supporting text on the right. */
export function Head({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid items-end gap-x-10 gap-y-6 lg:grid-cols-12", className)}>
      <h2 className="lines t-1 lg:col-span-8">{title}</h2>
      {children && <div className="reveal t-lead max-w-[38ch] text-muted-foreground lg:col-span-4 lg:justify-self-end">{children}</div>}
    </div>
  )
}
