import { Brain } from 'lucide-react'
import CoursePage from '../components/CoursePage'
import GridRecall from '../components/GridRecall'
import { MEMORY } from '../lib/memory'
import { useStore } from '../lib/store'

export default function MemoryPage() {
  const s = useStore()
  return (
    <CoursePage
      course={MEMORY}
      title="Memory"
      stats={[{ value: s.bestMemory, label: 'best grid level' }]}
      training={
        <div className="cols">
          <GridRecall />
          <div className="card tile">
            <Brain size={22} className="coral" />
            <h3>How grid recall works</h3>
            <p className="muted">
              Cells light up for a moment, then you tap them from memory. Each level adds a cell and the grid grows with it. Three
              lives, and your best level is kept in Records.
            </p>
            <p className="fine">The lessons on the path teach the techniques: chunking, linking, and turning a story into a film.</p>
          </div>
        </div>
      }
    />
  )
}
