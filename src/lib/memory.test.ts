import { describe, expect, it } from 'vitest'
import { isRight, methodsIn, type Item, type Tile } from './course'
import { FERMI } from './fermi'
import { FIGURES } from './figures'
import { MEMORY, build, taleLines, type Tale } from './memory'
import { MATH } from './methods'
import { PROB } from './prob'
import { NUMBERS } from './sequences'

/*
 * Every answer is re-derived here from what the player was shown (the study material) and the wording of the
 * question, without looking at how the builder computed it.
 */

const shown = (it: Item) => it.study!.lines ?? []
const picked = (it: Item) => it.choices![it.answer]
const key = (t: Tile) => (t.kind === 'dots' ? `${t.side}:${t.on.join(',')}` : '')
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']

const CHECK: Record<string, (it: Item) => void> = {
  'm-chunk': (it) => expect(String(it.answer)).toBe(shown(it)[0].replace(/ /g, '')),
  'm-long': (it) => expect(String(it.answer)).toBe(shown(it)[0].replace(/ /g, '')),
  'm-reverse': (it) => expect(String(it.answer)).toBe(shown(it)[0].split(' ').reverse().join('')),
  'm-reverse-long': (it) => expect(String(it.answer)).toBe(shown(it)[0].split(' ').reverse().join('')),
  'm-link': (it) => {
    const pos = ORD.indexOf(it.text.match(/was (\w+) on/)![1])
    expect(picked(it)).toBe(shown(it)[pos])
  },
  'm-chain': (it) => {
    const word = it.text.match(/after “(\w+)”/)![1]
    expect(picked(it)).toBe(shown(it)[shown(it).indexOf(word) + 1])
  },
  'm-pairs': (it) => {
    const name = it.text.match(/was (\w+)’s trade/)![1]
    expect(picked(it)).toBe(
      shown(it)
        .find((l) => l.startsWith(`${name} · `))!
        .split(' · ')[1],
    )
  },
  'm-shape': (it) => expect(key(it.options![it.answer])).toBe(key(it.study!.tile!)),
  'm-board': (it) => expect(key(it.options![it.answer])).toBe(key(it.study!.tile!)),
  'm-film': (it) => {
    const story = shown(it).join(' ')
    const [, hero, trade] = story.match(/^(\w+) the (\w+) left/)!
    const [, buyer, colour, thing] = story.match(/road (\w+) bought \d+ of them and paid with a (\w+) (\w+)\./)!
    const to = story.match(/had reached (.+)\.$/)![1]
    const want = it.text.startsWith('Who bought')
      ? buyer
      : it.text.startsWith('What colour')
        ? colour
        : it.text.includes('pay with')
          ? thing
          : it.text.startsWith('Where')
            ? to
            : trade
    expect(it.text.includes('trade') ? it.text.includes(hero) : true).toBe(true)
    expect(picked(it)).toBe(want)
  },
  'm-ledger': (it) => {
    const story = shown(it).join(' ')
    const start = Number(story.match(/carrying (\d+)/)![1])
    const bought = Number(story.match(/bought (\d+)/)![1])
    expect(it.answer).toBe(it.text.includes('set out') ? start : it.text.includes('buy') ? bought : start - bought)
    expect(it.answer).toBeGreaterThan(0)
  },
  'm-partner': (it) => {
    const word = it.text.match(/with “(\w+)”/)![1]
    expect(picked(it)).toBe(
      shown(it)
        .find((l) => l.startsWith(`${word} · `))!
        .split(' · ')[1],
    )
  },
  'm-repeat': (it) => {
    const twice = [...new Set(shown(it).filter((w) => shown(it).filter((x) => x === w).length === 2))]
    expect(shown(it)).toHaveLength(5)
    expect(twice).toEqual([picked(it)])
  },
  'm-absent': (it) => {
    expect(shown(it)).not.toContain(picked(it))
    for (const c of it.choices!) if (c !== picked(it)) expect(shown(it)).toContain(c)
  },
  'm-mirror': (it) => {
    const seen = it.study!.tile as Extract<Tile, { kind: 'dots' }>
    const mirrored = seen.on.map((c) => Math.floor(c / seen.side) * seen.side + (seen.side - 1 - (c % seen.side))).sort((a, b) => a - b)
    expect(key(it.options![it.answer])).toBe(`${seen.side}:${mirrored.join(',')}`)
  },
  'm-most': (it) => {
    const amounts = shown(it).map((l) => {
      const [, name, n] = l.match(/^(\w+) carried (\d+) /)!
      return [name, Number(n)] as const
    })
    const sorted = [...amounts].sort((a, b) => a[1] - b[1])
    expect(new Set(amounts.map(([, n]) => n)).size).toBe(4)
    expect(picked(it)).toBe((it.text.includes('fewest') ? sorted[0] : sorted[3])[0])
  },
  'm-swap': (it) => {
    const d = shown(it)[0].replace(/ /g, '')
    expect(String(it.answer)).toBe(d.slice(3) + d.slice(0, 3))
  },
  'm-sorted': (it) => expect(String(it.answer)).toBe(shown(it)[0].replace(/ /g, '').split('').sort().join('')),
  'm-from-end': (it) => {
    const n = Number(it.text.match(/was (\d)\w\w from the end/)![1])
    expect(picked(it)).toBe(shown(it)[shown(it).length - n])
  },
  'm-order': (it) => {
    const deeds = shown(it).map((l) => l.replace(/^(First|Then|After that|Last of all) \w+ /, '').replace(/\.$/, ''))
    // the question names one deed in its -ing form, so find it by its object ("the lantern", "the bridge", …)
    const object = it.text.match(/right after \w+ (.+)\?$/)![1]
    const at = deeds.findIndex((d) => d.endsWith(object))
    expect(at).toBeGreaterThanOrEqual(0)
    expect(picked(it)).toBe(deeds[at + 1])
  },
}

describe('memory course', () => {
  it('has five lessons in each of four zones, a checker for each, and ids unique across all courses', () => {
    expect(MEMORY.zones.map((z) => methodsIn(MEMORY, z.id).length)).toEqual([5, 5, 5, 5])
    expect(MEMORY.methods.map((m) => m.id).sort()).toEqual(Object.keys(CHECK).sort())
    const ids = [...MEMORY.methods, ...MATH.methods, ...FERMI.methods, ...PROB.methods, ...FIGURES.methods, ...NUMBERS.methods].map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(MEMORY.methods.map((m) => [m.id, m] as const))('%s: the marked answer is what was shown', (id, m) => {
    for (let i = 0; i < 300; i++) {
      const it = m.make()
      expect(it.study, 'every memory question has something to study').toBeDefined()
      expect(it.study!.seconds).toBeGreaterThanOrEqual(3)
      expect(it.steps.length).toBeGreaterThanOrEqual(3)
      CHECK[id](it)
      if (it.choices) {
        expect(it.choices).toHaveLength(4)
        expect(new Set(it.choices).size).toBe(4)
      } else if (it.options) {
        expect(it.options).toHaveLength(4)
        expect(new Set(it.options.map(key)).size).toBe(4)
        // every board has the same number of dots, so counting them cannot give the answer away
        expect(new Set(it.options.map((o) => (o.kind === 'dots' ? o.on.length : -1))).size).toBe(1)
      } else {
        // typed answer, what the card shows as the answer is accepted with or without spaces stripped
        expect(isRight(it.show ?? String(it.answer), it)).toBe(true)
        expect(String(it.answer)).not.toMatch(/e/) // no exponent form for long numbers
      }
    }
  })

  it('story questions have exactly one choice that fits the story', () => {
    const t: Tale = {
      hero: 'Mira',
      trade: 'baker',
      from: 'the mill',
      to: 'the harbour',
      goods: 'eggs',
      start: 30,
      buyer: 'Tovin',
      bought: 4,
      colour: 'green',
      thing: 'drum',
    }
    expect(taleLines(t).join(' ')).toBe(
      'Mira the baker left the mill at dawn carrying 30 eggs. On the road Tovin bought 4 of them and paid with a green drum. By nightfall Mira had reached the harbour.',
    )
    const colour = build.taleDetail(t, 'colour', ['red', 'blue', 'white'], 10)
    expect(colour.choices![colour.answer]).toBe('green')
    const where = build.taleDetail(t, 'to', ['the market', 'the quarry'], 10)
    expect(where.choices![where.answer]).toBe('the harbour')
    expect(where.choices).toContain('the mill') // the starting place is offered as a lure
    expect(build.taleCount(t, 'left', 10).answer).toBe(26)
    expect(build.taleCount(t, 'start', 10).answer).toBe(30)
  })

  it('numbers survive typing: no leading zero either way round', () => {
    expect(build.digits('739145', 5, [2, 2, 2]).steps[0]).toContain('73 · 91 · 45')
    expect(build.digits('4155550192', 9, [3, 3, 4]).steps[0]).toContain('415 · 555 · 0192')
    expect(build.reversed('12345', 5).show).toBe('54321')
    expect(build.swapped('123456', 7).show).toBe('456123')
    expect(build.ordered('4172951', 7).show).toBe('1124579')
    for (let i = 0; i < 300; i++)
      for (const id of ['m-chunk', 'm-reverse', 'm-long', 'm-reverse-long', 'm-swap', 'm-sorted']) {
        const it = MEMORY.methods.find((m) => m.id === id)!.make()
        expect(String(it.answer)).toHaveLength(it.study!.lines![0].replace(/ /g, '').length)
      }
  })
})
