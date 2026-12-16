import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { shareText } from './social'

/** opens the device's share sheet with a short summary, copies it instead where there is no share sheet */
export default function ShareButton() {
  const s = useStore()
  const [note, setNote] = useState<string | null>(null)
  const [manual, setManual] = useState<string | null>(null)

  async function share() {
    const text = shareText(s)
    const url = `${window.location.origin}/`
    setNote(null)
    setManual(null)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'DRAKU', text, url })
        return
      } catch (e) {
        // closing the share sheet is not a failure
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`)
      setNote('Copied. Paste it wherever you like.')
    } catch {
      setManual(`${text} ${url}`)
    }
  }

  return (
    <>
      <button className="btn btn--sm btn--skill" onClick={share}>
        <Share2 size={15} /> Share
      </button>
      <p className="fine share__note" role="status">
        {note}
      </p>
      {manual && (
        <label className="field share__manual">
          Copying didn't work here. Select this and copy it:
          <textarea readOnly rows={3} value={manual} onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
    </>
  )
}
