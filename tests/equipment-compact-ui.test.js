import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function source(path) {
  return readFile(new URL(`../${path}`, import.meta.url), 'utf8');
}

test('equipment compact UI uses progressive disclosure and preserves visible comparison deltas', async () => {
  const text = await source('js/patches/equipmentCompactUi.js');
  assert.match(text, /ui-detail-disclosure/);
  assert.match(text, /性能・Affix・固有効果/);
  assert.match(text, /\.compare-line/);
  assert.match(text, /equip-compact-compare/);
  assert.match(text, /data-action/);
});

test('equipment compaction is loaded through the UI foundation chain', async () => {
  const home = await source('js/patches/homeNavigation.js');
  assert.match(home, /import '\.\/equipmentCompactUi\.js';/);
});

test('equipment compact CSS keeps inventory and paperdoll dense on mobile', async () => {
  const css = await source('css/equipmentCompact.css');
  assert.match(css, /equip-compact-card/);
  assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:390px\)/);
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('equipment search preserves equipped rows, normalizes names and avoids repeat writes', async () => {
  const previous = globalThis.document;
  let updateEquipmentSearch;
  try {
    globalThis.document = { querySelector: () => ({}), getElementById: () => null };
    ({ updateEquipmentSearch } = await import('../js/patches/equipmentCompactUi.js'));
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
  let writes = 0;
  const rows = ['Ａ級の剣', '銅の剣'].map(textContent => ({
    hidden: false,
    querySelector: () => ({ textContent }),
    hasAttribute() { return this.hidden; },
    toggleAttribute(name, value) {
      assert.equal(name, 'data-search-miss');
      writes++;
      this.hidden = value;
    },
  }));
  const input = { value: ' a級 ' };
  const output = {};
  const bar = { querySelector: key => key === 'input' ? input : output };
  const picker = {
    parentElement: { querySelector: () => bar },
    querySelectorAll(selector) {
      assert.match(selector, /:not\(.equipped\)/);
      return rows;
    },
  };
  updateEquipmentSearch(picker);
  updateEquipmentSearch(picker);
  assert.equal(writes, 1);
  assert.deepEqual(rows.map(r => r.hidden), [false, true]);
  assert.equal(output.textContent, '1 / 2件');
  input.value = '槍';
  updateEquipmentSearch(picker);
  assert.equal(output.textContent, '0 / 2件');
  input.value = '';
  updateEquipmentSearch(picker);
  assert.deepEqual(rows.map(r => r.hidden), [false, false]);
  assert.equal(output.textContent, '2 / 2件');
});
