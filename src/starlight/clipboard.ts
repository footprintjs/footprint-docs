/** Puts a text into the clipboard that is still on its way. */

export interface Clipboard {
  write?(items: readonly object[]): Promise<void>;
  writeText(text: string): Promise<void>;
}
export type Item = new (parts: Record<string, Promise<Blob>>) => object;

/**
 * Safari lets a page copy only while it handles the click, and a text that must be loaded comes later. So the clipboard gets the
 * promise of the text. A browser that takes no promise gets the text itself, when it is there.
 */
export async function put(text: Promise<string>, clipboard: Clipboard, Item?: Item): Promise<void> {
  if (Item && clipboard.write) {
    const letters = text.then((one) => new Blob([one], { type: 'text/plain' }));
    // Whoever does not wait for it would get an error of a promise that nobody hears.
    letters.catch(() => {});
    try {
      return await clipboard.write([new Item({ 'text/plain': letters })]);
    } catch {
      // No text, or no promise taken: the next line knows which one it was.
    }
  }
  await clipboard.writeText(await text);
}

/** The text at this address. A host that has none may send its page for lost visitors, and that is not the text. */
export async function load(address: string, get: typeof fetch = fetch): Promise<string> {
  const answer = await get(address);
  if (!answer.ok || /\bhtml\b/.test(answer.headers.get('content-type') ?? '')) throw new Error(`There is no text at ${address}.`);
  return answer.text();
}
