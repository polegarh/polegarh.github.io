import { describe, expect, it } from 'vitest'
import { MOODS, classifyWmo, fetchNycWeather, formatWeatherBadge } from './weather'

describe('MOODS condensation rules', () => {
  it('only fogs the window during rain or snow', () => {
    expect(MOODS.rain.foggy).toBe(true)
    expect(MOODS.snow.foggy).toBe(true)
    expect(MOODS['clear-day'].foggy).toBe(false)
    expect(MOODS['clear-night'].foggy).toBe(false)
  })
})

describe('classifyWmo', () => {
  it('maps rain, drizzle, and thunderstorms to rain', () => {
    expect(classifyWmo(51, true).mood).toBe('rain')
    expect(classifyWmo(63, false).mood).toBe('rain')
    expect(classifyWmo(80, true).mood).toBe('rain')
    expect(classifyWmo(95, false)).toEqual({ mood: 'rain', condition: 'Storm' })
  })

  it('maps snow and freezing precipitation to snow', () => {
    expect(classifyWmo(71, true).mood).toBe('snow')
    expect(classifyWmo(75, false)).toEqual({ mood: 'snow', condition: 'Heavy snow' })
    expect(classifyWmo(66, true).mood).toBe('snow')
    expect(classifyWmo(85, false).mood).toBe('snow')
  })

  it('distinguishes clear day from clear night', () => {
    expect(classifyWmo(0, true)).toEqual({ mood: 'clear-day', condition: 'Sunny' })
    expect(classifyWmo(0, false)).toEqual({ mood: 'clear-night', condition: 'Clear' })
    expect(classifyWmo(2, true).mood).toBe('clear-day')
    expect(classifyWmo(3, false).mood).toBe('clear-night')
  })
})

describe('fetchNycWeather', () => {
  it('parses an Open-Meteo response into live NYC weather', async () => {
    const mockFetch = (async () =>
      new Response(JSON.stringify({ current: { temperature_2m: 41.6, weather_code: 61, is_day: 0 } }), {
        status: 200,
      })) as typeof fetch
    const w = await fetchNycWeather(mockFetch)
    expect(w).toEqual({ mood: 'rain', tempF: 42, condition: 'Rain', live: true })
    expect(formatWeatherBadge(w, null)).toBe('NYC · 42°F · Rain')
  })

  it('falls back cleanly when the network fails', async () => {
    const mockFetch = (async () => {
      throw new Error('offline')
    }) as typeof fetch
    const w = await fetchNycWeather(mockFetch)
    expect(w.live).toBe(false)
    expect(['rain', 'clear-day', 'clear-night', 'snow']).toContain(w.mood)
  })
})
