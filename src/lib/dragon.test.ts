import { describe, expect, it } from 'vitest'
import { STAGES, nextStage, stageFor } from './dragon'
import { hydrate } from './store'

describe('the dragon', () => {
  it('grows with the rating and stops at the last stage', () => {
    expect(stageFor(800).name).toBe('Egg')
    for (const st of STAGES.slice(1)) {
      expect(stageFor(st.from).id).toBe(st.id)
      expect(stageFor(st.from - 1).id).toBe(st.id - 1)
      expect(nextStage(st.from - 1)?.id).toBe(st.id)
    }
    expect(nextStage(STAGES[STAGES.length - 1].from)).toBeNull()
  })

  it('a save from when the dragon had energy opens without it and keeps the rest', () => {
    const s = hydrate(JSON.stringify({ energy: { value: 5, day: '2026-12-11' }, dragonName: 'Ember', sessions: 4 }))
    expect(s).not.toHaveProperty('energy')
    expect(s.dragonName).toBe('Ember')
    expect(s.sessions).toBe(4)
  })
})
