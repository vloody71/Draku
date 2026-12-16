/** what a player says about themselves at sign-up. It picks a starting point and is never shown to anyone else */

export type Stage = 'school' | 'undergrad' | 'postgrad' | 'graduate' | 'other'
export type Field = 'stem' | 'econ' | 'business' | 'humanities' | 'other'

export interface About {
  stage: Stage
  /** the year of study, for school and undergraduate players who say */
  year?: string
  /** what they study or studied */
  field?: Field
  /** local day the answers were given */
  day: string
}

export const STAGES: { id: Stage; name: string; blurb: string }[] = [
  { id: 'school', name: 'At school or college', blurb: 'Sixth form, A levels, IB or similar' },
  { id: 'undergrad', name: 'Undergraduate', blurb: 'Working towards a first degree' },
  { id: 'postgrad', name: 'Postgraduate', blurb: 'A master’s, a PhD or a conversion course' },
  { id: 'graduate', name: 'Graduated', blurb: 'Finished studying, applying for jobs or changing career' },
  { id: 'other', name: 'Something else', blurb: 'None of these fits' },
]

export const YEARS: Partial<Record<Stage, { id: string; name: string }[]>> = {
  school: [
    { id: 'y12', name: 'Year 12' },
    { id: 'y13', name: 'Year 13' },
    { id: 'other', name: 'Another year' },
  ],
  undergrad: [
    { id: '1', name: 'First year' },
    { id: '2', name: 'Second year' },
    { id: 'final', name: 'Final year' },
    { id: 'other', name: 'Another year' },
  ],
}

export const FIELDS: { id: Field; name: string }[] = [
  { id: 'stem', name: 'Maths, science or engineering' },
  { id: 'econ', name: 'Economics or finance' },
  { id: 'business', name: 'Business or management' },
  { id: 'humanities', name: 'Humanities, arts or social sciences' },
  { id: 'other', name: 'Something else' },
]

/** the question about what they study, worded for where they are */
export const fieldQuestion = (stage: Stage) =>
  stage === 'school' ? 'Which subjects are closest to yours?' : stage === 'graduate' ? 'What did you study?' : 'What do you study?'

/** players who have done more maths are offered the placement test on more subjects */
export const mathsHeavy = (a: Pick<About, 'field'>) => a.field === 'stem' || a.field === 'econ'
