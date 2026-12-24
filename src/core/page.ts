/** What the page of one name says, piece by piece. How a piece is written: write.ts. */
import type { Book, Entry } from './book.ts';
import { inTicks } from './code.ts';
import { after, firstSentence } from './comment.ts';
import { itemFinder, type Item } from './items.ts';
import { anyName, calls, isInherited, members, outline, said } from './outline.ts';
import { plain, print, type Doc, type Word } from './print.ts';
import { defaults, isShort, once, teller, type Note } from './tell.ts';
import { typeOf, typeWriter } from './type.ts';
import { KIND, type Foreign, type Node, type Type } from './typedoc.ts';

export interface Link { title: string; href: string; note?: string }
/** What a page needs to know about the site that shows it. */
export interface Site {
  book: Book;
  /** The address of a page, given its own address in the book. */
  href(at: string, anchor?: string): string;
  /** The address of a name of another library. */
  foreign(name: Foreign): string | undefined;
  /** The address of a line of the code. */
  source(file: string, line: number): Link;
  /** What shows this name at work: guides, examples. A list for each kind of thing. */
  uses(entry: Entry): { kind: string; links: Link[]; more: number }[];
  /** A word about a door that every page of it shows, such as "Engine internals". */
  mark(door: string): string | undefined;
  /** The pages are for a reader that shows no HTML. */
  plain?: boolean;
}

export type Block =
  | { is: 'kind'; label: string; door: Link; mark?: string }
  | { is: 'heading'; level: 2 | 3; title: string; code: boolean }
  | { is: 'text'; text: string }
  | { is: 'import'; text: string }
  | { is: 'shape'; words: Word[] }
  | { is: 'facts'; types: Word[][]; notes: Note[] }
  | { is: 'items'; items: Item[] }
  | { is: 'links'; title: string; links: Link[]; more: number }
  | { is: 'source'; link: Link };

/** Letters in a line of code. A phone shows about 40, and breaks the longer ones. */
const WIDTH = 62;

/** These have a place of their own on the page. */
const PLACED = ['@example', '@returns', '@throws'];

/** One under the other. With an empty line between them when one of them has more than one line. */
const stacked = (all: Word[][]) => {
  const gap = all.some((words) => words.some(({ text }) => text.includes('\n'))) ? '\n\n' : '\n';
  return all.flatMap((words, i) => [...(i ? [{ text: gap }] : []), ...words]);
};

export function pageOf(entry: Entry, site: Site): Block[] {
  const { book } = site;
  const { node } = entry;
  const linkOf = (target: number | Foreign) => {
    if (typeof target !== 'number') return site.foreign(target);
    const place = book.place(target);
    return place && !(place.entry === entry && !place.anchor) ? site.href(place.entry.at, place.anchor) : undefined;
  };
  const write = typeWriter(linkOf, (target) => { const place = book.place(target); return place?.entry.node.id === target ? place.entry.name : undefined; });
  const words = (doc: Doc) => print(doc, WIDTH);
  /** On one line. The page breaks it where it is too long. */
  const typesOf = (all: (Type | undefined)[]) => once(all.map((type) => (type ? print(write.of(type), Infinity) : [{ text: 'unknown' }])));
  const say = teller(linkOf, site.plain);
  const { inside, keys, parameters, told, typeParameters } = itemFinder(say, typesOf);
  const blocks: Block[] = [];
  const tell = (...texts: string[]) => { for (const text of texts) blocks.push({ is: 'text', text }); };
  const list = (items: Item[]) => { if (items.length) blocks.push({ is: 'items', items }); };
  /** What the comments say. When the ways to call it have different ones, each one has a number. */
  function tellSummary(of: Node) {
    const all = say.summaries(of);
    tell(...all.map((one, i) => (all.length > 1 ? after(`**${i + 1}.** `, one) : one)));
  }
  /** The tags that come at the end of a member. */
  const tellEnd = (of: Node) => tell(...say.tags(of, '@throws', '**Throws:** '), ...say.tags(of, '@example'));

  function method(of: Node) {
    const name = of.kind === KIND.constructor ? of.signatures![0]!.name.replace(/^new /, '') : of.name;
    blocks.push({ is: 'shape', words: stacked(calls(of).map((one) => words(write.signature(one, { name, flags: of.flags })))) });
    tellSummary(of);
    tell(...say.rest(of, { placed: PLACED }));
    list([...typeParameters(of), ...parameters(of).flatMap(({ item, more }) => [...(item.text ? [item] : []), ...more])]);
    tell(...say.tags(of, '@returns', '**Returns:** '));
    list(once(calls(of).flatMap(({ type }) => inside(type, ''))));
    tellEnd(of);
  }
  function property(of: Node) {
    const { isStatic, isAbstract, isProtected, isReadonly, isOptional } = of.flags ?? {};
    const [get, set] = [of.getSignature, of.setSignature];
    const types = typesOf([typeOf(of)]);
    const is = (when: boolean | undefined, word: string): Note[] => (when ? [{ word }] : []);
    const notes = [
      ...is(isStatic, 'static'), ...is(isAbstract, 'abstract'), ...is(isProtected, 'protected'),
      ...is(isReadonly || (!!get && !set), 'read only'), ...is(!!set && !get, 'write only'), ...is(isOptional, 'optional'),
      // A field is not optional because it has a value from the start. Its type may say the value already.
      ...(isShort(of.defaultValue) && of.defaultValue !== plain(types.flat()) ? [{ word: 'starts as', code: of.defaultValue }] : []), ...defaults({ ...of, defaultValue: undefined }),
    ];
    blocks.push({ is: 'facts', types, notes });
    tellSummary(of);
    tell(...say.rest(of, { placed: PLACED, noted: true }));
    list([...inside(typeOf(of), of.name, true), ...(set?.parameters ?? []).flatMap((one) => given(one, get?.type))]);
    tell(...say.tags(of, '@returns', '**Returns:** '));
    tellEnd(of);
  }
  /** What a setter takes, when its comment says something about it, or when it takes more than the getter gives. */
  function given(one: Node, back: Type | undefined): Item[] {
    const [item] = told(one, one.name);
    const isOther = !!back && JSON.stringify(back) !== JSON.stringify(one.type);
    return item || isOther ? [{ ...(item ?? { name: one.name, types: typesOf([one.type]), text: '' }), notes: [{ word: 'to set it' }] }] : [];
  }

  function definition() {
    const shape = ((): Doc[] => {
      if (node.kind === KIND.function) return calls(node).map((one) => write.signature(one, { name: node.name }));
      if (node.kind === KIND.class) return [write.head(node.flags?.isAbstract ? 'abstract class' : 'class', node)];
      if (node.kind === KIND.interface) return [write.head('interface', node), ...calls(node).map((one) => write.signature(one))];
      if (node.kind === KIND.variable) return [[{ text: node.flags?.isConst ? 'const' : 'let', as: 'key' }, ' ', { text: node.name, as: 'name' }, ...(node.type && !members(node).length ? [': ', write.of(node.type)] : [])], ...(members(node).length ? calls(node).map((one) => write.signature(one)) : [])];
      const start: Doc[] = [{ text: 'type', as: 'key' }, ' ', { text: node.name, as: 'name' }, write.parts(node)];
      // The members of a type have a section of their own. What can be called has none.
      if (!members(node).length) return [[...start, ' = ', node.type ? write.of(node.type) : 'unknown']];
      return [start, ...calls(node).map((one) => write.signature(one))];
    })();
    blocks.push({ is: 'shape', words: stacked(shape.map(words)) });
    list(typeParameters(node));
    list([...(node.extendedTypes ?? []), ...(node.implementedTypes ?? [])].flatMap((type) => inside(type, '')));
    const any = anyName(node);
    if (!members(node).length && node.kind !== KIND.interface) return list(calls(node).length ? any.flatMap((one) => keys(one, '')) : inside(node.type, '', true));
    if (any.length) { tell(members(node).length ? 'It may have other properties too:' : 'Its properties:'); blocks.push({ is: 'shape', words: stacked(any.map((one) => words(write.index(one)))) }); }
    for (const one of any) { tell(...say.summaries(one), ...say.rest(one)); list(inside(one.type, '')); }
  }

  const place = book.doors.find(({ name }) => name === entry.door)!;
  blocks.push({ is: 'kind', label: entry.label, door: { title: place.name, href: site.href(place.at) }, mark: site.mark(place.name) });
  tellSummary(node);
  const isType = entry.label === 'Type' && node.kind !== KIND.enum;
  blocks.push({ is: 'import', text: `import ${isType ? 'type ' : ''}{ ${node.name} } from '${entry.door}';` });
  for (const { door, name } of entry.also) tell(`Also from [\`${door}\`](${site.href(book.doors.find((one) => one.name === door)!.at)})${name === entry.name ? '' : `, where its name is ${inTicks(name)}`}.`);
  tell(...say.rest(node, { placed: PLACED }));

  for (const heading of outline(node)) {
    blocks.push({ is: 'heading', level: heading.level, title: heading.title, code: heading.level === 3 });
    if (heading.member) { if (heading.member.kind === KIND.method || heading.member.kind === KIND.constructor) method(heading.member); else property(heading.member); continue; }
    if (heading.title === 'Example') tell(...say.tags(node, '@example'));
    if (heading.title === 'Definition') definition();
    if (heading.title === 'Parameters') list(parameters(node).flatMap(({ item, more }) => [item, ...more]));
    if (heading.title === 'Returns') {
      if (calls(node).length) blocks.push({ is: 'facts', types: typesOf(calls(node).map(({ type }) => type)), notes: [] });
      tell(...say.tags(node, '@returns'));
      list(once(calls(node).flatMap(({ type }) => inside(type, ''))));
    }
    if (heading.title === 'Throws') tell(...say.tags(node, '@throws'));
    if (heading.title === 'Inherited') inherited();
  }

  /** The members that it has from another name, one list for each. */
  function inherited() {
    const from = new Map<string, { at: string; names: string[] }>();
    for (const member of members(node).filter(isInherited)) {
      const target = book.place((member.inheritedFrom as { target: number }).target)!;
      const known = from.get(target.entry.name) ?? { at: target.entry.at, names: [] };
      known.names.push(`[${inTicks(member.name)}](${site.href(target.entry.at, target.anchor)})`);
      from.set(target.entry.name, known);
    }
    for (const [name, { at, names }] of from) tell(`From [\`${name}\`](${site.href(at)}): ${names.join(', ')}.`);
  }

  const uses = site.uses(entry).filter(({ links }) => links.length);
  if (uses.length) blocks.push({ is: 'heading', level: 2, title: 'Used in', code: false });
  for (const { kind, links, more } of uses) blocks.push({ is: 'links', title: kind, links, more });
  const twin = place.entries.find((other) => other !== entry && other.name.toLowerCase() === entry.name.toLowerCase());
  if (twin) tell(`Not the same: the ${twin.label.toLowerCase()} [\`${twin.title}\`](${site.href(twin.at)}).`);
  const [at] = node.sources ?? calls(node)[0]?.sources ?? [];
  if (at) blocks.push({ is: 'source', link: site.source(at.fileName, at.line) });
  return blocks;
}

/** One line about a name, for a list. When the code has no comment, at least what a function returns, if that has a name. */
export function lineOf(entry: Entry, plain = false): string {
  const line = firstSentence(said(entry.node), entry.name, plain);
  if (line || entry.label !== 'Function') return line;
  const type = calls(entry.node)[0]?.type;
  return type?.type === 'reference' && !type.refersToTypeParameter ? `Returns \`${type.name}\`.` : '';
}
