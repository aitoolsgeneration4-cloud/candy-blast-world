import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`candy-btn inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl font-bold text-white shadow-md ${
          compact
            ? 'bg-pink-600 px-3 py-2 text-xs'
            : 'bg-gradient-to-b from-pink-500 to-rose-600 px-4 py-2.5 text-sm shadow-rose-900/20'
        }`}
      >
        <Download className="h-4 w-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`candy-btn inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl font-bold ${
            compact
              ? 'bg-white/90 px-3 py-2 text-xs text-rose-800 shadow-sm'
              : 'bg-white/90 px-4 py-2.5 text-sm text-rose-800 shadow-md'
          }`}
        >
          <Download className="h-4 w-4" />
          Install App
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
              <h3 className="font-display text-xl font-bold text-rose-900">
                Add to Home Screen
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                Tap the <strong>Share</strong> button in Safari, then choose{' '}
                <strong>Add to Home Screen</strong> to play offline anytime.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="candy-btn mt-5 w-full rounded-2xl bg-gradient-to-b from-pink-500 to-rose-600 py-3 font-display text-base font-bold text-white shadow-md"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineToast: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-2xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode · Progress saves locally</span>
    </div>
  );
};
