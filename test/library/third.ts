/**
 * What people write in a comment, and what is easy to lose or to tell wrongly.
 *
 * @example Take one
 * ```ts
 * new Pot({ size: 1 });
 * ```
 * @see The door beside it.
 * @module
 */

/** The rules of a pot. */
export interface PotOptions {
  /** How much goes in. */
  size: number;
  /**
   * What is in it. It has a default of more than one line.
   *
   * @default
   * { front: 'tea',
   *   back: 'more <b>tea</b>' }
   */
  filling?: object;
  /**
   * It has a default that is a name.
   *
   * @defaultValue {@link LIMIT}
   */
  most?: number;
  /** A name with two ticks. */
  'a``b'?: string;
}
/** Where the tea stands. */
export const LIMIT = 3;
/** How many pots there are. It changes. */
export let count = 0;

/** A pot. */
export class Pot {
  /** Makes one. */
  constructor(
    /** What to make. */
    options: PotOptions,
  ) {
    count += options.size;
  }
  /** Only for a class that is made from this one. */
  protected warm(): void {}
  /** The same for a field. */
  protected lid = true;
  /** What it says. */
  get label(): string {
    return '';
  }
  set label(to: string | number) {
    void to;
  }
  /**
   * Pours.
   *
   * @see {@link Pot.warm}
   * @see [The guide](https://a.dev/guide)
   * @privateRemarks Nobody sees this.
   * @remarks
   * - First this.
   * - Then that.
   */
  pour(): void {}
}

/** How strong it is. */
export type Strength =
  /** For the evening. */
  | 'weak'
  /** For the morning. */
  | 'strong';

/** What it says about the pots, each with its name. */
export interface Shelf {
  /** One pot. */
  readonly [name: string]: { size: number };
}

/**
 * It takes its options apart.
 *
 * @param size How much.
 * @param html What it says when there is none.
 */
export function brew({ size }: PotOptions, html = '`<img src=x>`'): void {
  void size;
  void html;
}
/**
 * The type of its options has a page of its own.
 *
 * @param options What to make.
 * @param options.size Here at least 2.
 */
export function serve(options: PotOptions): void {
  void options;
}
/**
 * Closes it with `--force`. The end is missing here:
 *
 * ```ts
 * close();
 */
export function close(): void {}
/** Code that stands to the right.
 *
 *     Map<string, number>
 */
export type Right = string;

/**
 * Warms a pot.
 *
 * @param pot Which one.
 */
export function warm(pot: string): void;
/**
 * Warms many of them.
 *
 * @beta
 * @deprecated One after the other is better.
 * @param pot All of them.
 */
export function warm(pot: string[]): void;
export function warm(pot: unknown): void {
  void pot;
}
/**
 * Cools it. It has words for each way, and one of them twice.
 *
 * @deprecated
 */
export function cool(pot: string): void;
/** Cools it a little. */
export function cool(pot: string, by: number): void;
/**
 * Cools it. It has words for each way, and one of them twice.
 *
 * @deprecated
 */
export function cool(pot: string, by: string): void;
export function cool(pot: unknown, by?: unknown): void {
  void pot;
  void by;
}
/** **Never leave it. It gets hot.** Turn it off first. */
export function leave(): void {}
/**
 * Nobody makes one like this any more.
 *
 * @deprecated
 */
export type Old = string;
