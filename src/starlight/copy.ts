/** The button of CopyForAgent.astro at work. */
import { load, put, type Clipboard, type Item } from './clipboard.ts';

/** So long it says that the text is copied, in milliseconds. */
const SAID = 5000;

class CopyForAgent extends HTMLElement {
  #back: ReturnType<typeof setTimeout> | undefined;

  connectedCallback() {
    const [button, link, status] = [this.querySelector('button')!, this.querySelector('a')!, this.querySelector('[role=status]')!];
    const [name, { copied, failed }] = [button.querySelector('span')!, this.dataset as { copied: string; failed: string }];
    const label = name.textContent;
    const say = (seen: string | null, heard = '') => { name.textContent = seen; status.textContent = heard; };
    button.onclick = async () => {
      clearTimeout(this.#back);
      try {
        await put(load(link.href), navigator.clipboard as Clipboard, globalThis.ClipboardItem as Item | undefined);
        say(copied, copied);
        this.#back = setTimeout(say, SAID, label);
      } catch {
        // The link has the same text, to be copied by hand.
        [button.hidden, link.hidden, link.textContent] = [true, false, failed];
        link.focus();
      }
    };
  }
}
if (!customElements.get('copy-for-agent')) customElements.define('copy-for-agent', CopyForAgent);
