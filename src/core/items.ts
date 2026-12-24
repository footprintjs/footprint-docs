/** What has words of its own inside a type: a field, a parameter, one of a few values. Each one is an item of a list. */
import { plain, type Word } from './print.ts';
import { calls, nameOf, parameter, parameterNames } from './outline.ts';
import { defaults, once, type Note, type Teller } from './tell.ts';
import { typeOf } from './type.ts';
import { KIND, type Node, type Type } from './typedoc.ts';

/** `types`: more than one when the ways to call a function want different ones. */
export interface Item { name: string; types: Word[][]; notes: Note[]; text: string }

export function itemFinder({ text, summaries, rest }: Teller, typesOf: (types: (Type | undefined)[]) => Word[][]) {
  /** All that the comments of one part say. */
  const words = (of: Node) => [...summaries(of), ...rest(of, { noted: true })].join('\n\n');
  const is = (when: boolean | undefined, word: string): Note[] => (when ? [{ word }] : []);

  function told(of: Node, name: string): Item[] {
    const says = words(of);
    const type = typeOf(of);
    return says ? [{ name, types: type ? typesOf([type]) : [], notes: [...is(of.flags?.isReadonly, 'read only'), ...is(of.flags?.isOptional, 'optional'), ...defaults(of)], text: says }] : [];
  }

  /** The parts with a comment inside a type that is written out where it is used. `known`: somebody has told already what the comment of a function in it says. */
  function inside(type: Type | undefined, path: string, known = false): Item[] {
    if (!type) return [];
    if (type.type !== 'reflection') return once([...marked(type, path), ...partsOf(type).flatMap((part) => inside(part, path))]);
    const { children = [], signatures = [], indexSignatures = [] } = type.declaration;
    const named = (name: string) => (path ? `${path}.${name}` : name);
    return [
      ...children.flatMap((one) => [...told(one, named(one.name)), ...(one.kind === KIND.method ? calls(one).flatMap((way) => ofWay(way, (name) => `${named(one.name)}(${name})`)) : inside(typeOf(one), named(one.name), true))]),
      ...indexSignatures.flatMap((one) => keys(one, path)),
      ...signatures.flatMap((way) => [...(known || !words(way) ? [] : [{ name: `${path}()`, types: [], notes: [], text: words(way) }]), ...ofWay(way, (name) => name, path)]),
    ];
  }
  /** `[key: string]: number`: all the fields that have no name. */
  const keys = (of: Node, path: string): Item[] => {
    const name = `${path}[${(of.parameters ?? []).map((one) => one.name).join(', ')}]`;
    return [...told(of, name), ...inside(of.type, name)];
  };
  /** What one way to call has inside. `back`: the name for what it returns. */
  const ofWay = ({ parameters = [], typeParameters = [], type }: Node, name: (parameter: string) => string, back = ''): Item[] => [
    ...typeParameters.flatMap(ofTypeParameter),
    ...parameters.flatMap((one) => [...told(one, name(nameOf(one.name))), ...inside(one.type, nameOf(one.name), true)]),
    ...inside(type, back),
  ];
  /** The comments on the members of a union, and what `@param options.name` says about a field of a type that has a page of its own. */
  function marked(type: Type, path: string): Item[] {
    if (type.type === 'union') return (type.elementSummaries ?? []).flatMap((parts, i) => (parts?.length ? [{ name: plain(typesOf([type.types[i]]).flat()), types: [], notes: [], text: text(parts) }] : []));
    if (type.type === 'reference') return Object.entries(type.highlightedProperties ?? {}).map(([name, parts]) => ({ name: path ? `${path}.${name}` : name, types: [], notes: [], text: text(parts) }));
    return [];
  }
  const ofTypeParameter = (of: Node): Item[] => {
    const says = words(of);
    return [...(says ? [{ name: of.name, types: of.type ? typesOf([of.type]) : [], notes: [{ word: 'type parameter' }], text: says }] : []), ...inside(of.type, of.name), ...inside(of.default, of.name)];
  };

  return {
    told, inside, keys,
    /** The type parameters that have a comment. */
    typeParameters: (of: Node): Item[] => once([of, ...calls(of)].flatMap(({ typeParameters: all = [] }) => all).flatMap(ofTypeParameter)),
    /** Each parameter once. When the ways to call it want another type for it, all of them are shown. */
    parameters: (of: Node): { item: Item; more: Item[] }[] =>
      parameterNames(of).map((name) => {
        const { all, optional } = parameter(of, name);
        return {
          item: { name: `${all[0]!.flags?.isRest ? '...' : ''}${nameOf(name)}`, types: typesOf(all.map(({ type }) => type)), notes: [...is(optional, 'optional'), ...once(all.flatMap(defaults))], text: once(all.map(words).filter(Boolean)).join('\n\n') },
          more: once(all.flatMap(({ type }) => inside(type, nameOf(name), true))),
        };
      }),
  };
}

/** The types that a type is made of. */
function partsOf(type: Type): Type[] {
  switch (type.type) {
    case 'reference': return type.typeArguments ?? [];
    case 'union': case 'intersection': return type.types;
    case 'array': case 'optional': case 'rest': return [type.elementType];
    case 'tuple': return type.elements ?? [];
    case 'namedTupleMember': return [type.element];
    case 'typeOperator': return [type.target];
    case 'indexedAccess': return [type.objectType, type.indexType];
    case 'conditional': return [type.checkType, type.extendsType, type.trueType, type.falseType];
    case 'mapped': return [type.parameterType, type.templateType, ...(type.nameType ? [type.nameType] : [])];
    case 'templateLiteral': return type.tail.map(([one]) => one);
    case 'predicate': return type.targetType ? [type.targetType] : [];
    case 'inferred': return type.constraint ? [type.constraint] : [];
    case 'query': return [type.queryType];
    default: return [];
  }
}
