// Transparent studio renderer for the kart. While things move it draws one frame with a key light and a cheap sky
// fill; once still it averages many frames lit from all over the studio and fades to that soft-shadowed result.
// The last pass can also show only part of the kart, growing out of the lines of its drawing, and lays the lab floor under
// it: tile joints and a reflection.

import * as THREE from "three"
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js"

// Diffuse ambient light comes mostly from shadowed samples, so the unshadowed probe is turned down.
const IBL = "iblIrradiance += getIBLIrradiance( geometryNormal );"
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace(IBL, IBL.replace("+= ", "+= 0.22 * "))

const KEY = new THREE.Vector3(0.45, 1, 0.5).normalize()
const LIGHT = 3.1
const FILL = 0.85
// additive-recurrence sequences: well spread and independent per dimension
const seq = (g: number) => (i: number) => (0.5 + i * g) % 1
const R = { x: seq(0.8191725134), y: seq(0.6710436067), a: seq(0.7548776662), b: seq(0.569840291) }
const VS = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }"

/** The studio's light as reflections, worked out ahead of time (scripts/bake_studio.mjs): gzipped half-float RGBA. */
async function studioProbe(file: ArrayBuffer) {
  const px = await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
  const t = new THREE.DataTexture(new Uint16Array(px), 768, 1024, THREE.RGBAFormat, THREE.HalfFloatType, undefined, undefined, undefined, THREE.LinearFilter, THREE.LinearFilter)
  t.mapping = THREE.CubeUVReflectionMapping as unknown as THREE.Mapping // missing from the type of `mapping`
  t.needsUpdate = true
  return t
}
/** Lets the page have its turn. */
const breathe = () => new Promise((r) => setTimeout(r, 12))

/** Metres of floor that the maps over the floor plan cover. */
export const SPAN = 2.4
/**
 * How far the change has come at a point `x` metres along the kart, 0 to 1. It starts at the nose and runs to the tail.
 * Shared with lines.ts, so the drawing gives way exactly where the kart arrives. `line` goes from 1 to 0.
 */
export const LOCAL = "float local(float x, float line){ return clamp((1. - line) * 1.9 - .9 * clamp((.98 - x) / 1.9, 0., 1.), 0., 1.); }"

const OUT = /* glsl */ `
#define SPAN ${SPAN.toFixed(1)}
varying vec2 v; uniform sampler2D live, sum, geo, mirror, near; uniform float n, k, line, floorOn; uniform vec2 px; uniform vec3 red;
uniform mat4 invP, cam;
vec3 agx(vec3 x){ const mat3 a = mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104), b = mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  x = clamp((log2(max(a * x, 1e-10)) + 12.47393) / 16.499999, 0., 1.); vec3 x2 = x * x, x4 = x2 * x2;
  x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232;
  float l = dot(x, vec3(.2126, .7152, .0722)); x = pow(max(x, 0.), vec3(1.3)); x = clamp(b * (l + 1.42 * (x - l)), 0., 1.);
  x = pow(x, vec3(1.1)) * 1.07; return clamp(x + .2 * x * (1. - x) * (2. * x - 1.), 0., 1.); }
${LOCAL}
void main(){
  vec4 c = mix(texture2D(live, v), texture2D(sum, v) / max(n, 1.), k); vec3 rgb = c.a > 1e-4 ? agx(c.rgb / c.a * 1.18) : vec3(0.);
  float a = clamp((c.a - .035) / .965, 0., 1.); vec4 real = vec4(rgb * a, a);
  vec4 d = invP * vec4(v * 2. - 1., 1., 1.); vec3 dir = mat3(cam) * (d.xyz / -d.z), eye = cam[3].xyz;
  float t = -eye.y / min(dir.y, -1e-3); vec3 on = eye + dir * t; // where this pixel meets the floor
  if (line > 0.) {
    // the kart spreads outward from the drawing's lines, a red edge ahead of it, until it has filled every shape
    vec4 g = texture2D(geo, v); vec2 at = g.w > 0. ? g.xy : on.xz;
    float d = texture2D(near, vec2(at.y, at.x) / SPAN + .5).r; d = .2 * d / (d + .2);
    float t = local(at.x, line), front = t * t * (3. - 2. * t) * .206 - .005 - d, soft = fwidth(d) + 1e-5;
    real *= smoothstep(-soft, soft, front);
    if (g.w > 0.) { float rim = smoothstep(-soft, soft, front) * (1. - smoothstep(.004, .012, front)); real = mix(real, vec4(red, 1.), rim); }
  }
  if (floorOn > 0. && dir.y < 0.) {
    vec2 q = on.xz / .6; vec2 w = fwidth(q); vec2 j = abs(fract(q - .5) - .5) / max(w, 1e-5);
    float joint = (1. - min(min(j.x, j.y), 1.)) * step(length(on.xz), floorOn * 5.2) * smoothstep(5.2, .8, length(on.xz)) * (1. - smoothstep(.25, .7, max(w.x, w.y)));
    vec4 under = vec4(vec3(.72, .75, .77) * joint, joint);
    // polish: clearer the flatter you look across it, a little blurred
    vec4 m = vec4(0.); for (int i = -2; i <= 2; i++) m += texture2D(mirror, vec2(1. - v.x, v.y) + vec2(float(i) * 1.3, float(i * i) - 2.) * px * 1.6) * .2;
    float ma = clamp(m.a, 0., 1.) * step(line, 0.) * .34 * pow(1. - min(1., -normalize(dir).y), 2.); vec3 mc = m.a > 1e-4 ? agx(m.rgb / m.a * 1.18) : vec3(0.);
    under = vec4(mc * ma, ma) + under * (1. - ma);
    real += under * (1. - real.a);
  }
  gl_FragColor = real;
}`

export class Studio {
  renderer: THREE.WebGLRenderer
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(18, 1, 0.5, 60)
  /** small parts whose shadows are only worth drawing once everything is still */
  minor: THREE.Object3D[] = []
  shift = [0, 0]
  scale = 1
  /** the look point, which the reflected camera needs too */
  look = new THREE.Vector3()
  /** 1 all line drawing, 0 all kart; in between the kart is growing out of the lines */
  line = 1
  /** 0 kart and drawing are pressed flat on the sheet, 1 full height */
  rise = 0
  floor = 0
  root = new THREE.Group()
  /** drawn over everything, straight to the screen: the drawing's own lines (lines.ts) */
  over: THREE.Scene | null = null
  /** set once thrown away: anything still being prepared stops there */
  dead = false
  w = 1
  h = 1

  private light = new THREE.DirectionalLight(0xffffff, LIGHT)
  private fill = new THREE.HemisphereLight(0xffffff, 0x50555a, FILL)
  private ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial())
  private live = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  private one = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
  private sum = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private mirror = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
  private below = new THREE.PerspectiveCamera()
  private geo = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  // where on the floor plan each point of the kart is
  private shape = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: "varying vec2 at; void main(){ vec4 w = modelMatrix * vec4(position, 1.); at = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "varying vec2 at; void main(){ gl_FragColor = vec4(at, 0., 1.); }",
  })
  private add: FullScreenQuad
  private out: FullScreenQuad
  private uniforms
  private count: number

  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, private samples: number, private maxRatio: number) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: false }))
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.shadowMap.autoUpdate = false
    r.setPixelRatio(1)
    r.setClearColor(0, 0)
    this.count = samples
    r.debug.checkShaderErrors = process.env.NODE_ENV !== "production" // asking makes the page wait for each one
    const l = this.light
    l.castShadow = true
    l.shadow.mapSize.set(2048, 2048)
    l.shadow.bias = -0.00025
    l.shadow.normalBias = 0.006
    l.shadow.radius = 6
    this.ground.rotation.x = -Math.PI / 2
    this.ground.receiveShadow = true
    this.scene.add(l, l.target, this.fill, this.ground, this.root)
    const one = THREE.OneFactor
    this.add = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { t: { value: this.one.texture } }, vertexShader: VS, depthTest: false, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: one, blendDst: one, blendSrcAlpha: one, blendDstAlpha: one,
        fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ vec4 c = texture2D(t, v); gl_FragColor = vec4(min(c.rgb, vec3(20.)), c.a); }",
      })
    )
    this.uniforms = {
      live: { value: this.live.texture }, sum: { value: this.sum.texture }, geo: { value: this.geo.texture },
      mirror: { value: this.mirror.texture }, near: { value: null as THREE.Texture | null }, n: { value: 1 }, k: { value: 0 }, line: { value: 0 }, floorOn: { value: 0 }, px: { value: new THREE.Vector2() },
      red: { value: new THREE.Color(0xde1c2a).convertLinearToSRGB() },
      invP: { value: this.camera.projectionMatrixInverse }, cam: { value: this.camera.matrixWorld },
    }
    this.out = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, fragmentShader: OUT }))
  }

  resize(w: number, h: number) {
    const ratio = Math.min(devicePixelRatio, this.maxRatio)
    this.w = Math.round(w * ratio)
    this.h = Math.round(h * ratio)
    this.renderer.setSize(this.w, this.h, false)
    this.camera.aspect = w / h
    this.one.setSize(this.w, this.h)
    this.sum.setSize(this.w, this.h)
    this.geo.setSize(this.w, this.h)
    this.mirror.setSize(this.w >> 1, this.h >> 1)
    this.uniforms.px.value.set(0.75 / this.w, 0.75 / this.h)
    this.setScale(this.scale)
  }
  /** Resolution of moving frames; still frames are always full size. */
  setScale(s: number) {
    this.scale = s
    this.live.setSize(Math.round(this.w * s), Math.round(this.h * s))
  }
  get settled() {
    return this.count >= this.samples
  }

  /** Points the light and sizes its shadow. */
  private aim(dir: THREE.Vector3) {
    const l = this.light
    const c = l.shadow.camera
    l.target.position.set(0, 0.4, 0)
    l.position.copy(dir).multiplyScalar(7).add(l.target.position)
    if (c.right !== 1.35) {
      Object.assign(c, { left: -1.35, right: 1.35, top: 1.35, bottom: -1.35, near: 0.5, far: 14 })
      c.updateProjectionMatrix()
    }
  }
  view(jx = 0, jy = 0) {
    this.camera.setViewOffset(this.w, this.h, -this.shift[0] * this.w + jx, -this.shift[1] * this.h + jy, this.w, this.h)
  }

  /** partsMoved: false when only the camera moves, so the shadow map can be reused. */
  drawLive(partsMoved = true) {
    const r = this.renderer
    if (partsMoved || this.count > 0) {
      r.shadowMap.needsUpdate = true
      this.minor.forEach((m) => (m.castShadow = false))
    }
    this.view()
    this.aim(KEY)
    this.light.intensity = LIGHT * 0.55
    this.fill.intensity = FILL
    this.ground.material.opacity = 0.34
    this.root.scale.y = this.root.scale.x * Math.max(this.rise, 0.04)
    this.root.updateMatrixWorld()
    if (this.line < 1) {
      r.setRenderTarget(this.live)
      r.clear()
      r.render(this.scene, this.camera)
      if (this.line === 0) this.reflect()
    }
    if (this.line > 0 && this.line < 1) {
      this.ground.visible = false
      this.scene.overrideMaterial = this.shape
      const shadows = r.shadowMap.enabled
      r.shadowMap.enabled = false
      r.setRenderTarget(this.geo)
      r.clear()
      r.render(this.scene, this.camera)
      r.shadowMap.enabled = shadows
      this.scene.overrideMaterial = null
      this.ground.visible = true
    }
    this.count = this.line > 0 ? this.samples : 0
    this.present(this.line > 0 ? 0 : undefined)
  }

  /** The kart as seen in the polished floor: from under it, looking up, then turned over in the last pass. */
  private reflect() {
    const c = this.below
    c.copy(this.camera, false)
    c.position.y *= -1
    c.up.set(0, -1, 0)
    c.lookAt(this.look.x, -this.look.y, this.look.z)
    c.setViewOffset(this.w, this.h, this.shift[0] * this.w, -this.shift[1] * this.h, this.w, this.h)
    c.updateMatrixWorld()
    const r = this.renderer
    this.ground.visible = false
    r.setRenderTarget(this.mirror)
    r.clear()
    r.render(this.scene, c)
    this.ground.visible = true
  }

  /** How far each point of the floor plan is from the nearest line of the drawing (lines.ts). */
  set near(t: THREE.Texture) {
    this.uniforms.near.value = t
  }

  /** Height of the kart's top surface over the floor plan: what the flat drawing rises to. */
  heights() {
    const span = SPAN
    const target = new THREE.WebGLRenderTarget(768, 768, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter })
    const c = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.1, 5)
    c.position.set(0, 3, 0)
    c.up.set(1, 0, 0)
    c.lookAt(0, 0, 0)
    c.updateMatrixWorld()
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: "varying float y; void main(){ vec4 w = modelMatrix * vec4(position, 1.); y = w.y; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "varying float y; void main(){ gl_FragColor = vec4(y, 0., 0., 1.); }",
    })
    const r = this.renderer
    const shadows = r.shadowMap.enabled
    r.shadowMap.enabled = false
    this.ground.visible = false
    this.scene.overrideMaterial = m
    r.setRenderTarget(target)
    r.clear()
    r.render(this.scene, c)
    this.scene.overrideMaterial = null
    this.ground.visible = true
    r.shadowMap.enabled = shadows
    r.setRenderTarget(null)
    m.dispose()
    return target
  }

  async lit(file: ArrayBuffer) {
    this.scene.environment = await studioProbe(file)
  }

  /** Waits until the graphics card has done everything asked of it so far, without holding the page up. */
  async done() {
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    do await breathe()
    while (sync && !this.dead && gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED)
    if (sync) gl.deleteSync(sync)
  }

  /**
   * Builds every shader and uploads every texture before the kart is needed, one material at a time with a rest after
   * each: all at once it would freeze the page for seconds. The target has to be bound while building, because shaders
   * for the screen are different programs.
   */
  async warm() {
    const r = this.renderer
    const { scene, camera } = this
    const by = new Map<THREE.Material, THREE.Mesh[]>()
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) by.set(o.material, [...(by.get(o.material) ?? []), o])
    })
    const meshes = [...by.values()].flat()
    const build = async (o: THREE.Object3D, target: THREE.WebGLRenderTarget | null, among: THREE.Scene | null) => {
      if (this.dead) return
      r.setRenderTarget(target)
      r.compile(o, camera, among)
      r.setRenderTarget(null)
      await breathe()
    }
    for (const [m] of by.values()) await build(m, this.live, scene)
    await build(this.ground, this.live, scene)
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(), this.out.material)
    await build(quad, null, null)
    quad.material = this.add.material
    await build(quad, this.sum, null)
    if (this.over) await build(this.over, null, null)
    if (this.dead) return
    r.setRenderTarget(this.live)
    const built = r.compileAsync(scene, camera)
    r.setRenderTarget(null)
    await built
    for (const own of by.values()) {
      if (this.dead) return
      meshes.forEach((m) => (m.visible = false))
      own.forEach((m) => (m.visible = true))
      r.shadowMap.needsUpdate = true
      r.setRenderTarget(this.live)
      r.render(scene, camera)
      r.setRenderTarget(null)
      await this.done()
    }
    meshes.forEach((m) => (m.visible = true))
  }

  refine(n = 1) {
    const r = this.renderer
    this.light.intensity = LIGHT
    this.fill.intensity = 0 // not `visible`: a different number of lights would recompile every material
    this.ground.material.opacity = 0.62
    if (this.count === 0) {
      r.setRenderTarget(this.sum)
      r.clear()
      this.minor.forEach((m) => (m.castShadow = true))
    }
    const d = new THREE.Vector3()
    const t = new THREE.Vector3(0, 1, 0).cross(KEY).normalize()
    const b = KEY.clone().cross(t)
    for (; n > 0 && !this.settled; n--) {
      const i = ++this.count
      const j = i >> 1
      const a = R.a(j)
      const g = R.b(j) * Math.PI * 2
      const q = Math.sqrt(a)
      // odd samples: soft key light, even: the rest of the studio
      if (i & 1) d.copy(KEY).addScaledVector(t, q * 0.34 * Math.cos(g)).addScaledVector(b, q * 0.34 * Math.sin(g)).normalize()
      else d.set(q * 0.93 * Math.cos(g), Math.sqrt(1 - 0.865 * a), q * 0.93 * Math.sin(g))
      this.aim(d)
      this.view(R.x(i) - 0.5, R.y(i) - 0.5)
      r.shadowMap.needsUpdate = true
      r.setRenderTarget(this.one)
      r.clear()
      r.render(this.scene, this.camera)
      r.autoClear = false
      r.setRenderTarget(this.sum)
      this.add.render(r)
      r.autoClear = true
    }
    this.present()
  }

  present(blend = THREE.MathUtils.smoothstep(this.count, 4, this.samples * 0.58)) {
    const u = this.uniforms
    u.n.value = this.count
    u.k.value = blend
    u.line.value = this.line
    u.floorOn.value = this.floor
    const r = this.renderer
    r.setRenderTarget(null)
    this.out.render(r)
    if (this.over) {
      r.autoClear = false
      r.render(this.over, this.camera)
      r.autoClear = true
    }
  }

  dispose() {
    this.dead = true
    for (const t of [this.live, this.one, this.sum, this.geo, this.mirror]) t.dispose()
    this.scene.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose())
    this.renderer.dispose()
  }
}
