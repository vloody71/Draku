/** Every lesson method in the app by id, so a saved mistake can ask its method for a fresh question of the same kind. */
import type { Course, Method } from './course'
import { FERMI } from './fermi'
import { FIGURES } from './figures'
import { MEMORY } from './memory'
import { MATH } from './methods'
import { PROB } from './prob'
import { NUMBERS } from './sequences'
import { TRICKS } from './tricks'

export const COURSES: Course[] = [MATH, FERMI, TRICKS, PROB, NUMBERS, FIGURES, MEMORY]

export function findMethod(id: string | undefined): { course: Course; method: Method } | null {
  if (!id) return null
  for (const course of COURSES) {
    const method = course.methods.find((m) => m.id === id)
    if (method) return { course, method }
  }
  return null
}
