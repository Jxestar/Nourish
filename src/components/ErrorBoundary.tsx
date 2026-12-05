import React from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';
import {FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID} from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'An unexpected error occurred.';
    let parsedMessage = raw;
    try {
      const parsed = JSON.parse(raw) as {error?: string; operationType?: string; path?: string};
      if (parsed && typeof parsed.error === 'string') {
        parsedMessage = `${parsed.error}${parsed.path ? ` (${parsed.operationType} ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error message
    }
    const isQuotaError =
      parsedMessage.toLowerCase().includes('quota exceeded') ||
      parsedMessage.includes('Free daily');

    return {
      hasError: true,
      errorMessage: parsedMessage,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error) {
    console.error('Nourish ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-dvh bg-[#F2F2F7] dark:bg-[#000000] text-[#111827] dark:text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-6 space-y-4">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">
              {this.state.isQuotaError ? 'Daily Cloud Quota Reached' : 'Cloud Sync Error'}
            </h1>
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              {this.state.isQuotaError
                ? 'Your Firestore free-tier daily quota has been reached. Quota resets at midnight Pacific Time, or you can upgrade your database plan.'
                : 'Nourish ran into a permissions or sync issue while talking to Firestore.'}
            </p>
          </div>
          <p className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF] bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-xl p-3 break-words">
            {this.state.errorMessage}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
            {this.state.isQuotaError && (
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-4 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold inline-flex items-center"
              >
                Open Firebase Console
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }
}
