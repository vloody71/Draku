import { describe, expect, it } from 'vitest'
import { isRight, methodsIn, parseAnswer, type Item } from './course'
import { ADULT_KG, BALLS, DISTANCES, FERMI, HOUSEHOLD, PER_YEAR, SPEEDS, big, build, estimationRound } from './fermi'

const item = (answer: number, within?: number): Item => ({ text: '', answer, steps: [], within })

describe('typing large numbers', () => {
  it('reads the ways people write them', () => {
    expect(parseAnswer('2400000')).toBe(2_400_000)
    expect(parseAnswer('2,400,000')).toBe(2_400_000)
    expect(parseAnswer('2.4m')).toBe(2_400_000)
    expect(parseAnswer('2.4 million')).toBe(2_400_000)
    expect(parseAnswer('2.4e6')).toBe(2_400_000)
    expect(parseAnswer('40k')).toBe(40_000)
    expect(parseAnswer('8 Billion')).toBe(8e9)
    expect(parseAnswer('3bn')).toBe(3e9)
  })

  it('still reads plain answers and fractions, and rejects words', () => {
    expect(parseAnswer('37.5')).toBe(37.5)
    expect(parseAnswer('-2')).toBe(-2)
    expect(parseAnswer('5/36')).toBeCloseTo(5 / 36)
    for (const junk of ['', ' ', 'lots', 'm', '2 apples', 'infinity', '1/0', '2..4m']) expect(parseAnswer(junk), junk).toBeNull()
  })

  it('an estimate is right within its factor either way, and exact answers stay exact', () => {
    const q = item(1000, 3)
    for (const ok of ['334', '1000', '1k', '3000']) expect(isRight(ok, q), ok).toBe(true)
    for (const no of ['333', '3001', '0', '-1000', '10k']) expect(isRight(no, q), no).toBe(false)
    expect(isRight('1001', item(1000))).toBe(false)
    expect(isRight('1000', item(1000))).toBe(true)
  })
})

describe('estimation course', () => {
  it('has five lessons in each of four zones, with unique ids', () => {
    expect(FERMI.zones.map((z) => methodsIn(FERMI, z.id).length)).toEqual([5, 5, 5, 5])
    expect(new Set(FERMI.methods.map((m) => m.id)).size).toBe(20)
    expect(FERMI.id).toBe('fermi')
    expect(FERMI.skill).toBe('math')
  })

  it.each(FERMI.methods.map((m) => [m.id, m] as const))('%s: answers are positive, banded and typeable', (_, m) => {
    for (let i = 0; i < 300; i++) {
      const q = m.make()
      expect(q.answer).toBeGreaterThan(0)
      expect(Number.isFinite(q.answer)).toBe(true)
      expect(q.within).toBeGreaterThan(1)
      expect(q.steps).toHaveLength(3)
      expect(q.show).toBeDefined()
      // the exact figure and the two-figure version shown on the card are both accepted
      expect(isRight(String(q.answer), q)).toBe(true)
      expect(isRight(String(Number(q.answer.toPrecision(2))), q)).toBe(true)
      expect(q.text).not.toMatch(/NaN|undefined|AGE/)
      expect(q.steps.join(' ')).not.toMatch(/NaN|undefined/)
    }
  })

  it('rounding to one figure, as the lesson teaches, always lands inside the band', () => {
    const m = FERMI.methods.find((x) => x.id === 'fe-round')!
    for (let i = 0; i < 500; i++) {
      const q = m.make()
      const [a, b] = q.text.match(/\d[\d,]*/g)!.map((n) => Number(n.replace(/,/g, '')))
      expect(q.answer).toBe(a * b)
      const taught = Math.round(a / 10) * 10 * Number(b.toPrecision(1))
      expect(isRight(String(taught), q), `${a} × ${b}`).toBe(true)
    }
  })

  it('rounding both numbers before dividing, as the lesson teaches, always lands inside the band', () => {
    const m = FERMI.methods.find((x) => x.id === 'fe-round-div')!
    for (let i = 0; i < 500; i++) {
      const q = m.make()
      const [a, b] = q.text.match(/\d[\d,]*/g)!.map((n) => Number(n.replace(/,/g, '')))
      expect(q.answer).toBe(a / b)
      const taught = (Math.round(a / 1000) * 1000) / (Math.round(b / 10) * 10)
      expect(isRight(String(taught), q), `${a} ÷ ${b}`).toBe(true)
    }
    expect(build.roundQuotient(4_030, 21).answer).toBeCloseTo(191.9, 1)
  })

  it('roots, unit changes and shifts are computed from the numbers in the question', () => {
    expect(build.rootPowers(7, 3).answer).toBe(7000)
    expect(build.rootPowers(7, 3).text).toBe('√(49 × 10⁶)')
    expect(isRight('7e3', build.rootPowers(7, 3))).toBe(true)
    expect(isRight('7e6', build.rootPowers(7, 3))).toBe(false)
    expect(build.shiftRate('A bakery oven', 'turns out', 'loaves', 5, 8, 6).answer).toBe(5 * 60 * 8 * 6)
    // taking a week as 24 hours a day is outside the band for an 8-hour shift
    expect(isRight(String(5 * 60 * 24 * 6), build.shiftRate('A bakery oven', 'turns out', 'loaves', 5, 8, 6))).toBe(false)
    expect(build.speedUnits('A car drives', 72).answer).toBeCloseTo(20)
    // the shortcut of a quarter of a metre per second for each km/h is inside the band
    expect(isRight(String(72 * 0.25), build.speedUnits('A car drives', 72))).toBe(true)
  })

  it('crowds, reading and city totals follow from the stated round figures', () => {
    expect(ADULT_KG).toBe(70)
    expect(build.crowdWeight(30_000, 'A football ground').answer).toBe(2100)
    expect(build.readingTime('novel', 300).answer).toBeCloseTo(6) // 300 pages × 300 words ÷ 250 a minute = 360 minutes
    expect(build.readingTime('textbook', 600).answer).toBeCloseTo(20)
    expect(build.cityStock('cars', 4).answer).toBe(2e6)
    expect(build.cityStock('television sets', 5).answer).toBeCloseTo(2e6)
    expect(build.cityUse('water', 2).answer).toBe(2e6 * 730)
    expect(build.cityUse('petrol', 1).answer).toBeCloseTo(420e6)
    expect(build.cityUse('electricity', 5).answer).toBeCloseTo(7e9)
  })

  it('powers of ten are exact', () => {
    expect(build.powersProduct(3, 4, 2, 5).answer).toBe(6e9)
    expect(build.powersProduct(7, 2, 8, 3).answer).toBe(56e5)
    expect(build.powersQuotient(8, 9, 4, 3).answer).toBe(2e6)
    expect(isRight('6e9', build.powersProduct(3, 4, 2, 5))).toBe(true)
    expect(isRight('6 billion', build.powersProduct(3, 4, 2, 5))).toBe(true)
    expect(isRight('6e8', build.powersProduct(3, 4, 2, 5))).toBe(false)
  })

  it('rates, volumes and cities are computed from the numbers in the question', () => {
    expect(PER_YEAR).toEqual({ second: 365 * 24 * 3600, minute: 365 * 24 * 60, hour: 365 * 24, day: 365 })
    expect(build.perYear('A tap drips', 2, 'second').answer).toBe(2 * 365 * 24 * 3600)
    // the shortcut "a year is about 3 × 10⁷ seconds" is inside the band
    expect(isRight('6e7', build.perYear('A tap drips', 2, 'second'))).toBe(true)
    // 5 × 4 × 3 m is 60 m³; 20 cm cubes are 125 to the cubic metre
    expect(build.fillRoom(5, 4, 3, 20).answer).toBe(7500)
    // forgetting to cube the conversion is marked wrong
    expect(isRight(String(60 * 5), build.fillRoom(5, 4, 3, 20))).toBe(false)
    expect(build.cityYear(2, 3, 'sends a message').answer).toBe(2e6 * 3 * 365)
  })

  it('lifetime, travel and paper questions follow from the stated round figures', () => {
    expect(build.lifetime('heartbeats', 80).answer).toBe(70 * 60 * 24 * 365 * 80) // about 2.9 billion
    expect(big(build.lifetime('heartbeats', 80).answer)).toBe('2.9 billion')
    expect(build.lifetime('sleep', 60).answer).toBe(8 * 365 * 60)
    expect(build.travel('go once round the equator', 'at walking pace').answer).toBe(8000)
    expect(build.travel('cover the distance from the Earth to the Moon', 'at motorway speed').answer).toBe(3840)
    expect(build.paperStack(1, 'a kitchen table').answer).toBeCloseTo(10_000)
    expect(build.paperStack(8849, 'Mount Everest').answer).toBeCloseTo(88_490_000)
    // sanity of the reference figures themselves
    expect(DISTANCES['go once round the equator']).toBe(40_000)
    expect(SPEEDS['at the speed of sound']).toBeGreaterThan(1100)
    expect(SPEEDS['at the speed of sound']).toBeLessThan(1300)
  })

  it('market sizing divides demand by what one worker can do', () => {
    // 1 million people → 400,000 households → 20,000 pianos → 1,000 a year per tuner
    expect(HOUSEHOLD).toBe(2.5)
    expect(build.tradeCount('piano tuners', 1).answer).toBeCloseTo(20)
    expect(build.tradeCount('hairdressers', 2).answer).toBeCloseTo((2e6 * 6) / 2500)
    expect(build.tradeCount('dentists', 4).answer).toBeCloseTo(4e6 / 3300)
    expect(build.citySpend('haircuts', 1).answer).toBe(120e6)
    expect(build.citySpend('coffee bought out', 2).answer).toBeCloseTo(2e6 * 365)
    // a reasonable different set of assumptions still lands inside the band
    // here 1 household in 30 with a piano, 3 people per household, 800 tunings a year per tuner
    expect(isRight(String(1e6 / 3 / 30 / 800), build.tradeCount('piano tuners', 1))).toBe(true)
  })

  it('packing: the cube estimate and true random packing are both accepted', () => {
    const q = build.packBalls('golf balls', 3, 2, 2, 'a van’s load space')
    const d = BALLS['golf balls']
    expect(q.answer).toBeCloseTo(12e6 / d ** 3)
    const sphere = (Math.PI * d ** 3) / 6
    expect(isRight(String((0.64 * 12e6) / sphere), q)).toBe(true)
    expect(isRight(String(12e6 / d), q)).toBe(false) // dividing by the width instead of the volume
  })

  it('sizes are worded sensibly', () => {
    expect(big(7500)).toBe('7,500')
    expect(big(2_400_000)).toBe('2.4 million')
    expect(big(63_072_000)).toBe('63 million')
    expect(big(2.94e9)).toBe('2.9 billion')
    expect(big(1.2e13)).toBe('12 trillion')
  })

  it('the timed round skips the easy zone and deals each type once before repeating', () => {
    const make = estimationRound()
    const ideas = new Set<string>()
    for (let i = 0; i < 9; i++) {
      const q = make()
      expect(q.text).not.toMatch(/^\(|^Roughly/) // the three easy types
      ideas.add(q.steps[0].slice(0, 18) + q.within)
    }
    expect(ideas.size).toBeGreaterThanOrEqual(8)
  })
})
