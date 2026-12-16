/** the landing page's title, the same as the one in index.html */
export const SITE_TITLE = 'DRAKU - train logic and quick maths'

const PAGES: Record<string, string> = {
  '/': SITE_TITLE,
  '/legal': 'Privacy and terms | DRAKU',
  '/welcome': 'Get started | DRAKU',
  '/app': 'Home | DRAKU',
  '/app/math': 'Quick maths | DRAKU',
  '/app/tricks': 'Olympiad tricks | DRAKU',
  '/app/probability': 'Probability | DRAKU',
  '/app/logic': 'Logic | DRAKU',
  '/app/patterns': 'Patterns | DRAKU',
  '/app/memory': 'Memory | DRAKU',
  '/app/battle': 'Battle | DRAKU',
  '/app/daily': 'Daily set | DRAKU',
  '/app/prep': 'Test prep | DRAKU',
  '/app/ranks': 'Ranks | DRAKU',
  '/app/stats': 'Stats | DRAKU',
  '/app/review': 'Review | DRAKU',
  '/app/profile': 'Profile | DRAKU',
}

/** the title for an address, matched the way the routes are: any letter case, with or without a closing slash */
export function pageTitle(pathname: string): string {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  // every part of the daily set shares the daily set's title
  const page = path.replace(/^(\/app\/daily)\/[^/]+$/, '$1')
  // an unknown address is sent to the landing page, so it takes that title
  return PAGES[page] ?? SITE_TITLE
}
