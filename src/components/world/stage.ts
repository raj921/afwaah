import { attribute, builtinAOContext, color, float, fog, mix, mrt, mx_noise_float, normalView, packNormalToRGB, pass, rangeFogFactor, sample, screenUV, smoothstep, uniform, unpackRGBToNormal, uv, vec3, vec4 } from 'three/tsl'
import { AdditiveBlending, CanvasTexture, Color, DirectionalLight, Float32BufferAttribute, HemisphereLight, type BufferGeometry, Mesh, MeshBasicMaterial, MeshBasicNodeMaterial, BoxGeometry, NeutralToneMapping, type Node, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, RenderPipeline, Scene, SphereGeometry, SpotLight, SRGBColorSpace, UnsignedByteType, Vector3, WebGPURenderer } from 'three/webgpu'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js'
import { ssao } from 'three/addons/tsl/display/SSAONode.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PEOPLE, populate, seeded, STATIONS } from '@/lib/rumour'
import { FLIGHT, LAST, LISTEN } from '@/lib/story'
import { makeCrowd } from './crowd'
import { makeParrot } from './flight'
import { bench, ground, lacquer } from './lac'
import { LAC, RUMOUR } from './lathe'
import { Teller } from './people'
import { buildCountry, clutter, disc, FLOOR, SCREEN, STAGE, VIEW } from './places'
import { makeRig } from './rig'
import { clamp01, Spring } from './spring'

export type Cue = {
  /** -1 before the story, then the teller who is speaking. */
  step: number
  focus: number | null
  playing: boolean
  /** The visitor is on the phone with the news anchor. */
  calling: boolean
  /** The visitor is whispering, so the first toy leans in. */
  listening: boolean
  /** What the newsroom screen says once the last toy has the story. */
  headline: string
  dark: boolean
  calm: boolean
}

/** Photographer's softboxes, seen only as reflections: they put the long highlights on the lacquer. */
function studio(renderer: WebGPURenderer) {
  const room = new Scene()
  room.background = new Color('#0d0f1c')
  const box = (w: number, h: number, d: number, at: [number, number, number], tint: string, power: number) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) }))
    m.position.set(...at)
    room.add(m)
  }
  box(9, 0.2, 5, [3, 8, 1], '#ffe2bd', 9)
  box(0.2, 7, 2.2, [9, 3, 3], '#ffd1a0', 7)
  box(0.2, 6, 5, [-9, 3, -2], '#9db4ff', 2.6)
  box(6, 3, 0.2, [-2, 4, 9], '#fff1dd', 1.6)
  box(30, 0.2, 30, [0, -6, 0], '#6b4630', 0.5)
  const pmrem = new PMREMGenerator(renderer)
  const { texture } = pmrem.fromScene(room, 0.03)
  pmrem.dispose()
  return texture
}

/** The newsroom screen: colour bars while it is quiet, then the headline. */
function broadcast(headline: string) {
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = 700
  const g = c.getContext('2d')!
  const bars = [LAC.white, LAC.haldi, LAC.peacock, LAC.leaf, LAC.plum, LAC.indigo]
  bars.forEach((fill, i) => {
    g.fillStyle = headline ? RUMOUR : fill
    g.fillRect(i * 200, 0, 200, 700)
  })
  if (headline) {
    g.fillStyle = LAC.white
    g.fillRect(0, 380, 1200, 16)
    g.textAlign = 'center'
    const { fontFamily } = getComputedStyle(document.body)
    const size = (px: number) => { g.font = `800 ${px}px ${fontFamily}` }
    // Lines break between words and shrink until they fit above the bar, clear of the anchor's head: a hidden letter would change the word.
    const lay = (px: number) => {
      size(px)
      return headline.split(' ').reduce<string[]>((rows, word) => {
        const longer = `${rows.at(-1)} ${word}`
        return rows.length && g.measureText(longer).width <= 1080 ? [...rows.slice(0, -1), longer] : [...rows, word]
      }, [])
    }
    let px = 190
    while (px > 60 && (lay(px).length * px * 1.25 > 340 || lay(px).some((row) => g.measureText(row).width > 1080))) px -= 10
    const rows = lay(px)
    rows.forEach((row, i) => g.fillText(row, 600, 190 + px * 0.3 + (i - (rows.length - 1) / 2) * px * 1.25, 1080))
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

export async function createWorld(canvas: HTMLCanvasElement, voice: () => number, onHeard: (n: number) => void) {
  const renderer = new WebGPURenderer({ canvas, antialias: false })
  await renderer.init()
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(24, 1, 1, 260)
  const rig = makeRig(camera, canvas)
  const night = uniform(1)
  const still = { value: 0 }

  const [roomNight, roomDay] = [color('#16131f'), color('#c3d1e2')]
  const room = mix(roomDay, roomNight, night)
  scene.backgroundNode = room
  // The haze starts behind the country, however far back the camera stands.
  const haze = uniform(60)
  scene.fogNode = fog(room, rangeFogFactor(haze, haze.add(95)))
  scene.environment = studio(renderer)

  // Light: one warm lamp from the right with real falloff, a cool rim from behind, and the country's own bulbs.
  const lamp = new SpotLight('#ffd9a8', 1, 0, 0.44, 0.95, 2)
  lamp.position.set(24, 34, 20)
  lamp.target.position.set(1, 0, 0)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(2048, 2048)
  lamp.shadow.camera.near = 16
  lamp.shadow.camera.far = 80
  lamp.shadow.bias = -0.0004
  lamp.shadow.normalBias = 0.07
  lamp.shadow.radius = 1.6
  lamp.shadow.autoUpdate = false
  const rim = new DirectionalLight('#8fa6ff', 1)
  rim.position.set(-20, 16, -24)
  const sky = new HemisphereLight('#b9c0e8', '#8a5f3f', 1)
  scene.add(lamp, lamp.target, rim, sky)
  // One bulb light travels to whichever set the camera visits: six at once would be worked out for every pixel.
  const hearth = new PointLight('#ffae5c', 0, 9, 1.8)
  const homes = STATIONS.map((s, i) => new Vector3(s.x - 0.9, 2.7, s.z + (i === 0 ? 1.9 : 1.1)))
  hearth.position.copy(homes[0])
  scene.add(hearth)

  const wood = lacquer()
  const add = (g: BufferGeometry, m: Mesh['material'], casts = true) => {
    const mesh = new Mesh(g, m)
    mesh.castShadow = casts
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const country = buildCountry()
  country.solids.forEach((g) => add(g, wood))
  add(disc(), ground())
  add(new PlaneGeometry(420, 420).rotateX(-Math.PI / 2).translate(0, FLOOR, 0), bench(night), false)
  add(clutter().translate(0, FLOOR, 0), wood)

  // Bulbs, windows and the screen are brighter than white so the lens blooms round them after dark.
  const lit = new MeshBasicNodeMaterial()
  lit.colorNode = attribute<'vec3'>('color', 'vec3').mul(mix(float(0.92), float(2.7), night))
  country.glows.forEach((g) => { add(g, lit, false).receiveShadow = false })
  const bars = broadcast('')
  let news = bars
  let shown = ''
  const tube = new MeshBasicMaterial({ map: bars })
  const screen = add(new PlaneGeometry(SCREEN.w, SCREEN.h), tube, false)
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z)

  // Lamps across the room, far out of focus.
  const rnd = seeded(4)
  const far = new MeshBasicNodeMaterial({ fog: false, transparent: true, blending: AdditiveBlending, depthWrite: false })
  far.colorNode = attribute<'vec3'>('color', 'vec3').mul(night.mul(1.5))
  const dots = Array.from({ length: 34 }, () => {
    const c = new Color(['#ff9d45', '#ffc56b', '#ffb15c', '#7f8dff'][Math.floor(rnd() * 4)]).multiplyScalar(0.4 + rnd() * 0.6)
    const g = new SphereGeometry(0.34 + rnd() * 0.3, 10, 8).translate((rnd() - 0.5) * 150, 5 + rnd() * 30, -74 - rnd() * 24)
    return g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => c.toArray()[i % 3]), 3))
  })
  add(mergeGeometries(dots), far, false).receiveShadow = false

  // Steam over the kettle.
  const clockNode = uniform(0)
  const mist = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  const drift = mx_noise_float(vec3(uv().x.mul(3), uv().y.mul(2.4).sub(clockNode.mul(0.55)), clockNode.mul(0.2)))
  const column = smoothstep(0.42, 0.05, uv().x.sub(0.5).add(drift.mul(0.24).mul(uv().y)).abs().div(uv().y.mul(0.8).add(0.25)))
  mist.colorNode = vec3(1, 0.93, 0.84)
  mist.opacityNode = column.mul(smoothstep(0, 0.15, uv().y)).mul(smoothstep(1, 0.35, uv().y)).mul(drift.mul(0.5).add(0.6)).mul(0.42)
  const steam = add(new PlaneGeometry(0.7, 1.5), mist, false)
  steam.receiveShadow = false
  steam.position.set(STATIONS[1].x - 0.5, 2.15, STATIONS[1].z + 0.1)

  const crowd = makeCrowd(populate(PEOPLE, country.blocked), still)
  scene.add(crowd.group)
  const tellers = STAGE.map((at, i) => new Teller(i, wood, at))
  tellers.forEach((t) => scene.add(t.root))
  const clear = { value: 0 }
  const parrot = makeParrot(wood, clear)
  scene.add(parrot.place)

  // The lens: contact shadows, then focus, then bloom, then a soft darkening at the corners.
  const pre = pass(scene, camera, { type: UnsignedByteType })
  pre.transparent = false
  pre.setMRT(mrt({ output: packNormalToRGB(normalView) }))
  const normals = sample((at) => unpackRGBToNormal(pre.getTextureNode().sample(at)))
  const crease = ssao(pre.getTextureNode('depth'), normals as never, camera)
  crease.radius.value = 0.6
  crease.intensity.value = 1.3
  const picture = pass(scene, camera, { samples: 4 })
  const shade = crease.getTextureNode().sample(screenUV).r
  picture.contextNode = builtinAOContext(shade)
  const focus = uniform(40)
  const range = uniform(20)
  const blur = uniform(2)
  const grounded = picture.getTextureNode().mul(vec4(vec3(mix(float(1), shade, 0.55)), 1))
  // The published types lag behind: this node is a vec4 at run time.
  const focused = dof(grounded, pre.getViewZNode(), focus, range, blur) as unknown as Node<'vec4'>
  const glow = bloom(focused, 0.3, 0.5, 1)
  const corner = smoothstep(0.35, 0.95, screenUV.sub(0.5).length()).mul(mix(float(0.12), float(0.5), night))
  const pipeline = new RenderPipeline(renderer)
  pipeline.outputNode = vec4(focused.rgb.add(glow.rgb.mul(mix(float(0.12), float(1), night))).mul(float(1).sub(corner)), 1)

  let cue: Cue = { step: -1, focus: null, playing: false, calling: false, listening: false, headline: '', dark: true, calm: false }
  let told = -1
  let began = 0
  let clock = 0
  let odd = false
  const mood = new Spring(1, 14, 7.5)
  const mouth = new Spring(0, 900, 60)

  // Resolution follows the machine: sharp where it can be, never slower than it must be.
  let density = Math.min(devicePixelRatio, 1.6)
  let slow = 0
  let [w, h] = [0, 0]
  const fit = () => {
    const box = canvas.parentElement!.getBoundingClientRect()
    ;[w, h] = [Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height))]
    renderer.setPixelRatio(density)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const wide = w >= 1024
    camera.setViewOffset(w, h, wide ? -w * 0.185 : 0, wide ? 0 : -h * 0.02, w, h)
    camera.updateProjectionMatrix()
  }
  const watch = new ResizeObserver(fit)
  watch.observe(canvas.parentElement!)
  fit()

  const frame = (dt: number) => {
    const step = Math.min(dt, 0.1)
    clock += step
    crowd.time.value = clock
    if (!cue.calm) clockNode.value = clock
    // Shadows are redrawn on every other frame. Nobody can see the difference, and it saves a full pass over the country.
    lamp.shadow.needsUpdate = odd = !odd
    still.value = cue.calm ? 1 : 0

    const flown = cue.step < 0 ? 0 : cue.calm || !cue.playing ? 1 : clamp01((clock - began) / FLIGHT)
    const whisper = cue.playing && flown === 1 && clock - began < FLIGHT + LISTEN
    // With reduced motion the idle glances stop too: everyone holds the pose for clock zero.
    const idle = cue.calm ? 0 : clock
    parrot.update(step, idle, cue.step, flown, whisper, cue.calm)
    const loud = mouth.to(voice(), step)
    tellers.forEach((t, i) => {
      const mine = (cue.playing && i === cue.step) || (cue.calling && i === LAST)
      const act = cue.listening && i === 0 ? 'listen' : !mine || flown < 0.75 ? 'idle' : clock - began < FLIGHT + LISTEN ? 'listen' : 'speak'
      t.update(step, idle, act, act === 'listen' ? VIEW[i] + 0.5 : VIEW[i], act === 'speak' ? clamp01(loud) : 0, cue.calm)
    })

    const wide = w >= 1024
    rig.update(step, clock, cue.focus, parrot.at, cue.focus === cue.step ? flown : 1, cue.calm, wide, w / h)
    focus.value = rig.focus
    haze.value = rig.focus + 20
    clear.value = rig.near > 0.6 ? (rig.focus + 1.6) * Math.min(1, (rig.near - 0.6) * 4) : 0
    range.value = 26 - rig.near * 18.5
    blur.value = 1.4 + rig.near * 1.5
    renderer.toneMappingExposure = 1.4 - rig.near * 0.42 - (1 - night.value) * 0.32
    steam.rotation.y = Math.atan2(camera.position.x - steam.position.x, camera.position.z - steam.position.z)

    const dusk = cue.calm ? mood.jump(cue.dark ? 1 : 0) : mood.to(cue.dark ? 1 : 0, step)
    night.value = clamp01(dusk)
    const day = 1 - night.value
    lamp.intensity = 7600 + day * 1600
    lamp.color.set('#ffdcb6').lerp(new Color('#fff3df'), day)
    lamp.angle = 0.44 + day * 0.5
    rim.intensity = 0.3 * night.value + day * 0.3
    sky.intensity = 0.6 + day * 0.8
    scene.environmentIntensity = 0.42 + day * 0.3
    hearth.position.lerp(homes[cue.focus ?? 0], cue.calm ? 1 : 1 - Math.exp(-step * 3))
    hearth.intensity = 6 * night.value
    pipeline.render()
  }

  let before = performance.now()
  const loop = (now: number) => {
    const dt = (now - before) / 1000
    before = now
    // A hidden tab returns with one huge gap; that is not slowness.
    slow = dt < 0.2 ? slow * 0.95 + dt * 0.05 : slow
    if (slow > 0.0195 && density > 0.75 && clock > 3) {
      density = Math.max(0.75, density * 0.9)
      slow = 0.016
      fit()
    }
    frame(dt)
  }
  // Drawn once before anyone sees it, so the page never shows an empty canvas while shaders compile.
  frame(0)
  const count = setInterval(() => onHeard(crowd.heard()), 200)

  return {
    start: () => renderer.setAnimationLoop(loop),
    cue(next: Cue) {
      if (next.step !== cue.step) began = clock
      cue = next
      if (next.headline !== shown) {
        if (news !== bars) news.dispose()
        news = broadcast(next.headline)
        shown = next.headline
      }
      tube.map = next.step === LAST ? news : bars
      if (next.step === told) return
      if (next.step < told || next.step < 0) {
        crowd.forget()
        told = -1
      }
      // When the reader skips ahead, the tellers they missed have already spoken.
      const skipped = !next.playing || next.step > told + 1
      for (let k = told + 1; k <= next.step; k++) crowd.tell(k, clock + (skipped ? 0 : FLIGHT + LISTEN + 0.35))
      told = next.step
    },
    dispose() {
      clearInterval(count)
      watch.disconnect()
      rig.dispose()
      renderer.setAnimationLoop(null)
      pipeline.dispose()
      renderer.dispose()
    },
  }
}
