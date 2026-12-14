/**
 * Mock assessments: several timed sections back to back, in the format graduate screening tests tend to use.
 * Every question is generated here. Nothing is taken from, or claims to be, any firm's actual test.
 */
import { made, type Item, type Method } from './course'
import { FIGURES } from './figures'
import { firmItem } from './methods'
import { roundMaker } from './prob'
import { NUMBERS } from './sequences'
import type { Skill } from './store'

export interface Section {
  id: string
  name: string
  skill: Skill
  count: number
  seconds: number
  /** a wrong answer costs a point */
  negative?: boolean
  blurb: string
  hint?: string
  /** a fresh question source for one sitting */
  maker: () => () => Item
}

export interface Mock {
  id: string
  name: string
  blurb: string
  sections: Section[]
}

/** Deals the methods in shuffled order, so a section does not repeat a question type until all have appeared. */
export function deck(methods: Method[]): () => Item {
  let queue: Method[] = []
  return () => {
    if (queue.length === 0) queue = [...methods].sort(() => Math.random() - 0.5)
    return made(queue.pop()!)
  }
}

const numerical = (count: number, seconds: number, negative: boolean): Section => ({
  id: 'numerical',
  name: 'Numerical',
  skill: 'math',
  count,
  seconds,
  negative,
  blurb: negative ? 'Decimals, products, division and percentages. A wrong answer costs a point.' : 'Decimals, products, division and percentages at speed.',
  maker: () => firmItem,
})

const sequences: Section = {
  id: 'sequences',
  name: 'Sequences',
  skill: 'patterns',
  count: 10,
  seconds: 300,
  blurb: 'Find the rule and type the next number.',
  hint: NUMBERS.entryHint,
  maker: () => deck(NUMBERS.methods.filter((m) => m.zone !== 'easy')),
}

const probability: Section = {
  id: 'probability',
  name: 'Probability',
  skill: 'prob',
  count: 6,
  seconds: 480,
  blurb: 'Expected values, conditional probability and waiting times.',
  hint: 'Type a fraction like 5/36, or a decimal.',
  maker: roundMaker,
}

const figures: Section = {
  id: 'figures',
  name: 'Figures',
  skill: 'patterns',
  count: 10,
  seconds: 240,
  blurb: 'Pick the tile that completes the pattern.',
  maker: () => deck(FIGURES.methods),
}

export const MOCKS: Mock[] = [
  {
    id: 'trading',
    name: 'Trading screen',
    blurb: 'Speed arithmetic with negative marking, then sequences, then interview-style probability.',
    sections: [numerical(40, 240, true), sequences, probability],
  },
  {
    id: 'aptitude',
    name: 'Aptitude screen',
    blurb: 'The three-part shape of a graduate aptitude test: numbers, sequences and abstract figures.',
    sections: [numerical(25, 180, false), sequences, figures],
  },
]

export interface SectionResult {
  correct: number
  wrong: number
  seen: number
  seconds: number
}

/** Points for a section: right answers, less wrong ones where marking is negative, never below zero. */
export const sectionPoints = (s: Section, r: SectionResult) => Math.max(0, s.negative ? r.correct - r.wrong : r.correct)

/** Overall score: the average of the section percentages, so a long section does not drown a short one. */
export function mockScore(m: Mock, results: SectionResult[]) {
  const parts = m.sections.map((s, i) => (results[i] ? sectionPoints(s, results[i]) / s.count : 0))
  return Math.round((parts.reduce((a, b) => a + b, 0) / m.sections.length) * 100)
}

export const mockSeconds = (m: Mock) => m.sections.reduce((t, s) => t + s.seconds, 0)
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
