const DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'

const power = (run: string) => {
  const n = [...run].map((c) => DIGITS.indexOf(c)).join('')
  return n === '2' ? ' squared' : n === '3' ? ' cubed' : ` to the power of ${n}`
}

/** a question as it should be read aloud, with its maths in words, since screen readers drop or garble many of the symbols */
export function spoken(text: string): string {
  return (
    text
      .replace(/\bP\(([^)]*)\)/g, 'What is the probability of $1')
      // brackets are often skipped aloud, so the ones that group a sum are named
      .replace(/\(([^()]*[+−×÷/][^()]*)\)/g, ' open bracket $1 close bracket ')
      .replace(/, \?$/, ', what comes next?')
      .replace(/(^|[\s(])[-−](?=\d)/g, '$1negative ')
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, power)
      .replace(/(\d)!/g, '$1 factorial')
      .replace(/√/g, ' square root of ')
      .replace(/∛/g, ' cube root of ')
      .replace(/(\d|bracket )\s*\/\s*(?=\d| open)/g, '$1 over ')
      .replace(/\+/g, ' plus ')
      .replace(/−/g, ' minus ')
      .replace(/×/g, ' times ')
      .replace(/÷/g, ' divided by ')
      .replace(/=/g, ' equals ')
      .replace(/…/g, ' and so on ')
      .replace(/as a %/g, 'as a percentage')
      .replace(/\b1 d\.p\./g, '1 decimal place')
      .replace(/\s+/g, ' ')
      .trim()
  )
}
