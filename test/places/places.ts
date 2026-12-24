/**
 * mark001 the comment of a door.
 *
 * mark002 its second paragraph.
 *
 * @remarks mark003
 * @example mark004 a title
 * ```ts
 * mark005();
 * ```
 * @deprecated mark006
 * @see mark007
 * @beta
 * @module places
 */

/** mark010 a union. */
export type Shade =
  /** mark011 */
  | 'dark'
  /** mark012 */
  | 'light';

/**
 * mark020 a type that is a function.
 *
 * @typeParam T mark021
 * @param a mark022
 * @returns mark023
 * @throws mark024
 * @example mark025
 * ```ts
 * mark026
 * ```
 */
export type Fun<T> = (
  /** mark027 */
  a: T,
  b: {
    /** mark028 */
    c: number;
  }
) => {
  /** mark029 */
  r: string;
};

/** mark030 an interface. */
export interface Face {
  /**
   * mark031 it can be called.
   * @param x mark032
   */
  (x: string): string;
  /**
   * mark033 it can be made.
   * @param y mark034
   */
  new (y: string): Face;
  /** mark035 any name. */
  readonly [any: string]: unknown;
  /**
   * mark036 a method.
   * @param z mark037
   * @returns mark038
   */
  m(z: string): string;
  nested: {
    /** mark039 */
    [any: string]: {
      /** mark040 */
      v: number;
    };
  };
  maker: {
    /** mark041 */
    new (
      /** mark042 */
      q: string
    ): string;
  };
  /**
   * mark043 a field with a function.
   * @param w mark044
   * @returns mark045
   */
  fn: (w: string) => string;
  /** mark046 */
  maybe?(a: string): void;
  inList: Array<{
    /** mark047 */
    x: 1;
  }>;
  inMap: Map<
    string,
    {
      /** mark048 */
      x: 1;
    }
  >;
  inTuple: [
    a: {
      /** mark049 */
      x: 1;
    }
  ];
  inPromise: Promise<{
    /** mark050 */
    x: 1;
    y: {
      /** mark051 */
      z: 1;
    };
  }>;
  /**
   * mark052 a field with a type that has a name.
   * @param a mark053
   * @returns mark054
   */
  known: Alias;
  /**
   * mark055 a function or nothing.
   * @param a mark056
   * @returns mark057
   */
  either: ((a: string) => string) | false;
}

/**
 * mark060 a class.
 * @typeParam T mark061
 */
export class Kind<T> {
  /**
   * mark062 the constructor.
   * @param a mark063
   * @throws mark064
   */
  constructor(a: {
    /** mark065 */
    f: 1;
  }) {
    void a;
  }
  /**
   * mark066 a getter.
   * @returns mark067
   * @throws mark068
   */
  get g(): number {
    return 1;
  }
  /**
   * mark069 a setter.
   * @param v mark070
   */
  set g(v: number) {
    void v;
  }
  /**
   * mark071 a method.
   * @typeParam U mark072
   * @param u mark073
   * @returns mark074
   * @throws mark075
   * @example mark076
   * @remarks mark077
   * @defaultValue mark078
   */
  m<U>(u: U): {
    /** mark079 */
    r: 1;
  } {
    void u;
    return { r: 1 };
  }
  /**
   * mark080 a field.
   * @defaultValue mark081
   * @see mark082
   * @see mark083
   */
  p = 1;
  /**
   * mark084 an arrow.
   * @param a mark085
   * @returns mark086
   */
  arrow = (a: string): string => a;
}

/**
 * mark090 an enum.
 * @remarks mark091
 */
export enum Level {
  /**
   * mark092
   * @deprecated mark093
   * @remarks mark094
   * @example mark095
   */
  low,
}

/** mark100 an object. */
export const obj = {
  /** mark101 */
  a: 1,
  /**
   * mark102
   * @param x mark103
   * @returns mark104
   */
  f(x: string): string {
    return x;
  },
  /** mark105 */
  g: {
    /** mark106 */
    h: 1,
  },
};

/**
 * mark110 options that stand right there.
 * @param o mark111
 * @param o.a mark112
 * @param o.b mark113
 */
export function opt(o: { a: string; b: number }): void {
  void o;
}
export interface Named {
  a: string;
}
/**
 * mark120 options with a type that has a name.
 * @param o mark121
 * @param o.a mark122
 */
export function opt2(o: Named): void {
  void o;
}

/** mark130 an object. */
export type Obj = {
  /** mark131 */
  a: string;
  /**
   * mark132
   * @default mark133
   */
  b?: number;
  /**
   * mark134
   * @param q mark135
   */
  m(q: string): void;
};
/** mark140 two in one. */
export type Inter = Named & {
  /** mark141 */
  z: 1;
};
/** mark150 one of two. */
export type Cond<T> = T extends string
  ? {
      /** mark151 */
      a: 1;
    }
  : {
      /** mark152 */
      b: 1;
    };
/** mark160 a type made of another one. */
export type Mapped = {
  /** mark161 */
  [Key in 'a' | 'b']: {
    /** mark162 */
    v: Key;
  };
};

/** mark170 a child. */
export class Child extends Kind<string> {
  /** mark171 */
  constructor() {
    super({ f: 1 });
  }
  /** mark172 */
  override m<U>(u: U): { r: 1 } {
    void u;
    return { r: 1 };
  }
}

/**
 * mark180 one way to call it.
 * @param a mark181
 * @returns mark182
 */
export function ways(a: string): string;
/**
 * mark183 another way.
 * @param a mark184
 * @returns mark185
 * @example mark186
 */
export function ways(a: number): number;
export function ways(a: unknown): unknown {
  return a;
}

/**
 * mark190 a function that takes one.
 * @experimental
 */
export function gen<
  /** mark191 */
  T
>(
  back: (
    /** mark192 */
    error: Error,
    /** mark193 */
    ok: {
      /** mark194 */
      v: T;
    }
  ) => void
): (
  /** mark195 */
  stop: boolean
) => void {
  void back;
  return () => {};
}

/**
 * mark200
 * @privateRemarks mark201
 * @todo mark202
 * @author mark203
 * @since mark204
 * @version mark205
 * @summary mark206
 */
export function tags(): void {}

/**
 * mark210 an arrow.
 * @param a mark211
 */
export const arrow = (
  a: string,
  {
    b = 'x',
  }: {
    /** mark212 */
    b?: string;
  } = {}
): void => {
  void a;
  void b;
};
/** mark220 it can be called, and it has a field. */
export const both: {
  /** mark221 */
  (a: string): void;
  /** mark222 */
  extra: number;
} = Object.assign(() => {}, { extra: 1 });

/**
 * mark230
 * @param a mark231
 * @returns mark232
 */
export type Alias = (a: string) => string;
/**
 * mark240 its type has a name.
 * @param a mark241
 * @returns mark242
 */
export const five: Alias = (a) => a;
type Hidden = (a: string) => string;
/**
 * mark250 its type has a name that no door hands out.
 * @param a mark251
 * @returns mark252
 */
export const four: Hidden = (a) => a;
/**
 * mark260 taken apart right there.
 * @param options mark261
 * @param options.b mark262
 */
export const six = ({ b = 'x' }: { b?: string } = {}): void => {
  void b;
};
/**
 * mark270 two ways.
 * @param x mark271
 */
export const over: { (x: string): string; (x: number): number } = <X>(x: X): X => x;

/** mark280 its letter has a default. */
export interface Boxed<
  T = {
    /** mark281 */
    a: 1;
  },
> {
  /** mark282 */
  t: T;
}
/** mark290 the names of its fields are made. */
export type Renamed = {
  [Key in 'a' as Extract<
    Key,
    {
      /** mark291 */
      x: 1;
    }
  >]: Key;
};
