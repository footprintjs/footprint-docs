# first

A library that has every shape once. The pages made from it are in `expected.md`.

## Functions

- [`attempt()`](/first/functions/attempt/) Tries it until it works.
- [`isPolicy()`](/first/functions/isPolicy/)
- [`make()`](/first/functions/make/) Returns `Runner`.
- [`mustBe()`](/first/functions/mustBe/) Stops when it is not one.
- [`read()`](/first/functions/read/) One text.
- [`runner()`](/first/functions/runner/) Another thing than `Runner`.
- [`takes()`](/first/functions/takes/)

## Classes

- [`Base`](/first/classes/Base/) Runs things.
- [`Runner`](/first/classes/Runner/) Runs things by a `Policy`.
- [`Shown`](/first/classes/Shown/)

## Types

- [`Both`](/first/types/Both/) Two ways to call it.
- [`Closable`](/first/interfaces/Closable/) A thing that can be closed.
- [`Counts`](/first/types/Counts/)
- [`Handler`](/first/types/Handler/)
- [`Loose`](/first/types/Loose/)
- [`Maker`](/first/types/Maker/) What can be made with `new`.
- [`Mixed`](/first/types/Mixed/)
- [`Odd`](/first/types/Odd/) Not a type of the JavaScript of TypeDoc: `Map<string>` &amp; more.
- [`Outcome`](/first/enums/Outcome/) How it went.
- [`Outside`](/first/types/Outside/) The code has another name for it inside.
- [`Pair`](/first/types/Pair/)
- [`Parts`](/first/types/Parts/)
- [`Policy`](/first/interfaces/Policy/) The rules of a try.
- [`Schema`](/first/interfaces/Schema/) What JSON can say about a value.
- [`Whole`](/first/types/Whole/)

## Values

- [`LIMIT`](/first/variables/LIMIT/)
- [`words`](/first/variables/words/) The words.

---

# second

The door beside it.

## Functions

- [`runner()`](/first/functions/runner/) Another thing than `Runner`. Its home is `first`.

## Classes

- [`Engine`](/first/classes/Runner/) Runs things by a `Policy`. Its home is `first`, where its name is `Runner`.

## Types

- [`Policy`](/first/interfaces/Policy/) The rules of a try. Its home is `first`.

## Values

- [`defaults`](/second/variables/defaults/) It takes what another door has.

---

# third

What people write in a comment, and what is easy to lose or to tell wrongly.

**See also:** The door beside it.

## Example

**Take one**

```ts
new Pot({ size: 1 });
```

## Functions

- [`brew()`](/third/functions/brew/) It takes its options apart.
- [`close()`](/third/functions/close/) Closes it with `--force`.
- [`cool()`](/third/functions/cool/) Cools it.
- [`leave()`](/third/functions/leave/) **Never leave it. It gets hot.** Turn it off first.
- [`serve()`](/third/functions/serve/) The type of its options has a page of its own.
- [`warm()`](/third/functions/warm/) Warms a pot.

## Classes

- [`Pot`](/third/classes/Pot/) A pot.

## Types

- [`Old`](/third/types/Old/) Nobody makes one like this any more.
- [`PotOptions`](/third/interfaces/PotOptions/) The rules of a pot.
- [`Right`](/third/types/Right/) Code that stands to the right.
- [`Shelf`](/third/interfaces/Shelf/) What it says about the pots, each with its name.
- [`Strength`](/third/types/Strength/) How strong it is.

## Values

- [`count`](/third/variables/count/) How many pots there are.
- [`LIMIT`](/third/variables/LIMIT/) Where the tea stands.

---

# Outcome

Type from `first`

How it went.

```ts
import { Outcome } from 'first';
```

## Values

### `Failed`

`'failed'`

### `Ok`

`'ok'`

It worked.

In the code: [first.ts](/code/first.ts)

---

# Base

Class from `first`

Runs things.

```ts
import { Base } from 'first';
```

## Definition

```ts
abstract class Base
```

## Constructor

### `new Base()`

```ts
new Base(): Base
```

## Methods

### `run()`

```ts
run(): string
```

Runs one.

### `stop()`

```ts
abstract stop(): void
```

Each one stops in its own way.

In the code: [first.ts](/code/first.ts)

---

# Runner

Class from `first`

Runs things by a [`Policy`](/first/interfaces/Policy/).

```ts
import { Runner } from 'first';
```

Also from [`second`](/second/), where its name is `Engine`.

It keeps nothing between two runs.

## Example

```ts
new Runner({ times: 2, report: {} }).run();
```

## Definition

```ts
class Runner<T extends string = string>
  extends Base
  implements Closable
```

- `T`: `string` (type parameter). What a run gives.

## Constructor

### `new Runner()`

```ts
new Runner<T extends string = string>(
  policy: Policy,
  first?: T,
): Runner<T>
```

- `T`: `string` (type parameter). What a run gives.
- `policy`: `Policy`. The rules.

## Methods

### `close()`

```ts
close(): void
```

### `start()`

```ts
start(): number
```

**Deprecated:** Use [`Base.run`](/first/classes/Base/#run).

**Returns:** How fast it is.

**Throws:** When it is closed.

### `stop()`

```ts
stop(): void
```

Each one stops in its own way.

### `forTest()`

```ts
static forTest(policy?: Policy): Runner
```

Makes one for a test.

## Properties

### `note`

`string` (optional)

### `policy`

`Policy` (read only)

### `state`

`'idle' | 'running'` (starts as `'idle'`)

Where it is now.

### `count`

`number` (static, starts as `0`)

How many there are.

### `left`

`number` (read only)

How many are left.

### `speed`

`number` (write only)

From 1 to 10.

## Inherited

From [`Base`](/first/classes/Base/): [`run`](/first/classes/Base/#run).

Not the same: the function [`runner()`](/first/functions/runner/).

In the code: [first.ts](/code/first.ts)

---

# Shown

Class from `first`

```ts
import { Shown } from 'first';
```

## Definition

```ts
class Shown extends Hidden
```

## Constructor

### `new Shown()`

```ts
new Shown(): Shown
```

## Properties

### `kept`

`boolean` (starts as `true`)

From a class that no door hands out.

In the code: [first.ts](/code/first.ts)

---

# Closable

Type from `first`

A thing that can be closed.

```ts
import type { Closable } from 'first';
```

## Methods

### `close()`

```ts
close(): void
```

In the code: [first.ts](/code/first.ts)

---

# Policy

Type from `first`

The rules of a try.

```ts
import type { Policy } from 'first';
```

Also from [`second`](/second/).

## Methods

### `before()`

```ts
before?(attempt: number): boolean
```

Asked before each try.

## Properties

### `max-wait`

`number` (optional)

A quoted name.

### `report`

`{ onError?: (error: Error) => void }`

- `report.onError`: `(error: Error) => void` (optional). Told of each error.

### `times`

`number` (read only)

At least 1.

### `wait`

`number` (optional, default `100`)

How long to wait, in ms.

**See also:** [`Policy.times`](/first/interfaces/Policy/#times)

In the code: [first.ts](/code/first.ts)

---

# Schema

Type from `first`

What JSON can say about a value.

```ts
import type { Schema } from 'first';
```

## Definition

```ts
interface Schema
```

It may have other properties too:

```ts
[key: string]: unknown
```

Whatever else the standard has.

## Properties

### `type`

`string` (optional)

In the code: [first.ts](/code/first.ts)

---

# Both

Type from `first`

Two ways to call it.

```ts
import type { Both } from 'first';
```

## Definition

```ts
type Both = {
  (one: string): string;
  (one: number, two: number): number;
}
```

## Parameters

- `one`: `string` or `number`
- `two`: `number` (optional)

## Returns

`string` or `number`

In the code: [first.ts](/code/first.ts)

---

# Counts

Type from `first`

```ts
import type { Counts } from 'first';
```

## Definition

```ts
type Counts = { [name: string]: number; total: number }[]
```

In the code: [first.ts](/code/first.ts)

---

# Handler

Type from `first`

```ts
import type { Handler } from 'first';
```

## Definition

```ts
type Handler = (error: Error, again: () => void) =>
  | void
  | Promise<void>
```

## Parameters

- `error`: `Error`
- `again`: `() => void`

## Returns

`void | Promise<void>`

In the code: [first.ts](/code/first.ts)

---

# Loose

Type from `first`

```ts
import type { Loose } from 'first';
```

## Definition

```ts
type Loose = [
  (string | undefined) extends unknown ? 1 : 2,
  (() => void)[],
  keyof (Policy | Schema),
]
```

In the code: [first.ts](/code/first.ts)

---

# Maker

Type from `first`

What can be made with `new`.

```ts
import type { Maker } from 'first';
```

## Definition

```ts
type Maker<in out T extends object>
new (policy: Policy): T
```

## Parameters

- `policy`: `Policy`

## Returns

`T`

## Properties

### `label`

`string` (read only)

In the code: [first.ts](/code/first.ts)

---

# Mixed

Type from `first`

```ts
import type { Mixed } from 'first';
```

## Definition

```ts
type Mixed =
  | (string | -1n | 'it\'s')[]
  | typeof words
  | Policy['report']
  | Promise<Record<string, { a: 1 }>>
```

In the code: [first.ts](/code/first.ts)

---

# Odd

Type from `first`

Not a type of the JavaScript of TypeDoc: `Map<string>` &amp; more. It has <b>no</b> style.

**A title of its own**

```ts
import type { Odd } from 'first';
```

**Beta.**

**Since:** 2.0

## Definition

```ts
type Odd = string
```

In the code: [first.ts](/code/first.ts)

---

# Outside

Type from `first`

The code has another name for it inside.

```ts
import type { Outside } from 'first';
```

## Properties

### `a`

`Policy`

In the code: [first.ts](/code/first.ts)

---

# Pair

Type from `first`

```ts
import type { Pair } from 'first';
```

## Definition

```ts
type Pair = readonly [
  first: string,
  second?: number,
  rest: bigint[],
]
```

In the code: [first.ts](/code/first.ts)

---

# Parts

Type from `first`

```ts
import type { Parts } from 'first';
```

## Definition

```ts
type Parts<T> = T extends (infer One extends string)[]
  ? One
  : T extends { a: infer A } ? A | null : never
```

In the code: [first.ts](/code/first.ts)

---

# Whole

Type from `first`

```ts
import type { Whole } from 'first';
```

## Definition

```ts
type Whole<T> = {
  -readonly [K in keyof T as `get-${string
    & K}`]-?: () => T[K];
}
```

In the code: [first.ts](/code/first.ts)

---

# LIMIT

Value from `first`

```ts
import { LIMIT } from 'first';
```

## Definition

```ts
const LIMIT: 10
```

In the code: [first.ts](/code/first.ts)

---

# words

Value from `first`

The words.

```ts
import { words } from 'first';
```

## Properties

### `add`

`(a: number, b: number) => number` (read only)

Adds two.

### `hello`

`'hello'` (read only)

Said first.

In the code: [first.ts](/code/first.ts)

---

# attempt()

Function from `first`

Tries it until it works.

```ts
import { attempt } from 'first';
```

## Definition

```ts
attempt<const T>(
  job: (signal: AbortSignal) => Promise<T>,
  options?: { times?: number; readonly wait: number },
  ...rest: string[],
): Promise<T>
```

## Parameters

- `job`: `(signal: AbortSignal) => Promise<T>`. What to try.
- `options`: `{ times?: number; readonly wait: number }` (optional). How to try.
- `options.times`: `number` (optional). How often.
- `options.wait`: `number` (read only). Between two tries.
- `...rest`: `string[]`

## Returns

`Promise<T>`

What the job gave.

In the code: [first.ts](/code/first.ts)

---

# isPolicy()

Function from `first`

```ts
import { isPolicy } from 'first';
```

## Definition

```ts
isPolicy(value: unknown): value is Policy
```

## Parameters

- `value`: `unknown`

## Returns

`value is Policy`

In the code: [first.ts](/code/first.ts)

---

# make()

Function from `first`

```ts
import { make } from 'first';
```

## Definition

```ts
make(policy: Policy): Runner
```

## Parameters

- `policy`: `Policy`

## Returns

`Runner`

In the code: [first.ts](/code/first.ts)

---

# mustBe()

Function from `first`

Stops when it is not one.

```ts
import { mustBe } from 'first';
```

## Definition

```ts
mustBe(value: unknown): asserts value is Policy
```

## Parameters

- `value`: `unknown`

## Returns

`asserts value is Policy`

In the code: [first.ts](/code/first.ts)

---

# read()

Function from `first`

**1.** One text.

**2.** All texts.

```ts
import { read } from 'first';
```

## Definition

```ts
read(path: string): string
read(paths: readonly string[], limit?: number): string[]
```

## Parameters

- `path`: `string`
- `paths`: `readonly string[]`
- `limit`: `number` (optional)

## Returns

`string` or `string[]`

In the code: [first.ts](/code/first.ts)

---

# runner()

Function from `first`

Another thing than [`Runner`](/first/classes/Runner/).

```ts
import { runner } from 'first';
```

Also from [`second`](/second/).

## Definition

```ts
runner(): Runner
```

## Returns

`Runner`

Not the same: the class [`Runner`](/first/classes/Runner/).

In the code: [first.ts](/code/first.ts)

---

# takes()

Function from `first`

```ts
import { takes } from 'first';
```

## Definition

```ts
takes(one: Outside, times?: number): void
```

## Parameters

- `one`: `Outside`
- `times`: `number` (optional, default `3`)

In the code: [first.ts](/code/first.ts)

---

# defaults

Value from `second`

It takes what another door has.

```ts
import { defaults } from 'second';
```

## Definition

```ts
const defaults: Partial<Policy>
```

In the code: [second.ts](/code/second.ts)

---

# Pot

Class from `third`

A pot.

```ts
import { Pot } from 'third';
```

## Constructor

### `new Pot()`

```ts
new Pot(options: PotOptions): Pot
```

Makes one.

- `options`: `PotOptions`. What to make.

## Methods

### `pour()`

```ts
pour(): void
```

Pours.

**See also:**

- [`Pot.warm`](/third/classes/Pot/#warm)
- [The guide](https://a.dev/guide)

**Remarks:**

- First this.
- Then that.

### `warm()`

```ts
protected warm(): void
```

Only for a class that is made from this one.

## Properties

### `lid`

`boolean` (protected, starts as `true`)

The same for a field.

### `label`

`string`

What it says.

- `to`: `string | number` (to set it)

In the code: [third.ts](/code/third.ts)

---

# PotOptions

Type from `third`

The rules of a pot.

```ts
import type { PotOptions } from 'third';
```

## Properties

### ``` a``b ```

`string` (optional)

A name with two ticks.

### `filling`

`object` (optional)

What is in it. It has a default of more than one line.

**Default:**

```ts
{ front: 'tea',
  back: 'more <b>tea</b>' }
```

### `most`

`number` (optional)

It has a default that is a name.

**Default:** [`LIMIT`](/third/variables/LIMIT/)

### `size`

`number`

How much goes in.

In the code: [third.ts](/code/third.ts)

---

# Shelf

Type from `third`

What it says about the pots, each with its name.

```ts
import type { Shelf } from 'third';
```

## Definition

```ts
interface Shelf
```

Its properties:

```ts
readonly [name: string]: { size: number }
```

One pot.

In the code: [third.ts](/code/third.ts)

---

# Old

Type from `third`

Nobody makes one like this any more.

```ts
import type { Old } from 'third';
```

**Deprecated.**

## Definition

```ts
type Old = string
```

In the code: [third.ts](/code/third.ts)

---

# Right

Type from `third`

Code that stands to the right.

Map<string, number>

```ts
import type { Right } from 'third';
```

## Definition

```ts
type Right = string
```

In the code: [third.ts](/code/third.ts)

---

# Strength

Type from `third`

How strong it is.

```ts
import type { Strength } from 'third';
```

## Definition

```ts
type Strength = 'weak' | 'strong'
```

- `'weak'`. For the evening.
- `'strong'`. For the morning.

In the code: [third.ts](/code/third.ts)

---

# count

Value from `third`

How many pots there are. It changes.

```ts
import { count } from 'third';
```

## Definition

```ts
let count: number
```

In the code: [third.ts](/code/third.ts)

---

# LIMIT

Value from `third`

Where the tea stands.

```ts
import { LIMIT } from 'third';
```

## Definition

```ts
const LIMIT: 3
```

In the code: [third.ts](/code/third.ts)

---

# brew()

Function from `third`

It takes its options apart.

```ts
import { brew } from 'third';
```

## Definition

```ts
brew(size: PotOptions, html?: string): void
```

## Parameters

- `size`: `PotOptions`. How much.
- `html`: `string` (optional, default `` '`<img src=x>`' ``). What it says when there is none.

In the code: [third.ts](/code/third.ts)

---

# close()

Function from `third`

Closes it with `--force`. The end is missing here:

```ts
close();
```

```ts
import { close } from 'third';
```

## Definition

```ts
close(): void
```

In the code: [third.ts](/code/third.ts)

---

# cool()

Function from `third`

**1, 3.** Cools it. It has words for each way, and one of them twice.

**2.** Cools it a little.

```ts
import { cool } from 'third';
```

**Deprecated, ways 1 and 3.**

## Definition

```ts
cool(pot: string): void
cool(pot: string, by: number): void
cool(pot: string, by: string): void
```

## Parameters

- `pot`: `string`
- `by`: `number` or `string` (optional)

In the code: [third.ts](/code/third.ts)

---

# leave()

Function from `third`

**Never leave it. It gets hot.** Turn it off first.

```ts
import { leave } from 'third';
```

## Definition

```ts
leave(): void
```

In the code: [third.ts](/code/third.ts)

---

# serve()

Function from `third`

The type of its options has a page of its own.

```ts
import { serve } from 'third';
```

## Definition

```ts
serve(options: PotOptions): void
```

## Parameters

- `options`: `PotOptions`. What to make.
- `options.size`. Here at least 2.

In the code: [third.ts](/code/third.ts)

---

# warm()

Function from `third`

**1.** Warms a pot.

**2.** Warms many of them.

```ts
import { warm } from 'third';
```

**Beta, way 2.**

**Deprecated, way 2:** One after the other is better.

## Definition

```ts
warm(pot: string): void
warm(pot: string[]): void
```

## Parameters

- `pot`: `string` or `string[]`. Which one.

  All of them.

In the code: [third.ts](/code/third.ts)
