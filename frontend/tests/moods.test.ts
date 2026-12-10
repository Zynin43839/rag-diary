import { describe, expect, it } from 'bun:test'
import { MAX_MIX, buildMix } from '../src/lib/moods'

describe('buildMix', () => {
  it('returns null for no feeling or a single feeling', () => {
    expect(buildMix([], 2)).toBeNull()
    expect(buildMix(['joy'], 2)).toBeNull()
    expect(buildMix([null, 'joy'], 2)).toBeNull()
  })

  it('keeps the original 0.6 and 0.4 for a pair', () => {
    const mix = buildMix(['joy', 'sadness'], 2)
    expect(mix).toEqual([
      { mood: 'joy', intensity: 2, w: 0.6 },
      { mood: 'sadness', intensity: 2, w: 0.4 },
    ])
  })

  it('weights three feelings 0.5, 0.3, 0.2 and sums to one', () => {
    const mix = buildMix(['joy', 'sadness', 'fear'], 3)!
    expect(mix.map((m) => m.mood)).toEqual(['joy', 'sadness', 'fear'])
    expect(mix.map((m) => m.w)).toEqual([0.5, 0.3, 0.2])
    expect(mix.reduce((sum, m) => sum + m.w, 0)).toBeCloseTo(1, 6)
    expect(mix.every((m) => m.intensity === 3)).toBe(true)
  })

  it('drops a repeated feeling and keeps the first position', () => {
    const mix = buildMix(['joy', 'joy', 'fear'], 2)!
    expect(mix.map((m) => m.mood)).toEqual(['joy', 'fear'])
    expect(mix[0].w).toBeCloseTo(0.6, 6)
  })

  it('never returns more than the API cap', () => {
    const mix = buildMix(['joy', 'trust', 'fear', 'anger', 'sadness'], 2)!
    expect(mix).toHaveLength(MAX_MIX)
    expect(mix.reduce((sum, m) => sum + m.w, 0)).toBeCloseTo(1, 6)
  })
})
