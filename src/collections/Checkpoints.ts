import type { Access, CollectionConfig } from 'payload'
import { checkpoint } from '../game/checkpoint'

// The guest's device key never enters Payload. Only the save handler supplies
// the derived slot in Local API context; the generic REST API cannot list saves.
const sameSlot: Access = ({ req }) =>
  typeof req.context.gameSlot === 'string' ? { slot: { equals: req.context.gameSlot } } : false
export const Checkpoints: CollectionConfig = {
  slug: 'checkpoints',
  versions: false,
  admin: { hidden: true },
  access: {
    create: ({ req }) => typeof req.context.gameSlot === 'string',
    read: sameSlot,
    update: sameSlot,
    delete: () => false,
  },
  fields: [
    {
      name: 'slot',
      type: 'text',
      required: true,
      unique: true,
      access: {
        create: ({ req }) => typeof req.context.gameSlot === 'string',
        update: () => false,
      },
      hooks: {
        beforeValidate: [
          ({ req, operation, value }) => (operation === 'create' ? req.context.gameSlot : value),
        ],
      },
    },
    {
      name: 'progress',
      type: 'json',
      required: true,
      validate: (value) => checkpoint.safeParse(value).success || 'Invalid checkpoint.',
    },
  ],
}
