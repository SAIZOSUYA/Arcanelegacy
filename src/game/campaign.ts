import {
  Realm,
  distance,
  site,
  foe,
  options,
  spells,
  ground,
  type Foe,
  type Point,
  type Panel,
} from './realm'
import { chapters, orders, sealHints } from './story'
import type { Checkpoint, Progress } from './checkpoint'

export function island(x: number, z: number) {
  return (
    Math.abs(x) < 3.4 ||
    Math.abs(z - 2) < 3.5 ||
    Math.hypot(x, z - 34) < 15 ||
    Math.hypot(x, z + 32) < 18 ||
    Math.hypot(x, z - 2) < 10 ||
    Math.hypot(Math.abs(x) - 23, z - 2) < 10 ||
    Math.hypot(x + 30, z - 25) < 9 ||
    (Math.abs(x + 24) < 3 && z > 1 && z < 26)
  )
}
export const lava = (x: number, z: number) =>
  Math.abs(x) > 3.3 && Math.abs(z - 3 - 4 * Math.sin(x * 0.29)) < 2.3
export function elevation(r: number, x: number, z: number) {
  if (!r) return ground(x, z)
  if (r === 3 || r === 5) return 1.8 * Math.sin(z * 0.085) + 0.09 * Math.abs(x)
  if (r === 7) return 0.36 * Math.cos(Math.hypot(x, z) / 3)
  const hill = Math.sin(x * 0.18) * Math.cos(z * 0.16)
  if (r === 2 && Math.hypot(x - 12, z - 14) < 12) return -0.35
  if (r === 4 && lava(x, z)) return -0.32
  if (r === 1) return -0.5 * Math.max(0, 10 - Math.hypot(x + 30, z - 25))
  return hill * (r === 2 ? 1.65 : r === 6 ? 1.1 : 0.45)
}
export class Campaign extends Realm {
  worlds: (Progress | null)[] = Array(8).fill(null)
  phase = 0
  choice = 0
  ending = 0
  started = false
  wardHint = ''
  get climbing() {
    return (
      this.region > 0 &&
      this.region <= 2 &&
      !this.mount &&
      !this.phoenix &&
      distance(this.player, this.sites[3]) < 3.3
    )
  }
  height(i: number) {
    if (i !== 3) return 0
    return [0, 3, 3, 0, 0, 6, 4, 0][this.region]
  }
  get traversalHint() {
    if (this.climbing && this.y < 2.7) return 'Hold Space to climb the altar'
    if (this.region === 6) return 'Space · Swim up    C · Dive'
    if (this.mount === 1 || this.phoenix) return 'Space · Ascend    C · Descend'
    if (this.airborne || this.region === 4) return 'B · Summon broom'
    return ''
  }
  movie = { title: '', text: '', focus: { x: 0, z: 0 }, time: 0, next: 'play' as Panel }
  get chapter() {
    return chapters[this.region]
  }
  get airborne() {
    return this.region === 3 || this.region === 5
  }
  get reputation() {
    return this.worlds
      .slice(1)
      .reduce((n, w, i) => n + ((i + 1 === this.region ? this.choice : w?.choice) === 1 ? 1 : 0), 0)
  }
  get dominion() {
    return this.worlds
      .slice(1)
      .reduce((n, w, i) => n + ((i + 1 === this.region ? this.choice : w?.choice) === 2 ? 1 : 0), 0)
  }
  get kael() {
    return (this.region === 1 ? this.side : this.worlds[1]?.side) === 2
  }
  get unlocked() {
    return Array.from({ length: 16 }, (_, i) => i).filter((i) => this.knows(i))
  }
  get sealsWon() {
    return this.worlds
      .slice(1)
      .filter((w, i) => (this.region === i + 1 ? this.quest : (w?.quest ?? 0)) >= 3).length
  }
  knows(i: number) {
    if (i < 5) return true
    if (i === 5) return this.learned
    if (i === 9 || i === 10 || i === 11) {
      const n = i - 6
      return !!(this.region === n ? this.sites[5].used : this.worlds[n]?.used[5])
    }
    if (i === 15) return this.region === 7 || !!this.worlds[7]
    const r = chapters.findIndex((c) => c.reward === i)
    return (r === this.region ? this.quest : (this.worlds[r]?.quest ?? 0)) >= 3
  }
  accessible(n: number) {
    return (
      n === 0 || n === 1 || (this.region === n - 1 ? this.quest : this.worlds[n - 1]?.quest) === 4
    )
  }
  record() {
    const { quest, side, choice, phase } = this
    this.worlds[this.region] = {
      quest,
      side,
      choice,
      phase,
      used: this.sites.map((s) => s.used),
      health: this.foes.map((e) => e.hp),
    }
  }
  snapshot(): Checkpoint {
    this.record()
    const {
      level,
      points,
      power,
      vitality,
      focus,
      herbs,
      potions,
      robe,
      crown,
      learned,
      relic,
      blade,
      spell,
      ending,
      first,
      yaw,
      pitch,
    } = this
    return {
      version: 2,
      stamp: Date.now(),
      region: this.region,
      worlds: this.worlds.slice(),
      player: { ...this.player },
      settings: { ...options },
      stats: {
        level,
        points,
        power,
        vitality,
        focus,
        herbs,
        potions,
        robe,
        crown,
        learned,
        relic,
        blade,
        hp: Math.ceil(this.hp),
        mana: Math.floor(this.mana),
        spell,
        ending,
        first,
        yaw,
        pitch,
        mount: this.mount,
        y: this.y,
      },
    }
  }
  restore(saved: Checkpoint) {
    this.worlds = saved.worlds.slice()
    this.enter(saved.region, true)
    Object.assign(this, saved.stats)
    Object.assign(options, saved.settings)
    this.player = { ...saved.player }
    if (!this.knows(this.spell)) this.spell = 0
    if (this.airborne && !island(this.player.x, this.player.z)) {
      this.mount = 1
      this.y = Math.max(2, this.y)
    }
    if (!this.hp) this.revive()
  }
  enter(n: number, loading = false) {
    if (!loading && this.started) this.record()
    if (!loading && !this.accessible(n)) return
    this.region = n
    this.started = true
    const c = this.chapter,
      w = this.worlds[n]
    const [x, z, a, b] = c.landmarks
    if (n) {
      const sky = this.airborne
      this.sites = [
        site('elder', c.guide, 0, 29),
        site('herbalist', c.ally, 7, 34),
        site('rune', c.tasks[0], x, z),
        site('rune', c.tasks[1], a, b),
        site('gate', n === 7 ? 'Heart of Eternity' : 'Seal of Eternity', 0, -44),
        site('chest', c.treasure, -30, 25),
        site('book', 'Book of echoes', -6, 34),
        site('herb', 'Moonleaf', 5, 26),
        site('herb', 'Moonleaf', -6, -26),
        site('herb', 'Moonleaf', sky ? 24 : -16, sky ? 5 : 19),
      ]
      this.foes = [
        foe(x + 2, z + 2),
        foe(a - 2, b + 2),
        foe(0, -32, true),
        foe(-27, 24),
        foe(4, -30),
        foe(-4, -30),
      ]
      this.foes.forEach((e, i) => {
        e.name =
          i === 2
            ? `${c.boss} · ${c.epithet}`
            : i === 3
              ? 'Keeper of the vault'
              : i > 3
                ? n === 6
                  ? 'Reef serpent'
                  : 'Shadow echo'
                : c.enemy
        e.max = e.hp =
          i === 2
            ? n === 7
              ? 1000
              : 520 + n * 185
            : i === 3
              ? 260 + n * 45
              : i > 3
                ? 65
                : 100 + n * 32
        if (i > 3) e.hp = 0
      })
    } else {
      const valley = new Realm()
      this.foes = valley.foes
      this.sites = valley.sites
    }
    this.quest = w?.quest ?? 0
    this.side = w?.side ?? 0
    this.phase = w?.phase ?? 0
    this.choice = w?.choice ?? 0
    this.sites.forEach((s, i) => {
      s.used = w?.used[i] ?? false
    })
    this.foes.forEach((e, i) => {
      e.hp = w?.health[i] ?? e.hp
    })
    this.shots = []
    this.circles = []
    this.effects = []
    this.obstacles = []
    this.player = { x: 0, z: 36 }
    this.y =
      this.vy =
      this.mount =
      this.yaw =
      this.slow =
      this.lift =
      this.frozenTime =
      this.phoenix =
      this.armor =
        0
    this.pitch = -0.09
    this.until = 0
    this.record()
    if (!loading && n && !w) this.cut(c.name, c.intro, this.sites[0])
    else if (!loading) this.open('play')
  }
  cut(title: string, text: string, p: Point, next: Panel = 'play') {
    this.movie = { title, text, focus: { x: p.x, z: p.z }, time: 0, next }
    this.open('cinema')
    this.sound(3)
    this.speak(text)
  }
  get objective() {
    if (!this.region) return super.objective
    const c = this.chapter
    return [
      `Speak to ${c.guide}`,
      `Restore ${this.goals[0] === this.sites[3] ? c.tasks[1] : c.tasks[0]} · ${2 - this.seals.length}/2`,
      `Defeat ${c.boss}`,
      this.region === 7 ? 'Approach the heart' : 'Claim the seal at the portal',
      this.region === 7
        ? 'The seven seals are whole'
        : 'M · Travel to ' + chapters[this.region + 1]?.name,
    ][this.quest]
  }
  get goals() {
    if (this.region && this.quest === 1) {
      const order = this.region === 4 || this.region === 6 ? [3, 2] : [2, 3]
      return order
        .map((i) => this.sites[i])
        .filter((s) => !s.used)
        .slice(0, 1)
    }
    return super.goals
  }
  get sideText() {
    if (this.side !== 1) return null
    if (!this.region) return this.herbs < 2 ? `Gather moonleaf · ${this.herbs}/2` : 'Return to Lyra'
    return this.sites[5].used
      ? `Return to ${this.chapter.ally}`
      : `Find ${this.chapter.treasure} · west`
  }
  interact() {
    const s = this.nearby,
      c = this.chapter,
      n = this.region
    if (!s || !n || s.type === 'book' || s.type === 'herb') return super.interact()
    if (s.type === 'gate') {
      if (this.quest === 3) this.open('decision')
      else if (this.quest === 4) this.open(n === 7 ? 'ending' : 'atlas')
      else this.tell(`${c.boss} still guards this gate`)
      return
    }
    if (s.type === 'chest') {
      if (this.foes[3].hp > 0) return this.tell('Defeat the keeper of the vault')
      s.used = true
      this.potions += 2
      if (n === 1) this.blade = true
      this.cut(
        c.treasure,
        n >= 3 && n <= 5
          ? `Spell unlocked: ${spells[n + 6].name}. ${spells[n + 6].text}`
          : n === 1
            ? 'Lionheart binds to your staff. All your attacks deal 18% more damage.'
            : 'A memory stirs in the relic. Return it to ' + c.ally + ' to earn a talent point.',
        s,
      )
      return
    }
    if (s.type === 'rune') {
      if (!this.quest) return this.tell('Speak to ' + c.guide + ' first')
      if (this.goals[0] !== s) return this.tell(this.objective)
      const i = this.sites.indexOf(s) - 2
      if (this.foes[i].hp > 0) return this.tell('Defeat the ' + c.enemy + ' first')
      if (this.y < this.height(i + 2) - 0.85)
        return this.tell(
          n === 6
            ? 'Swim up · Hold Space'
            : n === 5
              ? 'B · Summon broom, then Space to rise'
              : 'Hold Space to climb the altar',
        )
      const id = (n + i * 3) % 6
      this.wardHint = sealHints[id]
      this.puzzle = { site: s, order: orders[id], step: 0, miss: false }
      this.open('seal')
      return
    }
    let text = c.line,
      action = 'Continue'
    if (s.type === 'elder') {
      if (!this.quest) this.quest = 1
    } else if (this.side === 2) text = 'The debt is mine. I will remember your kindness.'
    else if (this.sites[5].used) {
      this.side = 2
      this.levelUp()
      this.potions += 2
      text =
        n === 1
          ? 'Keep the blade. You have my word, and my bow beside you.'
          : 'You kept your promise. Take these potions and a talent point.'
    } else {
      this.side = 1
      text = c.rumor
      action = 'Seek the relic'
    }
    this.dialog = { name: s.name, text, action }
    this.open('dialog')
    this.speak(text)
  }
  decide(share: boolean) {
    if (this.quest !== 3) return
    this.quest = 4
    this.choice = share ? 1 : 2
    if (this.region === 7) {
      this.ending = share ? (this.reputation >= 5 ? 1 : 2) : 3
      this.record()
      this.open('ending')
      return
    }
    if (share) {
      this.vitality++
      this.hp = this.maxHp
    } else this.power++
    this.record()
    this.open('atlas')
  }
  inscribe(n: number) {
    super.inscribe(n)
    if (!this.region || !this.puzzle.site?.used) return
    const c = this.chapter
    if (this.quest === 2) {
      this.armor = [2, 5].includes(this.region) ? 6 : 0
      this.cut(c.boss, c.challenge, this.boss)
    } else
      this.cut(
        this.puzzle.site.name,
        'A strand of light winds around your wrist. ' +
          this.objective.split(' ·')[0] +
          ' to wake the guardian.',
        this.puzzle.site,
      )
  }
  onDefeat(e: Foe) {
    if (!this.region || !e.boss) return
    this.armor = 0
    this.foes.slice(4).forEach((f) => (f.hp = 0))
    if (this.region === 7 && this.phase < 2) {
      this.phase++
      this.quest = 2
      e.hp = e.max
      e.attack = 2.4
      e.turn = 0
      e.frozen = 0
      this.cut(
        this.phase === 1 ? 'The corrupted heir' : 'Reality unbound',
        this.phase === 1
          ? 'The wizard tears off his human shape. Shadows spill from his ribs.'
          : 'The stars shatter. All seven elements turn against you.',
        e,
      )
      return
    }
    this.potions += 2
    this.record()
    this.cut(
      `${this.chapter.boss} falls`,
      this.chapter.farewell +
        (this.region === 7 ? '' : ` You learned ${spells[this.chapter.reward].name}.`),
      e,
    )
  }
  select(n: number) {
    if (!this.knows(n)) {
      this.tell('This spell is still sealed')
      return
    }
    super.select(n)
  }
  strike(e: Foe, s: number) {
    if (
      e.boss &&
      ((this.region === 2 && [0, 6, 10].includes(s)) || (this.region === 5 && [2, 13].includes(s)))
    )
      this.armor = 0
    super.strike(e, s)
  }
  cast(n = this.spell) {
    if (n < 6 || n === 16) return super.cast(n)
    if (!this.knows(n) || this.cooldown[n]) return
    const s = spells[n],
      p = this.player,
      t = this.target()
    if (this.mana < s.mana) return this.tell('Not enough mana')
    if ((n === 13 || n === 9) && !t) return this.tell('Face an enemy to cast')
    this.mana -= s.mana
    this.cooldown[n] = s.delay
    this.castTime = 0.44
    this.sound(n % 6)
    this.burst(p, n)
    if (n === 8) {
      for (let i = 0; i < 20; i++) {
        const x = p.x + 0.45 * Math.sin(this.yaw),
          z = p.z - 0.45 * Math.cos(this.yaw)
        if (!this.walkable(x, z)) break
        p.x = x
        p.z = z
      }
      this.dodge = 0.42
      return
    }
    if (n === 10) {
      this.phoenix = 8
      this.hp = this.maxHp
      this.y = Math.max(1, this.y)
      return
    }
    if (n === 11) {
      this.frozenTime = 4
      return
    }
    if (n === 12) this.lift = 2.4
    const center = n === 9 ? t! : p
    for (const e of this.foes) {
      if (!e.hp || (e.boss && this.quest !== 2)) continue
      const d = distance(e, center)
      if (d > (n === 14 ? 15 : n === 9 ? 12 : n === 13 ? 30 : 24)) continue
      if (n === 7 && (e.x - p.x) * Math.sin(this.yaw) - (e.z - p.z) * Math.cos(this.yaw) < 0.55 * d)
        continue
      if (n === 13 && e !== t) continue
      if (n === 12) {
        e.frozen = 2.4
        const x = (e.x + p.x) / 2,
          z = (e.z + p.z) / 2
        if (this.walkable(x, z)) {
          e.x = x
          e.z = z
        }
      }
      this.strike(e, n)
    }
  }
  bossAttack(e: Foe, a: number) {
    const n = this.region
    if (!n) return false
    const turn = e.turn,
      p = this.player
    const fan = (spread: number, count: number, spell: number) => {
      for (let i = 0; i < count; i++) {
        const angle = a + (i - (count - 1) / 2) * spread
        this.shots.push({
          x: e.x,
          z: e.z,
          height: 1.1,
          vx: Math.sin(angle),
          vz: Math.cos(angle),
          spell,
          life: 5,
          enemy: true,
        })
      }
    }
    const rupture = (text: string, axis = 0) => {
      this.tell(text)
      this.until = this.time + 1.45
      for (let i = axis ? -2 : 0; i <= (axis ? 2 : 0); i++)
        this.circles.push({
          x: p.x + Math.cos(axis) * i * 4,
          z: p.z + Math.sin(axis) * i * 4,
          life: 1.45,
        })
    }
    const summon = () =>
      this.foes.slice(4).forEach((s, i) => {
        s.hp = s.max
        s.attack = 1.5
        s.x = e.x + (i ? 5 : -5)
        s.z = e.z + 3
      })
    if (n === 1) {
      if (turn % 2) fan(0.39, 5, 14)
      else rupture('Earthquake · dodge sideways', 1.57)
    }
    if (n === 2) {
      this.armor = 3
      if (turn % 2) fan(0.24, 7, 1)
      else rupture('Ice spikes · move back', 0.01)
    }
    if (n === 3) {
      e.x = p.x > 0 ? -6 : 6
      e.z = -28
      if (turn % 3 === 1) summon()
      else fan(0.19, 5, 5)
      rupture('Shadow rift')
    }
    if (n === 4) {
      fan(0.135, 9, 0)
      if (turn % 2 === 0) rupture('Lava eruption', turn * 0.8)
    }
    if (n === 5) {
      if (turn % 3 === 1) this.armor = 3.5
      fan(0.08, 3, 13)
      rupture('Solar beam', a + 1.57)
    }
    if (n === 6) {
      if (turn % 3 === 1) summon()
      fan(0.21, 9, 12)
      rupture('Rising tide', 0.01)
    }
    if (n === 7) {
      e.attack = 2.3 - this.phase * 0.4
      fan(0.24, 5 + this.phase * 2, this.phase === 2 ? turn % 3 : 5)
      rupture('Fracture · dodge', this.phase === 2 ? turn * 0.67 : 0)
      if (this.phase > 0 && turn % 3 === 0) summon()
    }
    return true
  }
  ride(kind: number) {
    if (!this.region || this.region === 6)
      return this.tell(this.region ? 'Swim with Space and C' : 'Mounts await in the Seven Realms')
    if (this.airborne && !island(this.player.x, this.player.z))
      return this.tell('Land on an island first')
    this.mount = this.mount === kind ? 0 : kind
    this.y = this.mount === 1 ? 2 : 0
    this.sound(3)
    this.tell(
      this.mount === 1
        ? 'Broom · Space rises, C descends'
        : this.mount === 2
          ? 'Astral stag'
          : 'Dismounted',
    )
  }
  walkable(x: number, z: number) {
    if (!this.region) return super.walkable(x, z)
    if (Math.abs(x) >= 40 || Math.abs(z) >= 49) return false
    if (this.airborne && !island(x, z) && !this.flying()) return false
    return !this.obstacles.some((o) => distance(o, { x, z }) < o.r && this.y < o.r * 2.8)
  }
  update(dt: number) {
    const before = this.time
    super.update(dt)
    if (!this.hp) return
    const p = this.player
    if (this.climbing && (this.keys.has('Space') || this.y > 2.87)) {
      this.vy = 0
      this.y = Math.min(3, this.y + dt * 3.6)
    }
    if (this.region === 4 && lava(p.x, p.z) && this.y < 0.45) this.injure(9)
    if (this.airborne && !island(p.x, p.z) && !this.flying()) {
      this.mount = 1
      this.y = 2
    }
    if (this.sites[6]?.type === 'book' && this.learned) this.sites[6].used = true
    if (Math.floor(before) !== Math.floor(this.time)) {
      const t = this.target()
      if (t && this.kael && this.region && Math.floor(this.time) % 3 === 0) this.strike(t, 2)
      if (this.phoenix)
        for (const e of this.foes)
          if (e.hp && (!e.boss || this.quest === 2) && distance(p, e) < 14) this.strike(e, 10)
    }
  }
}
