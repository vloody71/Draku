import { describe, expect, it } from 'vitest'
import { isRight, methodsIn, parseAnswer, type Item } from './course'
import { MATH } from './methods'
import { OVERLAPS, PROB, WAITS, build, frac, roundMaker } from './prob'

/* independent checks by exhaustive enumeration or simulation-free recurrences, without the builder's own formula */

const dice = (n = 6) => {
  const out: [number, number][] = []
  for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) out.push([a, b])
  return out
}
const share = <T>(xs: T[], test: (x: T) => boolean) => xs.filter(test).length / xs.length
/** all 2^n coin sequences as arrays of 0/1 */
const flips = (n: number) => Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (_, j) => (i >> j) & 1))
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const close = (it: Item, want: number) => expect(it.answer, it.text).toBeCloseTo(want, 9)

describe('probability builders against brute force', () => {
  it('single draw, and/or on dice, dice totals', () => {
    close(build.single(3, 5), 3 / 8)
    for (let k = 2; k <= 5; k++)
      close(
        build.bothRolls(k),
        share(dice(), ([a, b]) => a >= k && b >= k),
      )
    close(build.eitherFace([1, 4, 6]), 1 / 2)
    for (let s = 2; s <= 12; s++)
      close(
        build.diceSum(s),
        share(dice(), ([a, b]) => a + b === s),
      )
  })

  it('coin flips: at least one head, exactly k heads', () => {
    for (let n = 1; n <= 6; n++) {
      close(
        build.anyHead(n),
        share(flips(n), (f) => sum(f) > 0),
      )
      for (let k = 0; k <= n; k++)
        close(
          build.exactHeads(n, k),
          share(flips(n), (f) => sum(f) === k),
        )
    }
  })

  it('expected values', () => {
    close(build.spinner(10, 2, 1, 4), 10 * 0.25 + 2 * 0.75)
    for (let k = 1; k <= 12; k++) close(build.diePenalty(k), sum([-k, 2, 3, 4, 5, 6]) / 6)
    for (const s of [4, 7, 10]) close(build.fairPrice(36, s), 36 * share(dice(), ([a, b]) => a + b === s))
  })

  it('drawing two without replacement', () => {
    for (const [r, b] of [
      [2, 2],
      [3, 5],
      [6, 2],
    ]) {
      const bag = [...Array(r).fill('r'), ...Array(b).fill('b')]
      const pairs: [string, string][] = []
      bag.forEach((x, i) => bag.forEach((y, j) => i !== j && pairs.push([x, y])))
      close(
        build.noReplace(r, b),
        share(pairs, ([x, y]) => x === 'r' && y === 'r'),
      )
    }
  })

  it('overlapping events, counted on a real deck and die', () => {
    const deck = ['♠', '♥', '♦', '♣'].flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1 })))
    const red = (c: { suit: string }) => c.suit === '♥' || c.suit === '♦'
    const face = (c: { rank: number }) => c.rank >= 11
    const want = [
      share(deck, (c) => c.suit === '♥' || c.rank === 13),
      share(deck, (c) => red(c) || c.rank === 1),
      share(deck, (c) => c.suit === '♠' || face(c)),
      share(deck, (c) => face(c) || red(c)),
      share([1, 2, 3, 4, 5, 6], (d) => d % 2 === 0 || d > 4),
      share([1, 2, 3, 4, 5, 6], (d) => d % 2 === 1 || d < 3),
      share([1, 2, 3, 4, 5, 6], (d) => d % 2 === 0 || d > 2),
    ]
    expect(OVERLAPS).toHaveLength(want.length)
    OVERLAPS.forEach((v, i) => close(build.overlap(v), want[i]))
  })

  it('counting groups matches enumeration', () => {
    const count = (n: number, k: number): number => (k === 0 ? 1 : n < k ? 0 : count(n - 1, k - 1) + count(n - 1, k))
    for (let n = 5; n <= 10; n++) for (let k = 2; k <= 4; k++) close(build.combos(n, k), count(n, k))
  })

  it('conditioning', () => {
    close(build.given(40, 12, 9, 3), 3 / 12)
    for (let t = 8; t <= 10; t++) {
      const left = dice().filter(([a, b]) => a + b >= t)
      close(
        build.givenTotal(t, 'six'),
        share(left, ([a, b]) => a === 6 || b === 6),
      )
      close(
        build.givenTotal(t, 'double'),
        share(left, ([a, b]) => a === b),
      )
    }
  })

  it('Bayes: the textbook 1% / 90% / 10% case is 1 in 12', () => {
    close(build.bayes(1, 90, 10), 1 / 12)
    close(build.bayes(5, 80, 5), (0.05 * 0.8) / (0.05 * 0.8 + 0.95 * 0.05))
    close(build.trickCoin(1, 1), 2 / 3)
    close(build.trickCoin(9, 3), 8 / 17)
  })

  it('waiting times and at-least-one', () => {
    const want = [2, 6, 3, 6, 36, 13, 7 / 3, 2.5]
    expect(WAITS).toHaveLength(want.length)
    WAITS.forEach((v, i) => close(build.waiting(v), want[i]))
    close(build.anySix(2), 11 / 36)
    close(build.anySix(4), 1 - (5 / 6) ** 4)
    close(build.anyWin(2, 5, 3), 1 - 0.6 ** 3)
  })

  it('keep or reroll: 4.25 on a normal die', () => {
    close(build.reroll(6), 4.25)
    for (const n of [4, 8, 10, 12, 20]) {
      // best threshold found by trying every one
      const avg = (n + 1) / 2
      const best = Math.max(...Array.from({ length: n + 1 }, (_, t) => sum(Array.from({ length: n }, (_, i) => (i + 1 > t ? i + 1 : avg))) / n))
      close(build.reroll(n), best)
    }
  })

  it('classic brainteaser values', () => {
    close(build.collectAll(6), 14.7)
    close(build.collectAll(2), 3)
    close(build.streak(2), 6)
    close(build.streak(3), 14)
    close(build.streak(5), 62)
    close(build.kelly(60, 1), 20)
    close(build.kelly(50, 2), 25)
    close(build.extreme(6, 'higher'), 161 / 36)
    close(build.extreme(6, 'lower'), 91 / 36)
    for (const n of [4, 8]) {
      close(build.extreme(n, 'higher'), sum(dice(n).map(([a, b]) => Math.max(a, b))) / n ** 2)
      close(build.extreme(n, 'lower'), sum(dice(n).map(([a, b]) => Math.min(a, b))) / n ** 2)
    }
  })

  it("gambler's ruin satisfies its own recurrences", () => {
    for (let n = 4; n <= 12; n++)
      for (let a = 1; a < n; a++) {
        const p = (x: number) => (x <= 0 ? 0 : x >= n ? 1 : build.ruinChance(x, n).answer)
        const t = (x: number) => (x <= 0 || x >= n ? 0 : build.ruinTime(x, n).answer)
        expect(p(a)).toBeCloseTo((p(a - 1) + p(a + 1)) / 2, 9)
        expect(t(a)).toBeCloseTo(1 + (t(a - 1) + t(a + 1)) / 2, 9)
      }
  })
})

describe('probability course', () => {
  it('has six lessons in each of four zones, and ids that do not clash with quick maths', () => {
    expect(PROB.zones.map((z) => methodsIn(PROB, z.id).length)).toEqual([6, 6, 6, 6])
    const ids = [...PROB.methods, ...MATH.methods].map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(PROB.methods.map((m) => [m.id, m] as const))('%s: every generated item is a valid, typeable question', (_id, m) => {
    for (let i = 0; i < 300; i++) {
      const it = m.make()
      expect(Number.isFinite(it.answer), it.text).toBe(true)
      expect(it.steps.length).toBeGreaterThanOrEqual(3)
      if (/^P\(|P\(/.test(it.text) && !/Expected/.test(it.text)) {
        expect(it.answer, it.text).toBeGreaterThan(0)
        expect(it.answer, it.text).toBeLessThanOrEqual(1)
      }
      // what the card shows as the answer must itself be accepted
      const shown = it.show ?? String(it.answer)
      for (const part of shown.replace('≈', '').split(' ').filter(Boolean)) expect(isRight(part, it), `${it.text} → "${part}"`).toBe(true)
      // the last step states that answer
      expect(it.steps[it.steps.length - 1].includes(shown) || it.steps.some((s) => s.includes(String(it.answer))), `${it.text} | ${it.steps.join(' | ')}`).toBe(
        true,
      )
      // and a clearly wrong one is rejected
      expect(isRight(String(it.answer + Math.max(0.05, Math.abs(it.answer) * 0.05)), it), it.text).toBe(false)
    }
  })

  it('an interview round of eight uses eight different hard or insane methods', () => {
    const hard = PROB.methods.filter((m) => m.zone === 'hard' || m.zone === 'insane')
    expect(hard).toHaveLength(12)
    const easyTexts = /A bag holds \d+ red and \d+ blue balls\. You draw one|flip a fair coin \d+ times?\. P\(at least/
    for (let run = 0; run < 50; run++) {
      const make = roundMaker()
      const items = Array.from({ length: 12 }, make)
      // twelve draws cover the methods, so at most two questions share an opening
      expect(new Set(items.map((it) => it.steps[0])).size).toBeGreaterThanOrEqual(11)
      expect(items.some((it) => easyTexts.test(it.text))).toBe(false)
      expect(Number.isFinite(make().answer)).toBe(true) // the deck refills
    }
  })
})

describe('answer entry', () => {
  it('reads fractions, decimals and negatives', () => {
    expect(parseAnswer('5/36')).toBeCloseTo(5 / 36)
    expect(parseAnswer(' 0.25 ')).toBe(0.25)
    expect(parseAnswer('-2')).toBe(-2)
    expect(parseAnswer('3/0')).toBeNull()
    expect(parseAnswer('1/')).toBeNull()
    expect(parseAnswer('')).toBeNull()
    expect(parseAnswer('1/2/3')).toBeNull()
  })

  it('accepts an unreduced fraction and a rounded decimal, but not a near miss', () => {
    const it = build.diceSum(6) // 5/36 ≈ 0.139
    expect(isRight('5/36', it)).toBe(true)
    expect(isRight('10/72', it)).toBe(true)
    expect(isRight('0.139', it)).toBe(true)
    expect(isRight('0.14', it)).toBe(true)
    expect(isRight('0.15', it)).toBe(false)
    expect(isRight('6/36', it)).toBe(false)
    expect(isRight('4/36', it)).toBe(false)
  })

  it('writes fractions in lowest terms', () => {
    expect(frac(6, 36)).toBe('1/6')
    expect(frac(36, 6)).toBe('6')
    expect(frac(7, 3)).toBe('7/3')
  })
})
