import React, {useState} from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Droplets,
  ExternalLink,
  Github,
  Lock,
  Moon,
  MoreVertical,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  Sun,
  Utensils,
} from 'lucide-react';
import type {ThemeMode} from '../hooks/useTheme';

const GITHUB_REPO_URL = 'https://github.com/Jxestar/Nourish';

interface WebInstallGateProps {
  isIOS: boolean;
  isIOSInAppBrowser: boolean;
  isIOSThirdPartyBrowser: boolean;
  isAndroid: boolean;
  isAndroidInAppBrowser: boolean;
  isDesktop: boolean;
  isInstallable: boolean;
  justInstalled: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onPromptInstall: () => Promise<boolean>;
  onEnterDesktopPreview: () => void;
}

type TutorialPlatform = 'ios' | 'android';

export const WebInstallGate: React.FC<WebInstallGateProps> = ({
  isIOS,
  isIOSInAppBrowser,
  isIOSThirdPartyBrowser,
  isAndroid,
  isAndroidInAppBrowser,
  isDesktop,
  isInstallable,
  justInstalled,
  theme,
  onToggleTheme,
  onPromptInstall,
  onEnterDesktopPreview,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<TutorialPlatform>(() =>
    isAndroid ? 'android' : 'ios',
  );
  const [installing, setInstalling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      await onPromptInstall();
    } finally {
      setInstalling(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const showAndroidOneTap = isInstallable && !justInstalled && (isAndroid || selectedPlatform === 'android');

  return (
    <div className="min-h-dvh bg-[#F2F2F7] dark:bg-[#000000] text-[#111827] dark:text-[#F9FAFB] flex flex-col transition-colors">
      {/* Minimal 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F2F2F7]/90 dark:bg-[#000000]/90 backdrop-blur-md border-b border-slate-900/[0.06] dark:border-white/[0.08] pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-6">
          <a
            href="#install"
            className="font-display text-lg md:text-xl font-extrabold tracking-tight text-[#111827] dark:text-white whitespace-nowrap shrink-0"
          >
            Nourish
          </a>

          <nav
            aria-label="Guide sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]"
          >
            <a
              href="#install"
              className="min-h-[44px] inline-flex items-center hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              How to Install
            </a>
            <a
              href="#privacy"
              className="min-h-[44px] inline-flex items-center hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Privacy
            </a>
            <a
              href="#features"
              className="min-h-[44px] inline-flex items-center hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#4B5563] dark:text-[#9CA3AF] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View Nourish on GitHub"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            >
              <Github className="w-4 h-4" />
              <span className="hidden sm:inline">GitHub</span>
            </a>

            {isDesktop && (
              <button
                type="button"
                onClick={onEnterDesktopPreview}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Preview App</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 space-y-12 sm:space-y-16">
        {/* Band 1: Hero & Platform Install Guide */}
        <section
          id="install"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
        >
          {/* Left Column: Core Proposition */}
          <div className="lg:col-span-5 space-y-5 lg:pt-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E11D48] dark:text-[#FF375F]">
              Home Screen App Required on Mobile
            </p>

            <h1 className="font-display text-[clamp(2rem,4vw,3.15rem)] font-extrabold tracking-tight leading-[1.08] text-[#111827] dark:text-white">
              Add Nourish to your Home Screen to begin.
            </h1>

            <p className="text-[15px] sm:text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              Nourish runs exclusively as an installed Home Screen app on iPhone, iPad, and
              Android—delivering a distraction-free calorie, macro, and hydration tracker with
              reliable offline storage.
            </p>

            {/* Concise Open-Source & Local Storage Callout */}
            <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.07] dark:border-white/[0.1] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-[#059669] dark:text-[#30D158] flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                <p className="font-semibold text-[#111827] dark:text-white">
                  100% completely free, open source &amp; stored locally
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  No subscriptions or paywalls. We do not store your data—everything you log stays
                  saved locally on your device.
                </p>
              </div>
            </div>

            {/* Desktop-only Preview & Native Install Controls (Never rendered on iOS or Android) */}
            {isDesktop ? (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onEnterDesktopPreview}
                  className="min-h-[48px] px-5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.99] cursor-pointer"
                >
                  <span>Preview Web App</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {isInstallable && !justInstalled && (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    disabled={installing}
                    className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.1] dark:border-white/[0.12] hover:bg-slate-50 dark:hover:bg-[#2C2C2E] text-[#111827] dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{installing ? 'Opening…' : 'Install Desktop App'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="pt-1 flex items-center gap-2.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <Lock className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FF375F] shrink-0" />
                <span>
                  Browser view is locked on {isAndroid ? 'Android' : 'iOS'}. Install Nourish using
                  the steps on this page and open it from your Home Screen.
                </span>
              </div>
            )}
          </div>

          {/* Right Column: Interactive iOS & Android Installation Tutorial Card */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.08] dark:border-white/[0.1] p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111827] dark:text-white">
                  Installation Tutorial
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  Takes less than 15 seconds — no App Store download required
                </p>
              </div>

              {/* Platform Segmented Switcher */}
              <div
                role="tablist"
                aria-label="Choose device platform"
                className="inline-flex p-1 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] self-start sm:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedPlatform === 'ios'}
                  onClick={() => setSelectedPlatform('ios')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedPlatform === 'ios'
                      ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  iPhone / iPad
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedPlatform === 'android'}
                  onClick={() => setSelectedPlatform('android')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedPlatform === 'android'
                      ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  Android
                </button>
              </div>
            </div>

            {/* Post-Install Confirmation Banner (e.g., right after Android one-tap install) */}
            {justInstalled && (
              <div className="mt-5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/12 border border-emerald-600/20 dark:border-emerald-400/25 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#059669] dark:text-[#30D158] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[#111827] dark:text-white">
                    Nourish has been added to your device
                  </p>
                  <p className="text-xs text-[#374151] dark:text-[#D1D5DB] mt-1 leading-relaxed">
                    Close this browser tab and tap the <strong>Nourish</strong> icon on your Home
                    Screen or App Drawer to open the full app.
                  </p>
                </div>
              </div>
            )}

            {/* iOS Tutorial Panel */}
            {selectedPlatform === 'ios' && (
              <div role="tabpanel" aria-label="iOS installation steps" className="mt-5 space-y-5">
                {isIOS && (isIOSInAppBrowser || isIOSThirdPartyBrowser) && (
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/12 border border-amber-600/20 dark:border-amber-400/25 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed text-[#374151] dark:text-[#E5E7EB]">
                        <p className="font-semibold text-[#111827] dark:text-white text-sm">
                          {isIOSInAppBrowser
                            ? 'Open this page in Safari first'
                            : 'Safari recommended for iOS Home Screen'}
                        </p>
                        <p className="mt-1">
                          {isIOSInAppBrowser
                            ? 'In-app browsers do not show the Add to Home Screen option. Open this link in Safari, then follow the three steps below.'
                            : 'For the cleanest installation on iPhone or iPad, open this URL in Safari—or tap the Share icon in your browser address bar.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-amber-600/25 text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#059669]" />
                          <span>Link Copied — Paste in Safari</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link for Safari</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <ol className="space-y-4">
                  <li className="flex items-start gap-4 p-4 rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/65">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#E11D48] dark:text-[#FF375F]">
                        01
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#E11D48] dark:text-[#FF375F]">
                        <Share className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Tap the Share button in Safari
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        Open Nourish in <strong>Safari</strong> on iPhone or iPad and tap the{' '}
                        <strong>Share</strong> icon (square with an upward arrow) in the toolbar.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4 p-4 rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/65">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#E11D48] dark:text-[#FF375F]">
                        02
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#E11D48] dark:text-[#FF375F]">
                        <PlusSquare className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Select &ldquo;Add to Home Screen&rdquo;
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        Scroll down through the Share menu actions and tap{' '}
                        <strong>Add to Home Screen</strong>.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4 p-4 rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/65">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#E11D48] dark:text-[#FF375F]">
                        03
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#E11D48] dark:text-[#FF375F]">
                        <Smartphone className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Tap &ldquo;Add&rdquo;, then launch from Home Screen
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        Confirm the name <strong>Nourish</strong>, tap <strong>Add</strong> in the
                        top-right corner, and open the new Home Screen icon to unlock the app.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            )}

            {/* Android Tutorial Panel */}
            {selectedPlatform === 'android' && (
              <div
                role="tabpanel"
                aria-label="Android installation steps"
                className="mt-5 space-y-5"
              >
                {/* One-Tap Native Install Prompt when supported */}
                {showAndroidOneTap && (
                  <div className="rounded-2xl bg-rose-50/80 dark:bg-rose-500/12 border border-[#E11D48]/20 dark:border-[#FF375F]/25 p-4 space-y-3">
                    <div>
                      <p className="text-sm font-bold text-[#111827] dark:text-white">
                        Quick Install Available
                      </p>
                      <p className="text-xs text-[#4B5563] dark:text-[#D1D5DB] mt-0.5">
                        Install Nourish directly to your Android Home Screen with one tap, then
                        open it from your App Drawer.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      disabled={installing}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{installing ? 'Opening Install Prompt…' : 'Install Nourish App'}</span>
                    </button>
                  </div>
                )}

                {isAndroid && isAndroidInAppBrowser && (
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/12 border border-amber-600/20 dark:border-amber-400/25 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed text-[#374151] dark:text-[#E5E7EB]">
                        <p className="font-semibold text-[#111827] dark:text-white text-sm">
                          Open this page in Chrome first
                        </p>
                        <p className="mt-1">
                          In-app browsers cannot install Home Screen apps. Tap the top menu and
                          choose <strong>Open in Chrome</strong>, or copy the link below.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-amber-600/25 text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#059669]" />
                          <span>Link Copied — Paste in Chrome</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link for Chrome</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <ol className="space-y-4">
                  <li className="flex items-start gap-4 p-4 rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/65">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#E11D48] dark:text-[#FF375F]">
                        01
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#E11D48] dark:text-[#FF375F]">
                        <MoreVertical className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Tap the menu icon (⋮) in Chrome
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        Open Nourish in <strong>Google Chrome</strong> (or Edge / Samsung Internet)
                        and tap the three-dot menu in the top-right corner.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4 p-4 rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/65">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#E11D48] dark:text-[#FF375F]">
                        02
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#E11D48] dark:text-[#FF375F]">
                        <Download className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Choose &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong> →{' '}
                        <strong>Install</strong>) in the browser menu.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4 p-4 rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/65">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#E11D48] dark:text-[#FF375F]">
                        03
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#E11D48] dark:text-[#FF375F]">
                        <Smartphone className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Confirm &amp; open from your Home Screen
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        Confirm <strong>Install</strong>, wait a moment for the icon to appear, and
                        launch <strong>Nourish</strong> from your Home Screen or App Drawer.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* Band 2: Open Source & Local-First Privacy Statement */}
        <section
          id="privacy"
          className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.08] dark:border-white/[0.1] p-6 sm:p-8 lg:p-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#30D158]">
                <ShieldCheck className="w-4 h-4" />
                <span>100% Free · Open Source · Local-First Privacy</span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                100% completely free &amp; open source. We do not store your data—your data is saved
                locally.
              </h2>

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                Nourish is 100% completely free with no subscriptions, no paywalls, and no hidden
                tiers. Every meal entry, water intake log, calorie target, and health metric stays on
                your own device by default under the MIT license, with zero ads, zero tracking
                scripts, and no mandatory sign-up. Optional JSON backup or cloud sync only runs if
                you explicitly enable it in Settings.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Github className="w-4 h-4" />
                <span>View Source on GitHub</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] lg:text-right">
                MIT License · github.com/Jxestar/Nourish
              </p>
            </div>
          </div>
        </section>

        {/* Band 3: Asymmetric Feature Highlights */}
        <section id="features" className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#9CA3AF]">
              Inside the Installed App
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white mt-1.5">
              Everything you need for daily nutrition, without the clutter.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
            <article className="md:col-span-7 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.08] dark:border-white/[0.1] p-6 flex flex-col justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center">
                <Utensils className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  Calorie &amp; Macro Rings
                </h3>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 leading-relaxed">
                  Track daily calories alongside protein, carbohydrates, and fat rings with clear
                  remaining budgets, breakfast-to-snack diaries, and instant date switching.
                </p>
              </div>
            </article>

            <article className="md:col-span-5 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.08] dark:border-white/[0.1] p-6 flex flex-col justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-[#D97706] dark:text-[#FBBF24] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  AI Meal Scanner &amp; Planner
                </h3>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 leading-relaxed">
                  Snap a meal photo or describe what you ate for quick calorie and macro estimates,
                  plus a personalized daily target calculator on first launch.
                </p>
              </div>
            </article>

            <article className="md:col-span-5 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.08] dark:border-white/[0.1] p-6 flex flex-col justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  Smart Water Reminders
                </h3>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 leading-relaxed">
                  Log glasses in ml or oz with one tap, configure quiet hours, and stay hydrated
                  with custom reminder intervals and quick snooze.
                </p>
              </div>
            </article>

            <article className="md:col-span-7 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.08] dark:border-white/[0.1] p-6 flex flex-col justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-[#059669] dark:text-[#30D158] flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  Health Metrics &amp; Offline Backups
                </h3>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 leading-relaxed">
                  Import Apple Health exports, track steps, active energy, and body weight trends,
                  and export or restore your entire local database as JSON anytime.
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-900/[0.06] dark:border-white/[0.08] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-[#111827] dark:text-white">Nourish</span>
            <span>·</span>
            <span>100% completely free &amp; open-source local-first nutrition tracker (MIT)</span>
          </div>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#111827] dark:hover:text-white transition-colors"
          >
            <Github className="w-3.5 h-3.5" />
            <span>github.com/Jxestar/Nourish</span>
          </a>
        </div>
      </footer>
    </div>
  );
};
