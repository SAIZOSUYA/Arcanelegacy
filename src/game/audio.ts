import { options, type Realm, type Point } from './realm'
export class Soundscape {
  ctx?: AudioContext
  music?: GainNode
  fx?: GainNode
  timer = 0
  game?: Realm
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.music = c.createGain()
      this.music.connect(c.destination)
      this.fx = c.createGain()
      this.fx.connect(c.destination)
      this.volume()
      const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
        data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() - 0.5
      const source = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        gain = c.createGain()
      source.buffer = noise
      source.loop = true
      filter.frequency.value = 550
      gain.gain.value = 0.11
      source.connect(filter).connect(gain).connect(this.fx)
      source.start()
      let beat = 0
      const score = () => {
        const r = this.game?.region ?? 0
        const root =
          [1, 0.81, 1.25, 0.66, 0.75, 1.5, 0.57, 0.46][r] *
          [146.83, 110, 130.81, 98, 146.83, 174.61, 130.81, 110][Math.floor(beat / 8) % 8]
        if (beat % 8 === 0)
          for (const harmonic of [0.5, 1, 1.5, 2])
            this.tone(root * harmonic, root * harmonic * 1.003, 6, 0.08, this.music!, 0, 1.5)
        if (beat % 2 === 0)
          this.tone(
            root * [2, 3, 4, 3, 2, 3, 2, 4][(beat / 2) % 8],
            root * 2,
            2,
            0.047,
            this.music!,
            0,
            0.08,
          )
        const water = Math.abs((this.game?.player.z ?? 35) - 10) < 9
        filter.frequency.setTargetAtTime(
          (r ? [0, 370, 1190, 240, 670, 920, 285, 160][r] : water ? 2400 : 460) +
            Math.sin(beat / 6) * 120,
          c.currentTime,
          0.3,
        )
        beat++
      }
      score()
      this.timer = window.setInterval(score, 620)
    }
    this.ctx.resume().catch(() => {})
  }
  volume() {
    if (!this.ctx) return
    this.music!.gain.setTargetAtTime(
      options.muted ? 0 : options.music / 100,
      this.ctx.currentTime,
      0.05,
    )
    this.fx!.gain.setTargetAtTime(
      options.muted ? 0 : options.sound / 100,
      this.ctx.currentTime,
      0.05,
    )
    if (options.muted) window.speechSynthesis?.cancel()
  }
  tone(
    freq: number,
    end: number,
    duration: number,
    volume: number,
    output: GainNode,
    pan = 0,
    attack = 0.015,
  ) {
    const c = this.ctx!,
      t = c.currentTime,
      g = c.createGain(),
      o = c.createOscillator(),
      p = c.createStereoPanner()
    p.pan.value = pan
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(volume, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g).connect(p).connect(output)
    o.start(t)
    o.stop(t + duration)
  }
  play = (id: number, pos?: Point) => {
    if (!this.ctx || options.muted) return
    const pan = pos && this.game ? Math.tanh((pos.x - this.game.player.x) / 9) : 0
    const f = [180, 1210, 870, 390, 520, 87, 165, 95, 750, 108, 71][id]
    this.tone(
      f,
      [45, 422, 62, 750, 1040, 45, 32, 26, 940, 55, 46][id],
      id >= 8 ? 0.18 : 0.88,
      id >= 8 ? 0.09 : 0.24,
      this.fx!,
      pan,
    )
    if (id < 8) this.tone(f * 1.5, f * 1.51, 1.1, 0.1, this.fx!, pan)
  }
  speak = (text: string) => {
    if (!window.speechSynthesis || options.muted || !options.sound) return
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.pitch =
      (
        {
          Lyra: 1.1,
          Kael: 0.87,
          Darius: 0.66,
          Eliora: 0.97,
          Orion: 0.73,
          Seraphine: 1.16,
        } as Record<string, number>
      )[this.game?.dialog.name ?? ''] ?? 0.81
    utterance.rate = 0.94
    utterance.volume = options.sound / 100
    speechSynthesis.cancel()
    speechSynthesis.speak(utterance)
  }
  dispose() {
    clearInterval(this.timer)
    this.ctx?.close()
    this.ctx = undefined
    window.speechSynthesis?.cancel()
  }
}
