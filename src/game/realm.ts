import { newSpells } from './story'
export type Point = { x: number; z: number }
export type Panel =
  | 'title'
  | 'loading'
  | 'play'
  | 'pause'
  | 'settings'
  | 'controls'
  | 'credits'
  | 'inventory'
  | 'map'
  | 'wheel'
  | 'dialog'
  | 'seal'
  | 'fallen'
  | 'victory'
  | 'atlas'
  | 'cinema'
  | 'decision'
  | 'ending'
  | 'error'
export const spells = [
  {
    name: 'Fireball',
    color: '#ff8644',
    mana: 10,
    delay: 0.55,
    text: 'Hurl flame. Shatter frozen foes for double damage.',
  },
  {
    name: 'Frost lance',
    color: '#6edfff',
    mana: 14,
    delay: 3,
    text: 'Pierce an enemy and freeze it in place.',
  },
  {
    name: 'Chain bolt',
    color: '#b5abff',
    mana: 18,
    delay: 2,
    text: 'Strike instantly. Arcs to a second nearby foe.',
  },
  {
    name: 'Aegis',
    color: '#ffe196',
    mana: 18,
    delay: 7,
    text: 'Block every incoming strike for four seconds.',
  },
  {
    name: 'Renewal',
    color: '#67ffc1',
    mana: 25,
    delay: 8,
    text: 'Restore 45 health in a burst of life.',
  },
  {
    name: 'Soul rend',
    color: '#e578ff',
    mana: 24,
    delay: 4,
    text: 'Drain life from a foe. Restore 20 health on hit.',
  },
  ...newSpells,
]
export const robes = ['#18243b', '#74162d', '#185447', '#583177']
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export const ground = (x: number, z: number) => {
  const bank = Math.abs(z - 10)
  if (bank < 6) return Math.abs(x) < 2.9 ? 0.13 + 0.34 * Math.cos(((z - 10) * Math.PI) / 12) : -0.6
  return (
    Math.min(1, (bank - 6) / 4) *
    clamp((Math.abs(x) - 3) / 8, 0, 1) *
    (0.45 * Math.sin(z * 0.29) + 0.32 * Math.cos(x * 0.52) + 0.35)
  )
}
export type Site = Point & {
  name: string
  type: 'elder' | 'herbalist' | 'rune' | 'herb' | 'chest' | 'book' | 'gate'
  used: boolean
}
export type Foe = Point & {
  name: string
  boss: boolean
  hp: number
  max: number
  frozen: number
  attack: number
  turn: number
  hit: number
  home: Point
}
export type Shot = Point & {
  vx: number
  vz: number
  height: number
  life: number
  spell: number
  enemy: boolean
  target?: Foe
}
export type Effect = Point & { spell: number; life: number; text: string; start?: Point }
export const foe = (x: number, z: number, boss = false): Foe => ({
  x,
  z,
  home: { x, z },
  name: boss ? 'Vorrak, the Hollow King' : 'Veil wraith',
  boss,
  hp: boss ? 740 : 100,
  max: boss ? 740 : 100,
  frozen: 0,
  attack: 2.3,
  turn: 0,
  hit: 0,
})
export const site = (type: Site['type'], name: string, x: number, z: number): Site => ({
  type,
  name,
  x,
  z,
  used: false,
})
export const options = { quality: 2, music: 36, sound: 60, sensitivity: 45, muted: false }
export class Realm {
  player = { x: 0, z: 36 }
  yaw = 0
  pitch = -0.09
  first = false
  aim = false
  keys = new Set<string>()
  time = 0
  y = 0
  vy = 0
  crouch = false
  stride = 0
  speed = 0
  dodge = 0
  dodgeCD = 0
  castTime = 0
  spell = 0
  hp = 100
  mana = 100
  cooldown = spells.map(() => 0)
  shield = 0
  special = 0
  hurt = 0
  level = 1
  points = 0
  power = 0
  vitality = 0
  herbs = 0
  potions = 2
  robe = 0
  crown = false
  quest = 0
  side = 0
  region = 0
  focus = 0
  blade = false
  mount = 0
  frozenTime = 0
  phoenix = 0
  slow = 0
  lift = 0
  armor = 0
  bossAttack(_e: Foe, _angle: number) {
    return false
  }
  onDefeat(_e: Foe) {}
  flying() {
    return this.mount === 1 || this.region === 6 || this.phoenix > 0
  }
  learned = false
  relic = false
  message = ''
  until = 0
  dialog = { name: '', text: '', action: '' }
  puzzle = { site: null as Site | null, order: [] as number[], step: 0, miss: false }
  obstacles: { x: number; z: number; r: number }[] = []
  sites = [
    site('elder', 'Master Soren', -1, 30),
    site('herbalist', 'Lyra', 7, 33),
    site('rune', 'Western seal', -14, -9),
    site('rune', 'Eastern seal', 14, -9),
    site('gate', 'The star gate', 0, -44),
    site('book', 'Book of echoes', -7, 32),
    site('chest', 'Astral coffer', -30, 22),
    ...[
      [-8, 24],
      [11, 23],
      [15, 36],
      [-16, 41],
      [23, -15],
      [-21, -3],
      [9, -23],
    ].map(([x, z]) => site('herb', 'Moonleaf', x, z)),
  ]
  foes = [foe(-11, -6), foe(11, -6), foe(0, -32, true)]
  shots: Shot[] = []
  effects: Effect[] = []
  circles: (Point & { life: number })[] = []
  open: (p: Panel) => void = () => {}
  sound: (s: number, p?: Point) => void = () => {}
  speak: (s: string) => void = () => {}
  get maxHp() {
    return 100 + 25 * this.vitality
  }
  get boss() {
    return this.foes[2]
  }
  get seals() {
    return this.sites.filter((s) => s.type === 'rune' && !s.used)
  }
  get goals(): Point[] {
    switch (this.quest) {
      case 0:
        return [this.sites[0]]
      case 1:
        return this.seals
      case 2:
        return [this.boss]
      case 3:
        return [this.sites[4]]
      default:
        return []
    }
  }
  get objective() {
    return [
      'Speak to Master Soren',
      `Awaken the two seals  ·  ${2 - this.seals.length}/2`,
      'Defeat the Hollow King',
      'Enter the star gate',
      'The valley is safe',
    ][this.quest]
  }
  get nearby() {
    return this.sites
      .filter((s) => !s.used && distance(this.player, s) < 3.3)
      .sort((a, b) => distance(this.player, a) - distance(this.player, b))[0]
  }
  tell(text: string) {
    this.message = text
    this.until = this.time + 2.8
  }
  burst(p: Point, spell: number, text = '', start?: Point) {
    this.effects.push({ x: p.x, z: p.z, spell, text, life: 0.85, start })
  }
  levelUp() {
    this.level++
    this.points++
    this.hp = this.maxHp
    this.mana = 100
    this.tell(`Level ${this.level}  ·  Spend a talent point in Inventory`)
    this.sound(4)
  }
  inscribe(n: number) {
    const puzzle = this.puzzle
    if (!puzzle.site || puzzle.site.used) return
    puzzle.miss = puzzle.order[puzzle.step] !== n
    this.sound(puzzle.miss ? 7 : n)
    puzzle.step = puzzle.miss ? 0 : puzzle.step + 1
    if (puzzle.step === puzzle.order.length) {
      puzzle.site.used = true
      this.burst(puzzle.site, 3)
      if (!this.seals.length) {
        this.quest = 2
        this.levelUp()
      } else this.tell('Seal awakened')
      this.open('play')
    }
  }
  interact() {
    const s = this.nearby
    if (!s) {
      this.tell('Move closer to interact')
      return
    }
    const talk = (text: string, action = 'Farewell') => {
      this.dialog = { name: s.name, text, action }
      this.open('dialog')
      this.speak(text)
    }
    switch (s.type) {
      case 'elder':
        if (!this.quest) {
          this.quest = 1
          talk(
            'The Hollow King has bound our academy in shadow. Cross the bridge and awaken both blue seals. Defeat their guardians first, then face the King at the star gate.',
            'Accept the trial',
          )
        } else
          talk(
            this.quest >= 3
              ? 'Light returns to the valley. You have earned a place among us.'
              : 'Strike a frozen foe with fire to shatter its armor. The Book of Echoes to the west holds another secret.',
          )
        break
      case 'herbalist':
        if (this.side === 2) talk('Your gift saved the wounded. May the stars watch over you.')
        else if (this.herbs >= 2) {
          this.side = 2
          this.herbs -= 2
          this.potions += 3
          this.levelUp()
          talk(
            'Two moonleaves! With these I can tend to our wounded. Take these three potions for the journey.',
            'Collect reward',
          )
        } else {
          this.side = 1
          talk(
            'I need two moonleaves for the wounded. Look for clusters of luminous green leaves near the bridge. I will trade you three potions.',
            'Find moonleaf',
          )
        }
        break
      case 'rune':
        if (!this.quest) {
          this.tell('Speak to Master Soren first')
          return
        }
        if (this.foes[s.x < 0 ? 0 : 1].hp > 0) {
          this.tell('Defeat the nearby veil wraith first')
          return
        }
        this.puzzle = { site: s, order: s.x < 0 ? [1, 2, 0] : [2, 0, 1], step: 0, miss: false }
        this.open('seal')
        break
      case 'gate':
        if (this.quest === 3) {
          this.quest = 4
          this.open('victory')
          this.sound(4)
        } else
          this.tell(
            this.quest === 4
              ? 'The gate is open. The trial is complete.'
              : 'The Hollow King binds this gate.',
          )
        break
      case 'herb':
        this.herbs++
        s.used = true
        this.tell('Moonleaf collected')
        this.sound(4)
        break
      case 'book':
        s.used = true
        this.learned = true
        this.sound(5)
        talk(
          '“What the shadow takes, the light may reclaim.” You have learned Soul Rend. Use the sixth spell to steal life from your foes.',
          'Learn Soul Rend',
        )
        break
      case 'chest':
        this.relic = true
        s.used = true
        this.tell('Equipped star amulet  ·  +25% damage')
        this.sound(3)
        break
    }
  }
  drink() {
    if (!this.potions || this.hp >= this.maxHp) return
    this.potions--
    this.hp = Math.min(this.hp + 60, this.maxHp)
    this.sound(4)
    this.burst(this.player, 4, '+ HP')
  }
  select(n: number) {
    if (n === 5 && !this.learned) {
      this.tell('Seek the Book of Echoes near Master Soren')
      return
    }
    this.spell = n
    this.sound(8)
  }
  target() {
    const p = this.player
    return this.foes
      .filter((e) => {
        const d = distance(e, p)
        const dot = (e.x - p.x) * Math.sin(this.yaw) - (e.z - p.z) * Math.cos(this.yaw)
        return (
          e.hp > 0 &&
          (!e.boss || this.quest === 2) &&
          d < 29 &&
          (d < 3 || dot > d * (this.aim ? 0.86 : 0.7))
        )
      })
      .sort((a, b) => distance(a, p) - distance(b, p))[0]
  }
  strike(e: Foe, s: number) {
    if (e.hp <= 0) return
    const combo = s === 0 && e.frozen > 0
    const damage = Math.round(
      [25, 17, 36, 0, 0, 50, 82, 35, 0, 90, 20, 0, 38, 80, 54, 155, 65][s] *
        (combo ? 2 : 1) *
        (1 + 0.2 * this.power + (this.relic ? 0.25 : 0) + (this.blade ? 0.18 : 0)) *
        (e.boss && this.armor > 0 ? 0.32 : 1),
    )
    e.hp = Math.max(0, e.hp - damage)
    e.hit = 0.22
    this.burst(
      e,
      s,
      (combo ? 'Shatter!  ' : '') + damage.toString(),
      [2, 7, 13, 15].includes(s) ? { ...this.player } : undefined,
    )
    if (combo) e.frozen = 0
    if (s === 1 || s === 7 || s === 14) e.frozen = e.boss ? 1 : 2.3
    if (s === 5) this.hp = Math.min(this.maxHp, this.hp + 20)
    if (!e.hp) {
      this.sound(6, e)
      if (e.boss) {
        this.quest = 3
        this.shots = []
        this.circles = []
        this.levelUp()
      } else this.tell(`${e.name} vanquished`)
      this.onDefeat(e)
    }
  }
  cast(n = this.spell) {
    if (n === 16) {
      if (this.special > 0) {
        this.tell('Starfall is recharging')
        return
      }
      this.special = 14
      this.burst(this.player, 16)
      this.foes
        .filter((e) => distance(this.player, e) < 15 && (!e.boss || this.quest === 2))
        .forEach((e) => this.strike(e, n))
    } else {
      const s = spells[n]
      if (this.cooldown[n] > 0) return
      if (this.mana < s.mana) {
        this.tell('Not enough mana')
        return
      }
      this.mana -= s.mana
      this.cooldown[n] = s.delay
      const t = this.target()
      if (n === 4) {
        this.hp = Math.min(this.maxHp, this.hp + 45)
        this.burst(this.player, n, 'Renewal')
      } else if (n === 3) {
        this.shield = 4
        this.burst(this.player, n, 'Shielded')
      } else if (n === 2 && t) {
        this.strike(t, n)
        const next = this.foes.find(
          (e) => e !== t && e.hp > 0 && (!e.boss || this.quest === 2) && distance(t, e) < 24,
        )
        if (next) this.strike(next, n)
      } else {
        this.shots.push({
          ...this.player,
          vx: Math.sin(this.yaw),
          vz: -Math.cos(this.yaw),
          height: 1.25 + this.y,
          spell: n,
          life: 1.2,
          enemy: false,
          target: t,
        })
      }
    }
    this.castTime = 0.44
    this.sound(n === 16 ? 6 : n)
  }
  injure(damage: number) {
    if (this.dodge > 0 || this.hurt > 0) return
    if (this.shield > 0) {
      this.burst(this.player, 3, 'Blocked')
      return
    }
    this.hp = Math.max(0, this.hp - damage)
    this.hurt = 0.5
    this.sound(7)
    this.burst(this.player, 7, `−${damage}`)
  }
  revive() {
    this.hp = this.maxHp
    this.mana = 100
    this.player = { x: 0, z: this.quest > 1 ? 0 : 36 }
    this.vy = this.y = this.slow = this.mount = 0
    this.shots = []
    this.circles = []
    this.yaw = 0
    this.pitch = -0.09
    this.shield = 5
    for (const e of this.foes) {
      e.x = e.home.x
      e.z = e.home.z
      e.attack = 2.3
    }
    this.open('play')
  }
  walkable(x: number, z: number) {
    return (
      Math.abs(x) < 40 &&
      Math.abs(z) < 49 &&
      (Math.abs(z - 10) >= 6 || Math.abs(x) < 2.3) &&
      !this.obstacles.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < o.r ** 2)
    )
  }
  update(dt: number) {
    const p = this.player,
      k = (code: string) => Number(this.keys.has(code))
    this.time += dt
    for (const timer of ['slow', 'frozenTime', 'phoenix', 'lift', 'armor'] as const)
      this[timer] = Math.max(0, this[timer] - dt)
    this.yaw += (k('ArrowRight') - k('ArrowLeft')) * dt * 2.4
    this.pitch = clamp(this.pitch + (k('ArrowUp') - k('ArrowDown')) * dt, -0.86, 0.65)
    this.crouch = !!k('KeyC') && !this.flying()
    const side = k('KeyD') - k('KeyA'),
      forward = k('KeyW') - k('KeyS') || (this.dodge > 0 && !side ? -1 : 0)
    const speed =
      this.dodge > 0
        ? 15
        : this.slow
          ? 2
          : this.flying()
            ? this.region === 6
              ? 7
              : 14
            : this.mount === 2
              ? 11
              : this.crouch
                ? 2
                : this.aim
                  ? 3
                  : k('ShiftLeft') || k('ShiftRight')
                    ? 9
                    : 5.2
    const step = (dt * speed) / Math.max(1, Math.hypot(side, forward))
    const dx = step * (side * Math.cos(this.yaw) + forward * Math.sin(this.yaw)),
      dz = step * (side * Math.sin(this.yaw) - forward * Math.cos(this.yaw))
    if (this.walkable(p.x + dx, p.z)) p.x += dx
    if (this.walkable(p.x, p.z + dz)) p.z += dz
    this.speed = side || forward ? speed : 0
    const prev = Math.floor(this.stride / Math.PI)
    this.stride += this.speed * dt * 1.95
    if (!this.y && Math.floor(this.stride / Math.PI) > prev) this.sound(Math.abs(p.x) < 3 ? 9 : 10)
    if (this.flying()) {
      this.vy = 0
      this.y = clamp(this.y + (k('Space') - k('KeyC')) * dt * 7, 0, 13)
    } else this.vy -= 18 * dt
    this.y = Math.max(0, this.y + this.vy * dt)
    if (!this.y) this.vy = 0
    this.mana = Math.min(100, this.mana + dt * (7 + this.focus * 1.6))
    for (const timer of ['dodge', 'dodgeCD', 'shield', 'special', 'hurt', 'castTime'] as const)
      this[timer] = Math.max(0, this[timer] - dt)
    this.cooldown = this.cooldown.map((v) => Math.max(0, v - dt))
    this.effects = this.effects.filter((b) => (b.life -= dt) > 0)
    this.circles = this.circles.filter((b) => {
      if ((b.life -= this.frozenTime ? 0 : dt) > 0) return true
      this.burst(b, 17)
      this.sound(7, b)
      if (distance(b, p) < 3.5) {
        this.injure(32)
        if (this.region === 2 && !this.shield && !this.dodge) this.slow = 1.8
      }
      return false
    })
    if (!this.region) this.sites[1].x = 7 + Math.sin(this.time * 0.45) * 1.8
    for (const e of this.foes) {
      e.hit -= dt
      e.frozen -= dt
      if (e.hp <= 0 || e.frozen > 0 || this.frozenTime || (e.boss && this.quest !== 2)) continue
      const d = distance(p, e)
      if (d > (e.boss ? 27 : 16)) continue
      const a = Math.atan2(p.x - e.x, p.z - e.z)
      if (d > 6) {
        const speed = (e.boss ? 2 : 1.35) * dt
        const x = e.x + Math.sin(a) * speed,
          z = e.z + Math.cos(a) * speed
        if ((this.region ? this.walkable(x, z) : z < 3) && distance({ x, z }, e.home) < 13) {
          e.x = x
          e.z = z
        }
      }
      e.attack -= dt
      if (e.attack <= 0) {
        e.turn++
        e.attack = e.boss ? (e.hp < e.max / 2 ? 1.65 : 2.35) : 3
        this.sound(7, e)
        if (e.boss && this.bossAttack(e, a)) continue
        if (e.boss && e.turn % 2 === 0) {
          this.circles.push({ ...p, life: 1.45 })
          this.tell('R · Dodge the rupture!')
          this.until = this.time + 1.45
        } else
          for (const offset of e.boss ? [-0.28, 0, 0.28] : [0]) {
            this.shots.push({
              x: e.x,
              z: e.z,
              height: 1.1,
              vx: Math.sin(a + offset),
              vz: Math.cos(a + offset),
              spell: 17,
              life: 4,
              enemy: true,
            })
          }
      }
    }
    this.shots = this.shots.filter((b) => {
      if (b.enemy && this.frozenTime) return true
      if (b.target) {
        const a = Math.atan2(b.target.x - b.x, b.target.z - b.z)
        b.vx = Math.sin(a)
        b.vz = Math.cos(a)
      }
      const move = dt * (b.enemy ? 7 : 26)
      b.x += b.vx * move
      b.z += b.vz * move
      if (b.enemy && distance(p, b) < 0.92 && (this.y < 0.95 || this.flying())) {
        this.injure(this.quest === 2 ? 19 : 13)
        return false
      }
      if (!b.enemy) {
        const hit = this.foes.find(
          (e) => e.hp > 0 && (!e.boss || this.quest === 2) && distance(b, e) < (e.boss ? 2 : 1.22),
        )
        if (hit) {
          this.strike(hit, b.spell)
          return false
        }
      }
      if ((b.life -= dt) <= 0 || this.obstacles.some((o) => distance(o, b) < o.r - 0.35)) {
        this.burst(b, b.spell)
        return false
      }
      return true
    })
    if (!this.hp) this.open('fallen')
  }
}
