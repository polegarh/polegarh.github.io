import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { GlassEngine } from './GlassEngine'
import { PLATES } from './photos'
import { CitySound, levelFor, wantsSound } from './CitySound'
import { MOODS, formatWeatherBadge, type NycWeather, type WeatherMood } from './weather'

gsap.registerPlugin(ScrollTrigger)

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const sweepOf = (p: number) => smooth(0.1, 0.48, p)
const zoomOf = (p: number) => 1 + 0.35 * smooth(0.55, 0.92, p)
const CLEARED_AT = 0.52
const SOUND_PREF = 'nyc-window-sound'

function readSoundPref() {
  try {
    return localStorage.getItem(SOUND_PREF)
  } catch {
    return null
  }
}
function writeSoundPref(v: 'on' | 'off') {
  try {
    localStorage.setItem(SOUND_PREF, v)
  } catch {
    /* private mode: the toggle still works for this visit */
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`failed to load ${src}`))
    img.src = src
  })
}

interface CondensationHeroProps {
  weather: NycWeather
  activeMood: WeatherMood
  override: WeatherMood | null
  onCycleMood: () => void
}

export default function CondensationHero({ weather, activeMood, override, onCycleMood }: CondensationHeroProps) {
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bladeRef = useRef<HTMLDivElement>(null)
  const clearRef = useRef<HTMLElement>(null)
  const engineRef = useRef<GlassEngine | null>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const stRef = useRef<ScrollTrigger | null>(null)
  const progressRef = useRef(0)
  const writeRef = useRef(0)
  const soundRef = useRef<CitySound | null>(null)
  const sweepRef = useRef(0)
  const clearFracRef = useRef(0)
  const initialMoodRef = useRef<WeatherMood>(activeMood)
  const isFoggy = MOODS[activeMood].foggy
  const isFoggyRef = useRef(isFoggy)

  const [soundOn, setSoundOn] = useState(() => wantsSound(readSoundPref()))
  const reduced = usePrefersReducedMotion()

  const [state, setState] = useState<'loading' | 'ready' | 'nogl' | 'error'>('loading')
  const [isTouch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  const apply = (p: number) => {
    progressRef.current = p
    const stage = stageRef.current
    const eng = engineRef.current
    const h = stage?.clientHeight ?? 800
    const s = sweepOf(p)
    const y = -40 + (h + 80) * s
    sweepRef.current = s
    const foggyNow = isFoggyRef.current
    soundRef.current?.setLevel(foggyNow ? levelFor(s, clearFracRef.current) : 1)
    if (bladeRef.current) {
      bladeRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
      bladeRef.current.style.visibility = foggyNow && s > 0 && s < 1 ? 'visible' : 'hidden'
    }
    if (eng) {
      eng.setBlade(foggyNow && s > 0 ? y : -1)
      eng.setZoom(zoomOf(p))
    }
  }

  /* ------------------------------------------------ load + engine */
  useEffect(() => {
    let alive = true
    let cleanup = () => {}
    const initialMood = initialMoodRef.current
    const initialPlates = PLATES[initialMood]
    const initialCfg = MOODS[initialMood]

    Promise.all([
      loadImage(initialPlates.sharp),
      loadImage(initialPlates.fog),
      document.fonts?.load('italic 100px "Instrument Serif"').catch(() => null),
    ])
      .then(([sharp, fog]) => {
        const stage = stageRef.current
        const canvas = canvasRef.current
        if (!alive || !stage || !canvas) return
        const engine = new GlassEngine(canvas, sharp, fog)
        if (!engine.ok) {
          setState('nogl')
          return
        }
        engineRef.current = engine
        engine.reduced = reduced
        engine.setMood(initialCfg.fogTint, initialCfg.fogMix, initialCfg.dripInterval, initialCfg.precip, initialCfg.foggy)
        engine.onClear = (f) => {
          clearFracRef.current = f
          soundRef.current?.setLevel(isFoggyRef.current ? levelFor(sweepRef.current, f) : 1)
          if (clearRef.current) clearRef.current.textContent = `${String(Math.round(f * 100)).padStart(2, '0')}%`
        }
        engine.resize(stage.clientWidth, stage.clientHeight)
        engine.setWriting(writeRef.current)
        apply(progressRef.current)
        setState('ready')

        let running = false
        let inView = true
        const tick = (_t: number, dtMs: number) => {
          engine.step(dtMs / 1000)
          if (!engine.ok) setState('nogl')
        }
        const sync = () => {
          const want = inView && !document.hidden
          if (want && !running) gsap.ticker.add(tick)
          if (!want && running) gsap.ticker.remove(tick)
          running = want
        }
        const io = new IntersectionObserver(([e]) => {
          inView = e.isIntersecting
          sync()
        })
        if (trackRef.current) io.observe(trackRef.current)
        document.addEventListener('visibilitychange', sync)
        sync()
        const ro = new ResizeObserver(() => {
          engine.resize(stage.clientWidth, stage.clientHeight)
          apply(progressRef.current)
        })
        ro.observe(stage)

        // trace the word into the fog, then let it run
        const w = { p: writeRef.current }
        const tw = gsap.to(w, {
          p: 1,
          duration: reduced ? 0.01 : 2.4,
          delay: reduced ? 0 : 0.5,
          ease: 'power1.inOut',
          onUpdate: () => {
            writeRef.current = w.p
            engine.setWriting(w.p)
          },
          onComplete: () => engine.dripFromWriting(5),
        })

        cleanup = () => {
          tw.kill()
          gsap.ticker.remove(tick)
          io.disconnect()
          ro.disconnect()
          document.removeEventListener('visibilitychange', sync)
          engine.dispose()
          engineRef.current = null
        }
      })
      .catch((err) => {
        console.warn('[condensation]', err)
        if (alive) setState('error')
      })
    return () => {
      alive = false
      cleanup()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------------------------ live weather plate swap */
  useEffect(() => {
    const cfg = MOODS[activeMood]
    isFoggyRef.current = cfg.foggy
    if (!cfg.foggy && bladeRef.current) bladeRef.current.style.visibility = 'hidden'
    soundRef.current?.setLevel(cfg.foggy ? levelFor(sweepRef.current, clearFracRef.current) : 1)
    const eng = engineRef.current
    if (!eng || !eng.ok) return
    let alive = true
    const plates = PLATES[activeMood]
    eng.setMood(cfg.fogTint, cfg.fogMix, cfg.dripInterval, cfg.precip, cfg.foggy)
    void Promise.all([loadImage(plates.sharp), loadImage(plates.fog)])
      .then(([sharp, fog]) => {
        if (!alive || engineRef.current !== eng) return
        eng.setPhotos(sharp, fog)
      })
      .catch(() => {
        /* keep current plate if swap fails */
      })
    return () => {
      alive = false
    }
  }, [activeMood, state])

  useEffect(() => {
    if (engineRef.current) engineRef.current.reduced = reduced
  }, [reduced, state])

  /* ------------------------------------------------ sound (Good Morning New Yorkers) */
  useEffect(() => {
    const sound = new CitySound()
    soundRef.current = sound
    sound.setLevel(levelFor(sweepRef.current, clearFracRef.current))
    const onGesture = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('.cd-sound')) return
      off()
      if (wantsSound(readSoundPref())) sound.start()
    }
    const events = ['pointerdown', 'keydown', 'touchend'] as const
    const off = () => events.forEach((t) => window.removeEventListener(t, onGesture))
    events.forEach((t) => window.addEventListener(t, onGesture))
    return () => {
      off()
      sound.dispose()
      soundRef.current = null
    }
  }, [])

  const toggleSound = () => {
    const sound = soundRef.current
    if (!sound) return
    if (sound.playing) sound.stop()
    else sound.start()
    writeSoundPref(sound.playing ? 'on' : 'off')
    setSoundOn(sound.playing)
  }

  /* ------------------------------------------------ wiping */
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let down = false
    const local = (x: number, y: number) => {
      const r = stage.getBoundingClientRect()
      return { x: x - r.left, y: y - r.top }
    }
    const onUi = (t: EventTarget | null) => t instanceof Element && !!t.closest('button, a')
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || onUi(e.target)) return
      const p = local(e.clientX, e.clientY)
      engineRef.current?.wipe(p.x, p.y, down ? 58 : 38)
    }
    const press = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') down = true
    }
    const release = () => {
      down = false
    }
    const leave = (e: PointerEvent) => e.pointerType !== 'touch' && engineRef.current?.lift()
    const tStart = (e: TouchEvent) => {
      if (onUi(e.target)) return
      engineRef.current?.lift()
      tMove(e)
    }
    const tMove = (e: TouchEvent) => {
      if (onUi(e.target)) return
      const t = e.touches[0]
      if (!t) return
      const p = local(t.clientX, t.clientY)
      engineRef.current?.wipe(p.x, p.y, 40)
    }
    const tEnd = () => engineRef.current?.lift()
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerdown', press)
    window.addEventListener('pointerup', release)
    stage.addEventListener('pointerleave', leave)
    stage.addEventListener('touchstart', tStart, { passive: true })
    stage.addEventListener('touchmove', tMove, { passive: true })
    stage.addEventListener('touchend', tEnd, { passive: true })
    return () => {
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerdown', press)
      window.removeEventListener('pointerup', release)
      stage.removeEventListener('pointerleave', leave)
      stage.removeEventListener('touchstart', tStart)
      stage.removeEventListener('touchmove', tMove)
      stage.removeEventListener('touchend', tEnd)
    }
  }, [])

  /* ------------------------------------------------ smooth scroll */
  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ lerp: 0.085 })
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [reduced])

  /* ------------------------------------------------ intro + scroll story */
  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 })
          .from('.cd-top > *', { opacity: 0, y: -8, duration: 1, stagger: 0.08 })
          .from('.cd-head .li', { yPercent: 110, duration: 1.6, stagger: 0.1 }, 0.2)
          .from('.cd-sub__in, .cd-dock__in', { opacity: 0, y: 10, duration: 1.2, stagger: 0.1 }, 0.8)
      }

      const target = { p: 0 }
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      tl.to(target, { p: 1, duration: 1, onUpdate: () => apply(target.p) }, 0)
        .to('.cd-head, .cd-sub, .cd-dock', { opacity: 0, y: -20, duration: 0.06, stagger: 0.015 }, 0.04)
        .fromTo('.cd-note', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.06 }, 0.16)
        .to('.cd-note', { opacity: 0, y: -14, duration: 0.05 }, 0.44)
        .to('.cd-frame', { scale: 2.6, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.55)
        .fromTo('.cd-final', { opacity: 0, y: 30, pointerEvents: 'none' }, { opacity: 1, y: 0, pointerEvents: 'auto', duration: 0.07 }, 0.9)

      stRef.current = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        animation: reduced ? undefined : tl,
        scrub: reduced ? false : 0.6,
        onUpdate(self) {
          if (!reduced) return
          const p = self.progress > 0.75 ? 1 : self.progress > 0.25 ? CLEARED_AT : 0
          tl.progress(p)
          apply(p)
        },
      })
      apply(0)
    }, stageRef)
    return () => {
      stRef.current = null
      ctx.revert()
    }
  }, [reduced]) // eslint-disable-line react-hooks/exhaustive-deps

  const scrollToProgress = (p: number, then?: () => void) => {
    const st = stRef.current
    if (!st) return
    const y = st.start + (st.end - st.start) * p
    if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: p === 0 ? 2.4 : 2, onComplete: then })
    else {
      window.scrollTo({ top: y, behavior: 'auto' })
      then?.()
    }
  }
  const fogAgain = () =>
    scrollToProgress(0, () => {
      engineRef.current?.fogAll()
      engineRef.current?.dripFromWriting(4)
    })

  const glass = state === 'ready'
  const badge = formatWeatherBadge(weather, override)
  const fallbackImg = PLATES[activeMood].sharp
  const weatherLine =
    override === null && weather.live && weather.tempF !== null
      ? `New York right now: ${weather.tempF}°F, ${weather.condition.toLowerCase()}.`
      : `New York · ${MOODS[activeMood].label}.`

  return (
    <div className="cd-root" data-state={state} data-weather={activeMood}>
      <section ref={trackRef} className="cd-track" aria-label="New York apartment window synced to live NYC weather">
        <div ref={stageRef} className={`cd-stage${glass && isFoggy ? ' is-live' : ''}`}>
          <canvas ref={canvasRef} className="cd-gl" aria-hidden="true" />
          {(state === 'nogl' || state === 'error') && (
            <div className="cd-fallback" aria-hidden="true">
              {state === 'nogl' && <img src={fallbackImg} alt="" />}
            </div>
          )}

          <div className="cd-frame" aria-hidden="true" />

          <div ref={bladeRef} className="cd-blade" aria-hidden="true">
            <i className="cd-blade__handle" />
            <i className="cd-blade__bar" />
          </div>

          <header className="cd-top">
            <span className="cd-brand">Oleg Puchkov</span>
            <button
              type="button"
              className="cd-weather-btn"
              onClick={onCycleMood}
              title="Synced to live NYC weather — click to preview other weather moods"
            >
              <i className={`cd-dot${override === null && weather.live ? ' is-live' : ''}`} aria-hidden="true" />
              <span>{badge}</span>
              <span className="cd-weather-btn__hint" aria-hidden="true">
                {override ? 'Preview' : 'Live'}
              </span>
            </button>
            <span className="cd-top__r">
              {isFoggy && (
                <span className="cd-clear-readout">
                  Glass clear <b ref={clearRef}>00%</b>
                </span>
              )}
              <button type="button" className="cd-sound" aria-pressed={soundOn} onClick={toggleSound}>
                {soundOn ? 'Sound on' : 'Sound off'}
              </button>
            </span>
          </header>

          <h1 className="cd-head">
            <span className="ln"><span className="li">Oleg</span></span>
            <span className="ln"><span className="li"><em>Puchkov.</em></span></span>
          </h1>

          <div className="cd-sub">
            <p className="cd-sub__in">
              {state === 'nogl'
                ? `${weatherLine} WebGL2 is off—showing the clear view.`
                : state === 'error'
                  ? 'Street view failed to load. Refresh to retry.'
                  : !isFoggy
                    ? `${weatherLine} Clear glass—scroll to explore.`
                    : isTouch
                      ? `${weatherLine} Drag across the glass.`
                      : `${weatherLine} Wipe the glass or scroll.`}
            </p>
          </div>

          <div className="cd-dock">
            <div className="cd-dock__in">
              {isFoggy && (
                <button type="button" onClick={() => engineRef.current?.fogAll()} disabled={!glass}>Fog it up</button>
              )}
              <button type="button" onClick={() => scrollToProgress(isFoggy ? CLEARED_AT : 1)}>Explore work ↓</button>
            </div>
          </div>

          <p className="cd-note" aria-hidden="true">
            I build production AI systems. <em>End to end.</em>
          </p>

          <div className="cd-final">
            <p className="cd-final__kicker">New York · Cypris AI · Budget &amp; Chill</p>
            <h2 className="cd-final__title">
              Built in <br />
              <em>New York.</em>
            </h2>
            <p className="cd-final__body">
              Home base. Building autonomous AI at Cypris AI and founding Budget &amp; Chill—with a window synced live
              to NYC weather.
            </p>
            <div className="cd-final__actions">
              <a className="cd-final__btn" href="#work">
                See the work <span aria-hidden="true">↓</span>
              </a>
              <button type="button" className="cd-final__btn" onClick={fogAgain}>
                {isFoggy ? 'Fog it up again' : 'Back to the window'} <span aria-hidden="true">↑</span>
              </button>
            </div>
          </div>

          {state === 'loading' && (
            <div className="cd-loader" role="status">
              Checking New York weather…
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
