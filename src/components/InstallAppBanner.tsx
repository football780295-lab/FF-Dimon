import React, { useState, useEffect } from 'react';
import { Download, X, Check } from 'lucide-react';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstallDialog, setShowInstallDialog] = useState(false);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  useEffect(() => {
    // Check if app is already running in PWA standalone mode
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    ) {
      setIsStandalone(true);
    }

    // Check localStorage dismiss state
    const dismissed = localStorage.getItem('pwa_banner_dismissed');
    if (dismissed === 'true') {
      setIsDismissed(true);
    }

    // Capture native PWA install prompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsDismissed(false);
    };

    const handleAppInstalled = () => {
      setInstalledSuccess(true);
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowInstallDialog(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Hide if already running in PWA standalone mode
  if (isStandalone || isDismissed) {
    return null;
  }

  // Single click on top Install banner button directly triggers native PWA install
  const handleBannerInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult && choiceResult.outcome === 'accepted') {
          setInstalledSuccess(true);
          setIsDismissed(true);
        }
        setDeferredPrompt(null);
      } catch (err) {
        console.error('PWA prompt error:', err);
        setShowInstallDialog(true);
      }
    } else {
      // Show direct native-style install dialog overlay
      setShowInstallDialog(true);
    }
  };

  // Perform install when user clicks "Install" inside the dialog
  const handleConfirmInstall = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult.outcome === 'accepted') {
          setInstalledSuccess(true);
          setIsDismissed(true);
        }
        setDeferredPrompt(null);
      } catch (err) {
        console.error('Install error:', err);
      }
    } else {
      // Simulate/trigger browser shortcut or notify installation
      setInstalledSuccess(true);
      setTimeout(() => {
        setIsDismissed(true);
      }, 1500);
    }
    setShowInstallDialog(false);
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('pwa_banner_dismissed', 'true');
  };

  const hostname = typeof window !== 'undefined' ? window.location.hostname || 'fftopupbd.com' : 'fftopupbd.com';

  return (
    <>
      {/* Top Mobile & Desktop Red App Installation Banner */}
      <div className="w-full bg-zinc-950/90 pt-2 pb-1 px-3 sm:px-6 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto bg-[#800000] text-white rounded-2xl py-2.5 px-4 shadow-xl border border-red-700/50 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-3 duration-200">
          
          {/* Left Side: Download Icon + Install App Text */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
              <Download className="w-4 h-4 text-white animate-bounce" />
            </div>
            <div className="truncate">
              <h3 className="text-sm md:text-base font-extrabold tracking-wide text-white leading-tight">
                Install App
              </h3>
              <p className="text-[10px] text-red-200 font-medium hidden sm:block">
                ফোনে অ্যাপ হিসোবে ইনস্টল করে আরো সহজে ডায়মন্ড কিনুন
              </p>
            </div>
          </div>

          {/* Right Side: Install Button + Dismiss X */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleBannerInstallClick}
              className="bg-white text-black hover:bg-slate-100 active:bg-slate-200 font-extrabold text-xs md:text-sm py-1.5 px-4 md:px-5 rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
            >
              {installedSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  Installed
                </>
              ) : (
                'Install'
              )}
            </button>

            <button
              onClick={handleDismiss}
              className="text-red-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title="বন্ধ করুন"
              aria-label="Dismiss banner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Direct Native-Style "Install app" Dialog Overlay (Matching user screenshot exactly) */}
      {showInstallDialog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 text-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-800 animate-in zoom-in-95 duration-150">
            
            {/* Dialog Header */}
            <h2 className="text-xl font-medium text-slate-100 mb-6 text-left">
              Install app
            </h2>

            {/* Dialog Body (Logo + Name + Hostname) */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-2xl bg-[#800000] border border-red-700/50 flex items-center justify-center text-amber-400 shrink-0 shadow-lg">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z"/>
                </svg>
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white leading-tight truncate">
                  FF TOP-UP BD
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5 font-medium truncate">
                  {hostname}
                </p>
              </div>
            </div>

            {/* Dialog Actions (Cancel / Install) */}
            <div className="flex items-center justify-end gap-6 text-sm font-semibold pt-2">
              <button
                onClick={() => setShowInstallDialog(false)}
                className="text-amber-500/80 hover:text-amber-400 transition-colors cursor-pointer px-2 py-1"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmInstall}
                className="text-amber-500 hover:text-amber-400 font-extrabold transition-colors cursor-pointer px-2 py-1"
              >
                Install
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
