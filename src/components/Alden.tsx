import { lookIn, skinOf, type SkinId } from '../lib/looks'
import { useStore } from '../lib/store'

/** Alden's mark, a hooded figure. It wears the player's chosen skin unless `skin` picks one, as the skin picker does */
export function AldenMark({ size = 28, skin }: { size?: number; skin?: SkinId }) {
  const s = useStore()
  const k = skinOf(skin ?? lookIn(s).skin)
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2c7 3 11 9 11 17v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9C5 11 9 5 16 2z" fill={k.cloak} />
      <path d="M16 9c4 2 6 5.500 6 10 0 4-2.700 7-6 7s-6-3-6-7c0-4.500 2-8 6-10z" fill={k.face} />
      <circle cx="13.400" cy="18.500" r="1.300" fill={k.eyes} />
      <circle cx="18.600" cy="18.500" r="1.300" fill={k.eyes} />
      {k.crown && <path d="M11 4.600 12.600 1.200 14.600 3.400 16 .400 17.400 3.400 19.400 1.200 21 4.600z" fill="#f5c542" />}
    </svg>
  )
}
