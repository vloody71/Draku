import { Component, type ErrorInfo, type ReactNode } from 'react'
import Recovery from './Recovery'

/**
 * the last line of defence around the whole app: an error while drawing shows the recovery screen instead of a blank
 * page. It never touches saved progress by itself, only the reset the player confirms deletes it
 */
export default class AppError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('DRAKU could not draw the page', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app-error__page">
        <Recovery />
      </main>
    )
  }
}
