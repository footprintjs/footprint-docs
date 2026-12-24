/**
 * A kettle, for the cards that are hard to get right.
 *
 * @module kettle
 */

/** What a kettle is made of. */
export interface KettleOptions {
  /** How much goes in, in litres. */
  size: number;
  /** What it says. */
  label?: string;
}
/** A kettle. It has a constructor without words. */
export class Kettle {
  constructor(options: KettleOptions) { void options; }
  /** Heats it to **so many** degrees. See [the guide](https://a.dev) &copy; `a < b`. */
  heat(to: number): void { void to; }
}

/** Pours. */
export function pour(from: string): void;
/** Pours so much. */
export function pour(from: number, most: number): void;
export function pour(from: unknown, most?: number): void { void from; void most; }

/** One of two ways to say where it is. */
export function open(path: string): void;
export function open(url: URL): void;
export function open(where: unknown): void { void where; }

/** Takes its options apart. */
export function brew({ size }: KettleOptions): void { void size; }

/** Its options stand right in the brackets, and there must be some. */
export function steep(options: { minutes: number; milk?: boolean }): void { void options; }

/** Takes odd things. */
export function odd(field: keyof KettleOptions, id: `pot-${string}`, many: 1n, two: [string, number], is: (one: unknown) => one is string): void { void field; void id; void many; void two; void is; }

/** A value and a type with one name. */
export const Mode = { slow: 'slow', fast: 'fast' } as const;
export type Mode = (typeof Mode)[keyof typeof Mode];

/** It has a small letter, and it is a name. */
export const counter = 1;
/** Another kind of thing with the letters of a class. */
export function kettle(): Kettle { return new Kettle({ size: 1 }); }
