// The kart drawing from the page, as geometry: the same strokes lying on the floor plan, each point able to rise to the
// height of the kart that stands under it. Light keeps running along them while they do.

import * as THREE from "three"

import type { Stroke } from "@/components/outline"
import { LOCAL, SPAN } from "./studio"

/** Drawing units per metre, and the drawing's centre: the kart is 665 units long for 1.83 m, seen from above, nose up. */
export const UNITS = 363.4
export const MID = [1078, 452]
export const LOOK_X = 0.03 // the point of the model that lies under the drawing's centre
const STEP = 0.022 // metres: long strokes are cut this short so they can follow the surface

function parse(d: string) {
  const out: [number, number][][] = []
  let x = 0
  let y = 0
  for (const [, cmd, args] of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
    const n = args.match(/-?\d*\.?\d+/g)?.map(Number) ?? []
    const cur = () => out[out.length - 1]
    if (cmd === "M") out.push([])
    if (cmd === "M" || cmd === "L") for (let i = 0; i < n.length; i += 2) cur().push([(x = n[i]), (y = n[i + 1])])
    else if (cmd === "H") for (const v of n) cur().push([(x = v), y])
    else if (cmd === "V") for (const v of n) cur().push([x, (y = v)])
    else cur().push([...cur()[0]])
  }
  return out
}

const GRID = 512
/** Distance in metres from every point of the floor plan to the nearest line (Felzenszwalb and Huttenlocher, 2012). */
function distances(ab: number[]) {
  const f = new Float64Array(GRID * GRID).fill(1e9)
  const cell = (m: number) => Math.min(GRID - 1, Math.max(0, Math.floor((m / SPAN + 0.5) * GRID)))
  for (let i = 0; i < ab.length; i += 4)
    for (let k = 0; k <= 5; k++) f[cell(ab[i] + ((ab[i + 2] - ab[i]) * k) / 5) * GRID + cell(ab[i + 1] + ((ab[i + 3] - ab[i + 1]) * k) / 5)] = 0
  const g = new Float64Array(GRID)
  const v = new Int32Array(GRID)
  const z = new Float64Array(GRID + 1)
  const pass = (start: number, step: number) => {
    for (let q = 0; q < GRID; q++) g[q] = f[start + q * step]
    let k = 0
    v[0] = 0
    z[0] = -Infinity
    z[1] = Infinity
    for (let q = 1; q < GRID; q++) {
      let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * (q - v[k]))
      while (s <= z[k]) {
        k--
        s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * (q - v[k]))
      }
      v[++k] = q
      z[k] = s
      z[k + 1] = Infinity
    }
    for (let q = 0, n = 0; q < GRID; q++) {
      while (z[n + 1] < q) n++
      f[start + q * step] = (q - v[n]) ** 2 + g[v[n]]
    }
  }
  for (let i = 0; i < GRID; i++) pass(i, GRID)
  for (let i = 0; i < GRID; i++) pass(i * GRID, 1)
  const t = new THREE.DataTexture(Uint16Array.from(f, (d) => THREE.DataUtils.toHalfFloat((Math.sqrt(d) / GRID) * SPAN)), GRID, GRID, THREE.RedFormat, THREE.HalfFloatType)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

export class Lines {
  /** distance to the nearest line, over the floor plan */
  near: THREE.DataTexture
  scene = new THREE.Scene()
  private mat: THREE.ShaderMaterial
  private geo = new THREE.InstancedBufferGeometry()

  constructor(strokes: Stroke[], private heights: THREE.WebGLRenderTarget) {
    const ab: number[] = []
    const arc: number[] = []
    const look: number[] = []
    for (const s of strokes)
      for (const p of parse(s.d)) {
        const q = p.map(([sx, sy]) => [LOOK_X + (MID[1] - sy) / UNITS, (sx - MID[0]) / UNITS])
        const len = q.reduce((a, c, i) => (i ? a + Math.hypot(c[0] - q[i - 1][0], c[1] - q[i - 1][1]) : 0), 0)
        const seed = (q[0][0] * 7.13 + q[0][1] * 3.77 + 50) % 1
        let at = 0
        for (let i = 1; i < q.length; i++) {
          const [a, b] = [q[i - 1], q[i]]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1])
          const cuts = Math.max(1, Math.ceil(l / STEP))
          for (let c = 0; c < cuts; c++) {
            const [f, g] = [c / cuts, (c + 1) / cuts]
            ab.push(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g)
            arc.push(at + l * f, at + l * g, len, seed)
            look.push(s.w, s.o)
          }
          at += l
        }
      }
    this.near = distances(ab)
    const g = this.geo
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute("ab", new THREE.InstancedBufferAttribute(new Float32Array(ab), 4))
    g.setAttribute("arc", new THREE.InstancedBufferAttribute(new Float32Array(arc), 4))
    g.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(look), 2))
    g.instanceCount = arc.length / 4
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        heights: { value: heights.texture }, rise: { value: 0 }, line: { value: 1 }, time: { value: 0 }, unit: { value: 1 }, size: { value: new THREE.Vector2(1, 1) },
        ink: { value: new THREE.Color(0x080809).convertLinearToSRGB() }, red: { value: new THREE.Color(0xe0182a).convertLinearToSRGB() },
      },
      vertexShader: /* glsl */ `
        attribute vec4 ab, arc; attribute vec2 look; uniform sampler2D heights; uniform float rise, unit, line; uniform vec2 size; varying float side, wide, along, op; varying vec2 run;
        ${LOCAL}
        float h(vec2 p){ vec2 u = vec2(p.y, p.x) / ${SPAN.toFixed(1)} + .5; float m = texture2D(heights, u).r; const float o = .005;
          m = max(m, max(texture2D(heights, u + vec2(o, 0.)).r, texture2D(heights, u - vec2(o, 0.)).r)); return max(m, max(texture2D(heights, u + vec2(0., o)).r, texture2D(heights, u - vec2(0., o)).r)); }
        void main(){
          float ha = h(ab.xy), hb = h(ab.zw);
          vec4 a = projectionMatrix * viewMatrix * vec4(ab.x, ha * rise, ab.y, 1.), b = projectionMatrix * viewMatrix * vec4(ab.z, hb * rise, ab.w, 1.);
          vec2 d = (b.xy / b.w - a.xy / a.w) * size; float l = length(d); d = l > 1e-3 ? d / l : vec2(1., 0.);
          // once the kart has spread from it, a line thins away to nothing
          wide = mix(max(look.x * 1.15 * unit, 1.) * .5, -.5, smoothstep(.3, .8, local(mix(ab.x, ab.z, position.x), line))); vec4 p = mix(a, b, position.x); float grow = wide + 1.;
          p.xy += (vec2(-d.y, d.x) * position.y * grow + d * (position.x * 2. - 1.) * .4) * 2. / size * p.w;
          side = position.y * grow; along = mix(arc.x, arc.y, position.x); run = arc.zw;
          op = look.y; gl_Position = p;
        }`,
      fragmentShader: /* glsl */ `
        uniform float time; uniform vec3 ink, red; varying float side, wide, along, op; varying vec2 run;
        void main(){ float a = clamp(wide + .5 - abs(side), 0., 1.) * op;
          float head = fract(time * .22 + run.y) * (run.x + 1.6), back = head - along; float hot = run.x > .3 ? step(0., back) * smoothstep(.2, 0., back) : 0.;
          gl_FragColor = vec4(mix(ink, red, hot), max(a, a * hot * 1.6)); }`,
    })
    const mesh = new THREE.Mesh(g, this.mat)
    mesh.frustumCulled = false
    this.scene.add(mesh)
  }

  set(rise: number, line: number, time: number, pxPerUnit: number, w: number, h: number) {
    const u = this.mat.uniforms
    u.rise.value = rise
    u.line.value = line
    u.time.value = time
    u.unit.value = pxPerUnit
    u.size.value.set(w, h)
  }

  dispose() {
    this.geo.dispose()
    this.mat.dispose()
    this.heights.dispose()
    this.near.dispose()
  }
}
