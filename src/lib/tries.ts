/** wrong answers to one question on screen. Scores and the mistake bank keep the first, Alden explains the latest */
export interface Tries {
  wrongs: number
  latest: string | number | null
  /** the wrong answer before the latest one */
  before: string | number | null
}

/** wrong answers to one lesson question before its solution opens by itself */
export const TRIES = 2
export const NO_TRIES: Tries = { wrongs: 0, latest: null, before: null }

export const afterWrong = (t: Tries, given: string | number): Tries => ({ wrongs: t.wrongs + 1, latest: given, before: t.latest })
export const isFirstMiss = (t: Tries) => t.wrongs === 0
export const solutionOpens = (t: Tries) => t.wrongs >= TRIES
