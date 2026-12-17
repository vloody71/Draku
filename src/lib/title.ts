/** the landing page's title, the same as the one in index.html */
export const SITE_TITLE = 'DRAKU - train logic and quick maths'

/** what a page says about itself in tabs, search results and shared links */
export interface PageMeta {
  /** the tab title */
  title: string
  /** the meta description */
  description: string
  /** the title shown on a shared link */
  shareTitle: string
  /** the description shown on a shared link */
  shareDescription: string
  /** the page's own address, without the site's domain and without a closing slash ("/" for the landing page) */
  path: string
}

function page(path: string, title: string, description: string): PageMeta {
  return { title, description, shareTitle: title, shareDescription: description, path }
}

// the landing page matches the tags in index.html
const LANDING: PageMeta = {
  title: SITE_TITLE,
  description:
    'DRAKU trains logic and quick maths, with the steps behind every miss and puzzle explanations you can play with. Each skill has its own rating, you can race bots 1v1, and your dragon grows with your best rating.',
  shareTitle: 'DRAKU: train logic and quick maths',
  shareDescription: 'Train logic and quick maths. Every miss comes with the steps.',
  path: '/',
}

const PAGES: PageMeta[] = [
  LANDING,
  page('/legal', 'Privacy and terms | DRAKU', 'How DRAKU handles your data, and the terms for using it.'),
  page('/welcome', 'Get started | DRAKU', 'Pick a level for each subject and start training with DRAKU.'),
  page('/app', 'Home | DRAKU', 'Your training for today, your ratings and your dragon.'),
  page('/app/math', 'Quick maths | DRAKU', 'Practise mental arithmetic with timed sprints, and see the shortcut behind every miss.'),
  page('/app/tricks', 'Olympiad tricks | DRAKU', 'Learn the olympiad tricks that make hard sums short, then drill them.'),
  page('/app/probability', 'Probability | DRAKU', 'Train probability and chance with worked steps behind every answer.'),
  page('/app/logic', 'Logic | DRAKU', 'Solve logic puzzles and get step-by-step explanations you can play with.'),
  page('/app/patterns', 'Patterns | DRAKU', 'Spot the rule in number and shape sequences, and race the clock.'),
  page('/app/memory', 'Memory | DRAKU', 'Train working memory with grid recall and sequence games.'),
  page('/app/battle', 'Battle | DRAKU', 'Race a bot 1v1 on quick maths and logic, and climb your rating.'),
  page('/app/daily', 'Daily | DRAKU', 'Three short games every day, scored in stars.'),
  page('/app/prep', 'Test prep | DRAKU', 'Practise for timed tests with questions matched to your level.'),
  page('/app/ranks', 'Ranks | DRAKU', 'See where each of your skill ratings stands and what the next rank needs.'),
  page('/app/stats', 'Stats | DRAKU', 'Your accuracy, speed and rating history across every skill.'),
  page('/app/review', 'Review | DRAKU', 'Go back over your misses and the steps that fix them.'),
  page('/app/profile', 'Profile | DRAKU', 'Your dragon, badges, looks and account.'),
]

const BY_PATH = new Map(PAGES.map((p) => [p.path, p]))

/** every page that has its own address */
export const PAGE_PATHS = PAGES.map((p) => p.path)

/** the tags for an address, matched the way the routes are: any letter case, with or without a closing slash */
export function pageMeta(pathname: string): PageMeta {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  // every part and game of the daily shares the daily's tags
  const key = path.replace(/^(\/app\/daily)\/[^/]+$/, '$1')
  // an unknown address is sent to the landing page, so it takes that page's tags
  return BY_PATH.get(key) ?? LANDING
}

/** the title for an address */
export function pageTitle(pathname: string): string {
  return pageMeta(pathname).title
}
