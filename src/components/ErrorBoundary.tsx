import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-main-text flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface border border-border rounded-[16px] p-6 shadow-sm flex flex-col gap-4 text-center">
            <h1 className="font-headline text-[20px] font-bold text-main-text">
              Something went wrong
            </h1>
            <p className="font-body text-[14px] text-secondary-text">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[14px] font-semibold cursor-pointer"
            >
              Reload DocuGuard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
