import type { CSSProperties } from "react"

import { Lights } from "@/components/lights"
import { cn } from "@/lib/utils"

export type Stroke = { d: string; w: number; o: number; red: boolean; fill: boolean; len: number; t: number; layer?: string }
export type Run = { d: string; len: number }
/** A drawing with everything needed to show it; the ones the site uses are in src/content/art. */
export type Art = { strokes: Stroke[]; runs: Run[]; viewBox: string; weight: number; layer?: string }

/**
 * A line drawing that is drawn stroke by stroke, then keeps a light running along its long outlines.
 * The drawing itself is CSS (globals.css, "outlines"), so it starts with the first paint, before any script has loaded.
 * Data: scripts/build_drawings.py (strokes) and scripts/build_runs.py (runs).
 */
export function Outline({ strokes, runs, viewBox, layer, weight = 1, className }: { strokes: Stroke[]; runs?: Run[]; viewBox: string; layer?: string; weight?: number; className?: string }) {
  const fine = strokes.filter((s) => s.layer === "fine") // small detail, swept in as one picture
  return (
    <div className={cn("outline-art", className)} aria-hidden>
      <svg viewBox={viewBox} className="draw" focusable="false">
        {strokes.map((s, i) =>
          s.layer === "fine" || (layer && s.layer !== layer) ? null : (
            <path key={i} d={s.d} className={cn(s.red && "red", s.fill && "solid")} strokeWidth={s.w * weight} opacity={s.o} style={(s.fill ? (s.t < 1 ? { "--t": s.t } : undefined) : ({ "--len": s.len, "--t": s.t } as object)) as CSSProperties | undefined} />
          )
        )}
      </svg>
      {fine.length > 0 && (
        <div className="fine absolute inset-0">
          <svg viewBox={viewBox} focusable="false">
            {fine.map((s, i) => <path key={i} d={s.d} className={s.red ? "red" : undefined} strokeWidth={s.w * weight} opacity={s.o} />)}
          </svg>
        </div>
      )}
      {runs && <Lights runs={runs} viewBox={viewBox} weight={weight} />}
    </div>
  )
}
