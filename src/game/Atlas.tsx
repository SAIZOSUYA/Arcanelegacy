import { useState } from 'react'
import { ArrowRight, Check, Compass, Lock, MapPin, Shield, Skull, X } from 'lucide-react'
import type { Campaign } from './campaign'
import { chapters } from './story'
import { spells } from './realm'
import { Ornate } from './Title'

export default function Atlas({
  game,
  travel,
  close,
}: {
  game: Campaign
  travel: (n: number) => void
  close: () => void
}) {
  const [index, select] = useState(
    game.started ? (game.quest === 4 && game.region < 7 ? game.region + 1 : game.region) : 1,
  )
  const c = chapters[index],
    locked = !game.accessible(index),
    current = game.started && game.region === index,
    w = game.worlds[index]
  const quest = current ? game.quest : w?.quest || 0
  const art = (n: number) => (n === 0 ? '/realm.webp' : `/realm-${n === 7 ? 3 : n}.webp`)
  return (
    <section className="atlas-frame" role="dialog" aria-label="Realm Atlas">
      <header className="flex items-center justify-between gap-3 border-b border-amber-200/25 px-6 py-4">
        <div className="flex items-center gap-3">
          <Compass className="size-8 text-amber-200" />
          <h2>Realm Atlas</h2>
        </div>
        <div className="flex items-center gap-4">
          <span className="atlas-tag">{game.sealsWon} / 7 seals</span>
          <button
            aria-label="Close atlas"
            className="p-2 text-amber-100 hover:text-white"
            onClick={close}
          >
            <X />
          </button>
        </div>
      </header>
      <div className="atlas-body">
        <div className="destinations">
          {chapters.map((ch, i) => {
            const state = game.started && game.region === i ? game.quest : game.worlds[i]?.quest
            const Status = !game.accessible(i)
              ? Lock
              : state === 4
                ? Check
                : game.region === i && game.started
                  ? MapPin
                  : ArrowRight
            return (
              <button key={ch.name} aria-pressed={index === i} onClick={() => select(i)}>
                <span style={{ backgroundImage: `url(${art(i)})` }} />
                <div>{ch.name}</div>
                <Status size={16} />
              </button>
            )
          })}
        </div>
        <div
          className="destination"
          style={{
            backgroundImage: `linear-gradient(0deg,#030c17 4%,#030c17e0 43%,transparent 90%),url(${art(index)})`,
          }}
        >
          <div className="mt-auto">
            <small className="atlas-tag">
              {!index
                ? 'Academy trial'
                : `Chapter ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][index]} · ${c.title}`}
            </small>
            <h2>{c.name}</h2>
            <p>
              {locked
                ? `Claim the seal in ${chapters[index - 1].name} to open this portal.`
                : current
                  ? game.objective
                  : quest === 4
                    ? 'Chapter complete. Revisit this realm to finish exploring.'
                    : c.intro}
            </p>
            <div className="my-4 grid gap-1 text-base text-amber-100">
              <span className="flex items-center gap-2">
                <Skull size={16} />
                {c.boss} · {c.epithet}
              </span>
              <span className="flex items-center gap-2">
                <Shield size={16} /> {spells[c.reward].name} · {c.guide}
              </span>
            </div>
            {!locked ? (
              <Ornate onClick={() => travel(index)}>
                {current ? 'Resume here' : game.started ? 'Travel' : 'Enter realm'}
              </Ornate>
            ) : (
              <div className="atlas-tag inline-flex items-center gap-2 py-3">
                <Lock size={15} /> Sealed
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
