import React from 'react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('VELDWATCH render error:', error, info.componentStack);
  }

  render(): React.ReactNode {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface-base)] p-6 text-[var(--text-primary)]">
        <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 text-center shadow-sm">
          <h1 className="font-serif text-xl font-semibold">VELDWATCH failed to load</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            An unexpected error interrupted rendering. Your cached telemetry snapshots are preserved —
            reload to resume.
          </p>
          <p className="mt-3 break-words font-mono text-[11px] text-[var(--text-muted)]">
            {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2 font-mono text-xs font-medium transition hover:bg-[var(--surface-base)]"
          >
            Reload observatory
          </button>
        </div>
      </div>
    );
  }
}
