import * as T from 'three'
import { landscape } from './land'
import { mage, king, basic, metal, mesh, haloMap, halo, colors } from './models'
import { actors } from './actors'
import { Campaign, elevation } from './campaign'
import { distance, options, clamp, type Point } from './realm'

export type Label = { x: number; y: number; text: string; color: string; hp?: number }
export function createView(canvas: HTMLCanvasElement, game: Campaign) {
  const ground = (x: number, z: number) => elevation(game.region, x, z)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.055, 290)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const glow = haloMap(),
    land = landscape(scene, game, glow)
  const hero = mage(scene, glow, '#13283d'),
    elder = mage(scene, glow, game.region ? game.chapter.color : '#62428d'),
    lyra = mage(scene, glow, '#1f6253')
  const villains = game.foes.map((_, i) =>
    i === 2 ? null : mage(scene, glow, game.region ? game.chapter.color : '#361630', true),
  )
  if (game.region) lyra.root.scale.setScalar(0.92)
  const boss = king(scene, glow, land.rock)
  if (game.region) boss.stone.color.set(game.chapter.color)
  const animate = actors(scene, game, glow, boss.root, hero.root)
  const gem = new T.OctahedronGeometry(1),
    cube = new T.BoxGeometry(),
    orb = new T.SphereGeometry(1, 20, 16),
    ring = new T.RingGeometry(0.93, 1, 56)
  const gold = metal('#da973d', 0.55),
    oak = metal('#57291b'),
    blue = basic('#7dfaff'),
    green = basic('#71ffbb'),
    page = basic('#fff2ae')
  const sites = game.sites.map((s, index) => {
    const group = new T.Group()
    scene.add(group)
    if (s.type === 'rune') {
      const height = game.height(index)
      if (height) {
        if (height === 3) {
          mesh(group, new T.CylinderGeometry(1.7, 2.1, height, 12), land.rock, 0, -height / 2)
          for (let j = 0; j < 6; j++)
            mesh(
              group,
              new T.TorusGeometry(1.78 + j * 0.06, 0.052, 6, 24),
              gold,
              0,
              -0.5 * j,
            ).rotation.x = Math.PI / 2
        } else {
          halo(group, glow, game.chapter.color, 5, 0, 0)
          mesh(group, new T.CylinderGeometry(0.1, 0.45, height, 8), blue, 0, -height / 2)
        }
      }
      mesh(group, new T.CylinderGeometry(0.55, 0.95, 1.2, 8), land.rock, 0, 0.58)
      for (const y of [0.1, 1.19])
        mesh(group, new T.CylinderGeometry(y < 1 ? 1 : 0.67, y < 1 ? 1 : 0.67, 0.12, 8), gold, 0, y)
      const shard = mesh(group, gem, blue, 0, 2)
      shard.scale.set(0.42, 0.78, 0.42)
      halo(group, glow, '#26caff', 3.6, 0, 2)
    }
    if (s.type === 'herb') {
      for (let i = -2; i <= 2; i++)
        mesh(group, gem, green, i * 0.12, 0.36, (i % 2) * 0.11).scale.set(0.08, 0.34, 0.07)
      halo(group, glow, '#31ffaf', 1.8, 0, 0.35)
    }
    if (s.type === 'chest' || s.type === 'book') {
      const book = s.type === 'book'
      if (book) mesh(group, new T.CylinderGeometry(0.44, 0.67, 1.1, 8), land.rock, 0, 0.52)
      mesh(group, cube, book ? page : oak, 0, book ? 1.19 : 0.42).scale.set(
        1,
        book ? 0.18 : 0.72,
        0.62,
      )
      for (const x of [-0.37, 0.37])
        mesh(group, cube, gold, x, book ? 1.19 : 0.42).scale.set(0.072, book ? 0.21 : 0.76, 0.67)
      halo(group, glow, '#ffb241', 2.4, 0, book ? 1.38 : 0.9)
    }
    return group
  })
  const spark = new T.PointLight('#89deff', 6, 6)
  scene.add(spark)
  spark.shadow.mapSize.set(256, 256)
  spark.shadow.normalBias = 0.025
  const flash = new T.PointLight('#89deff', 0, 12)
  scene.add(flash)
  const shield = mesh(
    scene,
    orb,
    new T.MeshBasicMaterial({
      color: '#ffda83',
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false,
    }),
  )
  shield.scale.setScalar(1.46)
  const shots = Array.from({ length: 26 }, () => {
    const o = mesh(scene, orb, basic('#fff'))
    const aura = halo(o, glow, '#fff', 6)
    return { o, aura }
  })
  const fx = colors.map((c) => basic(c))
  const circles = Array.from({ length: 10 }, () => {
    const r = mesh(scene, ring, fx[17])
    r.rotation.x = -Math.PI / 2
    return r
  })
  const sparks = new T.InstancedMesh(gem, new T.MeshBasicMaterial(), 800)
  scene.add(sparks)
  sparks.frustumCulled = false
  const dummy = new T.Object3D()
  let ratio = 1,
    lastQuality = -1,
    frames = 0,
    elapsed = 0
  const labels: Label[] = []
  function label(
    p: Point,
    height: number,
    text: string,
    color = '#ffdf92',
    hp?: number,
    edge = false,
  ) {
    const v = new T.Vector3(p.x, ground(p.x, p.z) + height, p.z).project(camera)
    let x = v.x,
      y = v.y
    if (edge && (v.z > 1 || Math.abs(x) > 0.92)) {
      x = Math.sign(v.z > 1 ? -x : x) * 0.92
      y = 0
      text = x < 0 ? '‹ ' + text : text + ' ›'
    } else if (v.z > 1 || v.z < 0 || Math.abs(x) > 0.98 || Math.abs(y) > 0.96) return
    labels.push({ x: 50 + x * 50, y: 50 - y * 50, text, color, hp })
  }
  function draw(dt: number, cut = false) {
    frames++
    elapsed += dt
    if (lastQuality !== options.quality) {
      ratio = 1
      lastQuality = options.quality
    }
    if (elapsed > 1.5) {
      ratio = clamp(
        ratio + (frames / elapsed < 37 ? -0.12 : frames / elapsed > 56 ? 0.06 : 0),
        0.58,
        1,
      )
      frames = elapsed = 0
    }
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1,
      scale = Math.min(devicePixelRatio, [0.75, 1, 1.4, 2][options.quality]) * ratio
    if (canvas.width !== Math.floor(w * scale) || canvas.height !== Math.floor(h * scale))
      renderer.setSize(Math.floor(w * scale), Math.floor(h * scale), false)
    const p = game.player,
      t = game.time + (cut ? game.movie.time : 0),
      y = ground(p.x, p.z) + game.y
    const cast = Math.sin((game.castTime / 0.44) * Math.PI),
      walk = game.speed ? 1 : 0
    hero.root.position.set(p.x, y + (game.mount === 2 ? 0.9 : 0.04), p.z)
    hero.root.rotation.y = -game.yaw
    hero.root.visible = !game.first
    hero.root.scale.y = game.crouch ? 0.68 : 1
    hero.animate(t, game.stride, walk, game.y, cast, game.robe, game.crown, game.spell)
    const back = game.first ? 0 : game.aim ? 2.38 : 4.35,
      shoulder = game.first ? 0 : game.aim ? 0.92 : 0.64
    const dir = new T.Vector3(
      Math.sin(game.yaw) * Math.cos(game.pitch),
      Math.sin(game.pitch),
      -Math.cos(game.yaw) * Math.cos(game.pitch),
    )
    const eye = new T.Vector3(p.x, y + (game.crouch ? 1.19 : game.first ? 1.79 : 1.89), p.z)
    camera.position.copy(eye).addScaledVector(dir, -back)
    camera.position.x += shoulder * Math.cos(game.yaw)
    camera.position.z += shoulder * Math.sin(game.yaw)
    camera.position.y = Math.max(
      camera.position.y,
      ground(camera.position.x, camera.position.z) + 0.46,
    )
    camera.lookAt(eye.clone().addScaledVector(dir, 16))
    camera.fov = game.aim ? 44 : game.speed >= 9 ? 67 : 60
    if (cut) {
      const m = game.movie,
        a = m.time * 0.22 - 1.0,
        p = m.focus,
        h = ground(p.x, p.z),
        near = game.quest === 2 || game.quest === 3 || game.quest === 1
      const radius = near ? 11 : 16
      camera.position.set(
        p.x + Math.sin(a) * radius,
        h + (near ? 4 : 9) - Math.min(m.time, 6) * 0.33,
        p.z + Math.cos(a) * radius,
      )
      camera.lookAt(p.x, h + (near ? 2.35 : 1.15), p.z)
      camera.fov = 52
    }
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    land.update(camera, t)
    spark.position.set(p.x + Math.cos(game.yaw) * 0.73, y + 2, p.z + Math.sin(game.yaw) * 0.73)
    spark.color.set(colors[game.spell])
    spark.intensity = 5 + cast * 17
    spark.castShadow = options.quality === 3
    shield.visible = game.shield > 0
    shield.position.set(p.x, y + 1, p.z)
    shield.rotation.y = t
    labels.length = 0
    const goals = game.goals
    game.sites.forEach((s, i) => {
      const g = sites[i]
      g.visible = !s.used
      g.position.set(s.x, ground(s.x, s.z) + game.height(i), s.z)
      if (i < 2) {
        const npc = i === 0 ? elder : lyra
        npc.root.position.copy(g.position)
        npc.root.rotation.y = Math.atan2(s.x - p.x, s.z - p.z)
        npc.animate(t, t * 4, i === 1 ? 0.5 : 0, 0, 0)
      }
      if (s.type === 'rune') g.rotation.y = t
      if (!s.used && distance(p, s) < 12 && !goals.includes(s) && s.type !== 'gate')
        label(s, i < 2 ? 2.4 : 1.65 + game.height(i), s.name, '#f6efd5')
    })
    const target = game.target()
    game.foes.forEach((e, i) => {
      const obj = i === 2 ? boss : villains[i]!
      obj.root.visible =
        e.hp > 0 &&
        (!e.boss || game.quest === 2) &&
        (e.boss || distance(e, p) < 38 + options.quality * 9)
      if (!obj.root.visible) return
      const d = distance(p, e)
      obj.root.position.set(
        e.x,
        ground(e.x, e.z) +
          (e.frozen > 0 && game.lift > 0 ? 2 : 0) +
          (e.boss ? 0 : 0.33 + 0.13 * Math.sin(t * 2)),
        e.z,
      )
      obj.root.rotation.y = Math.atan2(p.x - e.x, p.z - e.z) + (e.boss ? 0 : Math.PI)
      obj.root.rotation.z = e.hit > 0 ? 0.12 : 0
      if (!e.boss) obj.root.scale.setScalar(i === 3 ? 1.55 : game.region === 2 ? 1.35 : 1)
      if (e.boss) {
        boss.animate(t, e.attack)
        boss.stone.emissive.set(e.frozen > 0 ? '#227898' : e.hit > 0 ? '#8c2029' : '#000')
      } else villains[i]!.animate(t, t, 0, 0, e.attack < 0.55 ? 1 : 0)
      if (d < 24 && !e.boss)
        label(
          e,
          2.98,
          e.frozen > 0 ? 'Frozen' : e.name,
          e === target ? '#ffca80' : '#fff',
          e.hp / e.max,
        )
    })
    animate(t, cut)
    for (const g of goals)
      if (g !== game.boss || distance(g, p) > 23)
        label(
          g,
          3.15 + (g === game.sites[3] ? game.height(3) : 0),
          `◇  ${Math.ceil(distance(p, g))} m`,
          '#ffdc87',
          undefined,
          true,
        )
    flash.intensity = 0
    shots.forEach(({ o, aura }, i) => {
      const b = game.shots[i]
      o.visible = !!b
      if (!b) return
      o.position.set(b.x, ground(b.x, b.z) + b.height, b.z)
      o.scale.setScalar(b.enemy ? 0.29 : 0.225)
      if (b.spell === 1) o.scale.y *= 2.1
      aura.material.color.set(colors[b.spell])
      ;(o.material as T.MeshBasicMaterial).color.set(colors[b.spell])
      flash.position.copy(o.position)
      flash.color.set(colors[b.spell])
      flash.intensity = 24
    })
    circles.forEach((o, i) => {
      const b = game.circles[i]
      o.visible = !!b
      if (b) {
        o.position.set(b.x, ground(b.x, b.z) + 0.14, b.z)
        o.scale.setScalar(3.5)
      }
    })
    let count = 0
    for (const b of game.effects) {
      const life = b.life / 0.85,
        r = 1 - life
      const color = colors[b.spell]
      if (b.text) label(b, 2.1 + 2 * r, b.text, color)
      flash.position.set(b.x, ground(b.x, b.z) + 1.5, b.z)
      flash.color.set(color)
      flash.intensity = life * 39
      const n = 32 + options.quality * 24
      for (let i = 0; i < n && count < 800; i++) {
        const a = i * 2.4,
          radius = r * ([14, 16].includes(b.spell) ? 15 : 2.5) * (0.75 + 0.25 * Math.sin(i * 7)),
          l = i / n
        const x = b.start
          ? T.MathUtils.lerp(b.x, b.start.x, l) + Math.sin(i) * 0.12
          : b.x + radius * Math.sin(a)
        const z = b.start ? T.MathUtils.lerp(b.z, b.start.z, l) : b.z + radius * Math.cos(a)
        dummy.position.set(
          x,
          ground(x, z) +
            (b.start
              ? 1.5 + 0.16 * Math.sin(i * 3)
              : (b.spell === 6 ? life * 14 : 1) +
                Math.sin(i * 48) * r * 1.4 +
                (b.spell === 4 ? 2 * r : 0)),
          z,
        )
        dummy.scale.setScalar(0.075 * life)
        dummy.scale.y *= b.spell === 1 ? 4 : 1
        dummy.updateMatrix()
        sparks.setMatrixAt(count, dummy.matrix)
        sparks.setColorAt(count++, fx[b.spell].color)
      }
    }
    sparks.count = count
    sparks.instanceMatrix.needsUpdate = true
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true
    renderer.render(scene, camera)
  }
  function dispose() {
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite) {
        obj.geometry.dispose()
        obj.material.dispose()
        for (const v of Object.values(obj.material)) if (v instanceof T.Texture) v.dispose()
      }
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.DirectionalLight || obj instanceof T.PointLight) obj.shadow.dispose()
    })
    renderer.dispose()
  }
  return { draw, dispose, labels }
}
