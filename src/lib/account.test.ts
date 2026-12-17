import { describe, expect, it } from 'vitest'
import { plan, type Link } from './account'
import { hasProgress, parseSave, type SaveFile } from './save-format'

/** a save with `sessions` finished sessions, made at `at` */
const save = (sessions: number, at = 1000): SaveFile => ({
  app: 'draku',
  version: 1,
  at,
  data: { 'draku:v1': { sessions, lessons: {}, history: [] } },
})
const empty = save(0)
const me = 'user-1'
const linked = (at: number): Link => ({ user: me, at })

describe('which copy wins when the app opens signed in', () => {
  it('a side with nothing takes the other side, and two empty sides do nothing', () => {
    expect(plan(save(3), null, null, me)).toBe('upload')
    expect(plan(save(3), empty, null, me)).toBe('upload')
    expect(plan(empty, save(5), null, me)).toBe('download')
    expect(plan(empty, null, null, me)).toBe('nothing')
  })

  it('a browser meeting the account for the first time asks when both have progress', () => {
    expect(plan(save(3), save(5), null, me)).toBe('ask')
    // matched with someone else's account before, which counts as meeting this one for the first time
    expect(plan(save(3), save(5), { user: 'user-2', at: 9999 }, me)).toBe('ask')
  })

  it('a browser already matched with the account keeps the newer copy', () => {
    expect(plan(save(3, 5000), save(5, 6000), linked(5000), me)).toBe('download')
    expect(plan(save(6, 7000), save(5, 5000), linked(5000), me)).toBe('upload')
  })

  it('a reset from the recovery screen replaces the account copy instead of bringing it back', () => {
    expect(plan(empty, save(5), linked(5000), me, true)).toBe('upload')
    expect(plan(empty, null, null, me, true)).toBe('nothing')
  })
})

describe('the save file', () => {
  it('counts sessions, lessons or history as progress, and a fresh browser as none', () => {
    expect(hasProgress(null)).toBe(false)
    expect(hasProgress(empty)).toBe(false)
    expect(hasProgress(save(1))).toBe(true)
    expect(hasProgress({ ...empty, data: { 'draku:v1': { sessions: 0, lessons: { 'add-ltr': { runs: 1 } } } } })).toBe(true)
    expect(hasProgress({ ...empty, data: { 'draku:mistakes:v1': [] } })).toBe(false)
  })

  it('reads back only DRAKU saves, so the server stores nothing else', () => {
    expect(parseSave(JSON.stringify(save(2)))?.data['draku:v1']).toEqual({ sessions: 2, lessons: {}, history: [] })
    expect(parseSave('{"app":"other","version":1,"data":{"draku:v1":{}}}')).toBeNull()
    expect(parseSave('{"app":"draku","version":1,"data":{"secret":1}}')).toBeNull()
    expect(parseSave('not json')).toBeNull()
  })
})
