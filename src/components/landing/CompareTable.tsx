import { Check, Minus } from 'lucide-react'

const COLUMNS = ['Brain-training apps', 'Maths-duel apps', 'Test-prep sites', 'DRAKU']

/** what each kind of product offers, in the order of COLUMNS. Rows run from the most shared to what only DRAKU has */
const ROWS: { name: string; has: [boolean, boolean, boolean, boolean] }[] = [
  { name: 'Free to start', has: [true, true, false, true] },
  { name: 'More than arithmetic', has: [true, false, true, true] },
  { name: '1v1 matches', has: [false, true, false, true] },
  { name: 'Path from lesson to mock', has: [false, false, true, true] },
  { name: 'Mocks with every miss reviewed', has: [false, false, true, true] },
  { name: 'Interactive solutions', has: [false, false, false, true] },
  { name: 'A rating for each skill', has: [false, false, false, true] },
]

function Mark({ on }: { on: boolean }) {
  return (
    <span className={`mark ${on ? 'mark--on' : ''}`} role="cell">
      {on ? <Check size={14} aria-hidden /> : <Minus size={14} aria-hidden />}
      <span className="sr-only">{on ? 'Yes' : 'No'}</span>
    </span>
  )
}

export default function CompareTable() {
  return (
    <div className="card compare">
      <div role="table" aria-label="What each kind of product offers">
        <div className="compare__row compare__row--head" role="row">
          <span role="columnheader">
            <span className="sr-only">Feature</span>
          </span>
          {COLUMNS.map((c) => (
            <span key={c} role="columnheader" className={c === 'DRAKU' ? 'coral' : undefined}>
              {c}
            </span>
          ))}
        </div>
        {ROWS.map((r) => (
          <div className="compare__row" key={r.name} role="row">
            <span role="rowheader">{r.name}</span>
            {r.has.map((on, i) => (
              <Mark key={COLUMNS[i]} on={on} />
            ))}
          </div>
        ))}
      </div>
      <p className="fine">Categories as we see them, not single products. Our 1v1 is against bots.</p>
    </div>
  )
}
