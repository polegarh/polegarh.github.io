import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PLATES } from './photos'
import { MOOD_ORDER } from './weather'

function readWebpDimensions(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath)
  expect(buf.toString('ascii', 0, 4)).toBe('RIFF')
  expect(buf.toString('ascii', 8, 12)).toBe('WEBP')
  const chunk = buf.toString('ascii', 12, 16)
  if (chunk === 'VP8X') {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16))
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16))
    return { width, height }
  }
  if (chunk === 'VP8 ') {
    // Lossy VP8 bitstream: frame header starts at offset 20, keyframe start code at 23..25
    expect(buf[23]).toBe(0x9d)
    expect(buf[24]).toBe(0x01)
    expect(buf[25]).toBe(0x2a)
    const width = buf.readUInt16LE(26) & 0x3fff
    const height = buf.readUInt16LE(28) & 0x3fff
    return { width, height }
  }
  if (chunk === 'VP8L') {
    const b0 = buf[21]
    const b1 = buf[22]
    const b2 = buf[23]
    const b3 = buf[24]
    const width = 1 + (((b1 & 0x3f) << 8) | b0)
    const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6))
    return { width, height }
  }
  throw new Error(`Unsupported WebP chunk: ${chunk}`)
}

// A missing photo does not fail the build: Vite leaves the URL as-is and the page drops to its error state.
describe('NYC skyline plates behind the glass', () => {
  const cases = MOOD_ORDER.flatMap((mood) => [
    [`${mood} sharp`, PLATES[mood].sharp, 3840, 2160, 1_260_000] as const,
    [`${mood} fog`, PLATES[mood].fog, 640, 360, 50_000] as const,
  ])

  it.each(cases)(
    '%s plate exists as a %dx%d WebP within its size budget',
    (_name, url, expectedW, expectedH, maxBytes) => {
      const filePath = fileURLToPath(url)
      expect(filePath).toMatch(/\.webp$/)
      const size = statSync(filePath).size
      expect(size).toBeGreaterThan(1000)
      expect(size).toBeLessThanOrEqual(maxBytes)
      expect(readWebpDimensions(filePath)).toEqual({ width: expectedW, height: expectedH })
    },
  )
})
