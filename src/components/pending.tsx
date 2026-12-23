import { cn } from "@/lib/utils"

/**
 * Marks content the team hasn't supplied yet. Visible on purpose so reviewers see every gap
 * (all of them are listed in CONTENT-NEEDED.md). Set SHOW_PENDING = false to hide the markers instead.
 */
export const SHOW_PENDING = true

export function Pending({ what, className }: { what?: string; className?: string }) {
  if (!SHOW_PENDING) return null
  return (
    <span className={cn("t-small inline-block w-fit rounded-base border border-dashed border-muted-foreground/70 px-2 py-0.5 font-normal tracking-normal text-muted-foreground [font-stretch:100%]", className)}>
      {what ? `${what} to be added` : "To be added"}
    </span>
  )
}

/** Value or a Pending marker. */
export function Val({ v, what, className }: { v: string | null | undefined; what?: string; className?: string }) {
  return v ? <span className={className}>{v}</span> : <Pending what={what} />
}
