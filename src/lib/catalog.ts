/** Every question generator in the app by id, so a saved mistake can ask for a fresh question of the same kind. */
import type { Course, Method } from './course'
import { FERMI } from './fermi'
import { FIGURES } from './figures'
import { MEMORY } from './memory'
import { FIRM_METHODS, MATH } from './methods'
import { PROB } from './prob'
import { NUMBERS } from './sequences'
import { TRICKS } from './tricks'

export const COURSES: Course[] = [MATH, FERMI, TRICKS, PROB, NUMBERS, FIGURES, MEMORY]

/** The method behind an id. `course` is missing for the numerical-test kinds, which sit outside the courses. */
export function findMethod(id: string | undefined): { course?: Course; method: Method } | null {
  if (!id) return null
  for (const course of COURSES) {
    const method = course.methods.find((m) => m.id === id)
    if (method) return { course, method }
  }
  const firm = FIRM_METHODS.find((m) => m.id === id)
  return firm ? { method: firm } : null
}
