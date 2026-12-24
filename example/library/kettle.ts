/**
 * Makes water hot.
 *
 * @module tea/kettle
 */

/** Heats water. */
export class Kettle {
  /** Is it hot now? */
  hot = false;
  /** Heats the water, and is done when it boils. */
  async boil(): Promise<void> {
    this.hot = true;
  }
}
