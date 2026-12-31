import * as T from 'three'
import { basic, halo, mesh, metal, mage } from './models'
import type { Campaign } from './campaign'
import { elevation } from './campaign'

export function actors(scene: T.Scene, g: Campaign, glow: T.Texture, body: T.Group, hero: T.Group) {
  const r = g.region,
    magic = basic(g.chapter.color),
    gold = metal('#d5aa59', 0.66),
    dark = metal('#201e39'),
    sphere = new T.DodecahedronGeometry(1),
    cone = new T.ConeGeometry(0.5, 1, 7),
    feather = new T.OctahedronGeometry(1)
  const horse = new T.Group(),
    broom = new T.Group(),
    bird = new T.Group()
  hero.add(horse, broom, bird)
  mesh(broom, new T.CylinderGeometry(0.04, 0.05, 3, 10), gold, 0, 0.6, 0).rotation.x = Math.PI / 2
  mesh(broom, cone, dark, 0, 0.6, 1.4).rotation.x = -Math.PI / 2
  halo(broom, glow, '#70eeff', 1.5, 0, 0.6, 1.72)
  mesh(horse, sphere, dark, 0, 0.24, 0).scale.set(0.44, 0.46, 0.97)
  mesh(horse, sphere, dark, 0, 0.68, -0.78).scale.set(0.22, 0.57, 0.24)
  mesh(horse, sphere, dark, 0, 1.08, -0.96).scale.set(0.24, 0.25, 0.42)
  const legs = [] as T.Mesh[]
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      mesh(horse, cone, gold, s * (0.24 + j * 0.1), 1.5 - j * 0.09, -0.9).scale.set(0.1, 0.88, 0.1)
    for (const z of [-0.54, 0.54])
      legs.push(mesh(horse, new T.CylinderGeometry(0.092, 0.055, 1, 8), dark, s * 0.22, -0.37, z))
  }
  const wings = (obj: T.Group, w: number, h: number, color: T.Material) =>
    [-1, 1].map((s) => {
      const wing = new T.Group()
      obj.add(wing)
      wing.position.y = h
      for (let i = 0; i < 7; i++) {
        const quill = mesh(
          wing,
          feather,
          color,
          s * w * (0.32 + i * 0.1),
          w * (0.14 + i * 0.04),
          0.5 - i * 0.1,
        )
        quill.rotation.z = s * (0.2 + i * 0.085)
        quill.scale.set(w * 0.14, w * 0.49, w * 0.06)
      }
      return wing
    })
  const flight = wings(bird, 2, 1.14, basic('#ff782d'))
  halo(bird, glow, '#ff6914', 4, 0, 1)
  const flyingBoss = [4, 5, 7].includes(r),
    bossWings = flyingBoss ? wings(body, 5, 3.1, r === 4 ? dark : magic) : []
  if (r === 1) {
    mesh(body, new T.CylinderGeometry(0.1, 0.1, 5), gold, 2.3, 2.5, 0.76)
    mesh(body, new T.BoxGeometry(2, 1.1, 1.2), dark, 2.3, 4.6, 0.76)
  }
  if (r === 2 || r === 6)
    for (let i = -4; i <= 4; i++)
      mesh(body, cone, magic, i * 0.28, 5.3 - Math.abs(i) * 0.16, 0.4).scale.set(0.36, 1.4, 0.42)
  if (r === 3 || r === 5 || r === 7)
    for (const w of [3.1, 3.3]) mesh(body, new T.TorusGeometry(w, 0.038, 5, 60), magic, 0, 3, -1)
  if (r === 4) {
    mesh(body, sphere, dark, 0, 4, 1.2).scale.set(0.8, 0.61, 1.2)
    halo(body, glow, '#ff5c12', 2, 0, 3.85, 2.4)
    for (let i = 0; i < 7; i++)
      mesh(body, sphere, dark, 0, 1.8, -1 - i * 0.6).scale.set(0.68 - i * 0.08, 0.71 - i * 0.08, 1)
  }
  const shell = mesh(
    body,
    new T.SphereGeometry(3.7, 14, 12),
    new T.MeshBasicMaterial({
      color: g.chapter.color,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    }),
    0,
    2.85,
  )
  const wizard = r === 7 ? mage(scene, glow, '#301643', true) : null
  const kael = r ? mage(scene, glow, '#983417') : null
  const fragments = new T.Group()
  scene.add(fragments)
  for (let i = 0; i < 28; i++)
    mesh(fragments, feather, magic, Math.sin(i * 8) * 2, i % 6, Math.cos(i * 8) * 2).scale.set(
      0.09,
      0.4,
      0.09,
    )
  return (t: number, cut: boolean) => {
    horse.visible = g.mount === 2
    broom.visible = g.mount === 1
    bird.visible = g.phoenix > 0
    legs.forEach((leg, i) => (leg.rotation.x = (i % 2 ? 1 : -1) * Math.sin(g.stride * 0.66) * 0.46))
    ;[flight, bossWings].forEach((pair) =>
      pair.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * 0.41 * Math.sin(t * 4))),
    )
    shell.visible = g.armor > 0
    shell.rotation.y = t
    const fall = cut && g.quest === 3 && g.movie.title.endsWith('falls')
    if (flyingBoss) body.position.y += 1.2 + Math.sin(t * 2) * 1.15
    body.scale.setScalar(r === 7 ? (g.phase === 2 ? 1.6 : 1.3) : r === 3 ? 0.86 : 1)
    if (wizard) {
      wizard.root.visible = body.visible && !g.phase
      wizard.root.position.copy(body.position)
      wizard.root.rotation.y = body.rotation.y + Math.PI
      wizard.root.scale.setScalar(1.6)
      wizard.animate(t, t, 0, 0, g.boss.attack < 0.6 ? 1 : 0, undefined, true)
      if (!g.phase) body.visible = false
    }
    if (fall) {
      body.visible = g.movie.time < 2
      body.scale.setScalar(Math.max(0.001, 1 - g.movie.time * 0.5))
      body.rotation.z = g.movie.time * 0.7
    }
    if (kael) {
      kael.root.visible = g.kael
      const x = g.player.x - 2 * Math.cos(g.yaw),
        z = g.player.z - 2 * Math.sin(g.yaw)
      kael.root.position.lerp(new T.Vector3(x, elevation(r, x, z) + g.y, z), 0.1)
      kael.root.rotation.y = -g.yaw
      kael.animate(t, g.stride, g.speed ? 0.7 : 0, 0, g.target() && t % 3 < 0.6 ? 1 : 0)
    }
    fragments.visible = cut
    fragments.position.set(g.movie.focus.x, 0, g.movie.focus.z)
    fragments.rotation.y = t
    fragments.scale.setScalar(1 + g.movie.time * 0.24)
  }
}
