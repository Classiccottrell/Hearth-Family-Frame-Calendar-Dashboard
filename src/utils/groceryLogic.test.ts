import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addGroceryItem,
  clearCheckedGroceries,
  formatKeepNoteExport,
  parseKeepNoteText,
  removeGroceryItem,
  toggleGroceryItem,
} from './groceryLogic';

test('parseKeepNoteText parses markdown checkboxes, bullets, aisles, and checked items', () => {
  const sample = `
Produce:
- [ ] Honeycrisp apples
- [x] Fresh basil
* Avocados

Dairy:
• Whole milk
[ ] Greek yogurt
  `;

  const items = parseKeepNoteText(sample);
  assert.equal(items.length, 5);
  // Active items sorted before checked items
  assert.equal(items[0].text, 'Honeycrisp apples');
  assert.equal(items[0].aisle, 'Produce');
  assert.equal(items[0].checked, false);

  const milk = items.find((i) => i.text === 'Whole milk');
  assert.equal(milk?.aisle, 'Dairy');
  assert.equal(milk?.checked, false);

  const basil = items.find((i) => i.text === 'Fresh basil');
  assert.equal(basil?.checked, true);
  assert.equal(items[items.length - 1].id, basil?.id);
});

test('addGroceryItem validates empty input and prevents active duplicates', () => {
  const emptyResult = addGroceryItem([], '   ');
  assert.ok(emptyResult.error);
  assert.equal(emptyResult.items.length, 0);

  const first = addGroceryItem([], 'Sourdough loaf', 'Bakery');
  assert.equal(first.error, undefined);
  assert.equal(first.items.length, 1);
  assert.equal(first.items[0].text, 'Sourdough loaf');

  const dup = addGroceryItem(first.items, 'sourdough loaf');
  assert.ok(dup.error);
  assert.equal(dup.items.length, 1);
});

test('toggleGroceryItem, removeGroceryItem, clearCheckedGroceries, and formatKeepNoteExport', () => {
  const { items } = addGroceryItem([], 'Eggs');
  const { items: withMilk } = addGroceryItem(items, 'Oat milk');

  const milkId = withMilk.find((i) => i.text === 'Oat milk')!.id;
  const toggled = toggleGroceryItem(withMilk, milkId);
  // Checked item moves to bottom
  assert.equal(toggled[0].text, 'Eggs');
  assert.equal(toggled[1].text, 'Oat milk');
  assert.equal(toggled[1].checked, true);

  const exported = formatKeepNoteExport(toggled);
  assert.equal(exported, '- [ ] Eggs\n- [x] Oat milk');

  const cleared = clearCheckedGroceries(toggled);
  assert.equal(cleared.length, 1);
  assert.equal(cleared[0].text, 'Eggs');

  const removed = removeGroceryItem(cleared, cleared[0].id);
  assert.equal(removed.length, 0);
});
