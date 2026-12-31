import { z } from 'zod'

const count = (max: number) => z.int().min(0).max(max)
const progress = z.strictObject({
  quest: count(4),
  side: count(2),
  phase: count(2),
  choice: count(2),
  used: z.array(z.boolean()).max(20),
  health: z.array(count(10000)).min(3).max(6),
})
export type Progress = z.infer<typeof progress>
export const checkpoint = z
  .strictObject({
    version: z.literal(2),
    stamp: count(Number.MAX_SAFE_INTEGER),
    region: count(7),
    worlds: z.array(progress.nullable()).length(8),
    player: z.strictObject({ x: z.number().min(-40).max(40), z: z.number().min(-49).max(49) }),
    stats: z.strictObject({
      level: count(100),
      points: count(100),
      power: count(100),
      vitality: count(100),
      focus: count(100),
      herbs: count(200),
      potions: count(200),
      robe: count(3),
      crown: z.boolean(),
      learned: z.boolean(),
      relic: z.boolean(),
      blade: z.boolean(),
      hp: count(3000),
      mana: count(100),
      spell: count(15),
      ending: count(3),
      first: z.boolean(),
      yaw: z.number(),
      pitch: z.number().min(-1).max(1),
      mount: count(2).optional(),
      y: z.number().min(0).max(16).optional(),
    }),
    settings: z.strictObject({
      quality: count(3),
      music: count(100),
      sound: count(100),
      sensitivity: count(100),
      muted: z.boolean(),
    }),
  })
  .refine(
    (v) =>
      v.worlds[v.region] !== null &&
      v.stats.level >= 1 &&
      v.stats.hp <= 100 + 25 * v.stats.vitality,
  )
export type Checkpoint = z.infer<typeof checkpoint>
