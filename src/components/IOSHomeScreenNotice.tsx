import React, {useState} from 'react';
import {Download, PlusSquare, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWA';

const DISMISS_KEY = 'nourish_homescreen_notice_dismissed_v1';

export const IOSHomeScreenNotice: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [showStepsModal, setShowStepsModal] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const handlePrimaryAction = async () => {
    if (isInstallable && !isIOS) {
      const accepted = await install();
      if (accepted) handleDismiss();
      return;
    }
    setShowStepsModal(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label="Add to Home Screen notification"
        className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.1] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#111827] dark:text-white">
              {isIOS ? 'Add Nourish to your iPhone Home Screen' : 'Install Nourish on iOS or Home Screen'}
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {isIOS
                ? 'Tap Share in Safari, then choose Add to Home Screen for full-screen tracking.'
                : 'Add Nourish to your iPhone Home Screen via Safari Share for instant full-screen access.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isInstallable && !isIOS ? (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Install App</span>
              </>
            ) : (
              <>
                <Share className="w-3.5 h-3.5" />
                <span>How to Add</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss Home Screen notification"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showStepsModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-homescreen-guide-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1C1C1E] p-6 shadow-2xl border border-slate-900/[0.06] dark:border-white/10">
            <div className="w-10 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="ios-homescreen-guide-title"
                  className="text-lg font-bold text-[#111827] dark:text-white"
                >
                  Add Nourish to Home Screen
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Launch Nourish like a native iOS app with offline diary support.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStepsModal(false)}
                aria-label="Close guide"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-4 text-sm text-[#374151] dark:text-[#D1D5DB]">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center shrink-0 mt-0.5">
                  <Share className="w-4 h-4" />
                </span>
                <span>
                  Open Nourish in <strong>Safari</strong> on iPhone or iPad and tap the{' '}
                  <strong>Share</strong> button at the bottom of the screen.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center shrink-0 mt-0.5">
                  <PlusSquare className="w-4 h-4" />
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-mono font-bold text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center shrink-0 mt-0.5">
                  03
                </span>
                <span>
                  Confirm the name <strong>Nourish</strong> and tap <strong>Add</strong> in the
                  top-right corner.
                </span>
              </li>
            </ol>

            <div className="mt-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowStepsModal(false);
                  handleDismiss();
                }}
                className="flex-1 min-h-[46px] rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#374151] dark:text-[#D1D5DB] text-xs font-semibold hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] transition-colors cursor-pointer"
              >
                Don&apos;t Remind Me
              </button>
              <button
                type="button"
                onClick={() => setShowStepsModal(false)}
                className="flex-1 min-h-[46px] rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
