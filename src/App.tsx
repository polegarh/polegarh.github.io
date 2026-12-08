import { useEffect, useState } from 'react'
import CondensationHero from './CondensationHero'
import Profile from './Profile'
import { MOOD_ORDER, MOODS, fallbackWeather, fetchNycWeather, type NycWeather, type WeatherMood } from './weather'

export default function App() {
  const [weather, setWeather] = useState<NycWeather>(() => fallbackWeather())
  const [override, setOverride] = useState<WeatherMood | null>(null)
  const activeMood: WeatherMood = override ?? weather.mood

  useEffect(() => {
    let alive = true
    void fetchNycWeather().then((next) => {
      if (alive) setWeather(next)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.weather = activeMood
    document.documentElement.dataset.scheme = MOODS[activeMood].scheme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', MOODS[activeMood].themeColor)
  }, [activeMood])

  const cycleMood = () => {
    if (override === null) {
      const idx = MOOD_ORDER.indexOf(weather.mood)
      setOverride(MOOD_ORDER[(idx + 1) % MOOD_ORDER.length])
      return
    }
    const idx = MOOD_ORDER.indexOf(override)
    const next = MOOD_ORDER[(idx + 1) % MOOD_ORDER.length]
    setOverride(next === weather.mood ? null : next)
  }

  return (
    <main className="site-shell" data-weather={activeMood} data-scheme={MOODS[activeMood].scheme}>
      <CondensationHero weather={weather} activeMood={activeMood} override={override} onCycleMood={cycleMood} />
      <Profile />
    </main>
  )
}
