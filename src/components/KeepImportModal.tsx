import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { GroceryItem } from '../types/hearth';
import { formatKeepNoteExport, parseKeepNoteText } from '../utils/groceryLogic';

interface KeepImportModalProps {
  open: boolean;
  currentItems: GroceryItem[];
  onClose: () => void;
  onApply: (items: GroceryItem[], mode: 'replace' | 'merge') => void;
}

export const KeepImportModal: React.FC<KeepImportModalProps> = ({
  open,
  currentItems,
  onClose,
  onApply,
}) => {
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<'replace' | 'merge'>('replace');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRawText(formatKeepNoteExport(currentItems));
      setError(null);
    }
  }, [open, currentItems]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const previewItems = parseKeepNoteText(rawText, 'keep');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (previewItems.length === 0) {
      setError('Paste at least one grocery item to update the list.');
      return;
    }
    onApply(previewItems, mode);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="keep-import-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="keep-import-title"
              className="font-display text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9]"
            >
              Sync Google Keep Grocery Note
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6B655D] dark:text-[#A39E93]">
              Google restricts the direct Keep API to enterprise Workspace admins. Copy your
              shared Keep grocery checklist and paste it below to sync instantly onto your TV.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Keep Note import dialog"
            className="rounded-lg p-2 text-[#6B655D] hover:bg-[#F7F5F0] dark:text-[#A39E93] dark:hover:bg-[#242521]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="keep-note-textarea"
              className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
            >
              Keep Note Checklist (supports plain lines, bullets, or checkboxes)
            </label>
            <textarea
              id="keep-note-textarea"
              rows={8}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setError(null);
              }}
              placeholder={'Produce:\n- [ ] Honeycrisp apples\n- [ ] Baby spinach\n\nDairy:\n- [ ] Oat milk'}
              className="mt-1.5 w-full rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-[#F7F5F0] dark:bg-[#111210] p-3 font-mono-tabular text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] focus:border-[#2B4C7E] focus:outline-none"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2DDD3] dark:border-[#2A2B26] pt-4">
            <div className="flex items-center gap-2 rounded-lg bg-[#F7F5F0] dark:bg-[#111210] p-1">
              <button
                type="button"
                onClick={() => setMode('replace')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'replace'
                    ? 'bg-white dark:bg-[#242521] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                    : 'text-[#6B655D] dark:text-[#A39E93]'
                }`}
              >
                Replace List
              </button>
              <button
                type="button"
                onClick={() => setMode('merge')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'merge'
                    ? 'bg-white dark:bg-[#242521] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                    : 'text-[#6B655D] dark:text-[#A39E93]'
                }`}
              >
                Merge Items
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-[#6B655D] dark:text-[#A39E93] font-mono-tabular">
                {previewItems.length} parsed
              </span>
              <button
                type="submit"
                className="rounded-lg bg-[#3B6E5C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2F594A] whitespace-nowrap"
              >
                Save to Dashboard
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
