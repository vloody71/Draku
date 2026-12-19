/** The ladder on the Ranks page: who is on it, joining, leaving, and keeping its ratings in step with saved progress. */
import { BOARD_SIZE, LADDER_SKILLS, ratingsFrom, type Board, type LadderPlayer, type LadderSkill } from '../src/lib/ladder-format.js'
import type { SaveFile } from '../src/lib/save-format.js'
import { db } from './auth.js'

/** the skill asked for, null unless it is one of ours. Its name goes into the query as a column, so nothing else may pass */
export const ladderSkill = (v: string | null): LadderSkill | null => LADDER_SKILLS.find((k) => k === v) ?? null

/** the top of one skill's ladder, and the place of the player asking however far down it is. Equal ratings share a place */
export async function board(skill: LadderSkill, user: string | null): Promise<Board> {
  const ranked = await db.query<LadderPlayer & { players: number }>(
    `select pos, name, rating, peak, me, players
     from (
       select name, peak, ${skill} as rating,
              coalesce(user_id = $1::text, false) as me,
              (rank() over (order by ${skill} desc))::int as pos,
              row_number() over (order by ${skill} desc, joined_at) as line,
              (count(*) over ())::int as players
       from ladder
       where ${skill} is not null
     ) as ranked
     where line <= $2 or me
     order by line`,
    [user, BOARD_SIZE],
  )
  const mine = user ? await db.query<{ name: string }>('select name from ladder where user_id = $1', [user]) : null
  return {
    players: ranked.rows[0]?.players ?? 0,
    rows: ranked.rows.map(({ pos, name, rating, peak, me }) => ({ pos, name, rating, peak, me })),
    name: mine?.rows[0]?.name ?? null,
  }
}

const values = (file: SaveFile | null) => {
  const { ratings, peak } = ratingsFrom(file)
  return [...LADDER_SKILLS.map((k) => ratings[k]), peak]
}

/** put a player on the ladder, or change the name they are listed under. False when someone else has that name */
export async function join(user: string, name: string): Promise<boolean> {
  const { rows } = await db.query<{ data: SaveFile }>('select data from save where user_id = $1', [user])
  try {
    await db.query(
      `insert into ladder (user_id, name, math, prob, logic, patterns, memory, peak) values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (user_id) do update set name = excluded.name, math = excluded.math, prob = excluded.prob, logic = excluded.logic,
         patterns = excluded.patterns, memory = excluded.memory, peak = excluded.peak, updated_at = now()`,
      [user, name, ...values(rows[0]?.data ?? null)],
    )
    return true
  } catch (e) {
    // 23505 is Postgres for a broken unique rule, here the one on names
    if ((e as { code?: string }).code === '23505') return false
    throw e
  }
}

export async function leave(user: string) {
  await db.query('delete from ladder where user_id = $1', [user])
}

/** bring a listed player's ratings up to date with the progress just saved. Does nothing for anyone not on the ladder */
export async function refresh(user: string, file: SaveFile) {
  await db.query(`update ladder set math = $2, prob = $3, logic = $4, patterns = $5, memory = $6, peak = $7, updated_at = now() where user_id = $1`, [
    user,
    ...values(file),
  ])
}
