import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** the current path: moving to another page clears the message */
  path: string
}

/**
 * Shown instead of a blank screen when a page cannot be drawn, usually because its code did not arrive (a dropped
 * connection, or a file a new deploy removed and the one automatic reload in main.tsx did not bring back).
 */
export default class PageError extends Component<Props, { failed: boolean; path: string }> {
  state = { failed: false, path: this.props.path }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: Props, state: { path: string }) {
    return props.path === state.path ? null : { failed: false, path: props.path }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="page-wait page-error" role="alert">
        <p>This page didn’t load.</p>
        <p className="fine">Check your connection, then reload.</p>
        <button type="button" className="btn btn--coral" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}
