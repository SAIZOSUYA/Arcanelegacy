'use client'
import { useEffect, useReducer, useRef, useState } from 'react'
import {
  BookOpen,
  ChevronLeft,
  Cross,
  Flame,
  Heart,
  Lock,
  Map,
  Menu,
  Moon,
  Shield,
  Snowflake,
  Sparkles,
  X,
  Zap,
  FlaskConical,
} from 'lucide-react'
import Title, { Crest, Ornate } from './Title'
import Atlas from './Atlas'
import { Campaign } from './campaign'
import { SaveBook } from './storage'
import { endings, chapters } from './story'
import {
  Orbit,
  Wind,
  Bird,
  Timer,
  Sun,
  Mountain,
  Atom,
  MoveRight,
  CloudLightning,
  Eclipse,
} from 'lucide-react'
import { clamp, options, spells, robes, distance, type Panel } from './realm'
import { Soundscape } from './audio'
import type { createView } from './view'
import './ui.css'

type View = ReturnType<typeof createView>
const icons = [
  Flame,
  Snowflake,
  Zap,
  Shield,
  Cross,
  Moon,
  CloudLightning,
  Wind,
  MoveRight,
  Eclipse,
  Bird,
  Timer,
  Orbit,
  Sun,
  Mountain,
  Atom,
]
const bindings = [
  ['W A S D', 'Move'],
  ['Mouse / Arrows', 'Look around'],
  ['Left click', 'Cast spell'],
  ['Right click', 'Aim'],
  ['Q / Hold Q', 'Cycle / Spell wheel'],
  ['1 – 6', 'Select spell'],
  ['Space', 'Jump'],
  ['Shift', 'Sprint'],
  ['C', 'Crouch'],
  ['Alt / R', 'Dodge'],
  ['E', 'Interact'],
  ['F', 'Starfall blast'],
  ['V', 'Switch view'],
  ['H', 'Drink potion'],
  ['I', 'Inventory & talents'],
  ['M', 'World map'],
  ['B / G', 'Broom / Astral stag'],
  ['Space / C', 'Ascend / descend'],
  ['P', 'Realm Atlas'],
  ['Esc', 'Pause / Back'],
]

export default function App() {
  const [game] = useState(() => new Campaign()),
    [audio] = useState(() => new Soundscape())
  const [book] = useState(() => new SaveBook()),
    [ready, setReady] = useState(false),
    [page, setPage] = useState(0)
  const [saved, setSaved] = useState<Awaited<ReturnType<SaveBook['load']>>>()
  const canvas = useRef<HTMLCanvasElement>(null),
    view = useRef<View | null>(null)
  const screen = useRef<Panel>('title'),
    back = useRef<Panel>('title')
  const [, refresh] = useReducer((n) => n + 1, 0)
  const panel = screen.current
  function open(next: Panel) {
    if (next === screen.current) return
    if (next === 'settings' || next === 'controls' || next === 'credits')
      back.current = screen.current
    if (next === 'inventory' || next === 'map')
      back.current = screen.current === 'pause' ? 'pause' : 'play'
    if (next === 'atlas')
      back.current =
        screen.current === 'title'
          ? 'title'
          : screen.current === 'map'
            ? 'map'
            : screen.current === 'pause'
              ? 'pause'
              : 'play'
    if (next === 'wheel') setPage(Math.floor(game.spell / 6))
    screen.current = next
    if (game.started && next !== 'loading' && next !== 'error') book.save(game)
    if (next !== 'play') {
      game.keys.clear()
      game.aim = false
      if (document.pointerLockElement) document.exitPointerLock()
    }
    window.speechSynthesis?.cancel()
    audio.play(8)
    refresh()
  }
  function close() {
    switch (screen.current) {
      case 'play':
        open('pause')
        break
      case 'cinema':
        open(game.movie.next)
        break
      case 'decision':
      case 'ending':
        open('play')
        break
      case 'atlas':
        open(back.current)
        break
      case 'dialog':
      case 'seal':
      case 'pause':
      case 'wheel':
      case 'victory':
        open('play')
        break
      case 'title':
      case 'loading':
      case 'fallen':
        break
      case 'error':
        open('title')
        break
      default:
        open(back.current)
    }
  }
  async function begin(destination?: number) {
    if (!ready) return
    audio.start()
    if (view.current && (destination === undefined || destination === game.region)) {
      open('play')
      return
    }
    open('loading')
    try {
      const { createView } = await import('./view')
      if (!canvas.current) return
      view.current?.dispose()
      view.current = null
      if (!game.started && saved) {
        const settings = { ...options }
        game.restore(saved)
        Object.assign(options, settings)
        audio.volume()
      }
      if (!game.started || (destination !== undefined && game.region !== destination))
        game.enter(destination ?? 1)
      view.current = createView(canvas.current, game)
      view.current.draw(0, screen.current === 'cinema')
      if (screen.current === 'loading') open('play')
    } catch (error) {
      console.error(error)
      open('error')
    }
  }
  useEffect(() => {
    let live = true
    book.load().then((save) => {
      if (live) {
        if (save) {
          setSaved(save)
          game.worlds = save.worlds.slice()
          game.region = save.region
          game.quest = save.worlds[save.region]!.quest
          Object.assign(options, save.settings)
          audio.volume()
        }
        setReady(true)
      }
    })
    const flush = () => book.save(game)
    const timer = setInterval(() => {
      if (screen.current === 'play') flush()
    }, 8000)
    window.addEventListener('pagehide', flush)
    return () => {
      live = false
      clearInterval(timer)
      window.removeEventListener('pagehide', flush)
    }
  }, [book, game, audio])
  useEffect(() => {
    game.open = open
    game.sound = audio.play
    game.speak = audio.speak
    audio.game = game
    let frame = 0,
      last = performance.now(),
      ui = 0,
      qTimer = 0,
      holding = false,
      fire = false
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const elapsed = (now - last) / 1000
      last = now
      if (screen.current === 'cinema' && view.current) {
        fire = false
        game.movie.time += Math.min(elapsed, 0.1)
        view.current.draw(elapsed, true)
        if (game.movie.time > Math.max(7, game.movie.text.length * 0.073)) close()
        return
      }
      if (screen.current !== 'play' || !view.current) {
        fire = false
        return
      }
      const dt = Math.min(elapsed, 0.08)
      if (fire && game.cooldown[game.spell] <= 0 && game.mana >= spells[game.spell].mana)
        game.cast()
      const steps = Math.ceil(dt / 0.025)
      for (let i = 0; i < steps && screen.current === 'play'; i++) game.update(dt / steps)
      view.current.draw(elapsed)
      if (now - ui > 48) {
        refresh()
        ui = now
      }
    }
    frame = requestAnimationFrame(loop)
    function down(e: KeyboardEvent) {
      const code = e.code,
        p = screen.current
      if (e.ctrlKey || e.metaKey) return
      if (
        p === 'play' &&
        ['Space', 'AltLeft', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)
      )
        e.preventDefault()
      if (e.repeat) return
      if (p === 'cinema' && ['Space', 'Enter', 'KeyE'].includes(code)) {
        e.preventDefault()
        close()
        return
      }
      if (code === 'Escape') {
        close()
        return
      }
      if (
        (p === 'inventory' && code === 'KeyI') ||
        (p === 'map' && code === 'KeyM') ||
        (p === 'dialog' && code === 'KeyE')
      ) {
        close()
        return
      }
      if (p === 'wheel' && code === 'KeyQ') {
        close()
        return
      }
      if (p === 'wheel' && /^Digit[1-6]$/.test(code)) {
        game.select(+e.key - 1)
        close()
        return
      }
      if (p === 'seal' && /^Digit[1-3]$/.test(code)) {
        game.inscribe(+e.key - 1)
        refresh()
        return
      }
      if (p !== 'play') return
      game.keys.add(code)
      if (code === 'KeyQ') {
        holding = true
        qTimer = window.setTimeout(() => {
          if (screen.current === 'play' && holding) {
            holding = false
            open('wheel')
          }
        }, 265)
      } else if (code === 'KeyM') open('map')
      else if (code === 'KeyI') open('inventory')
      else if (code === 'KeyV') game.first = !game.first
      else if (code === 'KeyE') game.interact()
      else if (code === 'KeyH') game.drink()
      else if (code === 'KeyF') game.cast(16)
      else if (code === 'KeyB' || code === 'KeyG') game.ride(code === 'KeyB' ? 1 : 2)
      else if (code === 'KeyP') open('atlas')
      else if (code === 'Space' && !game.y && !game.climbing) game.vy = 7.4
      else if ((code === 'KeyR' || code === 'AltLeft') && !game.dodgeCD) {
        game.dodge = 0.32
        game.dodgeCD = 1.25
      } else if (/^Digit[1-6]$/.test(code)) game.select(+code.slice(-1) - 1)
    }
    function up(e: KeyboardEvent) {
      game.keys.delete(e.code)
      if (e.code === 'KeyQ') {
        clearTimeout(qTimer)
        if (holding && screen.current === 'play')
          game.select(game.unlocked[(game.unlocked.indexOf(game.spell) + 1) % game.unlocked.length])
        holding = false
      }
    }
    const el = canvas.current!
    function mouse(e: MouseEvent) {
      if (screen.current !== 'play') return
      if (!document.pointerLockElement && !e.buttons) return
      const strength = (options.sensitivity + 8) * 0.000055 * (game.aim ? 0.64 : 1)
      game.yaw += clamp(e.movementX, -150, 150) * strength
      game.pitch = clamp(game.pitch - e.movementY * strength, -0.86, 0.65)
    }
    function press(e: MouseEvent) {
      if (screen.current !== 'play') return
      if (e.button === 0) {
        game.cast()
        fire = true
      }
      if (e.button === 2) game.aim = true
      if (!document.pointerLockElement && el.requestPointerLock) {
        try {
          el.requestPointerLock()?.catch(() => {})
        } catch {
          /* Drag to look when pointer lock is unavailable. */
        }
      }
    }
    function release(e: MouseEvent) {
      if (e.button === 0) fire = false
      if (e.button === 2) game.aim = false
    }
    function blur() {
      game.keys.clear()
      fire = false
      game.aim = false
      holding = false
      if (screen.current === 'play') open('pause')
    }
    function lock() {
      if (!document.pointerLockElement && screen.current === 'play') open('pause')
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    document.addEventListener('pointerlockchange', lock)
    document.addEventListener('mousemove', mouse)
    window.addEventListener('mouseup', release)
    el.addEventListener('mousedown', press)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(qTimer)
      view.current?.dispose()
      audio.dispose()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      document.removeEventListener('pointerlockchange', lock)
      document.removeEventListener('mousemove', mouse)
      window.removeEventListener('mouseup', release)
      el.removeEventListener('mousedown', press)
    }
  }, [game, audio])
  const inTitle =
    panel === 'title' ||
    (!view.current && panel !== 'play') ||
    (['credits', 'controls', 'settings', 'atlas'].includes(panel) && back.current === 'title')
  const select = (i: number) => {
    game.select(i)
    open('play')
    refresh()
  }
  const playing = panel === 'play'
  const target = game.target()
  const nearby = game.nearby
  const Current = icons[game.spell]
  const boss = game.quest === 2 && distance(game.boss, game.player) < 28
  const sideText = game.sideText
  const conclusion = endings[game.ending]
  return (
    <div
      className="app"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={() => audio.start()}
    >
      <canvas
        className="world"
        ref={canvas}
        style={{ visibility: inTitle ? 'hidden' : 'visible' }}
      />
      {inTitle && (
        <Title
          open={open}
          resume={!!view.current || !!saved}
          ready={ready}
          begin={() => begin()}
          muted={options.muted}
          mute={() => {
            options.muted = !options.muted
            audio.volume()
            refresh()
          }}
        />
      )}
      {playing && (
        <div className="hud">
          <div className="vitals">
            <div className="level">{game.level}</div>
            <div>
              <div className="meter">
                <b style={{ width: `${(game.hp / game.maxHp) * 100}%` }} />
                <span>
                  {Math.ceil(game.hp)} / {game.maxHp}
                </span>
              </div>
              <div className="meter mana">
                <b style={{ width: `${game.mana}%` }} />
                <span>{Math.ceil(game.mana)} / 100</span>
              </div>
            </div>
          </div>
          <div className="quest">
            <small>{game.chapter.title}</small>
            <div>{game.objective}</div>
            {sideText && <div>{sideText}</div>}
          </div>
          <div className="hud-menu">
            {(
              [
                ['map', Map, 'World map (M)'],
                ['inventory', BookOpen, 'Inventory (I)'],
                ['pause', Menu, 'Pause (Esc)'],
              ] as const
            ).map(([key, Icon, title]) => (
              <button key={key} title={title} aria-label={title} onClick={() => open(key)}>
                <Icon />
              </button>
            ))}
          </div>
          {boss && (
            <div className="boss">
              {game.boss.name}
              {game.region === 7 ? ` · ${game.phase + 1}/3` : game.armor > 0 ? ' · Armored' : ''}
              <div className="meter">
                <b style={{ width: `${(100 * game.boss.hp) / game.boss.max}%` }} />
              </div>
            </div>
          )}
          {view.current?.labels.map((l, i) => (
            <div
              className="label"
              key={i}
              style={{ left: l.x + '%', top: l.y + '%', color: l.color }}
            >
              {l.text}
              {l.hp !== undefined && (
                <div className="meter">
                  <b style={{ width: l.hp * 100 + '%' }} />
                </div>
              )}
            </div>
          ))}
          <div className={'crosshair ' + (target ? 'locked' : '')} />
          {game.hurt > 0 && <div className="blood" style={{ opacity: game.hurt * 1.8 }} />}
          {game.shield > 0 && (
            <div className="guard">
              <Shield size={16} /> Aegis · {Math.ceil(game.shield)}s
            </div>
          )}
          {game.until > game.time && <div className="notice">{game.message}</div>}
          {nearby && (
            <div className="interact">
              <kbd>E</kbd> {nearby.name}
            </div>
          )}
          <div className="quick">
            <div>
              <kbd>H</kbd> <FlaskConical /> {game.potions}
            </div>
            <div>
              <kbd>F</kbd> <Sparkles /> {game.special ? Math.ceil(game.special) + 's' : 'Starfall'}
            </div>
          </div>
          <button className="spell-button" onClick={() => open('wheel')}>
            <span>
              <strong>{spells[game.spell].name}</strong>
              <small>Hold Q · Spells</small>
            </span>
            <div style={{ color: spells[game.spell].color }}>
              {game.cooldown[game.spell] > 0 ? game.cooldown[game.spell].toFixed(1) : <Current />}
            </div>
          </button>
          {game.traversalHint ? (
            <div className="hint">{game.traversalHint}</div>
          ) : (
            game.time < 16 &&
            !nearby && (
              <div className="hint">
                WASD · Move &nbsp; Right drag · Aim &nbsp; Click · Cast &nbsp; Esc · Menu
              </div>
            )
          )}
        </div>
      )}
      {panel === 'cinema' && (
        <div className="cinematic">
          <div className="story-caption">
            <small className="atlas-tag">The Seven Seals of Eternity</small>
            <h2>{game.movie.title}</h2>
            <p>{game.movie.text}</p>
          </div>
          <button onClick={close}>
            Skip <kbd>Space</kbd>
          </button>
        </div>
      )}
      {panel === 'atlas' && (
        <div className="veil">
          <Atlas game={game} close={close} travel={begin} />
        </div>
      )}
      {!playing && panel !== 'title' && panel !== 'atlas' && panel !== 'cinema' && (
        <div className={'veil ' + panel}>
          {panel === 'wheel' ? (
            <div className="wheel-wrap">
              <div className="wheel">
                {spells.slice(page * 6, page * 6 + 6).map((s, local) => {
                  const i = page * 6 + local
                  const locked = !game.knows(i),
                    Icon = locked ? Lock : icons[i],
                    a = (i * Math.PI) / 3
                  return (
                    <button
                      key={s.name}
                      className={i === game.spell ? 'chosen' : ''}
                      style={{
                        top: 50 - 43 * Math.cos(a) + '%',
                        left: 50 + 43 * Math.sin(a) + '%',
                        color: locked ? '#b5ad9b' : s.color,
                      }}
                      title={
                        locked
                          ? i === 5
                            ? 'Read the Book of Echoes'
                            : i === 15
                              ? 'Enter the Void'
                              : `Seek ${chapters.find((c) => c.reward === i)?.boss ?? chapters[i - 6]?.treasure}`
                          : s.text
                      }
                      onClick={() => !locked && select(i)}
                    >
                      <Icon />
                      <small>{locked || i >= 6 ? s.name : `${i + 1} · ${s.name}`}</small>
                    </button>
                  )
                })}
                <div className="spell-info">
                  <h3>{spells[game.spell].name}</h3>
                  {spells[game.spell].text}
                  <small>
                    {spells[game.spell].mana} mana · {spells[game.spell].delay}s
                  </small>
                </div>
              </div>
              <div className="presets mt-4">
                {['Core', 'Arcana', 'Eternal'].map((name, i) => (
                  <button
                    key={name}
                    className={page === i ? 'active' : ''}
                    onClick={() => setPage(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <button className="back" onClick={close}>
                Return
              </button>
            </div>
          ) : (
            <section className="panel" role="dialog" aria-modal="true" aria-label={panel}>
              {!['loading', 'fallen', 'victory', 'dialog'].includes(panel) && (
                <button className="close" aria-label="Close" onClick={close}>
                  <X />
                </button>
              )}
              <Crest />
              {panel === 'loading' && <h2>Entering the Realm</h2>}
              {panel === 'error' && (
                <>
                  <h2>Unable to enter</h2>
                  <p>
                    Check that WebGL 2 and hardware acceleration are enabled in your browser, then
                    try again.
                  </p>
                  <button className="back" onClick={close}>
                    Main menu
                  </button>
                </>
              )}
              {panel === 'pause' && (
                <>
                  <h2>Paused</h2>
                  <p className="fine" role="status">
                    {book.status}
                  </p>
                  <Ornate onClick={close}>Resume</Ornate>
                  {(['inventory', 'map', 'atlas', 'controls', 'settings', 'title'] as const).map(
                    (p) => (
                      <button className="menu-link" key={p} onClick={() => open(p)}>
                        {p === 'title' ? 'Main menu' : p === 'map' ? 'World map' : p}
                      </button>
                    ),
                  )}
                </>
              )}
              {panel === 'controls' && (
                <>
                  <h2>Controls</h2>
                  <div className="bindings">
                    {bindings.map(([key, label]) => (
                      <div key={key}>
                        <span>{label}</span>
                        <kbd>{key}</kbd>
                      </div>
                    ))}
                  </div>
                  <p className="fine">
                    Click in the world to capture the mouse. If unavailable, drag to look around.
                  </p>
                </>
              )}
              {panel === 'settings' && (
                <>
                  <h2>Settings</h2>
                  <h3>Graphics quality</h3>
                  <div className="presets">
                    {['Low', 'Medium', 'High', 'Ultra'].map((q, i) => (
                      <button
                        className={options.quality === i ? 'active' : ''}
                        key={q}
                        onClick={() => {
                          options.quality = i
                          refresh()
                        }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  {(
                    [
                      ['music', 'Music'],
                      ['sound', 'Sound effects'],
                      ['sensitivity', 'Mouse sensitivity'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input
                        type="range"
                        value={options[key]}
                        onChange={(e) => {
                          options[key] = +e.target.value
                          audio.volume()
                          refresh()
                        }}
                      />
                      {options[key]}%
                    </label>
                  ))}
                  <button
                    className="action"
                    onClick={() => {
                      options.muted = !options.muted
                      audio.volume()
                      refresh()
                    }}
                  >
                    Audio: {options.muted ? 'Off' : 'On'}
                  </button>
                </>
              )}
              {panel === 'credits' && (
                <>
                  <h2>Arcane Legacy</h2>
                  <h3>The Forgotten Realms</h3>
                  <p>An original adventure built with Three.js and Web Audio.</p>
                  <p>
                    Environment textures by Poly Haven
                    <br />
                    Type set in Cinzel and EB Garamond
                    <br />
                    Interface icons by Lucide
                  </p>
                  <small>Edition 2.0.0</small>
                </>
              )}
              {panel === 'inventory' && (
                <>
                  <h2>Inventory</h2>
                  <div className="atlas-tag">
                    Wardens {game.reputation} · Dominion {game.dominion}
                  </div>
                  <div className="inventory-row">
                    Focus · {game.focus}
                    <button
                      className="action"
                      disabled={!game.points}
                      onClick={() => {
                        game.focus++
                        game.points--
                        refresh()
                      }}
                    >
                      +1.6 mana / s
                    </button>
                  </div>
                  <h3>
                    Level {game.level} · {game.points} talent points
                  </h3>
                  <div className="inventory-row">
                    Power +{game.power * 20}%
                    <button
                      className="action"
                      disabled={!game.points}
                      onClick={() => {
                        game.points--
                        game.power++
                        refresh()
                      }}
                    >
                      +20% damage
                    </button>
                  </div>
                  <div className="inventory-row">
                    Vitality · {game.maxHp} HP
                    <button
                      className="action"
                      disabled={!game.points}
                      onClick={() => {
                        game.points--
                        game.vitality++
                        game.hp += 25
                        refresh()
                      }}
                    >
                      +25 health
                    </button>
                  </div>
                  <div className="inventory-row">
                    Moonleaf × {game.herbs}
                    <button
                      className="action"
                      disabled={!game.herbs}
                      onClick={() => {
                        game.herbs--
                        game.potions++
                        refresh()
                      }}
                    >
                      Brew potion
                    </button>
                  </div>
                  <div className="inventory-row">
                    Potions × {game.potions}
                    <button
                      className="action"
                      disabled={!game.potions || game.hp >= game.maxHp}
                      onClick={() => {
                        game.drink()
                        refresh()
                      }}
                    >
                      Drink · +60 HP
                    </button>
                  </div>
                  <div className="inventory-row">
                    Wizard’s robe
                    <div className="robes">
                      {robes.map((r, i) => (
                        <button
                          aria-label={['Midnight', 'Crimson', 'Emerald', 'Violet'][i] + ' robe'}
                          key={r}
                          className={game.robe === i ? 'active' : ''}
                          style={{ background: r }}
                          onClick={() => {
                            game.robe = i
                            refresh()
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="inventory-row">
                    Headwear
                    <button
                      className="action"
                      onClick={() => {
                        game.crown = !game.crown
                        refresh()
                      }}
                    >
                      {game.crown ? 'Remove crown' : 'Equip crown'}
                    </button>
                  </div>
                  <p className="fine">
                    {game.relic ? 'Star amulet · +25% damage' : 'No amulet equipped'} ·{' '}
                    {game.unlocked.length} spells learned{game.blade ? ' · Lionheart +18%' : ''}
                  </p>
                </>
              )}
              {panel === 'map' && (
                <>
                  <h2>{game.chapter.name}</h2>
                  <button className="action mb-3" onClick={() => open('atlas')}>
                    Realm Atlas · Fast travel
                  </button>
                  <div
                    className="chart"
                    style={
                      game.region
                        ? {
                            backgroundImage: `linear-gradient(#05102098,#051020db),url(/realm-${game.region === 7 ? 3 : game.region}.webp)`,
                          }
                        : undefined
                    }
                  >
                    {!game.region && <div className="river" />}
                    <div className="path" />
                    <span className="north">N ↑</span>
                    {game.sites.map((s, i) =>
                      s.used ? null : (
                        <div
                          className={'pin ' + s.type}
                          key={i}
                          style={{ left: 50 + s.x * 1.18 + '%', top: 50 + s.z * 0.9 + '%' }}
                          title={s.name}
                        >
                          ◆{s.type !== 'herb' && <span>{s.name}</span>}
                        </div>
                      ),
                    )}
                    {game.quest === 2 && (
                      <div
                        className="pin enemy"
                        style={{
                          left: 50 + game.boss.x * 1.18 + '%',
                          top: 50 + game.boss.z * 0.9 + '%',
                        }}
                      >
                        ◆<span>{game.chapter.boss}</span>
                      </div>
                    )}
                    <div
                      className="you"
                      style={{
                        left: 50 + game.player.x * 1.18 + '%',
                        top: 50 + game.player.z * 0.9 + '%',
                        transform: `translate(-50%,-50%) rotate(${game.yaw}rad)`,
                      }}
                    >
                      ▲
                    </div>
                  </div>
                  <p className="fine">▲ You &nbsp; · &nbsp; Green diamonds mark moonleaf</p>
                  <h3>{game.objective}</h3>
                  {sideText && <div>{sideText}</div>}
                </>
              )}
              {['map', 'inventory', 'settings', 'controls', 'credits'].includes(panel) && (
                <button className="back" onClick={close}>
                  <ChevronLeft size={17} /> Back
                </button>
              )}
              {panel === 'seal' && (
                <>
                  <h2>{game.puzzle.site?.name}</h2>
                  <p>
                    {game.region
                      ? game.wardHint
                      : game.puzzle.site!.x < 0
                        ? 'Winter stilled the river. A bolt split the sky. Embers rose from the ashes.'
                        : 'A storm struck the spire. The tower burned. Winter buried the ruins.'}
                  </p>
                  <h3>Trace the elements in order</h3>
                  <div className="glyphs">
                    {icons.slice(0, 3).map((Icon, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          game.inscribe(i)
                          refresh()
                        }}
                        style={{ color: spells[i].color }}
                      >
                        <Icon />
                        {i + 1} · {['Fire', 'Ice', 'Bolt'][i]}
                      </button>
                    ))}
                  </div>
                  <p className="fine" aria-live="polite">
                    {game.puzzle.miss
                      ? 'The seal resets. Try again.'
                      : `Runes aligned · ${game.puzzle.step} / 3`}
                  </p>
                </>
              )}
              {panel === 'dialog' && (
                <>
                  <h2>{game.dialog.name}</h2>
                  <p>{game.dialog.text}</p>
                  <Ornate onClick={close}>{game.dialog.action}</Ornate>
                </>
              )}
              {panel === 'fallen' && (
                <>
                  <h2>You have fallen</h2>
                  <p>
                    Rise again with full health and five seconds of protection. Your progress
                    remains.
                  </p>
                  <Ornate onClick={() => game.revive()}>Rise again</Ornate>
                </>
              )}
              {panel === 'decision' && (
                <>
                  <h2>{game.region === 7 ? 'The final choice' : 'Claim the seal'}</h2>
                  <p>
                    {game.region === 7
                      ? 'Share the burden with the Wardens or take the crown. Five bonds, including this one, are needed to survive together.'
                      : 'Give the seal to the Wardens to protect the people, or draw its strength into your own blood.'}
                  </p>
                  <h3>
                    Wardens · {game.reputation} &nbsp; Dominion · {game.dominion}
                  </h3>
                  <Ornate onClick={() => game.decide(true)}>
                    {game.region === 7 ? 'Share the burden' : 'Share · +25 HP'}
                  </Ornate>
                  <button className="menu-link mt-3" onClick={() => game.decide(false)}>
                    {game.region === 7 ? 'Take the crown' : 'Absorb · +20% power'}
                  </button>
                </>
              )}
              {panel === 'ending' && conclusion && (
                <>
                  <small>The Seven Seals of Eternity</small>
                  <h2>{conclusion.title}</h2>
                  <p>{conclusion.text}</p>
                  <Ornate onClick={() => open('atlas')}>Realm Atlas</Ornate>
                </>
              )}
              {panel === 'victory' && (
                <>
                  <h2>Trial complete</h2>
                  <p>
                    The Hollow King has fallen. Beyond the star gate, the academy bells sound for
                    the first time in a hundred years.
                  </p>
                  <Ornate onClick={() => open('atlas')}>Realm Atlas</Ornate>
                  <button className="menu-link" onClick={close}>
                    Explore valley
                  </button>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
