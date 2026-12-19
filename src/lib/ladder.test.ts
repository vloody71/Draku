import { describe, expect, it } from 'vitest'
import { ladderName } from '../../server/names'
import { LADDER } from './dragon'
import { BOTS_UNTIL, ladderBots, ladderRows } from './ladder'
import { LADDER_SKILLS, RANKED_AFTER, ratingsFrom, type Board } from './ladder-format'
import { MATH } from './methods'
import { keepLevel } from './placement'
import type { SaveFile } from './save-format'
import { SKILLS, store } from './store'

const save = (state: unknown): SaveFile => ({ app: 'draku', version: 1, at: 1, data: { 'draku:v1': state } })
const board = (players: number, rows: Board['rows'] = []): Board => ({ players, rows, name: null })
const player = (pos: number, name: string, rating: number) => ({ pos, name, rating, peak: rating, me: false })
const me = { name: 'Max', rating: 1010, peak: 1200 }

describe('ratings read out of a save', () => {
  it('covers the same skills as the app', () => {
    expect([...LADDER_SKILLS]).toEqual(SKILLS.map((k) => k.id))
  })

  it('lists a skill only after enough sessions on it', () => {
    const { ratings, peak } = ratingsFrom(
      save({ elo: { math: 1010, prob: 900, logic: 800 }, practised: { math: RANKED_AFTER, prob: RANKED_AFTER - 1 }, peak: 1200 }),
    )
    expect(ratings).toEqual({ math: 1010, prob: null, logic: null, patterns: null, memory: null })
    expect(peak).toBe(1200)
  })

  it('survives a save with anything in it', () => {
    const none = { math: null, prob: null, logic: null, patterns: null, memory: null }
    for (const s of [undefined, null, 'x', [], { elo: 'high', practised: [] }, { elo: { math: '1500' }, practised: { math: 9 } }])
      expect(ratingsFrom(save(s)).ratings).toEqual(none)
    expect(ratingsFrom(null)).toEqual({ ratings: none, peak: 800 })
    const wild = ratingsFrom(save({ elo: { math: 1e9, prob: -5, logic: 900.6 }, practised: { math: 9, prob: 9, logic: 9 }, peak: 1e9 }))
    expect(wild.ratings).toMatchObject({ math: 2500, prob: 100, logic: 901 })
    expect(wild.peak).toBe(2500)
  })

  it('does not count a level picked at sign-up as a session', () => {
    store.reset()
    keepLevel(MATH, 'advanced', 'Quick maths')
    expect(store.get().practised.math ?? 0).toBe(0)
    store.reset()
  })
})

describe('names on the ladder', () => {
  it('tidies spaces and takes any alphabet', () => {
    expect(ladderName('  Max   G ')).toBe('Max G')
    for (const ok of ['Максим', 'Zoë', "O'Neil", 'a-b_c', '李雷', 'Scunthorpe', 'Dickens', 'Hancock']) expect(ladderName(ok), ok).toBe(ok)
  })

  it('refuses the wrong shape, emails and links', () => {
    for (const bad of [undefined, 7, '', 'a', 'x'.repeat(19), 'me@x.com', 'draku.app', 'a/b', '-max', '<b>hi</b>', 'a\u200bb', '🔥🔥'])
      expect(ladderName(bad), String(bad)).toBeNull()
  })

  it("refuses the bots' names, the app's own and the obvious insults", () => {
    for (const bad of [...LADDER.map((b) => b.name.toUpperCase()), 'DRAKU', 'Ald3n', 'Admin', 'f u c k', 'Sh1t', 'xXfuckXx', 'a dick'])
      expect(ladderName(bad), bad).toBeNull()
  })
})

describe('the rows drawn', () => {
  it('shows only the player, with no place, before anyone has joined', () => {
    expect(ladderRows(board(0), me)).toEqual([{ me: true, pos: null, ...me }])
    expect(ladderRows(null, me)).toHaveLength(1)
  })

  it('slots a player without a place in by rating', () => {
    const rows = ladderRows(board(2, [player(1, 'Ada', 1700), player(2, 'Bob', 900)]), me)
    expect(rows.map((r) => [r.pos, r.name])).toEqual([
      [1, 'Ada'],
      [null, 'Max'],
      [2, 'Bob'],
    ])
  })

  it('takes the player from the server once they have a place, and shows them once', () => {
    const rows = ladderRows(board(2, [player(1, 'Ada', 1700), { ...player(2, 'Maxi', 1000), me: true }]), me)
    expect(rows.filter((r) => r.me).map((r) => [r.pos, r.name, r.rating])).toEqual([[2, 'Maxi', 1000]])
  })

  it('drops the bots once there are enough players', () => {
    expect(ladderBots(board(BOTS_UNTIL - 1))).toBe(LADDER)
    expect(ladderBots(board(BOTS_UNTIL))).toEqual([])
  })
})
