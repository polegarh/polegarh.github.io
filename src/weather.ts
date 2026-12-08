export type WeatherMood = 'rain' | 'clear-day' | 'clear-night' | 'snow'

export interface NycWeather {
  mood: WeatherMood
  tempF: number | null
  condition: string
  live: boolean
}

export interface MoodConfig {
  id: WeatherMood
  label: string
  shortLabel: string
  scheme: 'dark' | 'light'
  themeColor: string
  fogTint: [number, number, number]
  fogMix: number
  dripInterval: [number, number]
  precip: 'none' | 'rain' | 'snow'
  foggy: boolean
  defaultCondition: string
  defaultTempF: number
}

export const MOOD_ORDER: WeatherMood[] = ['rain', 'clear-day', 'clear-night', 'snow']

export const MOODS: Record<WeatherMood, MoodConfig> = {
  rain: {
    id: 'rain',
    label: 'Rainy dusk',
    shortLabel: 'Rain',
    scheme: 'dark',
    themeColor: '#0c1118',
    fogTint: [0.54, 0.62, 0.72],
    fogMix: 0.42,
    dripInterval: [0.45, 1.0],
    precip: 'rain',
    foggy: true,
    defaultCondition: 'Rain',
    defaultTempF: 48,
  },
  'clear-day': {
    id: 'clear-day',
    label: 'Clear day',
    shortLabel: 'Clear',
    scheme: 'light',
    themeColor: '#d9dfe4',
    fogTint: [0.92, 0.94, 0.96],
    fogMix: 0.48,
    dripInterval: [1.4, 2.6],
    precip: 'none',
    foggy: false,
    defaultCondition: 'Clear',
    defaultTempF: 64,
  },
  'clear-night': {
    id: 'clear-night',
    label: 'Clear night',
    shortLabel: 'Night',
    scheme: 'dark',
    themeColor: '#090b10',
    fogTint: [0.42, 0.49, 0.62],
    fogMix: 0.36,
    dripInterval: [1.3, 2.4],
    precip: 'none',
    foggy: false,
    defaultCondition: 'Clear night',
    defaultTempF: 52,
  },
  snow: {
    id: 'snow',
    label: 'Snow',
    shortLabel: 'Snow',
    scheme: 'light',
    themeColor: '#cfd7e0',
    fogTint: [0.85, 0.89, 0.95],
    fogMix: 0.54,
    dripInterval: [0.85, 1.6],
    precip: 'snow',
    foggy: true,
    defaultCondition: 'Snow',
    defaultTempF: 29,
  },
}

const NYC_WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=40.7128&longitude=-74.0060&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit&timezone=America%2FNew_York'

/** Map a WMO weather code + is_day flag into one of the four skyline moods and a crisp label. */
export function classifyWmo(code: number, isDay: boolean): { mood: WeatherMood; condition: string } {
  // Snow, sleet, freezing precipitation, snow grains/showers
  if (
    code === 56 ||
    code === 57 ||
    code === 66 ||
    code === 67 ||
    (code >= 71 && code <= 77) ||
    code === 85 ||
    code === 86
  ) {
    return { mood: 'snow', condition: code >= 75 || code === 86 ? 'Heavy snow' : 'Snow' }
  }
  // Drizzle, rain, rain showers, thunderstorms
  if (
    (code >= 51 && code <= 55) ||
    (code >= 61 && code <= 65) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  ) {
    if (code >= 95) return { mood: 'rain', condition: 'Storm' }
    if (code >= 51 && code <= 55) return { mood: 'rain', condition: 'Drizzle' }
    return { mood: 'rain', condition: 'Rain' }
  }
  // Fog / heavy mist
  if (code === 45 || code === 48) {
    return { mood: isDay ? 'snow' : 'rain', condition: 'Foggy' }
  }
  // Clear or cloudy
  if (code === 0) return { mood: isDay ? 'clear-day' : 'clear-night', condition: isDay ? 'Sunny' : 'Clear' }
  if (code === 1 || code === 2)
    return { mood: isDay ? 'clear-day' : 'clear-night', condition: isDay ? 'Partly cloudy' : 'Partly clear' }
  return { mood: isDay ? 'clear-day' : 'clear-night', condition: 'Overcast' }
}

/** Reasonable default before/without live weather, matching NYC clock (defaulting to moody rain dusk if unsure). */
export function fallbackWeather(now = new Date()): NycWeather {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      hour12: false,
    }).format(now)
    const hour = Number.parseInt(hourStr, 10)
    if (!Number.isNaN(hour)) {
      if (hour >= 7 && hour < 18) {
        return { mood: 'clear-day', tempF: null, condition: 'New York', live: false }
      }
      return { mood: 'rain', tempF: null, condition: 'New York', live: false }
    }
  } catch {
    /* Intl timezone unavailable */
  }
  return { mood: 'rain', tempF: null, condition: 'New York', live: false }
}

export async function fetchNycWeather(fetchImpl: typeof fetch = fetch): Promise<NycWeather> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 4500) : null
  try {
    const res = await fetchImpl(NYC_WEATHER_URL, { signal: controller?.signal })
    if (!res.ok) return fallbackWeather()
    const data = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number; is_day?: number }
    }
    const cur = data?.current
    if (!cur || typeof cur.weather_code !== 'number') return fallbackWeather()
    const isDay = cur.is_day === 1
    const { mood, condition } = classifyWmo(cur.weather_code, isDay)
    const tempF = typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null
    return { mood, tempF, condition, live: true }
  } catch {
    return fallbackWeather()
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function formatWeatherBadge(w: NycWeather, override: WeatherMood | null): string {
  if (override) {
    const m = MOODS[override]
    return `NYC · ${m.label}`
  }
  if (w.live && w.tempF !== null) return `NYC · ${w.tempF}°F · ${w.condition}`
  if (w.live) return `NYC · ${w.condition}`
  return `NYC · ${MOODS[w.mood].label}`
}
