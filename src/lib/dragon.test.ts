import { describe, expect, it } from 'vitest'
import { STAGES, evolution, matchReactions, nextStage, stageFor, stageProgress } from './dragon'
import { START_ELO, hydrate, peak } from './store'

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

  it('the egg bar starts empty for a new player and fills over the five points to hatching', () => {
    expect(stageProgress(START_ELO, START_ELO)).toBe(0)
    expect(stageProgress(801, START_ELO)).toBeCloseTo(0.2)
    expect(stageProgress(803, START_ELO)).toBeCloseTo(0.6)
    // hatched: the bar starts again for the next stage
    expect(stageProgress(805, START_ELO)).toBe(0)
    // a rating that fell below the start still shows an empty bar, never a negative one
    expect(stageProgress(700, START_ELO)).toBe(0)
  })

  it('later stages are measured from their own threshold, and the last one is full', () => {
    expect(stageProgress(1100, START_ELO)).toBe(0)
    expect(stageProgress(1250, START_ELO)).toBeCloseTo(0.5)
    expect(stageProgress(1700, START_ELO)).toBe(1)
    expect(stageProgress(2400, START_ELO)).toBe(1)
  })

  it('the stage follows the best rating ever, so a weak skill never shrinks the dragon', () => {
    const s = hydrate(JSON.stringify({ peak: 1750, elo: { math: 1750, memory: 850 }, sessions: 9 }))
    expect(stageFor(s.elo.memory).name).toBe('Hatchling')
    expect(stageFor(peak(s)).name).toBe('Elder')
  })

  it('during a match the dragon in front cheers and nobody sulks', () => {
    expect(matchReactions(false, false, 3, 1)).toEqual({ me: 'cheer', them: 'none' })
    expect(matchReactions(false, false, 1, 3)).toEqual({ me: 'none', them: 'cheer' })
    expect(matchReactions(false, false, 2, 2)).toEqual({ me: 'none', them: 'none' })
  })

  it('after a match the recorded result decides, and resigning while ahead is still a loss', () => {
    expect(matchReactions(true, false, 8, 3)).toEqual({ me: 'cheer', them: 'sad' })
    expect(matchReactions(true, false, 3, 8)).toEqual({ me: 'sad', them: 'cheer' })
    expect(matchReactions(true, false, 4, 4)).toEqual({ me: 'none', them: 'none' })
    expect(matchReactions(true, true, 8, 3)).toEqual({ me: 'sad', them: 'cheer' })
    expect(matchReactions(true, true, 0, 0)).toEqual({ me: 'sad', them: 'cheer' })
  })

  it('an evolution is the step from the stage last shown to the one the best rating reached', () => {
    expect(evolution(0, 800)).toBeNull()
    expect(evolution(0, 805)).toMatchObject({ from: { name: 'Egg' }, to: { name: 'Hatchling' } })
    expect(evolution(1, 805)).toBeNull()
    // two thresholds crossed in one session show as one step to the stage reached
    expect(evolution(1, 1450)).toMatchObject({ from: { name: 'Hatchling' }, to: { name: 'Wyvern' } })
    expect(evolution(4, 2500)).toBeNull()
    // a value from a broken save never breaks the screen
    expect(evolution(99, 1200)).toBeNull()
    expect(evolution(-3, 1200)).toMatchObject({ from: { name: 'Egg' }, to: { name: 'Drake' } })
  })

  it('a save from before evolutions were shown opens with its stage already seen', () => {
    const old = hydrate(JSON.stringify({ peak: 1450, elo: { math: 1450 }, sessions: 30 }))
    expect(old.stageSeen).toBe(3)
    expect(evolution(old.stageSeen, peak(old))).toBeNull()
    // the rest of the save is untouched
    expect(old.sessions).toBe(30)
    expect(old.elo.math).toBe(1450)
  })

  it('a new player starts on the egg, and a stage not yet shown is kept until it is', () => {
    expect(hydrate(null).stageSeen).toBe(0)
    const pending = hydrate(JSON.stringify({ peak: 1120, elo: { math: 1120 }, stageSeen: 1 }))
    expect(pending.stageSeen).toBe(1)
    expect(evolution(pending.stageSeen, peak(pending))).toMatchObject({ to: { name: 'Drake' } })
    // a seen stage above the one actually reached is pulled back, a wrong type falls back to the current stage
    expect(hydrate(JSON.stringify({ peak: 900, stageSeen: 4 })).stageSeen).toBe(1)
    expect(hydrate(JSON.stringify({ peak: 900, stageSeen: 'x' })).stageSeen).toBe(1)
  })

  it('a save from when the dragon had energy opens without it and keeps the rest', () => {
    const s = hydrate(JSON.stringify({ energy: { value: 5, day: '2026-12-11' }, dragonName: 'Ember', sessions: 4 }))
    expect(s).not.toHaveProperty('energy')
    expect(s.dragonName).toBe('Ember')
    expect(s.sessions).toBe(4)
  })
})
