/** Icons and names for the nodes of a path: one per node kind, and one per kind of logic puzzle. */
import { Brain, ChessKnight, Dices, Dumbbell, FlaskConical, Search, Shapes, Sigma, Star, Swords, Tally5, Trophy, Zap } from 'lucide-react'
import { zoneOf } from '../../lib/logic'
import type { NodeKind } from '../../lib/path'
import type { Puzzle } from '../../lib/puzzles'

export type Icon = typeof Star

export const KIND_ICON: Record<NodeKind, Icon> = { lesson: Star, practice: Dumbbell, speed: Zap, bot: Swords, checkpoint: Trophy }

export type PuzzleKind = Puzzle['tag'] | 'Lab' | 'Brainteaser'

/** A playable lab is its own kind; the insane zone's interview classics are brainteasers whatever their tag. */
export const puzzleKind = (p: Puzzle): PuzzleKind => (p.lab ? 'Lab' : zoneOf(p).id === 'insane' ? 'Brainteaser' : p.tag)

export const PUZZLE_ICON: Record<PuzzleKind, Icon> = {
  Deduction: Search,
  Counting: Tally5,
  Numbers: Sigma,
  Patterns: Shapes,
  Probability: Dices,
  Strategy: ChessKnight,
  Lab: FlaskConical,
  Brainteaser: Brain,
}
