import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PLATES } from './photos'
import { MOOD_ORDER } from './weather'

// A missing photo does not fail the build: Vite leaves the URL as-is and the page drops to its error state.
describe('NYC skyline plates behind the glass', () => {
  const cases = MOOD_ORDER.flatMap((mood) => [
    [`${mood} sharp`, PLATES[mood].sharp],
    [`${mood} fog`, PLATES[mood].fog],
  ])

  it.each(cases)('%s plate points at a real, non-empty file', (_name, url) => {
    expect(statSync(fileURLToPath(url)).size).toBeGreaterThan(1000)
  })
})
