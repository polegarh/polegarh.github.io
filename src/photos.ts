import type { WeatherMood } from './weather'

export interface SkylinePlate {
  sharp: string
  fog: string
}

export const PLATES: Record<WeatherMood, SkylinePlate> = {
  rain: {
    sharp: new URL('./assets/nyc-rain.jpg', import.meta.url).href,
    fog: new URL('./assets/nyc-rain-fog.jpg', import.meta.url).href,
  },
  'clear-day': {
    sharp: new URL('./assets/nyc-clear-day.jpg', import.meta.url).href,
    fog: new URL('./assets/nyc-clear-day-fog.jpg', import.meta.url).href,
  },
  'clear-night': {
    sharp: new URL('./assets/nyc-clear-night.jpg', import.meta.url).href,
    fog: new URL('./assets/nyc-clear-night-fog.jpg', import.meta.url).href,
  },
  snow: {
    sharp: new URL('./assets/nyc-snow.jpg', import.meta.url).href,
    fog: new URL('./assets/nyc-snow-fog.jpg', import.meta.url).href,
  },
}
