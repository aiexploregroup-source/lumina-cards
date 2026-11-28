import { Component } from 'react'
import Logo from './Logo'

/**
 * Last line of defence for the React tree. A rendering error in any page must
 * never leave the user with a blank screen — they can reload or reset the UI.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error', error, info?.componentStack)
  }

  reset = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="grid min-h-screen place-items-center bg-[#0b0b12] px-6 text-center">
        <div className="max-w-lg">
          <Logo className="mx-auto mb-6 h-14 w-14 rounded-2xl" />
          <h1 className="font-display text-3xl font-bold text-white">Something went wrong</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/50">
            Lumina hit an unexpected error. Your cards are stored as files on disk and have not been
            deleted. Reload the app to try again.
          </p>
          {import.meta.env.DEV && (
            <pre className="mt-5 max-h-40 overflow-auto rounded-xl border border-white/10 bg-white/5 p-4 text-left text-xs text-red-300">
              {String(error?.stack || error)}
            </pre>
          )}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload app
            </button>
            <button type="button" className="btn-ghost" onClick={this.reset}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }
}
