import type { GroceryItem } from '../types/hearth';

export interface AddGroceryResult {
  items: GroceryItem[];
  error?: string;
}

function createId(prefix = 'g'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function parseKeepNoteText(
  rawText: string,
  source: GroceryItem['source'] = 'keep'
): GroceryItem[] {
  const lines = rawText.split(/\r?\n/);
  const parsed: GroceryItem[] = [];
  let currentAisle: string | undefined;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Detect optional section header like "Produce:" or "# Produce"
    if (/^[A-Za-z][A-Za-z0-9 &/-]{1,28}:$/.test(trimmed)) {
      currentAisle = trimmed.slice(0, -1).trim();
      continue;
    }
    if (/^#{1,3}\s+/.test(trimmed)) {
      currentAisle = trimmed.replace(/^#{1,3}\s+/, '').trim();
      continue;
    }

    let checked = false;
    let text = trimmed;

    // Markdown / Google Keep exported checklist syntax
    const checkedMatch = text.match(/^(?:[-*•]\s*)?\[[xX]\]\s*(.+)$/);
    const uncheckedMatch = text.match(/^(?:[-*•]\s*)?\[\s?\]\s*(.+)$/);
    const bulletMatch = text.match(/^[-*•□☐☑✓✔]\s*(.+)$/);

    if (checkedMatch) {
      checked = true;
      text = checkedMatch[1].trim();
    } else if (uncheckedMatch) {
      checked = false;
      text = uncheckedMatch[1].trim();
    } else if (bulletMatch) {
      checked = /^[☑✓✔]/.test(trimmed);
      text = bulletMatch[1].trim();
    }

    if (!text) continue;

    parsed.push({
      id: createId('keep'),
      text,
      checked,
      aisle: currentAisle,
      source,
    });
  }

  return sortGroceryItems(parsed);
}

export function addGroceryItem(
  items: GroceryItem[],
  rawLabel: string,
  aisle?: string,
  source: GroceryItem['source'] = 'local'
): AddGroceryResult {
  const cleaned = rawLabel.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return {
      items,
      error: 'Enter a grocery item before adding.',
    };
  }
  if (cleaned.length > 100) {
    return {
      items,
      error: 'Item name must be 100 characters or fewer.',
    };
  }

  const duplicate = items.find(
    (item) => item.text.toLowerCase() === cleaned.toLowerCase() && !item.checked
  );
  if (duplicate) {
    return {
      items,
      error: `"${cleaned}" is already on your active list.`,
    };
  }

  const newItem: GroceryItem = {
    id: createId('item'),
    text: cleaned,
    checked: false,
    aisle: aisle?.trim() || undefined,
    source,
  };

  return {
    items: sortGroceryItems([newItem, ...items]),
  };
}

export function toggleGroceryItem(items: GroceryItem[], id: string): GroceryItem[] {
  const updated = items.map((item) =>
    item.id === id ? { ...item, checked: !item.checked } : item
  );
  return sortGroceryItems(updated);
}

export function removeGroceryItem(items: GroceryItem[], id: string): GroceryItem[] {
  return items.filter((item) => item.id !== id);
}

export function clearCheckedGroceries(items: GroceryItem[]): GroceryItem[] {
  return items.filter((item) => !item.checked);
}

export function sortGroceryItems(items: GroceryItem[]): GroceryItem[] {
  const active = items.filter((item) => !item.checked);
  const completed = items.filter((item) => item.checked);
  return [...active, ...completed];
}

export function formatKeepNoteExport(items: GroceryItem[]): string {
  return sortGroceryItems(items)
    .map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`)
    .join('\n');
}
