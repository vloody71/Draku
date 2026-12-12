import { stageFor } from '../lib/dragon'
import { dragonNameOf, myDragon, overall, useStore } from '../lib/store'
import Dragon from './Dragon'

/** The player's own dragon: stage from their rating, mood from its energy. */
export default function MyDragon({ size, className, cheer }: { size?: number; className?: string; cheer?: boolean }) {
  const s = useStore()
  return <Dragon stage={stageFor(overall(s)).id} mood={myDragon(s).mood} name={dragonNameOf(s)} size={size} className={className} cheer={cheer} />
}
