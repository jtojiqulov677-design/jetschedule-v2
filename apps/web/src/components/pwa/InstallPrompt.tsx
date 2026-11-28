'use client';

import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShow(false);
    }
    setDeferredPrompt(null);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-xl bg-indigo-600 p-4 text-white shadow-lg md:hidden">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">JetSchedule ilovasini o&apos;rnating</p>
        <div className="flex gap-2">
          <button
            onClick={() => setShow(false)}
            className="rounded-lg px-3 py-1.5 text-sm text-indigo-200 hover:text-white"
          >
            Keyin
          </button>
          <button
            onClick={handleInstall}
            className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-indigo-600"
          >
            O&apos;rnatish
          </button>
        </div>
      </div>
    </div>
  );
}
