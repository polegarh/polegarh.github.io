import type { WeatherMood } from './weather'

export interface SkylinePlate {
  sharp: string
  fog: string
}

export const PLATES: Record<WeatherMood, SkylinePlate> = {
  rain: {
    sharp: new URL('./assets/nyc-rain.webp', import.meta.url).href,
    fog: new URL('./assets/nyc-rain-fog.webp', import.meta.url).href,
  },
  'clear-day': {
    sharp: new URL('./assets/nyc-clear-day.webp', import.meta.url).href,
    fog: new URL('./assets/nyc-clear-day-fog.webp', import.meta.url).href,
  },
  'clear-night': {
    sharp: new URL('./assets/nyc-clear-night.webp', import.meta.url).href,
    fog: new URL('./assets/nyc-clear-night-fog.webp', import.meta.url).href,
  },
  snow: {
    sharp: new URL('./assets/nyc-snow.webp', import.meta.url).href,
    fog: new URL('./assets/nyc-snow-fog.webp', import.meta.url).href,
  },
}
