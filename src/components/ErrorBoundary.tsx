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
      let friendlyMessage = 'Something went wrong while loading your storefront data.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyMessage = parsed.error;
        }
      } catch {
        if (this.state.message) {
          friendlyMessage = this.state.message;
        }
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F8FB] p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E8F0] bg-white p-8 text-center shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B4CE8]">
              WorldNest Market
            </p>
            <h1 className="mt-2 text-xl font-bold text-[#101827]">
              Unable to complete request
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5C677D]">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#101827] px-5 text-xs font-semibold text-white hover:bg-[#5B4CE8]"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
