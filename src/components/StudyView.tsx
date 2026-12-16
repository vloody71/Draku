import type { Study } from '../lib/course'
import { TileView } from './FigureView'

/** material of a memory question, which is a spaced number, a list, a short story or a board of dots */
export default function StudyView({ study }: { study: Study }) {
  if (study.style === 'board' && study.tile)
    return (
      <div className="study study--board">
        <span className="fig__tile">
          <TileView tile={study.tile} />
        </span>
      </div>
    )
  if (study.style === 'digits') return <p className="study study--digits num">{study.lines?.[0]}</p>
  if (study.style === 'story') return <p className="study study--story">{study.lines?.join(' ')}</p>
  return (
    <ol className="study study--list">
      {study.lines?.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ol>
  )
}
