/**
 * Shown while a page's code is being fetched. It is usually there for a few milliseconds, so the text only fades in
 * after a short delay and a fast load shows nothing at all.
 */
export default function PageWait() {
  return (
    <div className="page-wait" role="status">
      <span>Loading…</span>
    </div>
  )
}
