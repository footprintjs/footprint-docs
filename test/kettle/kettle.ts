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

/** What a pot is made of: a kettle, and what it has besides. */
export type PotOptions = KettleOptions & {
  /** What it is closed with. */
  lid: string;
};
/** It has no fields. */
export type Size = 'small' | 'big';

/** Some of the options are enough. */
export function change(options: Partial<KettleOptions>): void { void options; }
/** A label is enough. */
export function find(kettle: string | KettleOptions): void { void kettle; }
/** A name is enough here too. */
export function look(where: string | { path: string }): void { void where; }
/** One of two objects. */
export function fill(by: { kind: 'tin'; tin: string } | { kind: 'bag'; bag: string }): void { void by; }
/** It gives the options, and takes none. */
export function each(tell: (options: KettleOptions) => void): void { void tell; }
/** Its options have a letter. */
export function keep<T extends KettleOptions>(options: T): T { return options; }
/** Many at once, and nobody changes them. */
export function all(kettles: readonly Readonly<KettleOptions>[]): void { void kettles; }
/** All of a pot. */
export function pot(options: PotOptions, size: Size): void { void options; void size; }
/** It knows whose it is. */
export function own(this: Kettle, to: number): void { void this; void to; }
/** A part of a pot, and a part of a kettle. */
export type LidOptions = Pick<PotOptions, 'lid'> & Omit<KettleOptions, 'label'>;
/** It closes one. */
export function close(options: LidOptions): void { void options; }
/** It wants to hear about the options, also when there are none. Two of its objects know how to stop. */
export function boil(options: KettleOptions | undefined, end: { stop(): void; at: number } | { stop: boolean }): void { void options; void end; }
/** A letter that says its own name. */
export function nest<T extends readonly T[]>(all: T): void { void all; }

/** It names itself. */
export type Leaf = string | Leaf[];
/** Two that name each other. */
export type Black = 'black' | Green[];
export type Green = 'green' | Black[];
/** Leaves in leaves. */
export function stir(leaf: Leaf, ...teas: Black[]): void { void leaf; void teas; }
/** Its fields have the type of a field of a letter, and one has the name of the field that it is about. */
export interface Lid<T extends KettleOptions, U extends T, V> {
  size: 'big';
  label: T['label'];
  first: T['size'];
  second: U['size'];
  third: V[keyof V];
}
/** Two names with a letter T, and they are not the same one. */
export type Cup<T> = T | number;
export function sip<T extends 'tea'>(much: Cup<T[]>): void { void much; }
/** The same in a class. */
export class Spout<E extends KettleOptions> {
  size?: E['size'];
  /** Tells how much. */
  flow(size: E['size']): void { void size; }
}
