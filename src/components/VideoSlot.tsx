import { Play } from 'lucide-react'

/**
 * Placeholder for the per-problem video walkthrough. It loops a two-second
 * "problem → explanation" title card until real videos are produced.
 * Swap the inner markup for a <video> element when they exist.
 */
export default function VideoSlot({ title = 'Problem' }: { title?: string }) {
  return (
    <div className="vslot" aria-label="Video walkthrough placeholder">
      <div className="vslot__screen">
        <span className="vslot__card vslot__card--a">{title}</span>
        <span className="vslot__card vslot__card--b">Explanation</span>
        <span className="vslot__play">
          <Play size={18} fill="currentColor" />
        </span>
      </div>
      <div className="vslot__bar">
        <span className="vslot__progress" />
        <span className="vslot__meta">Video walkthrough · not recorded yet</span>
      </div>
    </div>
  )
}
