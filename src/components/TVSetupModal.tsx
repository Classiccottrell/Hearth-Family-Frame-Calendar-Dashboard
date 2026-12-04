import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Maximize2, Tv, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TVSetupModalProps {
  open: boolean;
  onClose: () => void;
  onEnterFullscreen: () => void;
}

export const TVSetupModal: React.FC<TVSetupModalProps> = ({
  open,
  onClose,
  onEnterFullscreen,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin + '/' : 'https://localhost:3000/';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tv-setup-title"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6 lg:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2DDD3] dark:border-[#2A2B26] pb-4">
          <div>
            <h2
              id="tv-setup-title"
              className="font-display text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9]"
            >
              Samsung Frame TV &amp; Chromecast Setup
            </h2>
            <p className="mt-1 text-sm text-[#6B655D] dark:text-[#A39E93]">
              Install Hearth as a standalone Chrome app or cast directly to your Frame TV in under a minute.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close TV setup guide"
            className="rounded-lg p-2 text-[#6B655D] hover:bg-[#F7F5F0] dark:text-[#A39E93] dark:hover:bg-[#242521]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr] items-start">
          {/* QR Code Handoff */}
          <div className="flex flex-col items-center rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#F7F5F0] dark:bg-[#111210] p-4 text-center">
            <div className="rounded-lg bg-white p-3">
              <QRCodeSVG
                value={currentUrl}
                size={148}
                bgColor="#FFFFFF"
                fgColor="#1C1917"
                level="M"
              />
            </div>
            <p className="mt-3 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Scan with Phone
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B655D] dark:text-[#A39E93]">
              Open on SmartThings or Cast
            </p>
          </div>

          {/* 3 Simple Installation Paths */}
          <div className="space-y-4">
            <div className="rounded-lg border border-[#E2DDD3] dark:border-[#2A2B26] p-4">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                01. Install as a Chrome App (Recommended for Cast &amp; Desktop)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#A39E93]">
                Installing Hearth as a standalone Chrome app removes browser toolbars and caches fonts and artworks offline.
                {isIOS && ' On iPhone/iPad Safari, tap Share then "Add to Home Screen".'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {isInstallable && !isInstalled && (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2B4C7E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#223D66] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Install Chrome App
                  </button>
                )}
                {isInstalled && (
                  <span className="text-xs font-medium text-[#3B6E5C] dark:text-[#7EB8A2]">
                    Running as installed standalone app
                  </span>
                )}
                {!isInstallable && !isInstalled && (
                  <span className="text-xs text-[#6B655D] dark:text-[#A39E93]">
                    In Chrome, click the install icon in the address bar or menu &rarr; Cast, save, and share &rarr; Install page as app.
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#E2DDD3] dark:border-[#2A2B26] p-4">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                02. Samsung Frame TV (Built-in Browser)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#A39E93]">
                Open the <strong>Internet</strong> app on your Samsung Frame TV (or send this link via the Samsung SmartThings app on your phone), sign in once with Google, bookmark the page, and press <strong>TV Fullscreen</strong> for a frameless gallery display.
              </p>
            </div>

            <div className="rounded-lg border border-[#E2DDD3] dark:border-[#2A2B26] p-4">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                03. Chromecast / Google TV
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#A39E93]">
                From Chrome on any laptop, choose <strong>Cast &rarr; Cast tab</strong> and pick your Frame TV Chromecast. Or open this URL in your Google TV browser and pin it to your TV Home row.
              </p>
            </div>
          </div>
        </div>

        {/* URL Copy + Fullscreen Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DDD3] dark:border-[#2A2B26] pt-4">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <input
              type="text"
              readOnly
              aria-label="Dashboard TV URL"
              value={currentUrl}
              className="w-full max-w-sm truncate rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-[#F7F5F0] dark:bg-[#111210] px-3 py-2 font-mono-tabular text-xs text-[#57534E] dark:text-[#A39E93]"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] px-3 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F7F5F0] dark:hover:bg-[#242521] whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#3B6E5C]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onEnterFullscreen();
              onClose();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] dark:bg-[#F2EFE9] px-4 py-2 text-xs font-semibold text-[#F7F5F0] dark:text-[#111210] hover:bg-[#332E2A] dark:hover:bg-[#E2DDD3] whitespace-nowrap"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <Tv className="h-3.5 w-3.5" />
            Enter TV Fullscreen
          </button>
        </div>
      </div>
    </div>
  );
};
