import CoursePage from '../components/CoursePage'
import { TRICKS } from '../lib/tricks'

export default function TricksPage() {
  return (
    <CoursePage
      course={TRICKS}
      title="Olympiad tricks"
      training={
        <div className="cols">
          <div className="card tile">
            <h3>How this differs from Quick maths</h3>
            <p className="muted">
              Quick maths is about calculating fast. Here the point is to avoid calculating. Every expression looks long and collapses once you spot what
              cancels, pairs up or repeats.
            </p>
            <p className="fine">Standard competition problem types with our own numbers. They are not any contest’s actual questions.</p>
          </div>
          <div className="card tile">
            <h3>Mixed practice</h3>
            <p className="muted">
              Each zone on the Path has a 12-question test that mixes its tricks. Take it to check that you can tell which trick a problem needs.
            </p>
          </div>
        </div>
      }
    />
  )
}
