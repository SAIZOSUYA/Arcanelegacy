import { createHash } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import { checkpoint } from '@/game/checkpoint'

const failure = (error: string, status = 400) => Response.json({ error }, { status })
async function handle(request: Request) {
  const key = request.headers.get('x-game-key')
  if (!key || !/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(key))
    return failure('Invalid save slot')
  const slot = createHash('sha256').update(key).digest('hex')
  try {
    const writing = request.method === 'PUT'
    if (writing && Number(request.headers.get('content-length')) > 16000)
      return failure('Checkpoint too large')
    const result = writing ? checkpoint.safeParse(await request.json().catch(() => null)) : null
    if (result && !result.success) return failure('Invalid checkpoint')
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    const args = {
      collection: 'checkpoints' as const,
      overrideAccess: false,
      user,
      context: { gameSlot: slot },
      depth: 0,
    }
    const {
      docs: [existing],
    } = await payload.find({ ...args, where: { slot: { equals: slot } }, limit: 1 })
    const saved = checkpoint.safeParse(existing?.progress)
    if (!result)
      return Response.json(
        { save: saved.data ?? null },
        { headers: { 'Cache-Control': 'private, no-store' } },
      )
    const progress = result.data
    if (saved.data && saved.data.stamp > progress.stamp)
      return failure('A newer checkpoint exists', 409)
    if (existing) await payload.update({ ...args, id: existing.id, data: { progress } })
    else await payload.create({ ...args, data: { slot, progress } })
    return Response.json({ saved: true })
  } catch {
    return failure('Checkpoint sync unavailable', 503)
  }
}
export const GET = handle
export const PUT = handle
