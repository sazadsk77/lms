import { Component, type ReactNode } from 'react';
import { ErrorFallback } from '@/components/shared/ErrorFallback';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  override componentDidCatch(): void {
    // Error details intentionally not logged to console in production to avoid leaking state.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: null });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <ErrorFallback
          title="Something went wrong"
          message={this.state.errorMessage ?? 'An unexpected error occurred.'}
          onRetry={this.handleReset}
        />
      );
    }
    return this.props.children;
  }
}
