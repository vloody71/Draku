import { stageFor } from '../lib/dragon'
import { dragonNameOf, peak, useStore } from '../lib/store'
import Dragon from './Dragon'

/** the player's own dragon, stage from the best rating they have reached */
export default function MyDragon({ size, className, cheer, sad }: { size?: number; className?: string; cheer?: boolean; sad?: boolean }) {
  const s = useStore()
  return <Dragon stage={stageFor(peak(s)).id} name={dragonNameOf(s)} size={size} className={className} cheer={cheer} sad={sad} />
}
