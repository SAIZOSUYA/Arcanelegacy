import * as T from 'three'
import { robes, spells } from './realm'

export const colors = [...spells.map((s) => s.color), '#8bbaff', '#ff284b']
const tau = Math.PI * 2
export const basic = (color: string) => new T.MeshBasicMaterial({ color })
export const metal = (color: string, metalness = 0.1) =>
  new T.MeshStandardMaterial({ color, roughness: 0.64, metalness })
export function mesh(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = !('isMeshBasicMaterial' in m)
  o.receiveShadow = true
  parent.add(o)
  return o
}
export function canvasMap(
  width: number,
  height: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export const haloMap = () =>
  canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.12, '#ffffffbb')
    g.addColorStop(0.36, '#ffffff44')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
export function halo(
  parent: T.Object3D,
  map: T.Texture,
  color: string,
  size: number,
  x = 0,
  y = 0,
  z = 0,
) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  parent.add(s)
  return s
}
// Sculpted fabric rings with folds and UVs running along the length of the cloth.
function cloth(rows: number[][], fold: number) {
  const pts = [],
    uv = [],
    idx = []
  for (let i = 0; i < rows.length; i++) {
    const [y, w, d, z] = rows[i]
    for (let j = 0; j <= 48; j++) {
      const a = tau * (j / 48 - 0.5),
        f = 1 + fold * (Math.cos(a * 12 + i * 0.18) + Math.sin(a * 7) * 0.5)
      pts.push(Math.sin(a) * w * f, y, Math.cos(a) * d * f + z)
      uv.push(j / 48, i / (rows.length - 1))
      const n = i * 49 + j
      if (i && j) idx.push(n - 50, n - 49, n, n - 50, n, n - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function embroidery() {
  return canvasMap(512, 512, (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#ffca6a'
    for (const y of [7, 13, 30, 402, 412]) {
      c.lineWidth = y === 13 ? 4 : 1.5
      c.strokeRect(0, y, 512, 1)
    }
    for (let x = 0; x < 512; x += 16) {
      c.beginPath()
      c.moveTo(x, 20)
      c.lineTo(x + 8, 29)
      c.lineTo(x + 16, 20)
      c.stroke()
    }
    c.translate(256, 275)
    for (const r of [22, 44, 62, 66]) {
      c.beginPath()
      c.ellipse(0, 0, r * 0.9, r * 1.3, 0, 0, tau)
      c.stroke()
    }
    c.scale(0.9, 1.3)
    for (let i = 0; i < 16; i++) {
      c.rotate(tau / 16)
      c.beginPath()
      c.moveTo(-8, 0)
      c.lineTo(0, i % 4 === 3 ? 90 : i % 2 ? 55 : 31)
      c.lineTo(8, 0)
      c.stroke()
    }
    c.strokeRect(-2, -185, 4, 119)
  })
}
export function mage(scene: T.Scene, map: T.Texture, color: string, enemy = false) {
  const root = new T.Group()
  scene.add(root)
  const body = new T.Group()
  root.add(body)
  const gold = metal(enemy ? '#765463' : '#dfa853', 0.55),
    dark = metal('#17121b')
  const robe = metal(color)
  const trim = robe.clone()
  trim.emissiveMap = embroidery()
  trim.emissive.set('#e7a955')
  trim.emissiveIntensity = 0.7
  const cape = mesh(
    body,
    cloth(
      [
        [0.17, 0.52, 0.4, 0.14],
        [0.26, 0.51, 0.41, 0.14],
        [0.5, 0.43, 0.36, 0.11],
        [0.9, 0.32, 0.25, 0.08],
        [1.2, 0.3, 0.23, 0.05],
        [1.5, 0.36, 0.24, 0],
        [1.61, 0.17, 0.15, 0],
      ],
      0.095,
    ),
    trim,
  )
  mesh(
    body,
    cloth(
      [
        [1.28, 0.4, 0.29, 0.02],
        [1.31, 0.39, 0.27, 0.02],
        [1.51, 0.42, 0.26, 0],
        [1.64, 0.24, 0.2, 0],
        [1.67, 0.1, 0.13, 0],
      ],
      0.055,
    ),
    robe,
  )
  mesh(
    body,
    cloth(
      [
        [1.27, 0.405, 0.295, 0.02],
        [1.3, 0.4, 0.29, 0.02],
      ],
      0.055,
    ),
    gold,
  )
  mesh(
    body,
    cloth(
      [
        [1.5, 0.24, 0.2, 0.04],
        [1.64, 0.24, 0.245, 0],
        [1.86, 0.21, 0.235, 0],
        [1.99, 0.16, 0.18, 0.018],
        [2.04, 0.09, 0.11, 0.04],
        [2.06, 0.001, 0.001, 0.07],
      ],
      0.04,
    ),
    robe,
  )
  const ball = new T.SphereGeometry(1, 16, 12)
  mesh(body, ball, dark, 0, 1.77, -0.158).scale.set(0.16, 0.205, 0.12)
  const light = basic(enemy ? '#ff3664' : '#fff3bc')
  const feet: T.Group[] = [],
    arms: T.Group[] = []
  const crown = new T.Group()
  body.add(crown)
  for (let i = -2; i <= 2; i++)
    mesh(
      crown,
      new T.ConeGeometry(0.055, i === 0 ? 0.24 : 0.16, 5),
      gold,
      Math.sin(i * 0.7) * 0.21,
      1.96,
      -Math.cos(i * 0.7) * 0.2,
    )
  for (const s of [-1, 1]) {
    mesh(body, ball, light, s * 0.062, 1.78, -0.267).scale.set(0.03, 0.012, 0.01)
    const arm = new T.Group()
    arm.position.set(s * 0.3, 1.45, 0)
    body.add(arm)
    arms.push(arm)
    mesh(arm, new T.CylinderGeometry(0.12, 0.14, 0.52, 14), robe, s * 0.08, -0.22, 0).rotation.z =
      s * 0.25
    mesh(arm, new T.CylinderGeometry(0.15, 0.15, 0.05, 14), gold, s * 0.14, -0.44, 0)
    mesh(arm, ball, dark, s * 0.14, -0.53, 0).scale.set(0.09, 0.115, 0.1)
    const foot = new T.Group()
    body.add(foot)
    feet.push(foot)
    foot.position.set(s * 0.16, 0.65, 0)
    mesh(foot, new T.CylinderGeometry(0.116, 0.09, 0.5, 10), dark, 0, -0.28, 0)
    mesh(foot, ball, dark, 0, -0.55, -0.04).scale.set(0.108, 0.105, 0.18)
  }
  const staff = new T.Group()
  body.add(staff)
  mesh(staff, new T.CylinderGeometry(0.029, 0.021, 1.88, 10), gold, 0, -0.07)
  for (const s of [-1, 1]) {
    const ring = mesh(staff, new T.TorusGeometry(0.138, 0.014, 6, 20), gold, 0, 0.95)
    ring.scale.y = 1.42
    ring.rotation.y = s * 0.65
  }
  const gem = mesh(staff, new T.OctahedronGeometry(0.11), light, 0, 0.95)
  gem.scale.y = 1.7
  const aura = halo(staff, map, enemy ? '#ff1255' : '#32cdff', 0.96, 0, 0.95)
  function animate(
    t: number,
    stride: number,
    walk: number,
    lift: number,
    cast: number,
    robeIndex?: number,
    wear = false,
    spell = 1,
  ) {
    if (robeIndex !== undefined) {
      robe.color.set(robes[robeIndex])
      trim.color.copy(robe.color)
      aura.material.color.set(colors[spell])
      aura.scale.setScalar(0.95 + cast * 2 + 0.1 * Math.sin(t * 4))
    }
    crown.visible = wear
    const swing = Math.sin(stride) * walk
    body.position.y = 0.02 * Math.sin(t * 2) + 0.055 * Math.abs(swing)
    cape.rotation.x = -0.035 - 0.02 * Math.cos(t * 2) - walk * 0.14
    cape.rotation.z = 0.04 * swing
    feet[0].rotation.x = swing * 0.68 + lift * 0.3
    feet[1].rotation.x = -swing * 0.68 - lift * 0.4
    arms[0].rotation.x = -swing * 0.6 + cast
    arms[1].rotation.x = 0.68 + cast + 0.15 * swing
    staff.position.set(
      0.46,
      1.45 - 0.53 * Math.cos(arms[1].rotation.x),
      -0.53 * Math.sin(arms[1].rotation.x),
    )
    staff.rotation.x = -0.08 - cast * 1.1
    gem.rotation.y = t * 2
  }
  return { root, animate }
}
export function king(scene: T.Scene, map: T.Texture, rock: T.MeshStandardMaterial) {
  const root = new T.Group()
  scene.add(root)
  const heart = basic('#ff644a'),
    armor = metal('#302234', 0.6)
  const stone = rock.clone()
  stone.color.set('#665b69')
  const g = new T.DodecahedronGeometry(1, 1)
  function chunk(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material = stone,
  ) {
    const b = mesh(parent, g, m, x, y, z)
    b.scale.set(w, h, d)
    return b
  }
  chunk(root, 0, 3, 0, 1.46, 1.44, 0.88)
  chunk(root, 0, 4.32, 0.38, 0.73, 0.83, 0.62, armor)
  chunk(root, 0, 3, 0.85, 0.28, 0.43, 0.14, heart)
  halo(root, map, '#ff371b', 2, 0, 3, 1)
  const arms: T.Group[] = []
  for (const s of [-1, 1]) {
    chunk(root, s * 0.65, 1, 0, 0.55, 1.38, 0.56)
    chunk(root, s * 0.74, 0.35, 0.2, 0.62, 0.45, 0.82, armor)
    chunk(root, s * 0.28, 4.41, 0.96, 0.17, 0.05, 0.06, heart).rotation.z = s * 0.25
    halo(root, map, '#ff1e00', 0.66, s * 0.28, 4.41, 1)
    mesh(root, new T.ConeGeometry(0.2, 1.27, 6), armor, s * 0.58, 5, 0.28).rotation.z = -s * 0.42
    const arm = new T.Group()
    arm.position.set(s * 1.55, 3.65, 0)
    root.add(arm)
    arms.push(arm)
    chunk(arm, 0, 0, 0, 0.81, 0.83, 0.9, armor)
    chunk(arm, s * 0.32, -0.87, 0, 0.47, 0.86, 0.66)
    chunk(arm, s * 0.47, -1.7, 0.3, 0.64, 0.85, 0.65, armor)
    for (let j = 0; j < 4; j++) {
      mesh(
        arm,
        new T.ConeGeometry(0.2, 1.2, 6),
        stone,
        s * (j - 0.8) * 0.3,
        0.7 - j * 0.07,
        0,
      ).rotation.z = -s * j * 0.31
      chunk(arm, s * (0.12 + j * 0.22), -2.35, 0.48, 0.14, 0.48, 0.22)
    }
  }
  return {
    root,
    stone,
    animate: (t: number, attack: number) => {
      arms[0].rotation.x = -0.28 + 0.15 * Math.sin(t * 2)
      arms[1].rotation.x = attack < 0.6 ? -2.2 : -0.28 - 0.15 * Math.sin(t * 2)
    },
  }
}
