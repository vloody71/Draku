import { useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { parseSave, restore, saveName, snapshot, type SaveFile as Save } from '../../lib/sync'

/** progress as a file, to keep a copy or carry it to another browser until accounts exist */
export default function SaveFile() {
  const pick = useRef<HTMLInputElement>(null)
  const [loaded, setLoaded] = useState<Save | null>(null)
  const [error, setError] = useState('')

  function download() {
    const file = snapshot()
    const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = saveName(file.at)
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function read(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const save = f.size < 5_000_000 ? parseSave(await f.text()) : null
    setError(save ? '' : 'That file is not a DRAKU progress file.')
    setLoaded(save)
  }

  return (
    <section className="card reset" id="save" aria-labelledby="save-h">
      <div className="reset__text">
        <h3 id="save-h">Your progress as a file</h3>
        <p className="fine">Progress lives in this browser. Download it to keep a copy, then load it on another device or browser.</p>
        {error && (
          <p className="fine save__err" role="alert">
            {error}
          </p>
        )}
        {loaded && (
          <p className="fine" role="status">
            Saved on {new Date(loaded.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. Loading it replaces the progress in
            this browser.
          </p>
        )}
      </div>
      <div className="reset__btns">
        {loaded ? (
          <>
            <button
              className="btn btn--coral btn--sm"
              onClick={() => {
                restore(loaded)
                window.location.reload()
              }}
            >
              Replace my progress
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => setLoaded(null)}>
              Keep what I have
            </button>
          </>
        ) : (
          <>
            <button className="btn btn--ghost btn--sm" onClick={download}>
              <Download size={15} /> Download my progress
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => pick.current?.click()}>
              <Upload size={15} /> Load a file
            </button>
            <input ref={pick} type="file" accept="application/json,.json" hidden onChange={read} />
          </>
        )}
      </div>
    </section>
  )
}
