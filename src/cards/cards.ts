/** What the card of a name says: what it does, and under it each of its options. All of it comes from the comments and the types of the code. */
import type { Entry } from '../core/book.ts';
import { outline } from '../core/outline.ts';
import { KIND, type Node } from '../core/typedoc.ts';
import { listed, type Api, type Reference } from '../reference.ts';
import { isMoment, line, optionsOf, type Option } from './options.ts';

export interface Card {
  readonly name: string;
  /** What it does, as Markdown: `marked()` makes HTML of it. */
  readonly line: string;
  readonly href: string;
  /** What to import it from, when it is a thing of its own. */
  readonly door?: string;
  readonly first: readonly Option[];
  readonly more: readonly Option[];
  /** Where the others are, when it has more options than the card tells about. */
  readonly others?: string;
}

/** The name, with its brackets when it can be called. A method has the word before it that the list gives it, such as `runner.`, or only its dot. */
function titleOf(call: string, entry: Entry, member: Node | undefined, words: Readonly<Record<string, string>>): string {
  if (!member) return entry.title;
  if (member.kind === KIND.constructor) return `new ${entry.name}()`;
  if (member.kind !== KIND.method || isMoment(entry.node, member)) return member.name;
  const word = call.split('.', 1)[0]!;
  return `${Object.hasOwn(words, word) ? word : ''}.${member.name}()`;
}

export function cardOf({ call, as, of = [], first = [], rest }: Api, reference: Reference): Card {
  const { find, href, options: { owners } } = reference;
  const place = listed(find, call);
  if (!place) throw new Error(`The list of features has "${call}", and the reference does not know it.`);
  const { entry, anchor } = place;
  const heads = outline(entry.node);
  const maker = heads.find((head) => head.member?.kind === KIND.constructor);
  const isNew = /^new\s/.test(call);
  if (isNew && !maker) throw new Error(`The list of features has "${call}", and nobody can make one with \`new\`.`);
  const head = isNew ? maker : anchor === undefined ? undefined : heads.find((one) => one.anchor === anchor);
  const member = head?.member;
  // The options of a class are the ones of its constructor.
  const node = member ?? (of.length && maker ? maker.member! : entry.node);
  const here = href(entry.at, head?.anchor);
  const options = optionsOf({ call, of, node, entry, member, here }, reference);

  const known = first.map((name) => options.find((one) => one.name === name) ?? wrong(`"${call}" has no option "${name}". It has: ${options.map((one) => one.name).join(', ')}.`));
  const others = options.filter((one) => !known.includes(one));
  const missing = first.length ? others.filter(({ name, needed }) => needed && !first.includes(name)).map(({ name }) => name) : [];
  if (missing.length) throw new Error(`"${call}" needs ${missing.join(' and ')}, and \`first\` does not say so.`);
  return {
    // A constructor without words of its own makes what its class says.
    name: as ?? titleOf(call, entry, member, owners?.words ?? {}), line: line(member ?? entry.node) || (member && member === maker?.member ? line(entry.node) : ''), href: here,
    ...((!member || isNew) && { door: entry.door }),
    // Without a list of the first ones there are few, and nothing to hide.
    first: first.length ? known : options,
    more: first.length && !rest ? others : [],
    ...(rest && { others: href((listed(find, rest) ?? wrong(`"${call}" leaves its other options to "${rest}", and the reference does not know that.`)).entry.at) }),
  };
}
const wrong = (text: string): never => { throw new Error(text); };
