import { checkpoint, type Checkpoint } from './checkpoint'
import type { Campaign } from './campaign'

const slot = 'arcane-legacy:slot',
  cache = 'arcane-legacy:checkpoint'
export class SaveBook {
  key = ''
  status = 'No checkpoint yet'
  pending: Checkpoint | null = null
  sending = false
  async load() {
    let latest: Checkpoint | undefined
    try {
      const existing = localStorage.getItem(slot)
      this.key = existing || ''
      latest = checkpoint.safeParse(JSON.parse(localStorage.getItem(cache) || 'null')).data
      if (!existing) return latest
      const response = await fetch('/checkpoint', {
        headers: { 'x-game-key': this.key },
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      })
      if (!response.ok) throw new Error()
      const remote = checkpoint.safeParse((await response.json()).save).data
      if (remote && (!latest || remote.stamp > latest.stamp)) latest = remote
      if (latest) this.status = 'Checkpoint restored'
    } catch {
      this.status = latest ? 'Offline · device save' : 'Sync unavailable'
    }
    return latest
  }
  save(g: Campaign) {
    if (!g.started) return
    const save = g.snapshot()
    try {
      localStorage.setItem(cache, JSON.stringify(save))
      if (!this.key) {
        this.key = crypto.randomUUID()
        localStorage.setItem(slot, this.key)
      }
      this.status = 'Saved on this device'
    } catch {
      this.status = 'Device storage unavailable'
    }
    if (!this.key) return
    this.pending = save
    void this.flush()
  }
  async flush() {
    if (this.sending) return
    this.sending = true
    while (this.pending) {
      const save = this.pending
      this.pending = null
      try {
        const response = await fetch('/checkpoint', {
          method: 'PUT',
          headers: { 'content-type': 'application/json', 'x-game-key': this.key },
          body: JSON.stringify(save),
          keepalive: true,
          signal: AbortSignal.timeout(9000),
        })
        this.status = response.ok
          ? 'Checkpoint synced'
          : (await response.json()).error || 'Sync unavailable'
      } catch {
        this.status = 'Offline · sync pending'
      }
    }
    this.sending = false
  }
}
