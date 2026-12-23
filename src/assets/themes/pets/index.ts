import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'

/** Original miniature studio pets. All dimensions are local world units. */
type Pet = {
  head: THREE.Group
  tail: THREE.Group
  eyes: THREE.Group[]
  paws: THREE.Group[]
  body: THREE.Group
}

const TAU = 2 * Math.PI
const PALETTE = {
  ginger: 0xc77d47, tabby: 0x8a4c2a, biscuit: 0xf0d5ab,
  cream: 0xf3e5d1, walnut: 0x78503b, cocoa: 0x62402e,
  rose: 0xcdb09a, nose: 0x422f2a, ink: 0x181b1f,
  copper: 0xb27c45, paper: 0xefdebf, linen: 0xd3a77c,
  teal: 0x516a67, wood: 0xb48660,
}

/** Seeded, local 128² micro-fiber bump map; no external texture or canvas. */
function fibreMap(seed: number) {
  const size = 128
  const px = new Uint8Array(size * size * 4)
  let n = (seed >>> 0) ^ 0x4a2f9d73
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fibre = Math.sin((x + .6 * Math.sin(y * .18)) * 1.17) * 8
      const v = Math.round(135 + fibre + (random() - .5) * 45)
      const k = 4 * (y * size + x)
      px[k] = px[k + 1] = px[k + 2] = v
      px[k + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(px, size, size, THREE.RGBAFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

function earGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-.18, -.08)
  s.quadraticCurveTo(-.22, .04, -.13, .22)
  s.quadraticCurveTo(-.045, .43, -.015, .43)
  s.quadraticCurveTo(.047, .43, .11, .23)
  s.quadraticCurveTo(.21, .025, .18, -.08)
  s.quadraticCurveTo(0, -.16, -.18, -.08)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, {
    depth: .07, bevelEnabled: true, bevelSize: .035, bevelThickness: .035,
    bevelSegments: 1, curveSegments: 5,
  })
}

/** A tapered, organically curved tail instead of stacked spheres. */
function taperedTail(points: THREE.Vector3[], start: number, end: number, mobile: boolean) {
  const curve = new THREE.CatmullRomCurve3(points)
  const segments = mobile ? 12 : 18
  const radial = mobile ? 6 : 8
  const geometry = new THREE.TubeGeometry(curve, segments, 1, radial, false)
  const pos = geometry.getAttribute('position')
  const centre = new THREE.Vector3()
  const v = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    curve.getPointAt(t, centre)
    const radius = THREE.MathUtils.lerp(start, end, Math.pow(t, 1.55))
    for (let j = 0; j <= radial; j++) {
      const index = i * (radial + 1) + j
      v.fromBufferAttribute(pos, index).sub(centre).multiplyScalar(radius).add(centre)
      pos.setXYZ(index, v.x, v.y, v.z)
    }
  }
  pos.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  return geometry
}

const petTheme = {
  kind: 'theme',
  id: 'pets',
  title: 'Pets',
  create(ctx) {
    if(ctx.mode==="front")return frontC("pets",ctx)
    const group = new THREE.Group()
    group.name = 'Pets — studio vignette'
    const rig = new THREE.Group()
    group.add(rig)
    const fibre = fibreMap(ctx.seed)
    const sphere = new THREE.SphereGeometry(1, ctx.mobile ? 14 : 20, ctx.mobile ? 10 : 14)
    const ear = earGeometry()
    const cube = new RoundedBoxGeometry(1, 1, 1, ctx.mobile ? 1 : 2, .075)
    const fur = (color: number) => new THREE.MeshStandardMaterial({
      color, roughness: .92, metalness: 0, bumpMap: fibre, bumpScale: .011,
    })
    const matte = (color: number, roughness = .72) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 })
    const materials = {
      ginger: fur(PALETTE.ginger), tabby: fur(PALETTE.tabby), biscuit: fur(PALETTE.biscuit),
      cream: fur(PALETTE.cream), walnut: fur(PALETTE.walnut), cocoa: fur(PALETTE.cocoa),
      rose: matte(PALETTE.rose, .86), nose: matte(PALETTE.nose, .40),
      pupil: new THREE.MeshPhysicalMaterial({ color: PALETTE.ink, roughness: .22, clearcoat: .82, clearcoatRoughness: .15 }),
      amber: matte(0x9f7432, .46), hazel: matte(0x684a30, .42),
      gleam: new THREE.MeshBasicMaterial({ color: 0xfff7ed }),
      linen: matte(PALETTE.linen), paper: matte(PALETTE.paper, .92),
      teal: matte(PALETTE.teal, .83), wood: matte(PALETTE.wood, .76),
      copper: new THREE.MeshStandardMaterial({ color: PALETTE.copper, roughness: .59, metalness: .23 }),
    }
    const dot = (
      parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number,
      sx: number, sy: number, sz: number,
    ) => {
      const m = new THREE.Mesh(sphere, material)
      m.position.set(x, y, z)
      m.scale.set(sx, sy, sz)
      m.castShadow = m.receiveShadow = true
      parent.add(m)
      return m
    }
    const box = (
      parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number,
      sx: number, sy: number, sz: number,
    ) => {
      const m = new THREE.Mesh(cube, material)
      m.position.set(x, y, z)
      m.scale.set(sx, sy, sz)
      m.castShadow = m.receiveShadow = true
      parent.add(m)
      return m
    }
    const addEye = (head: THREE.Group, side: number, iris: THREE.Material,
      y: number, z: number, feline: boolean) => {
      const eye = new THREE.Group()
      eye.position.set(side * (feline ? .198 : .21), y, z)
      eye.rotation.y = side * .16
      head.add(eye)
      dot(eye, iris, 0, 0, 0, .091, .107, .035)
      dot(eye, materials.pupil, 0, 0, .027, feline ? .043 : .062, .087, .028)
      dot(eye, materials.gleam, -.018, .031, .049, .018, .018, .008)
      return eye
    }
    const animal = (feline: boolean, x: number): Pet => {
      const body = new THREE.Group()
      body.name = feline ? 'Ginger cat' : 'Floppy-eared dog'
      body.position.set(x, .18, .25)
      body.rotation.y = feline ? .19 : -.14
      rig.add(body)
      const coat = feline ? materials.ginger : materials.cream
      const bib = feline ? materials.biscuit : materials.cream
      dot(body, coat, 0, .58, 0, .42, .54, .34)
      dot(body, bib, 0, .59, .26, .27, .4, .12)
      for (const side of [-1, 1]) {
        const foot = dot(body, coat, side * .26, .18, .095, .222, .2, .26)
        foot.rotation.z = side * -.12
      }
      const head = new THREE.Group()
      head.position.set(0, 1.26, .03)
      body.add(head)
      dot(head, coat, 0, .025, 0, feline ? .48 : .46, .415, .39)
      if (feline) {
        for (const side of [-1, 1]) {
          const earRig = new THREE.Group()
          earRig.position.set(side * .29, .30, -.035)
          earRig.rotation.z = -side * .22
          head.add(earRig)
          for (const inner of [false, true]) {
            const mesh = new THREE.Mesh(ear, inner ? materials.rose : coat)
            mesh.castShadow = mesh.receiveShadow = true
            if (inner) {
              mesh.position.set(0, .027, .075)
              mesh.scale.set(.64, .68, .45)
            }
            earRig.add(mesh)
          }
        }
        // A single combined geometry for three delicate tabby forehead stripes.
        const stripeGroup = new THREE.Group()
        head.add(stripeGroup)
        for (let i = -1; i <= 1; i++) {
          const stripe = dot(stripeGroup, materials.tabby, i * .118, .272, .28, .032, .103, .025)
          stripe.rotation.z = i * -.23
        }
      } else {
        for (const side of [-1, 1]) {
          const floppy = dot(head, materials.walnut, side * .405, -.045, .025, .16, .36, .13)
          floppy.rotation.z = side * .22
        }
        // Warm, irregular eye patch, sculpted independently of the ear.
        dot(head, materials.walnut, -.207, .072, .304, .19, .192, .061)
      }
      const eyes = [-1, 1].map(side => addEye(head, side, feline ? materials.amber : materials.hazel, .055, .367, feline))
      for (const side of [-1, 1]) {
        const muzzle = dot(head, feline ? materials.biscuit : materials.cream,
          side * .102, feline ? -.114 : -.12, .332,
          feline ? .135 : .164, .112, feline ? .108 : .144)
        muzzle.rotation.z = side * .09
      }
      dot(head, materials.nose, 0, -.075, feline ? .432 : .472, feline ? .072 : .102, .052, .049)
      dot(head, materials.cocoa, 0, -.197, .34, .071, .022, .039)
      if (feline) {
        const whiskers: number[] = []
        for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
          whiskers.push(side * .17, -.118 + i * .035, .445, side * .44, -.185 + i * .09, .403 - i * .013)
        }
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.Float32BufferAttribute(whiskers, 3))
        head.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x705b4d, transparent: true, opacity: .7 })))
      }

      const paws = [-1, 1].map(side => {
        const paw = new THREE.Group()
        paw.position.set(side * .265, .60, .23)
        const reaching = feline ? side === 1 : side === -1
        paw.rotation.x = reaching ? -.62 : -.12
        paw.rotation.z = side * (reaching ? -.45 : .06)
        dot(paw, coat, 0, -.18, 0, .115, .255, .125)
        dot(paw, feline ? materials.biscuit : materials.cream, 0, -.36, .035, .135, .115, .145)
        body.add(paw)
        return paw
      })

      const side = feline ? -1 : 1
      const tail = new THREE.Group()
      tail.position.set(side * .29, .26, -.16)
      const points = feline
        ? [[0, 0, 0], [side * .33, .09, -.02], [side * .40, .46, -.035], [side * .23, .78, .015], [side * .02, .86, .05]]
        : [[0, 0, 0], [side * .28, .09, .02], [side * .43, .25, 0], [side * .52, .49, -.015]]
      const tailGeometry = taperedTail(points.map(p => new THREE.Vector3(p[0], p[1], p[2])),
        feline ? .09 : .11, feline ? .035 : .058, ctx.mobile)
      const tailMesh = new THREE.Mesh(tailGeometry, feline ? materials.tabby : materials.walnut)
      tailMesh.castShadow = true
      tail.add(tailMesh)
      body.add(tail)
      return { body, head, eyes, paws, tail }
    }

    // Shallow integrated plinth, warm wood workstation and a tiny open book.
    // These are original physical meshes; there is no pre-rendered sprite.
    dot(rig, materials.linen, 0, .07, .18, 2.03, .14, .41)
    dot(rig, materials.paper, 0, .17, .19, 1.98, .08, .39)
    const cat = animal(true, -1.00)
    const dog = animal(false, 1.01)
    const desk = new THREE.Group()
    desk.position.set(0, .30, .64)
    rig.add(desk)
    box(desk, materials.wood, 0, .40, .02, 1.03, .105, .53)
    for (const side of [-1, 1]) box(desk, materials.wood, side * .40, .17, .04, .075, .40, .36)
    // Open book: journal pages in two slightly angled covers; visible spine.
    const cover = box(desk, materials.teal, 0, .482, .10, .65, .055, .40)
    cover.rotation.x = -.09
    for (const side of [-1, 1]) {
      const page = box(desk, materials.paper, side * .148, .53, .10, .29, .047, .34)
      page.rotation.z = side * -.05
    }
    box(desk, materials.copper, .303, .558, .18, .032, .037, .25).rotation.y = -.22
    dot(desk, materials.copper, -.385, .514, -.08, .085, .062, .085)

    // A conservative authored envelope accounts for animated tails/paws/ears.
    // Fit the whole vignette into the caller's reserved non-text/QR bounds.
    const roomW = Math.max(0, ctx.bounds.maxX - ctx.bounds.minX)
    const roomH = Math.max(0, ctx.bounds.maxY - ctx.bounds.minY)
    const scale = Math.min(roomW / 4.60, roomH / 2.62)
    group.scale.set(scale, scale, Math.min(scale, .82))
    group.position.set((ctx.bounds.minX + ctx.bounds.maxX) / 2,
      (ctx.bounds.minY + ctx.bounds.maxY) / 2 - 1.24 * scale, .31)

    const phase = ((ctx.seed >>> 0) % 31) / 31 * TAU
    const animate = (pet: Pet, feline: boolean, time: number, enabled: boolean) => {
      const p = feline ? phase : phase + 1.8
      pet.head.rotation.y = enabled ? .09 * Math.sin(time * .73 + p) : 0
      pet.head.rotation.z = enabled ? .045 * Math.sin(time * .93 + p) : 0
      pet.body.position.y = .18 + (enabled ? .017 * Math.sin(time * 1.8 + p) : 0)
      pet.tail.rotation.z = enabled ? .08 * Math.sin(time * (feline ? 1.6 : 4.1) + p) : 0
      pet.tail.rotation.y = enabled ? (feline ? .11 : .27) * Math.sin(time * (feline ? 1.2 : 4.0) + p) : 0
      const pulse = enabled ? .10 * Math.sin(time * 2.1 + p) : 0
      pet.paws[0].rotation.x = (feline ? -.12 : -.62) + (feline ? 0 : pulse)
      pet.paws[1].rotation.x = (feline ? -.62 : -.12) + (feline ? pulse : 0)
      const cycle = (time + p) % (feline ? 4.9 : 5.5)
      const blink = enabled ? 1 - .88 * Math.exp(-Math.pow((cycle - .25) / .077, 2)) : 1
      for (const eye of pet.eyes) eye.scale.y = blink
    }
    return {
      group,
      update(frame) {
        animate(cat, true, frame.time, frame.motion)
        animate(dog, false, frame.time, frame.motion)
      },
    }
  },
} satisfies ThemeAsset

export default petTheme
