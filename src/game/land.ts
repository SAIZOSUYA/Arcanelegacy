import { kingdom } from './kingdom'
import * as T from 'three'
import { basic, canvasMap, mesh, metal } from './models'
import { ground, Realm, options } from './realm'

export function landscape(scene: T.Scene, game: Realm, halo: T.Texture) {
  let seed = 963
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const loader = new T.TextureLoader()
  function texture(name: string, n = 1, m = n, normal = false) {
    const map = loader.load(`/${name}.webp`)
    map.colorSpace = normal ? T.NoColorSpace : T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(n, m)
    map.anisotropy = 4
    return map
  }
  function material(name: string, n = 1, m = n) {
    return new T.MeshStandardMaterial({
      map: texture(name, n, m),
      normalMap: texture(name + '_n', n, m, true),
      roughness: 0.83,
    })
  }
  const rock = material('rock_face_03'),
    brick = material('mossy_stone_wall'),
    road = material('cobblestone_floor_08', 2, 32)
  const gold = metal('#ae7436', 0.44),
    coal = metal('#302631'),
    fire = basic('#ffde81')
  const field = material('aerial_grass_rock', 24, 26)
  const fog = (scene.fog = new T.FogExp2('#3b6483', 0.021))
  const skyMap = texture(game.region ? `realm-${game.region === 7 ? 3 : game.region}` : 'sky')
  skyMap.wrapT = skyMap.wrapS = T.ClampToEdgeWrapping
  const skyMat = new T.MeshBasicMaterial({
    map: skyMap,
    fog: false,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const sky = new T.Group()
  scene.add(sky)
  const pos = [],
    uv = [],
    idx = []
  for (let i = 0; i <= 240; i++) {
    const a = Math.PI * (i / 120 - 1),
      u = i < 60 ? 0.37 * (1 - i / 60) : i > 180 ? 1 - (0.63 * (i - 180)) / 60 : (i - 60) / 120
    for (let j = 0; j < 2; j++) {
      pos.push(Math.sin(a) * 140, j * 145 - 43, -Math.cos(a) * 140)
      uv.push(u, j)
    }
    if (i) {
      const n = 2 * i
      idx.push(n - 2, n, n + 1, n - 2, n + 1, n - 1)
    }
  }
  const backdrop = new T.BufferGeometry()
  backdrop.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  backdrop.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  backdrop.setIndex(idx)
  const bg = mesh(sky, backdrop, skyMat)
  bg.renderOrder = -5
  scene.background = new T.Color('#06152b')
  if (game.region) return kingdom(scene, game, halo, sky, rock, brick, road, field)
  function terrain(w: number, h: number, m: T.Material, path = false) {
    const g = new T.PlaneGeometry(w, h, Math.round(w), h)
    g.rotateX(-Math.PI / 2)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        z = a.getZ(i)
      a.setY(i, Math.abs(z - 10) < 6 && !path ? -1.7 : ground(x, z) + (path ? 0.044 : 0))
    }
    g.computeVertexNormals()
    const plane = mesh(scene, g, m)
    plane.castShadow = false
  }
  terrain(122, 130, field)
  terrain(5, 100, road, true)
  const water = new T.ShaderMaterial({
    uniforms: { sky: { value: skyMap }, time: { value: 0 } },
    vertexShader: `varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp;uniform sampler2D sky; uniform float time;
    void main(){ vec3 v=normalize(wp-cameraPosition);float x=wp.x*4.,z=wp.z*8.;
    float rip=.017*sin(z*6.+x+time*3.)+.035*sin(z+time+cos(x*2.+z))+.026*sin(x+z*2.-time*1.5);
    vec2 coord=vec2(.5+atan(v.x,-v.z)/3.14159,.22-v.y*.7+rip);
    gl_FragColor=vec4(mix(vec3(.008,.08,.11),texture2D(sky,coord).rgb*.82,.78+v.y*.45)+.32*pow(abs(rip)*12.,6.),1.);
    #include <colorspace_fragment>
    }`,
  })
  const river = mesh(scene, new T.PlaneGeometry(130, 13), water, 0, -0.31, 10)
  river.rotation.x = -Math.PI / 2
  river.castShadow = false
  const batches = new Map<T.Material, Map<T.BufferGeometry, T.Matrix4[]>>()
  const dummy = new T.Object3D(),
    box = new T.BoxGeometry(),
    stone = new T.DodecahedronGeometry(1, 0),
    pillar = new T.CylinderGeometry(0.48, 0.54, 1, 12),
    point = new T.ConeGeometry(0.5, 1, 7),
    plane = new T.PlaneGeometry()
  function place(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    ry = 0,
    rz = 0,
  ) {
    if (!batches.has(m)) batches.set(m, new Map())
    const batch = batches.get(m)!
    if (!batch.has(g)) batch.set(g, [])
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(0, ry, rz)
    dummy.updateMatrix()
    batch.get(g)!.push(dummy.matrix.clone())
  }
  function block(x: number, z: number, r: number) {
    game.obstacles.push({ x, z, r })
  }
  const flames: number[] = []
  function lamp(x: number, z: number, h: number) {
    const y = ground(x, z) + h
    place(pillar, coal, x, y + 0.45, z, 0.12, 0.95, 0.12)
    place(pillar, gold, x, y + 0.94, z, 0.43, 0.15, 0.43)
    place(stone, fire, x, y + 1.18, z, 0.145, 0.33, 0.145)
    flames.push(x, y + 1.24, z)
  }
  for (const side of [-1, 1]) {
    for (let z = 4; z <= 16; z++) {
      const x = side * 2.6,
        y = ground(x, z)
      place(box, brick, x, y, z, 0.48, 0.85, 1.04)
      if (z % 3 === 1) {
        place(box, brick, x, y, z, 0.72, 1.55, 0.72)
        lamp(x, z, 0.8)
      }
    }
    for (const z of [-42, -26, -16, 1, 19, 28, 41]) {
      const x = side * 3.25
      place(box, brick, x, 0.36, z, 0.83, 0.84, 0.83)
      lamp(x, z, 0.75)
      block(x, z, 0.72)
    }
    for (let i = 0; i < 125; i++) {
      const x = side * (3 + rand() * 55),
        z = 10 + (rand() < 0.5 ? -6 : 6) + rand() - 0.5
      place(stone, rock, x, -0.21, z, 0.4 + rand(), 0.35 + rand() * 0.66, 0.5 + rand(), rand() * 6)
    }
  }
  function ruins(x: number, z: number, h: number) {
    const y = ground(x, z)
    block(x, z, 1.15)
    place(box, brick, x, y + 0.24, z, 1.8, 0.6, 1.8)
    place(box, brick, x, y + 0.62, z, 1.5, 0.22, 1.5)
    for (let i = 1; i < h; i++) place(pillar, brick, x, y + i + 0.15, z, 1.19, 1.04, 1.19, i * 0.07)
    place(box, brick, x, y + h - 0.27, z, 1.54, 0.36, 1.54)
    place(box, brick, x, y + h, z, 1.8, 0.32, 1.8)
    place(pillar, gold, x, y + h - 0.65, z, 1.27, 0.12, 1.27)
  }
  for (const side of [-1, 1]) {
    for (const z of [25, 20, -20, -30, -40])
      ruins(side * (z > 0 ? 5 : 10), z, 4 + Math.floor(rand() * 4))
    ruins(side * 3, -44, 7)
    for (let i = 0; i < 80; i++) {
      const x = (42 + rand() * 13) * side,
        z = rand() * 112 - 56
      if (Math.abs(z - 10) > 7)
        place(stone, rock, x, 0, z, 2 + rand() * 5, 2 + rand() * 10, 3 + rand() * 5, rand() * 5)
      const bx = rand() * 48 * side
      place(
        stone,
        rock,
        bx,
        0,
        side * 54,
        2 + rand() * 5,
        2 + rand() * 4,
        3 + rand() * 5,
        rand() * 5,
      )
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 7) * Math.PI * 0.5
      place(
        box,
        brick,
        side * 3 * Math.cos(a),
        7 + 3 * Math.sin(a),
        -44,
        1.2,
        0.74,
        1.16,
        0,
        side * a,
      )
    }
  }
  const gate = mesh(
    scene,
    new T.CircleGeometry(2.6, 48),
    new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      color: '#5beaff',
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    2.5,
    -44,
  )
  const rune = canvasMap(512, 512, (c) => {
    c.translate(256, 256)
    c.strokeStyle = '#f4cd8c'
    c.lineWidth = 2
    for (const r of [192, 196, 240, 247]) {
      c.beginPath()
      c.arc(0, 0, r, 0, 7)
      c.stroke()
    }
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12)
      c.strokeRect(-7, 205, 14, 24)
      c.beginPath()
      c.moveTo(0, 192)
      c.lineTo(0, 240)
      c.stroke()
      if (i % 6 === 0) c.strokeRect(-136, -136, 272, 272)
    }
  })
  const sigil = mesh(
    scene,
    new T.PlaneGeometry(17, 17),
    new T.MeshBasicMaterial({ map: rune, transparent: true, opacity: 0.74, depthWrite: false }),
    0,
    0.08,
    -32,
  )
  sigil.rotation.x = -Math.PI / 2
  const trees = [0, 1].map(
    (i) =>
      new T.MeshStandardMaterial({
        map: texture(`fir${i}`),
        alphaTest: 0.49,
        side: T.DoubleSide,
        roughness: 1,
        color: '#a8c5ca',
      }),
  )
  for (let i = 0; i < 520; i++) {
    const x = (rand() - 0.5) * 124,
      z = (rand() - 0.5) * 132,
      y = ground(x, z)
    if (
      Math.abs(z - 10) < 7 ||
      Math.abs(x) < (Math.abs(z) < 48 ? 17 : 6) ||
      game.sites.some((s) => Math.hypot(x - s.x, z - s.z) < 3)
    )
      continue
    if (Math.abs(x) < 29 && rand() < 0.5) continue
    const h = rand() * 13 + 6
    block(x, z, 0.68)
    place(pillar, coal, x, y + h * 0.21, z, 0.46, h * 0.5, 0.46)
    for (let j = 0; j < 3; j++)
      place(plane, trees[i % 2], x, y + h * 0.48, z, h * 0.39, h, 1, i + (j * Math.PI) / 3)
  }
  for (let i = 0; i < 270; i++) {
    const x = (rand() - 0.5) * 83,
      z = (rand() - 0.5) * 104
    if (
      Math.abs(x) < 5 ||
      Math.abs(z - 10) < 7 ||
      game.sites.some((s) => Math.hypot(x - s.x, z - s.z) < 3)
    )
      continue
    const r = 0.25 + rand() ** 3 * 1.9
    place(stone, rock, x, ground(x, z), z, r, r * (0.6 + rand()), r * 0.92, rand() * 6)
    if (r > 0.49) block(x, z, r + 0.18)
  }
  const grass = metal('#579163')
  grass.side = T.DoubleSide
  const blade = new T.BufferGeometry()
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.055, 0, 0, 0.055, 0, 0, 0.16, 1, 0], 3),
  )
  blade.computeVertexNormals()
  const wind = { value: 0 }
  grass.onBeforeCompile = (s) => {
    s.uniforms.wind = wind
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x += position.y*.22*sin(wind+instanceMatrix[3].z);',
      )
  }
  const blooms = [basic('#c991f8'), basic('#83bcff')]
  for (let i = 0; i < 6200; i++) {
    const x = (rand() - 0.5) * 78,
      z = (rand() - 0.5) * 98
    if (Math.abs(x) < 2.55 || Math.abs(z - 10) < 6.2) continue
    const y = ground(x, z),
      h = 0.16 + rand() * 0.36
    for (let j = 0; j < 6; j++)
      place(
        blade,
        grass,
        x + rand() * 0.38,
        y - 0.1,
        z + rand() * 0.38,
        1,
        h + rand() * 0.14,
        1,
        rand() * 6,
        rand() - 0.5,
      )
    if (rand() < 0.14) place(stone, blooms[i % 2], x, y + h * 0.8, z, 0.046, 0.08, 0.04)
  }
  for (const [mat, batch] of batches)
    for (const [geo, matrices] of batch) {
      const inst = new T.InstancedMesh(geo, mat, matrices.length)
      matrices.forEach((m, i) => inst.setMatrixAt(i, m))
      inst.receiveShadow = mat !== grass
      inst.castShadow = mat !== grass && !blooms.includes(mat as T.MeshBasicMaterial)
      scene.add(inst)
    }
  function points(a: number[], color: string, size: number) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
    const p = new T.Points(
      g,
      new T.PointsMaterial({
        map: halo,
        color,
        size,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(p)
    return p
  }
  const lamps = points(flames, '#ff952f', 3.3)
  const flies = points(
    Array.from({ length: 6000 }, (_, i) => (i % 3 === 1 ? rand() ** 2 * 9 : (rand() - 0.5) * 96)),
    '#ffdc76',
    0.18,
  )
  const sun = new T.DirectionalLight('#bee2ff', 2.4)
  scene.add(sun, sun.target)
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    near: 1,
    far: 112,
  })
  sun.shadow.normalBias = 0.028
  sun.shadow.bias = -0.0003
  const hemi = new T.HemisphereLight('#b2ddff', '#81789b', 1.65)
  scene.add(hemi)
  const lights = Array.from({ length: 3 }, () => {
    const l = new T.PointLight('#ff9038', 17, 8)
    scene.add(l)
    return l
  })
  const sources: T.Vector3[] = []
  for (let i = 0; i < flames.length; i += 3) sources.push(new T.Vector3().fromArray(flames, i))
  return {
    rock,
    update: (camera: T.Camera, t: number) => {
      const day = (1 - Math.cos(t * 0.027)) / 2
      wind.value = t * 1.8
      water.uniforms.time.value = t
      sky.position.copy(camera.position)
      skyMat.color.setRGB(0.78 + day * 0.6, 0.93 + day * 0.3, 1)
      hemi.intensity = 1.45 + day * 1.4
      sun.intensity = 2.28 + day * 1.75
      sun.color.setRGB(0.57 + day * 0.75, 0.81 + day * 0.16, 1 - day * 0.32)
      sun.target.position.set(game.player.x, 0, game.player.z)
      sun.position.copy(sun.target.position).add(new T.Vector3(-27 + day * 51, 25 + day * 18, -25))
      sun.castShadow = options.quality > 0
      const res = [512, 1024, 2048, 4096][options.quality]
      if (sun.shadow.mapSize.x !== res) {
        sun.shadow.mapSize.set(res, res)
        sun.shadow.map?.dispose()
        sun.shadow.map = null
      }
      fog.color.setRGB(0.041 + 0.12 * day, 0.117 + 0.09 * day, 0.22 + 0.09 * day)
      flies.position.set(Math.sin(t * 0.4), Math.sin(t) * 0.42, Math.cos(t * 0.5))
      flies.geometry.setDrawRange(0, (options.quality + 1) * 500)
      lamps.material.size = 3.2 + 0.3 * Math.sin(t * 14)
      gate.visible = game.quest >= 3
      if (gate.visible) gate.scale.setScalar(1.8 + 0.12 * Math.cos(t * 3))
      sources.sort(
        (a, b) => a.distanceToSquared(camera.position) - b.distanceToSquared(camera.position),
      )
      lights.forEach((l, i) => {
        l.position.copy(sources[i])
        l.intensity = 17 + 2 * Math.sin(i + t * 10)
      })
    },
  }
}
