import * as T from 'three'
import { basic, metal, mesh } from './models'
import { elevation, island, lava } from './campaign'
import { chapters } from './story'
import { options, type Realm } from './realm'

// Build just the destination, sharing the valley's sky rig and PBR materials.
export function kingdom(
  scene: T.Scene,
  g: Realm,
  halo: T.Texture,
  sky: T.Group,
  rock: T.MeshStandardMaterial,
  brick: T.MeshStandardMaterial,
  road: T.MeshStandardMaterial,
  field: T.MeshStandardMaterial,
) {
  const r = g.region,
    c = chapters[r],
    floating = r === 3 || r === 5
  let seed = r * 985
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const floor = (x: number, z: number) => elevation(r, x, z)
  const light = basic(c.color),
    fire = basic('#ffae48'),
    trim = metal(r === 5 ? '#e8b967' : '#836452', 0.45),
    dark = metal(r === 2 ? '#38669c' : '#231d32'),
    snow = metal('#d9efff'),
    leaves = metal(r === 5 ? '#327962' : r === 6 ? '#159dab' : '#392747'),
    water = basic('#87f0ff')
  const mist = (scene.fog = new T.FogExp2(c.mist, r === 6 ? 0.038 : 0.022))
  scene.background = mist.color
  const sun = new T.DirectionalLight(r === 5 ? '#fff6df' : c.color, r === 1 ? 2.9 : 2.1)
  scene.add(sun, sun.target)
  const ambient = new T.HemisphereLight(
    [0, 0xadd8ff, 0xedfaff, 0xedabff, 0x9498de, 0xe8fbff, 0x80ecff, 0xef94ff][r],
    c.mist,
    r === 5 ? 3 : 1.78,
  )
  scene.add(ambient)
  Object.assign(sun.shadow.camera, {
    left: -32,
    right: 32,
    top: 32,
    bottom: -32,
    near: 0.5,
    far: 125,
  })
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00022
  const geometry = new T.PlaneGeometry(108, 110, 216, 220)
  geometry.rotateX(-Math.PI / 2)
  const pos = geometry.attributes.position,
    indices = []
  for (let i = 0; i < pos.count; i++) pos.setY(i, floor(pos.getX(i), pos.getZ(i)))
  for (let i = 0; i < geometry.index!.count; i += 3) {
    const a = geometry.index!.getX(i),
      x = pos.getX(a),
      z = pos.getZ(a)
    if (floating && !island(x, z)) continue
    indices.push(a, geometry.index!.getX(i + 1), geometry.index!.getX(i + 2))
  }
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const surface = r === 1 || r === 7 ? road : field
  if (r === 1 || r === 7) {
    road.map!.repeat.set(25, 25)
    road.normalMap!.repeat.set(25, 25)
  }
  surface.color.set(
    ['', '#c5b9ab', '#ffffff', '#9050bd', '#82382a', '#beea8d', '#35bcca', '#531858'][r],
  )
  if (r === 2) {
    surface.map = null
    surface.normalScale.setScalar(0.35)
  }
  const land = mesh(scene, geometry, surface)
  land.castShadow = false
  if (r === 2) {
    const lake = mesh(
      scene,
      new T.CircleGeometry(12, 64),
      new T.MeshStandardMaterial({ color: '#6fb7dc', roughness: 0.16, emissive: '#215886' }),
      12,
      -0.27,
      14,
    )
    lake.rotation.x = -Math.PI / 2
  }
  // The winding magma channel uses the same bank function as collision damage.
  if (r === 4) {
    const flow = new T.PlaneGeometry(106, 4.65, 256, 2)
    flow.rotateX(-Math.PI / 2)
    const p = flow.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 3 + 4 * Math.sin(p.getX(i) * 0.29))
    const m = new T.MeshStandardMaterial({
      color: '#c11e00',
      emissive: '#ff4300',
      emissiveMap: road.map,
      emissiveIntensity: 5,
    })
    road.map!.repeat.set(28, 2)
    mesh(scene, flow, m, 0, -0.03)
  }
  const cube = new T.BoxGeometry(),
    ball = new T.DodecahedronGeometry(1),
    crystal = new T.OctahedronGeometry(),
    pillar = new T.CylinderGeometry(0.44, 0.53, 1, 12),
    tip = new T.ConeGeometry(0.54, 1, 8),
    arch = new T.TorusGeometry(1, 0.12, 8, 28, Math.PI)
  const batches = new Map<T.Material, Map<T.BufferGeometry, T.Matrix4[]>>()
  const tmp = new T.Object3D()
  function put(
    geo: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    angle = 0,
    tilt = 0,
  ) {
    if (!batches.has(m)) batches.set(m, new Map())
    const group = batches.get(m)!
    if (!group.has(geo)) group.set(geo, [])
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, d)
    tmp.rotation.set(0, angle, tilt)
    tmp.updateMatrix()
    group.get(geo)!.push(tmp.matrix.clone())
  }
  const block = (x: number, z: number, r: number) => g.obstacles.push({ x, z, r })
  const clear = (x: number, z: number, size: number) =>
    Math.abs(x) > 4 + size &&
    g.sites.every((s) => Math.hypot(s.x - x, s.z - z) > size + 4) &&
    g.foes.every((s) => Math.hypot(s.x - x, s.z - z) > size + 5)
  function tower(x: number, z: number, h: number, size: number) {
    const y = floor(x, z),
      stone = r === 5 || r === 2 ? snow : brick
    put(pillar, stone, x, y + h / 2, z, size, h, size)
    block(x, z, size * 0.52 + 0.28)
    for (let i = 0; i < 4; i++) {
      const level = y + (i * h) / 4
      put(pillar, trim, x, level, z, size * 1.12, 0.27, size * 1.12)
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5
        put(
          cube,
          light,
          x + Math.sin(a) * size * 0.49,
          level + h * 0.13,
          z + Math.cos(a) * size * 0.49,
          0.25,
          h * 0.105,
          0.15,
          a,
        )
      }
    }
    put(pillar, stone, x, y + h, z, size * 1.16, 0.8, size * 1.16)
    put(tip, dark, x, y + h + size * 0.9, z, size * 1.14, size * 1.8, size * 1.14)
    put(crystal, light, x, y + h + size * 1.83, z, 0.21, 1.3, 0.21)
  }
  function gateway(x: number, z: number, w: number, h: number) {
    const y = floor(x, z),
      mat = r === 5 ? snow : brick
    for (const side of [-1, 1]) {
      const a = x + w * side
      put(pillar, mat, a, y + h * 0.5, z, 1.35, h, 1.35)
      block(a, z, 1)
      for (const level of [0, 0.6, h - 0.6, h]) put(cube, trim, a, y + level, z, 1.6, 0.19, 1.6)
      put(tip, mat, a, y + h + 1, z, 1.4, 2, 1.4)
    }
    put(arch, mat, x, y + h, z, w, w, 4)
    put(arch, light, x, y + h, z, w * 0.94, w * 0.94, 1)
    put(crystal, light, x, y + w + h, z, 0.37, 1, 0.37)
  }
  gateway(0, -44, 3, 4)
  const portal = mesh(
    scene,
    new T.CircleGeometry(2.85, 48),
    new T.MeshBasicMaterial({
      color: c.color,
      map: halo,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    floor(0, -44) + 2.7,
    -44,
  )
  for (const side of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const x = side * (44 + rand() * 12),
        z = rand() * 118 - 59,
        h = 4 + rand() * (r === 2 ? 28 : 14)
      if (!floating)
        put(
          r === 2 ? crystal : ball,
          r === 2 ? snow : rock,
          x,
          0,
          z,
          4 + rand() * 7,
          h,
          5,
          rand() * 5,
          rand() * 0.4,
        )
      else {
        put(ball, rock, x, h, z, 5, 3, 6)
        put(ball, leaves, x, h + 2, z, 5.2, 1.6, 6)
        if (i % 4 === 0) put(cube, water, x - 2, h - 12, z + 4, 1.2, 26, 1.5)
      }
    }
    if (r !== 7)
      for (let i = 0; i < 6; i++)
        tower(side * (13 + i * 5), -51 + rand() * 4, 9 + rand() * 25, 4 + rand() * 3)
  }
  if (r === 1) {
    for (let j = 0; j < 2; j++)
      for (const side of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = side * (10 + 20 * j),
            z = 24 - i * 9
          if (clear(x, z, 3.8)) tower(x, z, 5 + rand() * 10, 5 + rand() * 2)
        }
    for (const z of [-21, 0, 17]) gateway(0, z, 4, 6)
  } else if (r === 2) {
    for (let i = 0; i < 72; i++) {
      const x = rand() * 76 - 38,
        z = rand() * 76 - 38
      if (!clear(x, z, 2) || Math.hypot(x - 12, z - 14) < 12) continue
      put(
        crystal,
        i % 3 ? snow : light,
        x,
        floor(x, z),
        z,
        1.5,
        2 + rand() * 8,
        1.6,
        rand(),
        rand() * 0.48,
      )
      block(x, z, 1.4)
    }
    for (const x of [-12, 12]) tower(x, -30, 11, 5)
  } else if (floating) {
    for (const [x, z] of [
      [0, 34],
      [0, -32],
      [0, 2],
      [-23, 2],
      [23, 2],
      [-30, 25],
    ]) {
      const w = z === 34 ? 15 : z === -32 ? 18 : 10
      put(ball, rock, x, floor(x, z) - 7, z, w, 6, w)
      if (x !== -30) gateway(x, z - 5, 4, 5)
      if (r === 5) {
        for (const s of [-1, 1]) {
          const a = x + s * (w - 1)
          put(cube, water, a, floor(a, z) - 15, z, 1.3, 29, 1.2)
          for (let j = 0; j < 8; j++)
            put(cube, trim, x + s * 5, floor(x, z) + 0.38 * j, z - 4, 0.8, 0.22, 3)
        }
      }
    }
  } else if (r === 4) {
    for (let i = 0; i < 4; i++) gateway(0, -14 - i * 6, 5 + i, 5 + i)
    for (const s of [-1, 1])
      for (let i = 0; i < 22; i++) {
        const x = s * 3.4,
          z = i * 2 - 20
        put(cube, rock, x, floor(x, z) - 0.5, z, 0.7, 1, 2)
        put(tip, fire, x, floor(x, z) + 0.35, z, 0.25, 0.9, 0.25)
      }
  } else if (r === 6) {
    for (const x of [-18, 0, 18]) for (const z of [-20, 8, 22]) gateway(x, z, 4, 5 + rand() * 4)
  } else {
    for (const s of [-1, 1])
      for (let i = 0; i < 13; i++)
        put(crystal, light, s * 16, 4 + Math.sin(i) * 3, 30 - i * 5, 0.5, 4, 0.5, i, i)
  }
  // Western vault: a sunken crypt, glacial grotto or submerged treasury.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = -30 + 5 * s,
        z = 19 + 2 * i
      put(ball, r === 2 ? snow : rock, x, floor(x, z) + 1, z, 1.8, 5, 2)
      block(x, z, 1.7)
    }
  if ([1, 2, 6].includes(r)) put(ball, r === 2 ? snow : rock, -30, 5.5, 25, 7, 1.5, 7)
  for (let i = 0; i < 270; i++) {
    const x = rand() * 78 - 39,
      z = rand() * 94 - 47,
      y = floor(x, z)
    if (!clear(x, z, 0.7) || (floating && !island(x, z)) || (r === 4 && lava(x, z))) continue
    if (r === 6) {
      for (let j = 0; j < 4; j++)
        put(
          crystal,
          j === 1 ? light : leaves,
          x + j * 0.12,
          y + 0.55,
          z,
          0.17,
          rand() * 1.7 + 0.35,
          0.16,
          j,
          0.5 - j / 3,
        )
    } else if ([3, 4, 5].includes(r) && i % 3 === 0) {
      const h = 3 + rand() * 5
      put(pillar, dark, x, y + h / 2, z, 0.6, h, 0.6)
      block(x, z, 0.53)
      for (let j = 0; j < 4; j++) {
        put(
          pillar,
          dark,
          x + Math.sin(j) * 0.87,
          y + h * 0.72,
          z + Math.cos(j) * 0.8,
          0.24,
          h * 0.52,
          0.24,
          j,
          0.9,
        )
        put(
          ball,
          r === 4 ? fire : leaves,
          x + Math.sin(j) * 1.4,
          y + h,
          z + Math.cos(j) * 1.4,
          1.4,
          r === 4 ? 0.8 : 1.8,
          1.3,
        )
      }
    } else put(ball, r === 2 ? snow : rock, x, y, z, 0.22 + rand() * 0.43, rand() * 0.43, 0.54)
  }
  const braziers: T.Vector3[] = []
  for (const z of [37, 24, 10, -6, -17, -27, -39])
    for (const s of [-1, 1]) {
      const x = s * 3.8
      if (floating && !island(x, z)) continue
      const y = floor(x, z)
      put(pillar, brick, x, y + 0.56, z, 0.62, 1.22, 0.62)
      put(pillar, trim, x, y + 1.2, z, 0.86, 0.18, 0.86)
      put(crystal, light, x, y + 1.65, z, 0.19, 0.52, 0.19)
      braziers.push(new T.Vector3(x, y + 1.72, z))
      block(x, z, 0.62)
    }
  const glints = new T.Points(
    new T.BufferGeometry().setFromPoints(braziers),
    new T.PointsMaterial({
      map: halo,
      size: 3.7,
      color: c.color,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
  )
  scene.add(glints)
  const torches = [0, 1].map(() => {
    const lamp = new T.PointLight(c.color, 17, 9)
    scene.add(lamp)
    return lamp
  })
  const detail: T.InstancedMesh[] = []
  for (const [mat, group] of batches)
    for (const [geo, matrices] of group) {
      const inst = new T.InstancedMesh(geo, mat, matrices.length)
      matrices.forEach((m, i) => inst.setMatrixAt(i, m))
      inst.castShadow = !(mat instanceof T.MeshBasicMaterial)
      inst.receiveShadow = true
      scene.add(inst)
      if (geo === ball && (mat === leaves || mat === fire)) detail.push(inst)
    }
  const rain = new T.BufferGeometry(),
    flakes = Float32Array.from(
      { length: 6600 },
      (_, i) => rand() * (i % 3 === 1 ? 38 : 100) - (i % 3 === 1 ? 0 : 50),
    )
  rain.setAttribute('position', new T.BufferAttribute(flakes, 3))
  const weather = new T.Points(
    rain,
    new T.PointsMaterial({
      map: halo,
      size: r === 2 ? 0.32 : 0.23,
      color: r === 2 ? 'white' : c.color,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(weather)
  const flock = Array.from({ length: r === 6 || r === 2 || r === 5 ? 6 : 0 }, (_, i) => {
    const body = new T.Group()
    scene.add(body)
    mesh(body, ball, dark).scale.set(1.8, 0.36, 0.44)
    const wings = [-1, 1].map((s) => mesh(body, tip, dark, 0, 0, s * 0.95))
    body.scale.setScalar(!i && r === 6 ? 4 : 1)
    return { body, wings }
  })
  return {
    rock,
    update(camera: T.Camera, t: number) {
      braziers.sort(
        (a, b) => a.distanceToSquared(camera.position) - b.distanceToSquared(camera.position),
      )
      torches.forEach((lamp, i) => {
        lamp.position.copy(braziers[i])
        lamp.intensity = 17 + 2 * Math.sin(t * 10 + i)
      })
      detail.forEach(
        (inst) =>
          (inst.count =
            options.quality === 0
              ? Math.ceil(inst.instanceMatrix.count * 0.5)
              : inst.instanceMatrix.count),
      )
      sky.position.copy(camera.position)
      sun.target.position.set(g.player.x, 0, g.player.z)
      sun.position.copy(sun.target.position).add(new T.Vector3(-25, 39, 12))
      sun.castShadow = options.quality > 0
      const size = [512, 1024, 2048, 4096][options.quality]
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size)
        sun.shadow.map?.dispose()
        sun.shadow.map = null
      }
      if (r === 2) mist.density = 0.021 + 0.013 * (1 + Math.sin(0.25 * t))
      if (r === 4) road.map!.offset.x = t * 0.08
      portal.visible = g.quest >= 3
      portal.scale.setScalar(2 + 0.25 * Math.sin(t * 2))
      const n = (options.quality + 1) * (r === 2 ? 550 : 255)
      rain.setDrawRange(0, n)
      for (let i = 0; i < n * 3; i += 3)
        flakes[i + 1] = (flakes[i + 1] + 38 + (r === 2 ? -1 : 1) * 0.015 * (1 + (i % 5))) % 38
      rain.attributes.position.needsUpdate = true
      weather.position.x = 3 * Math.sin(t * 0.4)
      flock.forEach(({ body, wings }, i) => {
        body.position.set(
          Math.sin(t * 0.18 + i) * 34,
          11 + i * 1.8 + Math.cos(t + i),
          -12 + Math.cos(t * 0.18 + i) * 14,
        )
        body.rotation.y = t * 0.18 + i
        wings.forEach((w, j) => (w.rotation.x = (j ? 1 : -1) * (1.5 + Math.sin(2 * t + i) * 0.6)))
        wings.forEach((w) => w.scale.set(1.8, 2.6, 0.23))
      })
    },
  }
}
