import { Component, type ErrorInfo, type ReactNode } from 'react'
import Recovery from './Recovery'

interface Props {
  children: ReactNode
  /** the current path, moving to another page clears the message */
  path: string
}

interface State {
  failed: boolean
  /** the page's code did not arrive, as opposed to an error while drawing it */
  missing: boolean
  path: string
}

/** browsers word a page file that could not be fetched differently, but every one mentions the import */
const isLoadError = (error: unknown) => error instanceof Error && /import/i.test(error.message)

/**
 * shown instead of a blank screen when a page cannot be drawn, either because its code did not arrive (a dropped
 * connection, or a file a new deploy removed that the one automatic reload in main.tsx did not bring back) or because
 * drawing it threw, for example on a bad save. Either way the recovery screen offers a reload and a confirmed reset
 */
export default class PageError extends Component<Props, State> {
  state: State = { failed: false, missing: false, path: this.props.path }

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, missing: isLoadError(error) }
  }

  static getDerivedStateFromProps(props: Props, state: State) {
    return props.path === state.path ? null : { failed: false, missing: false, path: props.path }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('DRAKU could not draw the page', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <Recovery hint={this.state.missing ? 'This page didn’t load. Check your connection, then reload.' : undefined} />
  }
}
