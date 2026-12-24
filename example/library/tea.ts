/**
 * Makes tea.
 *
 * @module tea
 */
import type { Kettle } from './kettle';

/** How a cup is made. */
export interface BrewOptions {
  /** How long the leaves stay in the water. */
  readonly minutes: number;
  /** What goes into the cup besides tea. Without it, that is nothing. */
  readonly add?: 'milk' | 'lemon';
  /** Called when the cup is ready. */
  readonly onReady?: (cup: Cup) => void;
}
/** What you get. */
export interface Cup {
  /** The leaves that are in it. */
  readonly leaves: string;
}
/**
 * Makes one cup. It waits until the {@link Kettle} is hot.
 *
 * @example
 * ```ts
 * const cup = await brew('assam', { minutes: 4 });
 * ```
 *
 * @param leaves Which tea.
 * @param options How it is made.
 */
export async function brew(leaves: string, options: BrewOptions, kettle?: Kettle): Promise<Cup> {
  await kettle?.boil();
  const cup = { leaves };
  options.onReady?.(cup);
  return cup;
}
