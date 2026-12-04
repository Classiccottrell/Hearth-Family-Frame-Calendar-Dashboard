import React, { useEffect } from 'react';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm Update',
  cancelLabel = 'Cancel',
  isSubmitting = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isSubmitting, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6 shadow-lg">
        <h2
          id="confirm-modal-title"
          className="font-display text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9]"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A39E93]">
          {description}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-[#D6CEBE] dark:border-[#363730] px-4 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F7F5F0] dark:hover:bg-[#242521] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="rounded-lg bg-[#2B4C7E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#223D66] disabled:opacity-50"
          >
            {isSubmitting ? 'Updating...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
