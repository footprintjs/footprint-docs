/** A type in one or two words, for a card. The page of the name has the type itself. */
import type { Book } from '../core/book.ts';
import { calls, members } from '../core/outline.ts';
import { typeOf } from '../core/type.ts';
import type { Node, Type } from '../core/typedoc.ts';

export const isNothing = (type: Type) => type.type === 'intrinsic' && type.name === 'undefined';
/** So many values can stand in a line. */
const FEW = 4;

/**
 * `letters`: the type parameters that the type may name, such as the `T` of `<T extends object>`.
 * `open`: the names whose types are being told right now. One that names itself, as in `type Child = string | Child[]`, has no end.
 */
export function words(type: Type | undefined, book: Book, letters: readonly Node[] = [], open: readonly Node[] = []): string {
  if (!type) return '';
  const say = (one: Type | undefined) => words(one, book, letters, open);
  /** The type of another name, which has type parameters of its own. */
  const from = (node: Node, one: Type | undefined) => words(one, book, [], [...open, node]);
  const letterOf = (one: Type) => (one.type === 'reference' && one.refersToTypeParameter ? { extends: letters.find(({ name }) => name === one.name)?.type } : undefined);
  switch (type.type) {
    case 'intrinsic': return type.name === 'any' || type.name === 'unknown' ? 'any value' : type.name;
    case 'literal': {
      const { value } = type;
      return typeof value === 'string' ? `'${value}'` : value && typeof value === 'object' ? `${value.negative ? '-' : ''}${value.value}n` : String(value);
    }
    case 'templateLiteral': return 'string';
    case 'predicate': return 'boolean';
    case 'tuple': return 'list';
    case 'conditional': return say({ type: 'union', types: [type.trueType, type.falseType] });
    case 'array': return `list of ${say(type.elementType)}`;
    case 'typeOperator': return type.operator === 'keyof' ? `name of a field of ${say(type.target)}` : say(type.target);
    case 'reflection': return type.declaration.signatures?.length ? 'function' : 'object';
    case 'union': {
      const all = [...new Set(type.types.filter((one) => !isNothing(one)).map((one) => say(one)))];
      const both = all.includes('true') && all.includes('false');
      return [...all.filter((one) => !both || !['true', 'false'].includes(one)), ...(both ? ['boolean'] : [])].join(' or ');
    }
    case 'reference': {
      const [inside] = type.typeArguments ?? [];
      const letter = letterOf(type);
      if (letter) return words(letter.extends, book, [], open) || 'any value';
      if (type.name === 'ReadonlyArray') return `list of ${say(inside)}`;
      if (['Readonly', 'NonNullable'].includes(type.name)) return say(inside);
      if (type.name === 'Extract') return say(type.typeArguments?.at(-1));
      if (['Pick', 'Omit', 'Partial', 'Record'].includes(type.name)) return 'object';
      const place = typeof type.target === 'number' ? book.place(type.target) : undefined;
      const node = place && !place.anchor ? place.entry.node : undefined;
      if (node && calls(node).length) return 'function';
      // The name of a type tells a beginner nothing when it stands for a few others. Then their names are the better words.
      if (node?.type?.type === 'union' && node.type.types.length <= FEW && !open.includes(node)) return from(node, node.type);
      return type.name;
    }
    case 'indexedAccess': {
      const { objectType, indexType: at } = type;
      // The fields of a type parameter are the ones of what it extends, and not the ones of the name that it belongs to.
      const letter = letterOf(objectType);
      const of = letter ? letter.extends : objectType;
      const place = of?.type === 'reference' && !of.refersToTypeParameter && typeof of.target === 'number' ? book.place(of.target) : undefined;
      const field = place && at.type === 'literal' ? members(place.entry.node).find(({ name }) => name === at.value) : undefined;
      if (field && !open.includes(field)) return from(field, typeOf(field));
      return letter ? 'any value' : 'object';
    }
    default: return 'object';
  }
}
