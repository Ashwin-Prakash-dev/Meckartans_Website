// Bakes the studio the 3D kart stands in (its light panels, as reflections) into public/media/kart/studio.bin.
// Working it out in the browser held the garage page up for over a second. Run again after changing the panels below
// or updating three:
//   npm i --no-save playwright-core
//   CHROME_PATH="path/to/chrome.exe" node scripts/bake_studio.mjs
// The file is a gzipped 768 x 1024 half-float RGBA image in three's "CubeUV" layout.
import { readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"
import { chromium } from "playwright-core"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const page = await browser.newPage()
await page.route("http://bake.local/**", async (r) => {
  const name = new URL(r.request().url()).pathname.slice(1)
  if (!name) return r.fulfill({ contentType: "text/html", body: "<!doctype html>" })
  r.fulfill({ contentType: "text/javascript", body: await readFile(join(root, "node_modules/three/build", name)) })
})
await page.goto("http://bake.local/")
const { size, data } = await page.evaluate(async () => {
  const THREE = await import("http://bake.local/three.module.js")
  const renderer = new THREE.WebGLRenderer()
  const s = new THREE.Scene()
  const mat = (i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(i), side: THREE.DoubleSide })
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), mat(0.26)))
  const floor = new THREE.Mesh(new THREE.CircleGeometry(19, 48), mat(0.4))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.2
  s.add(floor)
  // width, height, x, y, z, brightness; all face the kart
  const panels = [[9, 5, 1, 8, 2, 7], [2, 7, 9, 3, 5, 6], [1.4, 7, -8, 3, 6, 5], [7, 1.2, 0, 3, -9, 5], [1.6, 6, 6, 3, -8, 4], [5, 4, 7, 1.2, 9, 0], [5, 4, -7, 1, -7, 0]]
  for (const [w, h, x, y, z, i] of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(i))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  const t = new THREE.PMREMGenerator(renderer).fromScene(s, 0.01)
  const px = new Uint16Array(t.width * t.height * 4)
  renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, px)
  let str = ""
  const b = new Uint8Array(px.buffer)
  for (let i = 0; i < b.length; i += 32768) str += String.fromCharCode(...b.subarray(i, i + 32768))
  return { size: [t.width, t.height], data: btoa(str) }
})
await browser.close()
// the last bits of a half float are below anything you can see here, and without them the file is much smaller
const px = Buffer.from(data, "base64")
for (let i = 0; i < px.length; i += 2) px[i] &= 0xf0
const out = gzipSync(px, { level: 9 })
await writeFile(join(root, "public/media/kart/studio.bin"), out)
console.log(size, `${(out.length / 1024).toFixed(0)} KB`)
