import { Component, type ErrorInfo, type ReactNode } from 'react'
import { SAVE_KEYS } from '../lib/save-format'

interface State {
  failed: boolean
  /** the player pressed "Reset saved data" and is asked to confirm */
  confirming: boolean
}

/**
 * the last line of defence around the whole app: an error while drawing shows a way out instead of a blank page.
 * It never touches saved progress by itself, only the reset button the player confirms deletes it
 */
export default class AppError extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false, confirming: false }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('DRAKU could not draw the page', error, info.componentStack)
  }

  reset = () => {
    try {
      for (const k of SAVE_KEYS) localStorage.removeItem(k)
    } catch {
      /* storage blocked, nothing saved to remove */
    }
    window.location.assign('/')
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page-wait page-error app-error" role="alert">
        <h1>Something went wrong</h1>
        <p className="fine">DRAKU hit an error drawing this page. Reloading usually fixes it.</p>
        <button type="button" className="btn btn--coral" onClick={() => window.location.reload()}>
          Reload
        </button>
        {this.state.confirming ? (
          <div className="app-error__confirm">
            <p>This deletes your ratings, lessons, streak and mistakes saved in this browser.</p>
            <div className="app-error__row">
              <button type="button" className="btn btn--ghost" onClick={() => this.setState({ confirming: false })}>
                Cancel
              </button>
              <button type="button" className="btn btn--coral" onClick={this.reset}>
                Delete saved data
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn--ghost" onClick={() => this.setState({ confirming: true })}>
            Reset saved data
          </button>
        )}
        <p className="fine">If reloading keeps failing, resetting saved data starts DRAKU fresh in this browser.</p>
      </main>
    )
  }
}
