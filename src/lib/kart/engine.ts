// The garage's opening: the page's line drawing of a kart becomes the 3D kart as the page scrolls.
//   1  the drawing on the page is swapped for the same drawing as geometry, lying on the floor (lines.ts)
//   2  still seen from straight above, the real kart spreads out of those lines, from the nose to the tail, and swells from
//      flat to its full height while the lines thin away
//   3  the camera comes down and round to the studio view
//   4  the kart can be turned and tilted; its front wheels follow the pointer
// Everything is a function of one number, the scroll through the section, so it runs backwards just as well.

import * as THREE from "three"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

import type { Stroke } from "@/components/outline"
import { LOOK_X, Lines, UNITS } from "./lines"
import { Studio } from "./studio"

const { clamp, lerp } = THREE.MathUtils
const RAD = Math.PI / 180
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1)
const soft = (t: number) => t * t * (3 - 2 * t)
const glide = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** Below this width the words go above and below the kart instead of beside it. */
const NARROW = 860
/** Metres of floor from the top to the bottom of the screen while the drawing lies flat. kart-morph.tsx sizes the page's drawing to match. */
export const FLAT = { tall: 2.42, wide: 1.6 }

/** Measured fit of the model to the drawing: where it stands on the floor plan, its size, and how its front wheels are turned. */
const FIT = { x: -0.02, z: 0.045, size: 0.99, steer: 0.32 }

export class KartMorph {
  private studio: Studio
  private lines: Lines | null = null
  private hubs: { o: THREE.Object3D; spin: THREE.Object3D; yaw: number }[] = []
  private raf = 0
  private prev = 0
  private avg = 16
  private p = 0
  private W = 1
  private H = 1
  private was = ""
  private steered = 0
  private lean = { x: 0, y: 0, tx: 0, ty: 0 }
  private turn = { v: 0, to: 0, speed: 0, held: false, tilt: 0, up: 0 }
  private calm = matchMedia("(prefers-reduced-motion: reduce)")
  private off: (() => void)[] = []

  /** swap: true while this canvas shows the kart, false while the page's own drawing should. */
  constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, private track: HTMLElement, private box: HTMLElement, private swap: (on: boolean) => void) {
    const small = matchMedia("(pointer: coarse)").matches
    this.studio = new Studio(canvas, gl, small ? 40 : 96, small ? 1.35 : 1.5)
    if (matchMedia("(hover: hover)").matches) {
      const move = (e: PointerEvent) => {
        this.lean.tx = (e.clientX / innerWidth) * 2 - 1
        this.lean.ty = (e.clientY / innerHeight) * 2 - 1
      }
      addEventListener("pointermove", move, { passive: true })
      this.off.push(() => removeEventListener("pointermove", move))
    }
  }

  async load(file: ArrayBuffer, light: ArrayBuffer, strokes: Stroke[]) {
    const { studio } = this
    await studio.lit(light)
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, "")
    const root = gltf.scene
    const minor = ["zinc", "steel", "blackOxide", "panelBack", "panelEdge", "chrome"]
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const m = o.material as THREE.MeshPhysicalMaterial
      o.castShadow = o.receiveShadow = true
      m.shadowSide = THREE.DoubleSide
      if (m.map) m.map.anisotropy = 8
      // softer gloss on the panels: the studio lights would wash out the livery
      if (["podRight", "podLeft", "nose", "nassau"].includes(m.name)) Object.assign(m, { clearcoat: 0.12, clearcoatRoughness: 0.5, specularIntensity: 0.45 })
      if (minor.includes(m.name)) studio.minor.push(o)
    })
    for (const n of ["front_right", "front_left"]) {
      const o = root.getObjectByName(n)
      const spin = root.getObjectByName(`${n}_spin`)
      if (o && spin) this.hubs.push({ o, spin, yaw: o.rotation.y })
    }
    if (studio.dead) return
    studio.root.add(root)
    studio.root.position.set(FIT.x, 0, FIT.z)
    studio.root.scale.setScalar(FIT.size)
    this.steer(FIT.steer)
    studio.scene.updateMatrixWorld()
    this.lines = new Lines(strokes, studio.heights())
    studio.near = this.lines.near
    studio.over = this.lines.scene
    this.measure()
    // compile and upload ahead of the first frame, so nothing stutters halfway
    this.apply(1)
    await studio.warm()
    for (const p of [1, 0.25]) {
      if (studio.dead) return
      this.apply(p)
      studio.drawLive()
      await studio.done()
    }
    if (studio.dead) return
    // the canvas shows its last picture for a moment when it first appears: leave the flat drawing on it
    this.apply(0)
    studio.drawLive(false)
    this.prev = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  /** Drag to turn, and with a mouse to tilt, in pixels. */
  drag(dx: number, dy = 0) {
    this.turn.tilt = clamp(this.turn.tilt + dy * 0.22, -7, 72)
    this.turn.to += dx * 0.35
    this.turn.speed = dx * 0.35
  }
  hold(on: boolean) {
    this.turn.held = on
    if (on) this.turn.speed = 0
  }
  /** One step round, for the keyboard. */
  nudge(dir: number) {
    this.turn.to += dir * 30
  }

  private measure() {
    const w = this.box.clientWidth
    const h = this.box.clientHeight
    if (w === this.W && h === this.H) return
    this.W = w
    this.H = h
    this.studio.resize(w, h)
    this.was = ""
  }

  /** Puts everything where it belongs at p, the share of the section scrolled. */
  private apply(p: number, time = 0) {
    const { studio, W, H, lean, turn } = this
    const narrow = W < NARROW
    const k = glide(part(p, 0.42, 0.82))
    const live = soft(part(p, 0.86, 0.96)) // how much the pointer has a say
    const flat = Math.max(FLAT.tall, (FLAT.wide * H) / W)
    const real = Math.max(narrow ? 2.3 : 1.95, 2.02 / ((W / H) * (narrow ? 0.94 : 0.72)))
    // steps back while the kart turns side on across a narrow screen, and when it is tilted up
    const size = lerp(flat, real, k) * (narrow ? 1 + 0.3 * Math.sin(Math.PI * k) : 1) * (1 + 0.36 * clamp(turn.up / 72, 0, 1) * live)
    const yaw = (lerp(180, 391, k) - lean.x * 5 * live + turn.v * live) * RAD
    const pitch = clamp(lerp(89.95, 9, k) + (lean.y * 1.6 + turn.up) * live, 2, 89.95) * RAD
    const cam = studio.camera
    const dist = size / (2 * Math.tan((cam.fov / 2) * RAD))
    studio.look.set(LOOK_X + FIT.x * k, lerp(0, 0.48, k), FIT.z * k)
    cam.position.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(studio.look)
    cam.near = Math.max(0.2, dist - 6)
    cam.far = dist + 20
    cam.lookAt(studio.look)
    cam.updateMatrixWorld()
    studio.shift = narrow ? [0, lerp(0, 0.02, k)] : [lerp(0.2, 0.12, k), lerp(0, 0.03, k)]
    studio.rise = soft(part(p, 0.12, 0.42))
    studio.line = 1 - part(p, 0.05, 0.42)
    studio.floor = soft(part(p, 0.02, 0.3))
    this.lines?.set(studio.rise, studio.line, time, studio.h / size / UNITS, studio.w, studio.h)
    if (this.lines) this.lines.scene.visible = studio.line > 0
    // seen from above the studio's big overhead light would wash the panels out
    studio.scene.environmentIntensity = lerp(0.55, 0.95, k)
    this.steer(FIT.steer * (1 - soft(part(p, 0.2, 0.4))) - lean.x * 0.42 * live)
  }

  private steer(angle: number) {
    this.steered = angle
    for (const h of this.hubs) h.o.rotation.y = h.yaw + angle
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min(100, now - this.prev)
    this.prev = now
    const { studio, lean, turn } = this
    const r = this.track.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return
    this.measure()
    const to = clamp(-r.top / Math.max(1, r.height - this.H), 0, 1)
    if (this.calm.matches) this.p = to < 0.3 ? 0 : 1
    else {
      // follows the scroll closely, but never faster than the change can be read (a late load, a jump down the page)
      const step = (to - this.p) * (1 - Math.exp(-dt / 120))
      this.p = Math.abs(to - this.p) < 0.0004 ? to : this.p + clamp(step, -dt / 700, dt / 1100)
    }
    const { p } = this
    const on = p > 0.004
    this.swap(on)
    this.canvas.style.visibility = on ? "visible" : "hidden"
    if (!on) return void (this.was = "")

    const e = 1 - Math.exp(-dt / 180)
    if (!this.calm.matches) {
      lean.x += (lean.tx - lean.x) * e
      lean.y += (lean.ty - lean.y) * e
      if (Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) < 0.004) Object.assign(lean, { x: lean.tx, y: lean.ty })
    }
    if (!turn.held) {
      turn.to += turn.speed * (dt / 16)
      turn.speed *= Math.exp(-dt / 260)
      if (Math.abs(turn.speed) < 0.02) turn.speed = 0
    }
    turn.v += (turn.to - turn.v) * (1 - Math.exp(-dt / 110))
    if (Math.abs(turn.to - turn.v) < 0.05) turn.v = turn.to
    turn.up += (turn.tilt - turn.up) * (1 - Math.exp(-dt / 110))
    if (Math.abs(turn.tilt - turn.up) < 0.05) turn.up = turn.tilt
    if (p < 0.86) {
      turn.v = turn.to = turn.v % 360
      turn.up = turn.tilt = 0
    }

    const steered = this.steered + studio.rise
    this.apply(p, now / 1000)
    const key = [p, p > 0.86 ? [lean.x, lean.y, turn.v, turn.up].map((n) => n.toFixed(3)) : 0].join()
    if (key !== this.was) {
      if (this.was && dt < 100) {
        this.avg += (dt - this.avg) * 0.1
        if (this.avg > 26 && studio.scale > 0.5) { studio.setScale(studio.scale - 0.25); this.avg = 18 }
        else if (this.avg < 12 && studio.scale < 1) { studio.setScale(studio.scale + 0.25); this.avg = 18 }
      }
      studio.drawLive(!this.was || Math.abs(steered - this.steered - studio.rise) > 1e-4)
      this.was = key
    } else if (this.lines?.scene.visible) studio.present(0) // only the running light moves
    else if (studio.line === 0 && !studio.settled) studio.refine(dt < 12 ? 2 : 1)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.off.forEach((f) => f())
    this.lines?.dispose()
    this.studio.dispose()
  }
}
