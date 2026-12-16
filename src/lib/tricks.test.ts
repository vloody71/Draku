import { describe, expect, it } from 'vitest'
import { isRight } from './course'
import { TRICKS, build } from './tricks'

const fact = (n: number) => {
  let f = 1n
  for (let i = 2n; i <= BigInt(n); i++) f *= i
  return f
}
const powMod = (b: number, n: number, m: number) => {
  let r = 1
  for (let i = 0; i < n; i++) r = (r * b) % m
  return r
}

describe('olympiad tricks: every answer checked by brute force', () => {
  it('neighbouring factorials', () => {
    for (let n = 5; n <= 60; n++) {
      expect(BigInt(build.factorialNeighbours(n, true).answer)).toBe(fact(n + 1) / fact(n))
      expect(build.factorialNeighbours(n, false).answer).toBeCloseTo(1 / Number(fact(n + 1) / fact(n)), 12)
      expect(BigInt(build.factorialGap(n).answer)).toBe(fact(n + 1) / fact(n - 1))
    }
  })
  it('sums', () => {
    for (let n = 2; n <= 100; n += 2) {
      let s = 0
      let alt = 0
      for (let i = 1; i <= n; i++) {
        s += i
        alt += (i % 2 === 0 ? 1 : -1) * i * i
      }
      expect(build.sumToN(n).answer).toBe(s)
      expect(build.alternatingSquares(n).answer).toBe(alt)
    }
    for (let k = 1; k <= 40; k++) {
      let s = 0
      for (let i = 1; i <= 2 * k - 1; i += 2) s += i
      expect(build.sumOdd(k).answer).toBe(s)
    }
    for (const [first, d, count] of [
      [3, 4, 9],
      [12, 7, 25],
      [2, 3, 11],
    ] as const) {
      let s = 0
      for (let i = 0; i < count; i++) s += first + d * i
      expect(build.arithmeticSum(first, d, count).answer).toBe(s)
    }
  })
  it('telescoping sums and products', () => {
    for (let n = 2; n <= 60; n++) {
      let s = 0
      let minus = 1
      let plus = 1
      for (let k = 1; k <= n; k++) {
        s += 1 / (k * (k + 1))
        plus *= 1 + 1 / k
        if (k >= 2) minus *= 1 - 1 / k
      }
      expect(build.telescope(n).answer).toBeCloseTo(s, 10)
      expect(build.telescopeProduct(n, true).answer).toBeCloseTo(plus, 8)
      expect(build.telescopeProduct(n, false).answer).toBeCloseTo(minus, 10)
    }
  })
  it('difference of squares, last digits, remainders, factorial zeros', () => {
    expect(build.squaresApart(87, 13).answer).toBe(87 * 87 - 13 * 13)
    for (const base of [2, 3, 7, 8] as const) for (let n = 1; n <= 120; n++) expect(build.lastDigit(base, n).answer).toBe(powMod(base, n, 10))
    for (const [b, m] of [
      [2, 7],
      [3, 13],
      [4, 9],
      [5, 31],
    ] as const)
      for (let n = 1; n <= 120; n++) expect(build.powerRemainder(b, m, n).answer).toBe(powMod(b, n, m))
    for (let n = 5; n <= 260; n++) expect(build.trailingZeros(n).answer).toBe(String(fact(n)).match(/0*$/)![0].length)
  })
  it('powers of zero', () => {
    for (const a of [4, 17, 99])
      for (const terms of [2, 3] as const)
        for (let n = 3; n <= 9; n++) for (let k = 1; k < n; k++) expect(build.zeroPower(a, terms, n, k).answer).toBe((terms * a ** 0) ** n / terms ** k)
    expect(build.zeroPower(17, 2, 6, 3).text).toBe('(17⁰ + 17⁰)⁶ ÷ 8')
  })
  it('sums of factorials', () => {
    for (let n = 3; n <= 40; n++) {
      const [top, bottom] = [fact(n) + fact(n + 1), fact(n + 1) + fact(n + 2)]
      const [a, b] = build.factorialSums(n).show!.split('/').map(BigInt)
      expect(a * bottom).toBe(b * top)
    }
  })
  it('a shared factor: x put back into the question gives the total', () => {
    const m = TRICKS.methods.find((x) => x.id === 'tr-shared')!
    for (let i = 0; i < 200; i++) {
      const it = m.make()
      const [a, c, b, , , , total] = it.text.match(/\d+/g)!.map(Number)
      expect(a * c + b * c + a * it.answer + b * it.answer).toBe(total)
    }
  })
  it('cycles meet first at the first common multiple', () => {
    const m = TRICKS.methods.find((x) => x.id === 'tr-cycles')!
    for (let i = 0; i < 300; i++) {
      const it = m.make()
      const [a, b] = it.text.match(/\d+/g)!.map(Number)
      let t = a
      while (t % b) t += a
      expect(it.answer, it.text).toBe(t)
    }
  })
  it('endless sums: adding enough terms comes as close as you like', () => {
    for (const k of [2, 3, 4, 5, 10])
      for (let n = 1; n <= 5; n++) {
        const first = k * k * (k - 1) * n
        let s = 0
        for (let i = 0; i < 80; i++) s += first / k ** i
        const it = build.endlessSum(first, k)
        expect(it.answer).toBeCloseTo(s, 6)
        expect(Number.isInteger(it.answer)).toBe(true)
      }
  })
  it('every lesson: the steps reach the answer and the written answer is accepted', () => {
    expect(TRICKS.methods).toHaveLength(17)
    for (const m of TRICKS.methods)
      for (let i = 0; i < 200; i++) {
        const it = m.make()
        const shown = it.show ?? String(it.answer)
        expect(
          it.steps.some((s) => s.includes(shown)),
          `${it.text} → ${it.steps.join(' | ')}`,
        ).toBe(true)
        expect(isRight(shown, it), it.text).toBe(true)
        expect(it.steps.length).toBeGreaterThanOrEqual(3)
      }
  })
})
