import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: ''
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error'
    };
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="min-h-screen bg-[var(--color-sprout-soil)] text-[var(--color-sprout-parchment)] flex items-center justify-center p-4">
        <section
          role="alert"
          className="w-full max-w-md bg-[var(--color-sprout-parchment)] text-[var(--color-sprout-ink)] border-2 border-[var(--color-sprout-soil)] p-5 space-y-3"
        >
          <h1 className="text-base font-bold tracking-tight">SproutDesk paused unexpectedly</h1>
          <p className="text-xs text-[var(--color-sprout-muted)]">
            Your local sessions in this browser are safe. Try restoring the view or reloading the
            page.
          </p>
          {this.state.message && (
            <p className="text-xs p-2 bg-[var(--color-sprout-cream)] border border-[var(--color-sprout-soil)] break-words">
              {this.state.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-3 py-1.5 text-xs font-semibold bg-[#2F6E49] text-[var(--color-sprout-parchment)] border border-[var(--color-sprout-soil)]"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 text-xs bg-[var(--color-sprout-cream)] border border-[var(--color-sprout-soil)]"
            >
              Reload page
            </button>
          </div>
        </section>
      </main>
    );
  }
}
