import { describe, expect, it } from 'vitest'
import { COURSES } from './catalog'
import { spoken } from './spoken'

describe('spoken', () => {
  it.each([
    ['47 + 38', '47 plus 38'],
    ['84 − 45', '84 minus 45'],
    ['97 × 5', '97 times 5'],
    ['287 ÷ 5', '287 divided by 5'],
    ['21% of 140', '21% of 140'],
    ['7.5²', '7.5 squared'],
    ['2¹³', '2 to the power of 13'],
    ['∛17576', 'cube root of 17576'],
    ['√19, to 1 d.p.', 'square root of 19, to 1 decimal place'],
    ['3/4 as a %', '3 over 4 as a percentage'],
    ['72! ÷ 73!, as a fraction', '72 factorial divided by 73 factorial, as a fraction'],
    ['1 + 2 + 3 + … + 82', '1 plus 2 plus 3 plus and so on plus 82'],
    ['(12⁰ + 12⁰)⁹ ÷ 16', 'open bracket 12 to the power of 0 plus 12 to the power of 0 close bracket to the power of 9 divided by 16'],
    ['1/(1×2) + 1/(2×3)', '1 over open bracket 1 times 2 close bracket plus 1 over open bracket 2 times 3 close bracket'],
    ['8x + 42x = 3650. What is x?', '8x plus 42x equals 3650. What is x?'],
    ['3, 1, -1, ?', '3, 1, negative 1, what comes next?'],
    ['You flip a fair coin 2 times. P(at least one head)?', 'You flip a fair coin 2 times. What is the probability of at least one head?'],
    ['Has a 40-year-old blinked (roughly)?', 'Has a 40-year-old blinked (roughly)?'],
  ])('reads %s', (text, said) => {
    expect(spoken(text)).toBe(said)
  })

  it('leaves no maths symbol in any course question', () => {
    for (const m of COURSES.flatMap((c) => c.methods))
      for (let i = 0; i < 100; i++) expect(spoken(m.make().text)).not.toMatch(/[+−×÷=√∛…⁰¹²³⁴⁵⁶⁷⁸⁹]|\d!|\d\/\d/)
  })
})
