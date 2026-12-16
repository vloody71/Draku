import { stageFor } from '../lib/dragon'
import { dragonNameOf, myDragon, peak, useStore } from '../lib/store'
import Dragon from './Dragon'

/** the player's own dragon, stage from the best rating they have reached and mood from its energy */
export default function MyDragon({ size, className, cheer }: { size?: number; className?: string; cheer?: boolean }) {
  const s = useStore()
  return <Dragon stage={stageFor(peak(s)).id} mood={myDragon(s).mood} name={dragonNameOf(s)} size={size} className={className} cheer={cheer} />
}
