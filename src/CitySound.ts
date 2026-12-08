// NYC soundtrack backed by YouTube ("Good Morning New Yorkers", 8dylTrmOeUs)
// with volume following how clear the glass is, and a soft Web Audio city-air fallback
// if the YouTube embed is blocked or unavailable.

export const YOUTUBE_VIDEO_ID = '8dylTrmOeUs'

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** 0..1 volume for the glass: faint while fogged, full once it's clear (by scroll or by wiping). */
export function levelFor(sweep: number, clear: number) {
  const v = clamp01(Math.max(sweep, clear))
  return 0.08 + 0.92 * Math.pow(v, 1.5)
}

/** Sound is on unless this visitor turned it off before. */
export const wantsSound = (pref: string | null) => pref !== 'off'

interface YTPlayerInstance {
  playVideo(): void
  pauseVideo(): void
  setVolume(vol: number): void
  mute(): void
  unMute(): void
  destroy(): void
}

interface YTGlobal {
  Player: new (
    el: HTMLElement,
    opts: {
      height: string
      width: string
      videoId: string
      playerVars: Record<string, string | number>
      events: {
        onReady?: (e: { target: YTPlayerInstance }) => void
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void
        onError?: () => void
      }
    },
  ) => YTPlayerInstance
}

declare global {
  interface Window {
    YT?: YTGlobal
    onYouTubeIframeAPIReady?: () => void
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null

function loadYouTubeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('no window'))
  }
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    const timeout = window.setTimeout(() => reject(new Error('YouTube API timeout')), 8000)
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout)
      prev?.()
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error('YouTube API missing Player'))
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => {
      window.clearTimeout(timeout)
      reject(new Error('YouTube API blocked'))
    }
    document.head.appendChild(script)
  })
  return ytApiPromise
}

export class CitySound {
  playing = false
  private player: YTPlayerInstance | null = null
  private ready = false
  private failed = false
  private host: HTMLDivElement | null = null
  private level = levelFor(0, 0)
  private loading = false

  // Web Audio fallback (soft rain/city air) if YouTube is blocked or offline
  private ctx: AudioContext | null = null
  private master: GainNode | null = null

  start() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    this.playing = true
    document.addEventListener('visibilitychange', this.onVisibility)

    if (this.failed) {
      this.startFallback()
      return
    }
    if (this.ready && this.player) {
      this.player.unMute()
      this.player.setVolume(Math.round(this.level * 100))
      this.player.playVideo()
      return
    }
    if (!this.loading) void this.mountYouTube()
  }

  stop() {
    this.playing = false
    if (this.ready && this.player) {
      try {
        this.player.pauseVideo()
      } catch {
        /* player torn down */
      }
    }
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15)
      window.setTimeout(() => !this.playing && this.ctx?.suspend(), 500)
    }
  }

  setLevel(v: number) {
    this.level = clamp01(v)
    if (!this.playing) return
    if (this.ready && this.player) {
      try {
        this.player.setVolume(Math.round(this.level * 100))
      } catch {
        /* ignore */
      }
    }
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.level * 0.25, this.ctx.currentTime, 0.35)
    }
  }

  dispose() {
    this.playing = false
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility)
    }
    try {
      this.player?.destroy()
    } catch {
      /* ignore */
    }
    this.player = null
    this.ready = false
    this.host?.remove()
    this.host = null
    void this.ctx?.close()
    this.ctx = null
    this.master = null
  }

  private onVisibility = () => {
    if (!this.playing) return
    if (document.hidden) {
      try {
        this.player?.pauseVideo()
      } catch {
        /* ignore */
      }
      void this.ctx?.suspend()
    } else {
      try {
        this.player?.playVideo()
      } catch {
        /* ignore */
      }
      void this.ctx?.resume()
    }
  }

  private async mountYouTube() {
    this.loading = true
    try {
      const YT = await loadYouTubeApi()
      if (!this.playing && !this.host) {
        this.loading = false
        return
      }
      const wrap = document.createElement('div')
      wrap.setAttribute('aria-hidden', 'true')
      wrap.style.cssText =
        'position:fixed;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;left:-9999px;top:-9999px;'
      const inner = document.createElement('div')
      wrap.appendChild(inner)
      document.body.appendChild(wrap)
      this.host = wrap

      this.player = new YT.Player(inner, {
        width: '1',
        height: '1',
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          modestbranding: 1,
          playsinline: 1,
          playlist: YOUTUBE_VIDEO_ID,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            this.ready = true
            this.loading = false
            if (this.playing) {
              e.target.unMute()
              e.target.setVolume(Math.round(this.level * 100))
              e.target.playVideo()
            }
          },
          onStateChange: (e) => {
            // 0 = ended; ensure continuous looping
            if (e.data === 0 && this.playing) e.target.playVideo()
          },
          onError: () => {
            this.failed = true
            this.loading = false
            if (this.playing) this.startFallback()
          },
        },
      })
    } catch {
      this.failed = true
      this.loading = false
      if (this.playing) this.startFallback()
    }
  }

  private startFallback() {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      const master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
      this.master = master

      // Soft filtered pink-ish rain/city ambience
      const noise = ctx.createBufferSource()
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let b0 = 0
      let b1 = 0
      let b2 = 0
      for (let i = 0; i < data.length; i++) {
        const w = Math.random() * 2 - 1
        b0 = 0.997 * b0 + w * 0.029
        b1 = 0.985 * b1 + w * 0.032
        b2 = 0.95 * b2 + w * 0.048
        data[i] = (b0 + b1 + b2 + w * 0.02) * 0.4
      }
      noise.buffer = buf
      noise.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 950
      noise.connect(lp).connect(master)
      noise.start()
    }
    void this.ctx.resume()
    this.setLevel(this.level)
  }
}
