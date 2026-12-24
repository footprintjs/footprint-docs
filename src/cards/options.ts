/** The options of a call: its parameters, and for one that is an object the fields of it. */
import type { Entry } from '../core/book.ts';
import { opening } from '../core/comment.ts';
import { calls, members, nameOf, outline, parameter, parameterNames, said } from '../core/outline.ts';
import { typeOf } from '../core/type.ts';
import { KIND, type Node, type Type } from '../core/typedoc.ts';
import { listed, type Reference } from '../reference.ts';
import { isNothing, words } from './words.ts';

/** A card tells in so many letters what a name does, or in one sentence when that one is longer. The page of the name has the rest. */
export const MOST = 170;

export interface Option {
  readonly name: string;
  readonly type: string;
  /** Can nobody leave it out? */
  readonly needed: boolean;
  /** What it means, as Markdown: `marked()` makes HTML of it. */
  readonly line: string;
  readonly href: string;
}

/** What a name says about itself, for a card. */
export const line = (one: Node) => opening(said(one), MOST, one.name);
/** Nobody calls these but the library: a recorder has them, and it gets its events. */
export const isMoment = (of: Node, member: Node | undefined) => !!member && of.kind === KIND.interface && /^on[A-Z]/.test(member.name);

const lettersOf = (...nodes: Node[]) => nodes.flatMap(({ typeParameters = [] }) => typeParameters);
/** A method has no type of its own, only ways to call it. */
const typeIn = (one: Node): Type | undefined => (one.kind === KIND.method ? { type: 'reflection', declaration: one } : typeOf(one));
const isObject = (type: Type) => type.type === 'reflection' && !type.declaration.signatures;
/** The types that one value can have at the same time or in place of each other. */
const partsOf = (type: Type | undefined): Type[] => (!type ? [] : type.type === 'union' || type.type === 'intersection' ? type.types.flatMap(partsOf) : [type]);

/**
 * Does a parameter take this object? `all` of it, or a list of them. Or only a `part`, so that no field of it is needed.
 * Or something `else` too, such as a text in place of it, or a function that gets it.
 */
function takes(type: Type | undefined, isIt: (type: Type) => boolean, letters: readonly Node[]): 'all' | 'part' | 'else' {
  if (!type) return 'else';
  if (isIt(type)) return 'all';
  const look = (one: Type | undefined) => takes(one, isIt, letters);
  switch (type.type) {
    case 'union': { const some = type.types.filter((one) => !isNothing(one)); return some.length === 1 ? look(some[0]) : 'else'; }
    case 'intersection': { const all = type.types.map(look); return all.find((one) => one === 'all') ?? all.find((one) => one === 'part') ?? 'else'; }
    case 'array': return look(type.elementType);
    case 'typeOperator': return type.operator === 'readonly' ? look(type.target) : 'else';
    case 'reference': {
      if (type.refersToTypeParameter) return takes(letters.find(({ name }) => name === type.name)?.type, isIt, letters.filter(({ name }) => name !== type.name));
      const inside = look(type.typeArguments?.[0]);
      if (['Readonly', 'NonNullable', 'ReadonlyArray', 'Array'].includes(type.name)) return inside;
      return inside !== 'else' && ['Partial', 'Pick', 'Omit'].includes(type.name) ? 'part' : 'else';
    }
    default: return 'else';
  }
}

/** `call` is what the list has, for a message. `node` is what is called, on the page `entry`. `here` is the address of it. */
export function optionsOf({ call, of, node, entry, member, here }: { call: string; of: readonly string[]; node: Node; entry: Entry; member?: Node; here: string }, { book, find, href }: Reference): Option[] {
  const letters = lettersOf(...calls(node), entry.node);
  const option = (one: Node, to: string, needed: boolean, its = letters, type = typeIn(one)): Option =>
    ({ name: one.name, type: words(type, book, its), needed: needed && !one.flags?.isOptional, line: line(one), href: to });

  const ownFields = (type: Entry, needed: boolean): Option[] => {
    const heads = outline(type.node);
    return members(type.node).map((one) => option(one, href(type.at, heads.find((head) => head.member === one)?.anchor), needed, lettersOf(type.node)));
  };
  /** The fields of a name of the library. One that is made of others, as in `Base & { … }`, has the fields of all of them. */
  const fieldsOf = (type: Entry, needed: boolean): Option[] => {
    const own = ownFields(type, needed);
    const inside = (part: Type | undefined, isNeeded: boolean): Option[] => {
      if (part?.type === 'intersection') return part.types.flatMap((one) => inside(one, isNeeded));
      if (part?.type === 'reflection') return (part.declaration.children ?? []).map((one) => option(one, href(type.at), isNeeded, lettersOf(type.node)));
      if (part?.type !== 'reference') return [];
      const known = typeof part.target === 'number' ? book.place(part.target) : undefined;
      if (known && !known.anchor && known.entry !== type) return fieldsOf(known.entry, isNeeded);
      const [first, second] = part.typeArguments ?? [];
      if (['Readonly', 'Partial'].includes(part.name)) return inside(first, isNeeded && part.name === 'Readonly');
      const keys = partsOf(second);
      if (!['Omit', 'Pick'].includes(part.name) || !keys.every(({ type }) => type === 'literal')) return [];
      return inside(first, isNeeded).filter(({ name }) => keys.some((key) => key.type === 'literal' && key.value === name) === (part.name === 'Pick'));
    };
    return own.length ? own : inside(type.node.type, needed);
  };
  const ofType = (name: string, needed: boolean): Option[] => {
    const type = listed(find, name)?.entry;
    if (!type) throw new Error(`"${call}" takes its options from "${name}", and the reference does not know that.`);
    const fields = fieldsOf(type, needed);
    if (!fields.length) throw new Error(`"${call}" takes its options from "${name}", and that has no fields to show.`);
    return fields;
  };

  /** Is this type somewhere in the other one? A type parameter is what it extends. */
  const has = (type: Type | undefined, name: string): boolean => {
    const text = JSON.stringify(type ?? {});
    return text.includes(`"name":"${name}"`) || letters.some((one) => text.includes(`"name":"${one.name}"`) && JSON.stringify(one.type ?? {}).includes(`"name":"${name}"`));
  };
  /** A parameter is one option. When it is an object, its fields are the ones to tell about. */
  const ofParameter = (name: string): Option[] => {
    const { all, needed: isNeeded } = parameter(node, name);
    const needed = isNeeded && !isMoment(entry.node, member);
    /** What all the ways to call it take. */
    const taken = (isIt: (type: Type) => boolean) => { const each = all.map(({ type }) => takes(type, isIt, letters)); return each.includes('else') ? 'else' : each.includes('part') ? 'part' : 'all'; };
    const shown = nameOf(name);
    const told = all.find((one) => one.comment);
    const type = words({ type: 'union', types: all.flatMap((one) => (one.type ? [one.type] : [])) }, book, letters);
    const itself = { name: all[0]!.flags?.isRest ? `...${shown}` : shown, type, needed, line: told ? opening(told.comment, MOST, shown) : '', href: here };

    const names = of.filter((one) => all.some((given) => has(given.type, one)));
    if (names.length) {
      const how = names.map((one) => ({ one, how: taken((given) => given.type === 'reference' && given.name === one) }));
      const fields = how.flatMap(({ one, how }) => ofType(one, needed && how === 'all'));
      return how.some(({ how }) => how !== 'else') ? fields : [...fields, itself];
    }
    // The fields of a type that stands right there: `{ path?: string }`.
    const parts = all.flatMap((one) => partsOf(one.type)).filter((one) => !isNothing(one));
    const how = taken(isObject);
    const each = parts.flatMap((one) => (one.type === 'reflection' && isObject(one) ? (one.declaration.children ?? []) : []));
    // Two of the objects may have a field with the same name, as in `{ by: 'tin'; … } | { by: 'bag'; … }`.
    const fields = [...new Set(each.map((one) => one.name))].map((its) => {
      const same = each.filter((one) => one.name === its);
      const types = same.flatMap((one) => typeIn(one) ?? []);
      return option(same[0]!, here, needed && how === 'all', letters, types.length > 1 ? { type: 'union', types } : types[0]);
    });
    return fields.length && how === 'all' && parts.every(isObject) ? fields : [...fields, itself];
  };

  if (calls(node).length) {
    const lost = of.find((name) => !calls(node).some(({ parameters = [] }) => parameters.some((one) => has(one.type, name))));
    if (lost) throw new Error(`"${call}" takes nothing that is made of "${lost}".`);
    // Nobody gives a function its `this`.
    return parameterNames(node).filter((name) => name !== 'this').flatMap(ofParameter);
  }
  if (of.length) return of.flatMap((name) => ofType(name, false));
  const isShape = !member && [KIND.interface, KIND.type].some((kind) => kind === entry.node.kind);
  return isShape ? ownFields(entry, true) : [];
}
