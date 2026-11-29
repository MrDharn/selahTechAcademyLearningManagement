import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportBrowserError } from '../monitoring/errorMonitoring';

interface ApplicationErrorBoundaryState {
  hasCrashed: boolean;
}

/** Without this, one unexpected error in a page leaves the student with a blank white screen. */
export class ApplicationErrorBoundary extends Component<{ children: ReactNode }, ApplicationErrorBoundaryState> {
  state: ApplicationErrorBoundaryState = { hasCrashed: false };

  static getDerivedStateFromError(): ApplicationErrorBoundaryState {
    return { hasCrashed: true };
  }

  componentDidCatch(caughtError: Error, errorInfo: ErrorInfo) {
    console.error('The page crashed:', caughtError, errorInfo.componentStack);
    reportBrowserError(caughtError);
  }

  render() {
    if (!this.state.hasCrashed) return this.props.children;
    return (
      <div className="page-container centered-text">
        <h1>Something went wrong</h1>
        <p className="muted-text">The page hit an unexpected problem. Your progress is saved.</p>
        <a className="button button--primary" href="/">
          Back to the home page
        </a>
      </div>
    );
  }
}
