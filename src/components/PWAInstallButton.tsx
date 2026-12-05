import React, {useState} from 'react';
import {Download, Share, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWA';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({variant = 'full'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleTrigger = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTrigger}
        className={
          variant === 'compact'
            ? 'min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-900/10 dark:border-white/15 bg-white dark:bg-[#2C2C2E] text-xs font-medium text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-[#3A3A3C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer'
            : 'min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-sm font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        {isIOS ? <Share className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        <span>{isIOS ? 'Add to iPhone Home Screen' : 'Install App'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1C1C1E] p-6 shadow-xl border border-slate-900/[0.06] dark:border-white/10">
            <div className="w-10 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="pwa-guide-title" className="text-lg font-bold text-[#111827] dark:text-white">
                  Install Nourish on iOS
                </h3>
                <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Run Nourish full-screen from your Home Screen with offline diary access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-3.5 text-sm text-[#374151] dark:text-[#D1D5DB]">
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-[#E11D48] dark:text-[#FF375F] mt-0.5 tabular-nums">
                  01.
                </span>
                <span>
                  Open this page in <strong>Safari</strong> on your iPhone or iPad and tap the{' '}
                  <strong>Share</strong> icon in the bottom toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-[#E11D48] dark:text-[#FF375F] mt-0.5 tabular-nums">
                  02.
                </span>
                <span>
                  Scroll down the share sheet and select <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-[#E11D48] dark:text-[#FF375F] mt-0.5 tabular-nums">
                  03.
                </span>
                <span>
                  Tap <strong>Add</strong> in the top-right corner to launch Nourish like a native
                  iOS app.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-sm font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#111827] dark:bg-[#2C2C2E] border border-white/10 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Offline mode — local food &amp; water logging active</span>
    </div>
  );
};
