import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, Share, MoreVertical, PlusSquare, Check } from 'lucide-react';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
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

  const handleInstallClick = async () => {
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
        console.error('PWA install prompt error:', err);
        setShowInstructionsModal(true);
      }
    } else {
      // Show manual step-by-step installation instructions modal
      setShowInstructionsModal(true);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    // Remember dismiss choice for this session
    localStorage.setItem('pwa_banner_dismissed', 'true');
  };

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
              onClick={handleInstallClick}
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

      {/* Manual Installation Helper Modal (Shows if native prompt isn't directly triggered) */}
      {showInstructionsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-red-700/50 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative">
            <button
              onClick={() => setShowInstructionsModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#800000] flex items-center justify-center text-white">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">ফোনে অ্যাপ কিভাবে ইনস্টল করবেন?</h3>
                <p className="text-xs text-zinc-400">সহজ ৩টি ধাপে আপনার মোবাইলে যোগ করুন</p>
              </div>
            </div>

            <div className="space-y-4 my-4 bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-xs">
              
              {/* Android Chrome */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                  <MoreVertical className="w-4 h-4 shrink-0" />
                  <span>অ্যান্ড্রয়েড (Android Chrome):</span>
                </div>
                <p className="text-zinc-300 pl-6 leading-relaxed">
                  ১. ব্রাউজারের উপরে ডান কোণায় <span className="font-bold text-white">৩-ডট (⋮)</span> মেনুতে চাপ দিন।<br />
                  ২. <span className="font-bold text-amber-400">'Install App'</span> বা <span className="font-bold text-amber-400">'Add to Home screen'</span> সিলেক্ট করুন।
                </p>
              </div>

              <hr className="border-zinc-800" />

              {/* iPhone Safari */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sky-400 font-bold">
                  <Share className="w-4 h-4 shrink-0" />
                  <span>আইফোন (iOS Safari):</span>
                </div>
                <p className="text-zinc-300 pl-6 leading-relaxed">
                  ১. নিচে দেওয়া <span className="font-bold text-white">Share</span> আইকনে চাপ দিন।<br />
                  ২. নিচে স্ক্রল করে <span className="font-bold text-sky-400">'Add to Home Screen'</span> এ ক্লিক করুন।
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowInstructionsModal(false)}
              className="w-full bg-[#800000] hover:bg-red-800 text-white font-extrabold py-2.5 rounded-xl transition-all cursor-pointer text-xs uppercase tracking-wider"
            >
              বুঝেছি (Got It)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
