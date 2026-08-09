import { useState, useEffect } from 'react';
import { Download, X, Sparkles, Smartphone } from 'lucide-react';

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Check if user previously dismissed prompt
      const dismissed = localStorage.getItem('flowmind_pwa_dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted PWA installation');
    }
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('flowmind_pwa_dismissed', 'true');
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[200] max-w-md w-[calc(100%-2.5rem)] bg-white/95 backdrop-blur-md border border-royal-500/30 p-4 rounded-2xl shadow-clay-lg animate-slide-in-right flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center text-white shrink-0 shadow-clay-sm">
          <Smartphone className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs font-bold text-ink-900 flex items-center gap-1.5">
            Install FlowMind Forms App <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          </p>
          <p className="text-[11px] text-ink-500">
            Install on your home screen or desktop for offline access & faster performance.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          onClick={handleInstallClick}
          className="btn-primary text-xs py-2 px-3 flex items-center gap-1.5 rounded-xl shrink-0"
        >
          <Download className="w-3.5 h-3.5" /> Install
        </button>
        <button
          onClick={handleDismiss}
          className="p-1.5 rounded-lg text-ink-400 hover:bg-canvas shrink-0"
          title="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
