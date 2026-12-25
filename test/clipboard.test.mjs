/** What the button does with the clipboard of a browser. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load, put } from '../src/starlight/clipboard.ts';

/** A clipboard that keeps what it gets, and says whether it got it at once or later. */
function browser({ takesPromise = true, refuses = false } = {}) {
  const kept = { at: 'later' };
  const keep = (text) => { if (refuses) throw new Error('not allowed'); kept.text = text; };
  class Item { constructor(parts) { this.parts = parts; } }
  const clipboard = {
    async write([{ parts }]) {
      kept.at = kept.isClick ? 'in the click' : 'later';
      if (!takesPromise) throw new TypeError('no promise');
      keep(await (await parts['text/plain']).text());
    },
    async writeText(text) { kept.by = 'writeText'; keep(text); },
  };
  return { kept, clipboard, Item };
}
const soon = (text) => new Promise((done) => setTimeout(done, 5, text));

test('the clipboard is asked inside of the click, before the text is there, because Safari allows it only then', async () => {
  const { kept, clipboard, Item } = browser();
  kept.isClick = true;
  const done = put(soon('# é\n'), clipboard, Item);
  kept.isClick = false;
  await done;
  assert.deepEqual([kept.at, kept.text, kept.by], ['in the click', '# é\n', undefined]);
});

test('a browser that takes no promise, or has no items, gets the text itself', async () => {
  const old = browser({ takesPromise: false });
  await put(soon('a'), old.clipboard, old.Item);
  assert.deepEqual([old.kept.text, old.kept.by], ['a', 'writeText']);
  const older = browser();
  await put(soon('a'), older.clipboard, undefined);
  assert.deepEqual([older.kept.text, older.kept.by], ['a', 'writeText']);
});

test('without the text, or without the permission, it says no, and nothing is copied', async () => {
  const { kept, clipboard, Item } = browser();
  await assert.rejects(put(Promise.reject(new Error('gone')), clipboard, Item), /gone/);
  assert.equal(kept.text, undefined);
  const closed = browser({ refuses: true });
  await assert.rejects(put(soon('a'), closed.clipboard, closed.Item), /not allowed/);
});

test('a page of HTML in place of the text is no text', async () => {
  const answer = (ok, type, text = 'a') => async () => ({ ok, headers: new Headers({ 'content-type': type }), text: async () => text });
  assert.equal(await load('/a.md', answer(true, 'text/markdown; charset=utf-8', '# a\n')), '# a\n');
  await assert.rejects(load('/a.md', answer(true, 'text/html; charset=utf-8')), /There is no text at \/a\.md/);
  await assert.rejects(load('/a.md', answer(false, 'text/plain')), /There is no text at \/a\.md/);
});
