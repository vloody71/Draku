import { describe, expect, it } from 'vitest'
import { isRight, methodsIn, parseAnswer, type Item } from './course'
import { MATH } from './methods'
import { DIE_EVENTS, KELLY_BETS, OVERLAPS, PROB, RUNS, WAITS, build, frac, roundMaker } from './prob'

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

/** a lesson's own generator, to check the questions it deals rather than one builder at a time */
const dealt = (id: string, n = 400) => {
  const m = PROB.methods.find((x) => x.id === id)!
  return Array.from({ length: n }, () => m.make())
}

describe('the wider question pools, against brute force', () => {
  /** a die condition in words, read independently of the builder */
  const dieTest = (say: string): ((d: number) => boolean) => {
    if (say === 'even') return (d) => d % 2 === 0
    if (say === 'odd') return (d) => d % 2 === 1
    if (say === 'a six') return (d) => d === 6
    if (say === 'a one') return (d) => d === 1
    const m = say.match(/^(\d) or (higher|lower)$/)!
    return m[2] === 'higher' ? (d) => d >= Number(m[1]) : (d) => d <= Number(m[1])
  }

  it('at least one, told every way, is one minus all-fail', () => {
    for (let n = 2; n <= 5; n++) for (let f = 0; f < 4; f++) close(build.anyHead(n, f), 1 - 1 / 2 ** n)
  })

  it('first roll this and second roll that', () => {
    for (const x of DIE_EVENTS)
      for (const y of DIE_EVENTS)
        close(
          build.firstSecond(x, y),
          share(dice(), ([a, b]) => dieTest(x.say)(a) && dieTest(y.say)(b)),
        )
  })

  it('totals at least or at most, and gaps between the dice', () => {
    for (let s = 2; s <= 12; s++) {
      close(
        build.diceRange(s, true),
        share(dice(), ([a, b]) => a + b >= s),
      )
      close(
        build.diceRange(s, false),
        share(dice(), ([a, b]) => a + b <= s),
      )
    }
    for (let d = 1; d <= 5; d++)
      close(
        build.diceGap(d),
        share(dice(), ([a, b]) => Math.abs(a - b) === d),
      )
  })

  it('every overlap the lesson deals is right on a real deck or die', () => {
    const deck = ['♠', '♥', '♦', '♣'].flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1 })))
    const SUIT: Record<string, string> = { heart: '♥', diamond: '♦', club: '♣', spade: '♠' }
    const RANK: Record<string, number> = { ace: 1, jack: 11, queen: 12, king: 13, '10': 10, '7': 7 }
    const cardTest = (say: string) => {
      if (say === 'a face card (J, Q, K)') return (c: { rank: number }) => c.rank >= 11
      if (say === 'a red card') return (c: { suit: string }) => c.suit === '♥' || c.suit === '♦'
      if (say === 'a black card') return (c: { suit: string }) => c.suit === '♠' || c.suit === '♣'
      const word = say.replace(/^an? /, '')
      if (SUIT[word]) return (c: { suit: string }) => c.suit === SUIT[word]
      expect(RANK[word], say).toBeDefined()
      return (c: { rank: number }) => c.rank === RANK[word]
    }
    for (const it of dealt('p-overlap')) {
      const card = it.text.match(/P\((.+) or (.+)\)\?$/)
      const die = it.text.match(/P\((even|odd), or (greater|less) than (\d)\)\?$/)
      if (it.text.includes('deck of 52')) {
        const [x, y] = [cardTest(card![1]), cardTest(card![2])]
        expect(it.answer, it.text).toBeCloseTo(
          share(deck, (c) => x(c as never) || y(c as never)),
          9,
        )
      } else {
        const k = Number(die![3])
        const want = share([1, 2, 3, 4, 5, 6], (d) => d % 2 === (die![1] === 'even' ? 0 : 1) || (die![2] === 'greater' ? d > k : d < k))
        expect(it.answer, it.text).toBeCloseTo(want, 9)
        expect(it.answer, it.text).toBeLessThan(1)
      }
    }
  })

  it('every wait the lesson deals is one over the chance of success', () => {
    const CARDS: Record<string, number> = {
      'an ace': 4,
      'a heart': 13,
      'a face card (J, Q, K)': 12,
      'a red card': 26,
      'the ace of spades': 1,
      'a king or a queen': 8,
    }
    for (const it of dealt('p-waiting')) {
      const bag = it.text.match(/^A bag holds (\d+) red and (\d+) blue/)
      const faces = it.text.match(/until it shows (.+)\. Expected/)
      const total = it.text.match(/until they total (\d+)\./)
      const card = it.text.match(/until you draw (.+)\. Expected/)
      let p = 0
      if (bag) p = Number(bag[1]) / (Number(bag[1]) + Number(bag[2]))
      else if (faces) p = faces[1].split(/, | or /).length / 6
      else if (total) p = share(dice(), ([a, b]) => a + b === Number(total[1]))
      else if (card) p = CARDS[card[1]] / 52
      else if (/double/.test(it.text)) p = 1 / 6
      else if (/first head/.test(it.text)) p = 1 / 2
      else if (/first six/.test(it.text)) p = 1 / 6
      expect(p, it.text).toBeGreaterThan(0)
      expect(it.answer, it.text).toBeCloseTo(1 / p, 9)
    }
  })

  it('dice with a hint, at least or at most', () => {
    const test = {
      six: (a: number, b: number) => a === 6 || b === 6,
      five: (a: number, b: number) => a === 5 || b === 5,
      one: (a: number, b: number) => a === 1 || b === 1,
      double: (a: number, b: number) => a === b,
    }
    for (const ev of ['six', 'five', 'one', 'double'] as const)
      for (let t = 3; t <= 11; t++) {
        const up = dice().filter(([a, b]) => a + b >= t)
        const down = dice().filter(([a, b]) => a + b <= t)
        close(
          build.givenTotal(t, ev),
          share(up, ([a, b]) => test[ev](a, b)),
        )
        close(
          build.givenTotal(t, ev, false),
          share(down, ([a, b]) => test[ev](a, b)),
        )
      }
  })

  it('a die of any size with one or two rerolls, by trying every choice', () => {
    for (let n = 3; n <= 20; n++) {
      const faces = Array.from({ length: n }, (_, i) => i + 1)
      // a roll is worth the better of keeping it and what is left after throwing it away
      const once = sum(faces.map((f) => Math.max(f, (n + 1) / 2))) / n
      const twice = sum(faces.map((f) => Math.max(f, once))) / n
      close(build.reroll(n), once)
      close(build.reroll(n, true), twice)
    }
  })

  it('collecting some or all of the set, and runs of any length', () => {
    for (let n = 2; n <= 12; n++)
      for (let want = 1; want <= n; want++) {
        // solve the chain backwards: with f found, a roll stays put with chance f/n and moves on otherwise,
        // so E(f) = 1 + (f/n)·E(f) + ((n − f)/n)·E(f + 1), with E(want) = 0
        let e = 0
        for (let f = want - 1; f >= 0; f--) e = (1 + ((n - f) / n) * e) / (1 - f / n)
        let check = 0
        for (let f = 0; f < want; f++) check += n / (n - f)
        expect(e).toBeCloseTo(check, 9)
        close(build.collectAll(n, want), check)
        close(build.collectAll(n, want, true), check)
      }
    RUNS.forEach((r, kind) => {
      for (let n = 1; n <= r.most; n++) close(build.streak(n, kind), (r.m ** (n + 1) - r.m) / (r.m - 1))
    })
  })

  it('the highest or lowest of three dice', () => {
    for (const n of [4, 6]) {
      const triples = dice(n).flatMap(([a, b]) => Array.from({ length: n }, (_, i) => [a, b, i + 1]))
      close(build.extreme(n, 'higher', 3), sum(triples.map((t) => Math.max(...t))) / n ** 3)
      close(build.extreme(n, 'lower', 3), sum(triples.map((t) => Math.min(...t))) / n ** 3)
    }
    for (const n of [3, 5, 10, 12]) {
      close(build.extreme(n, 'higher'), sum(dice(n).map(([a, b]) => Math.max(a, b))) / n ** 2)
      close(build.extreme(n, 'lower'), sum(dice(n).map(([a, b]) => Math.min(a, b))) / n ** 2)
    }
  })

  it('a loss on any face, and Kelly stakes that are positive and come out in halves', () => {
    for (let face = 1; face <= 6; face++)
      for (let k = 1; k <= 12; k++) close(build.diePenalty(k, face), sum([1, 2, 3, 4, 5, 6].map((f) => (f === face ? -k : f))) / 6)
    expect(KELLY_BETS.length).toBeGreaterThanOrEqual(25)
    for (const [p, b] of KELLY_BETS) {
      const stake = build.kelly(p, b).answer
      expect(stake).toBeGreaterThan(0)
      expect(Number.isInteger(stake * 2)).toBe(true)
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
