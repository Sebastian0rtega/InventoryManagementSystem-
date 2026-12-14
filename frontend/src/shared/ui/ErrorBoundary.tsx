import { Component, type ErrorInfo, type ReactNode } from 'react'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error no controlado en la interfaz', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="shared-error-boundary" role="alert">
          <h1>Ocurrió un error inesperado</h1>
          <p>Recarga la página para volver a intentar.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Recargar
          </button>
        </main>
      )
    }

    return this.props.children
  }
}
