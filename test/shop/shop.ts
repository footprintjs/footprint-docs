/**
 * A shop, for the tests of the cards.
 *
 * @module
 */

/** How to try again. */
export interface RetryOptions {
  /** How often, with the first try. */
  readonly attempts: number;
  /** How long to wait between two tries, in ms. Without it, that is 0. */
  readonly waitMs?: number;
  /** Asked before each new try. */
  readonly again?: (error: Error) => boolean;
}
/** Who pays. */
export type Payer = 'guest' | 'member';
/** Ways to send, and there are too many of them for a line. */
export type Way = 'foot' | 'bike' | 'car' | 'train' | 'plane';

/** What stands on a receipt. */
export interface Receipt {
  /** What it cost. */
  total: number;
  /** Who paid. */
  payer?: Payer;
}

/** Gets every event. */
export interface Listener<Row extends object = object> {
  /** A thing was sold. */
  onSale?(sale: Receipt): void;
  /** The rows so far. */
  rows: readonly Row[];
}

/** A shop with a till. */
export class Shop {
  /** Opens it. */
  constructor(
    /** What it is called. */
    readonly name: string,
    /** The rules of the till. */
    options?: RetryOptions,
  ) { void options; }

  /**
   * Sells one thing. It waits for the bank, and tries again as told. The bank may say no.
   *
   * This paragraph is not on the card.
   *
   * @param what The thing.
   * @param options How to try again.
   */
  sell(what: string, options: RetryOptions): Receipt { return { total: what.length + options.attempts }; }

  /**
   * Sends some things.
   *
   * @param way How it goes.
   * @param things All of them.
   */
  send(way: Way = 'foot', ...things: readonly string[]): void { void way; void things; }
}

/**
 * Prints a receipt.
 *
 * @param receipt What stands on it.
 */
export function print<Extra extends object>(
  receipt: Receipt,
  look?: {
    /** Wide paper. */
    wide?: boolean;
    /** The ink. */
    ink: string;
  },
  extra?: Extra,
): string { return JSON.stringify([receipt, look, extra]); }
