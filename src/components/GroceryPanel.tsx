import React, { useState } from 'react';
import { Check, FileText, Plus, Trash2 } from 'lucide-react';
import type { GroceryItem } from '../types/hearth';

interface GroceryPanelProps {
  items: GroceryItem[];
  sourceMode: 'keep' | 'tasks';
  taskListTitle?: string;
  validationError: string | null;
  onAddItem: (label: string) => void;
  onToggleItem: (item: GroceryItem) => void;
  onRemoveItem: (item: GroceryItem) => void;
  onClearChecked: () => void;
  onOpenKeepImport: () => void;
  onClearValidation: () => void;
}

export const GroceryPanel: React.FC<GroceryPanelProps> = ({
  items,
  sourceMode,
  taskListTitle,
  validationError,
  onAddItem,
  onToggleItem,
  onRemoveItem,
  onClearChecked,
  onOpenKeepImport,
  onClearValidation,
}) => {
  const [draft, setDraft] = useState('');

  const activeItems = items.filter((i) => !i.checked);
  const checkedItems = items.filter((i) => i.checked);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddItem(draft);
    if (draft.trim()) {
      setDraft('');
    }
  };

  return (
    <aside
      aria-label="Grocery list"
      className="flex flex-col rounded-xl border border-[#E2DDD3] dark:border-[#2A2B26] bg-[#FFFFFF] dark:bg-[#1A1B18] p-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#E2DDD3] dark:border-[#2A2B26] pb-3.5">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Groceries
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655D] dark:text-[#A39E93] whitespace-nowrap">
            <span>
              {sourceMode === 'tasks' && taskListTitle
                ? `Tasks · ${taskListTitle}`
                : 'Keep Note'}
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular">{activeItems.length} needed</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenKeepImport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] dark:border-[#363730] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F7F5F0] dark:hover:bg-[#242521] whitespace-nowrap shrink-0"
        >
          <FileText className="h-3.5 w-3.5" />
          Import Keep
        </button>
      </div>

      {/* Add Grocery Form */}
      <form onSubmit={handleSubmit} className="mt-4">
        <label htmlFor="grocery-add-input" className="sr-only">
          Add grocery item
        </label>
        <div className="flex items-center gap-2">
          <input
            id="grocery-add-input"
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (validationError) onClearValidation();
            }}
            placeholder="Add milk, sourdough, apples..."
            className="min-w-0 flex-1 rounded-lg border border-[#D6CEBE] dark:border-[#363730] bg-[#F7F5F0] dark:bg-[#111210] px-3 py-2 text-sm text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8C877C] focus:border-[#3B6E5C] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Add grocery item"
            className="inline-flex items-center gap-1 rounded-lg bg-[#3B6E5C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2F594A] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
        {validationError && (
          <p
            role="alert"
            className="mt-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]"
          >
            {validationError}
          </p>
        )}
      </form>

      {/* Active Items */}
      <div className="mt-4 flex-1">
        {items.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#6B655D] dark:text-[#A39E93]">
              Your grocery list is empty.
            </p>
            <button
              type="button"
              onClick={onOpenKeepImport}
              className="mt-3 text-xs font-medium text-[#2B4C7E] dark:text-[#8FB0E3] hover:underline"
            >
              Paste items from Google Keep
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#EFECE4] dark:divide-[#242521]" aria-label="Needed groceries">
            {activeItems.map((item) => (
              <li
                key={item.id}
                className="group flex items-center justify-between gap-2 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(item)}
                  aria-label={`Mark "${item.text}" as picked up`}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#3B6E5C] rounded"
                >
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border border-[#B8B0A0] dark:border-[#4A4C42] bg-white dark:bg-[#111210] transition-colors group-hover:border-[#3B6E5C]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                      {item.text}
                    </span>
                    {item.aisle && (
                      <span className="block text-[11px] text-[#78716C] dark:text-[#8C877C]">
                        {item.aisle}
                      </span>
                    )}
                  </span>
                </button>
                {item.source !== 'tasks' && (
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item)}
                    aria-label={`Delete "${item.text}"`}
                    className="rounded p-1.5 text-[#8C877C] opacity-70 hover:bg-[#F7F5F0] hover:text-[#1C1917] hover:opacity-100 dark:hover:bg-[#242521] dark:hover:text-[#F2EFE9]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* Checked Items */}
        {checkedItems.length > 0 && (
          <div className="mt-5 border-t border-[#E2DDD3] dark:border-[#2A2B26] pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#78716C] dark:text-[#8C877C]">
                In basket ({checkedItems.length})
              </span>
              {sourceMode !== 'tasks' && (
                <button
                  type="button"
                  onClick={onClearChecked}
                  className="text-xs font-medium text-[#6B655D] dark:text-[#A39E93] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:underline"
                >
                  Clear checked
                </button>
              )}
            </div>

            <ul className="mt-2 space-y-1.5" aria-label="Picked up groceries">
              {checkedItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-1"
                >
                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    aria-label={`Unmark "${item.text}"`}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left text-[#78716C] dark:text-[#969186]"
                  >
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border border-[#3B6E5C] bg-[#3B6E5C] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="truncate text-sm line-through">
                      {item.text}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
};
