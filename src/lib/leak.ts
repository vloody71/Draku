/**
 * Finds a right answer written another way inside a text: "5 / 36", "10/72", "13.89%", "five out of 36", "1,320".
 * The plain spelling is matched in tutor.ts. Here every number in the text is read for its value and compared.
 */

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
]
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const SIZE: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 }
const GLYPH: Record<string, number> = {
  '½': 1 / 2,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 1 / 4,
  '¾': 3 / 4,
  '⅕': 1 / 5,
  '⅖': 2 / 5,
  '⅗': 3 / 5,
  '⅘': 4 / 5,
  '⅙': 1 / 6,
  '⅚': 5 / 6,
  '⅛': 1 / 8,
  '⅜': 3 / 8,
  '⅝': 5 / 8,
  '⅞': 7 / 8,
}

const DIGITS = '\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|\\.\\d+'
const WORD = `\\b(?:(?:${TENS.join('|')})(?:[- ](?:${ONES.slice(1, 10).join('|')}))?|${[...ONES].reverse().join('|')})\\b`
const NUM = `(?:${DIGITS}|${WORD})`
const BEFORE = '(?<![\\w.,/])'
const AFTER = '(?![\\w/]|[.,]\\d)'

const KINDS: [kind: Found['kind'], find: RegExp][] = [
  ['fraction', new RegExp(`\\\\[dt]?frac\\{\\s*(${NUM})\\s*\\}\\{\\s*(${NUM})\\s*\\}`, 'gi')],
  ['fraction', new RegExp(`${BEFORE}(${NUM})\\s*(?:[/⁄∕÷]|\\bover\\b|\\bout of\\b|\\bin\\b|\\bdivided by\\b)\\s*(?:every |a |the )?(${NUM})${AFTER}`, 'gi')],
  ['percent', new RegExp(`${BEFORE}(${NUM})\\s*(?:%|per ?cent\\b)`, 'gi')],
  ['word', new RegExp(`(?:\\b(?:minus|negative) )?${WORD}(?: (?:thousand|million|billion)\\b)?(?! of\\b)`, 'gi')],
  ['number', new RegExp(`${BEFORE}(${DIGITS})(?:\\s*(?:thousand|million|billion)\\b)?(?![\\w/%]|[.,]\\d)`, 'gi')],
  ['number', new RegExp(`[${Object.keys(GLYPH).join('')}]`, 'g')],
]

interface Found {
  kind: 'fraction' | 'percent' | 'word' | 'number'
  at: number
  text: string
  value: number
}

/** one number, in digits or in words up to ninety-nine */
function read(raw: string): number {
  const s = raw.toLowerCase().trim()
  if (GLYPH[s]) return GLYPH[s]
  const size = s.match(/ ?(thousand|million|billion)$/)
  if (size) return read(s.slice(0, size.index)) * SIZE[size[1]]
  const sign = s.match(/^(minus|negative) /)
  if (sign) return -read(s.slice(sign[0].length))
  if (/\d/.test(s)) return Number(s.replace(/,/g, ''))
  const [a, b] = s.split(/[- ]/)
  const ten = TENS.indexOf(a)
  return ten < 0 ? ONES.indexOf(a) : (ten + 2) * 10 + (b ? ONES.indexOf(b) : 0)
}

/** every number in a text with its value, a fraction or a percentage read as one */
function numbers(text: string): Found[] {
  const found: Found[] = []
  let rest = text
  for (const [kind, find] of KINDS)
    rest = rest.replace(find, (whole: string, a: unknown, b: unknown, ...more: unknown[]) => {
      // the offset follows however many groups the pattern has
      const at = [a, b, ...more].find((x) => typeof x === 'number') as number
      const value = kind === 'fraction' ? read(String(a)) / read(String(b)) : kind === 'percent' ? read(String(a)) / 100 : read(whole)
      if (Number.isFinite(value)) found.push({ kind, at, text: whole, value })
      // blanked so a later pattern does not read the same digits again
      return '\u0000'.repeat(whole.length)
    })
  return found
}

/** whether a decimal or a percentage is the value rounded to the places it shows, and not too coarsely */
function rounds(n: Found, value: number) {
  const places = n.text.match(/\.(\d+)/)?.[1].length ?? 0
  const unit = 10 ** -places * (n.kind === 'percent' ? 0.01 : 1)
  return Math.abs(n.value - value) <= unit / 2 + 1e-12 && unit <= 0.1 * Math.abs(value)
}

const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b))
/** words that hand over a result, right before the number */
const RESULT =
  /(?:[=≈]|\b(?:is|are|equals?|gives|makes?|get|becomes|leaving|leaves|be)\b)\s*(?:£|about |around |exactly |roughly |just |only |nearly |equal to )*-?$/i
/** what may follow a number word that is a result, "it is one." but not "there is one step left" */
const ENDS = /^\s*(?:[.,;:!?)]|$|(?:because|so|and|since|here|in all)\b)/i
/** a question whose answer is itself a number of per cent */
const ASKS_PERCENT = /as a %|what %|what percent|percentage change|% change/i

/** the places in `text` that state the answer by value, for an answer such as "132", "−4" or "5/36 ≈ 0.139" */
export function stated(text: string, question: string, forms: string[]): { at: number; length: number }[] {
  // "1/6 ≈ 0.167" is judged by the exact one
  const exact = forms.find((f) => /^-?[\d.]+\/[\d.]+$/.test(f))
  const plain = forms.find((f) => /^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(f))
  if (!exact && !plain) return []
  const value = exact
    ? exact
        .split('/')
        .map(Number)
        .reduce((a, b) => a / b)
    : read(plain!)
  const whole = Number.isInteger(value)
  const asksPercent = ASKS_PERCENT.test(question)

  const fits = (n: Found): boolean => {
    const signed = n.kind !== 'word' && value < 0 && /-\s*$/.test(text.slice(0, n.at)) ? -n.value : n.value
    if (same(signed, value)) return true
    if (asksPercent)
      return n.kind === 'percent' ? same(signed * 100, value) : n.kind === 'number' && !whole ? false : n.kind === 'number' && same(signed * 100, value)
    // a probability may be rounded, 0.14 or 14% for 5/36
    return !!exact && !whole && (n.kind === 'percent' || n.kind === 'number') && (Math.abs(signed - value) <= 0.01 * Math.abs(value) || rounds(n, value))
  }
  const given = numbers(question).map((n) => n.value)
  const asked = given.some((v) => same(v, value) || (asksPercent && same(v * 100, value)))
  return (
    numbers(text)
      .filter(fits)
      .filter((n) => n.kind !== 'word' || ENDS.test(text.slice(n.at + n.text.length)))
      // a number the question uses, a small word such as "one" and a division still to be done only count where they are the result
      .filter(
        (n) => (!asked && !given.some((v) => same(v, n.value)) && n.kind !== 'word' && !(n.kind === 'fraction' && whole)) || RESULT.test(text.slice(0, n.at)),
      )
      .map((n) => ({ at: n.at, length: n.text.length }))
  )
}
