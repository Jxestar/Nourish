import {useCallback, useEffect, useState} from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export interface PlatformInfo {
  isStandalone: boolean;
  isIOS: boolean;
  isIOSSafari: boolean;
  isIOSInAppBrowser: boolean;
  isIOSThirdPartyBrowser: boolean;
  isAndroid: boolean;
  isAndroidChrome: boolean;
  isAndroidInAppBrowser: boolean;
  isMobile: boolean;
  isDesktop: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const matchStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const matchFullscreen = window.matchMedia?.('(display-mode: fullscreen)').matches ?? false;
  const iosStandalone =
    (window.navigator as unknown as {standalone?: boolean}).standalone === true;
  const androidTwa =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');

  return matchStandalone || matchFullscreen || iosStandalone || androidTwa;
}

function detectPlatform(): PlatformInfo {
  if (typeof window === 'undefined') {
    return {
      isStandalone: false,
      isIOS: false,
      isIOSSafari: false,
      isIOSInAppBrowser: false,
      isIOSThirdPartyBrowser: false,
      isAndroid: false,
      isAndroidChrome: false,
      isAndroidInAppBrowser: false,
      isMobile: false,
      isDesktop: true,
    };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const maxTouchPoints = window.navigator.maxTouchPoints ?? 0;

  const isIOS =
    /iphone|ipad|ipod/.test(uaLower) || (/macintosh/.test(uaLower) && maxTouchPoints > 1);
  const isAndroid = /android/.test(uaLower);
  const isMobile = isIOS || isAndroid;
  const isDesktop = !isMobile;

  const hasInAppSignature =
    /fban|fbav|fb_iab|instagram|line\/|tiktok|musical_ly|snapchat|linkedinapp|micromessenger|twitter|gsa\/|pinterest/.test(
      uaLower,
    );

  const isIOSThirdPartyBrowser =
    isIOS && /crios|fxios|edgios|opios|duckduckgo|brave/.test(uaLower);
  const isIOSInAppBrowser =
    isIOS && (hasInAppSignature || (!/safari/.test(uaLower) && !isIOSThirdPartyBrowser));
  const isIOSSafari =
    isIOS && /safari/.test(uaLower) && !isIOSThirdPartyBrowser && !isIOSInAppBrowser;

  const isAndroidInAppBrowser =
    isAndroid && (hasInAppSignature || /;\s*wv\)/.test(uaLower));
  const isAndroidChrome =
    isAndroid &&
    /chrome/.test(uaLower) &&
    !/edga|opr|samsungbrowser|firefox/.test(uaLower) &&
    !isAndroidInAppBrowser;

  return {
    isStandalone: detectStandalone(),
    isIOS,
    isIOSSafari,
    isIOSInAppBrowser,
    isIOSThirdPartyBrowser,
    isAndroid,
    isAndroidChrome,
    isAndroidInAppBrowser,
    isMobile,
    isDesktop,
  };
}

export function usePWAInstall() {
  const [platform, setPlatform] = useState<PlatformInfo>(() => detectPlatform());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [justInstalled, setJustInstalled] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());

    const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = () => {
      setPlatform(detectPlatform());
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setJustInstalled(true);
      setDeferredPrompt(null);
      setPlatform(detectPlatform());
    };

    standaloneQuery?.addEventListener?.('change', handleDisplayModeChange);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      standaloneQuery?.removeEventListener?.('change', handleDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setJustInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    ...platform,
    isInstallable: !!deferredPrompt,
    isInstalled: platform.isStandalone || justInstalled,
    justInstalled,
    install,
    promptInstall: install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
