/** All names of a library: which door hands out each one, and the address of its page. */
import { KIND, SCHEMA, type Node, type Project } from './typedoc.ts';
import { outline } from './outline.ts';

/** The folder of a kind is a part of the address, because `FlowChart` and `flowChart` are two names, and a disk may take them for one. */
const KINDS = {
  [KIND.function]: ['functions', 'Function'],
  [KIND.class]: ['classes', 'Class'],
  [KIND.interface]: ['interfaces', 'Type'],
  [KIND.type]: ['types', 'Type'],
  [KIND.enum]: ['enums', 'Type'],
  [KIND.variable]: ['variables', 'Value'],
} as const;
export type Label = (typeof KINDS)[keyof typeof KINDS][1];

/** `also`: the other doors that hand it out, each with the name that it has there. */
export interface Entry { node: Node; name: string; title: string; door: string; folder: string; label: Label; at: string; also: { door: string; name: string }[] }
/** What a door hands out: `name` is the one that it has there, and `node` has the comment that it has there. */
export interface Again { name: string; title: string; entry: Entry; node: Node }
/** `again`: what lives at another door. */
export interface Door { node: Node; name: string; at: string; entries: Entry[]; again: Again[] }
/** A page with the address `index` would be the one of its folder. */
const fileOf = (name: string) => (name === 'index' ? 'index-' : name);
const titleOf = (name: string, label: Label) => (label === 'Function' ? `${name}()` : name);
/** A page, and the place on it. */
export interface Place { entry: Entry; anchor?: string }
export interface Book { name: string; version?: string; doors: Door[]; entries: Entry[]; place(id: number): Place | undefined }

/** `only`: what a reader imports, when the library has one door. */
export function readBook(project: Project, only?: string): Book {
  if (project.schemaVersion !== SCHEMA) throw new Error(`TypeDoc's JSON has schema ${project.schemaVersion}, and the reference reads ${SCHEMA}.`);
  // With one entry point TypeDoc writes no module, and no name of it. Then the library itself is the only door.
  const isMany = project.children?.some(({ kind }) => kind === KIND.module);
  const doors = (isMany ? project.children! : [project]).map((node): Door => {
    const name = (!isMany && only) || node.name;
    return { node, name, at: name, entries: [], again: [] };
  });
  const byId = new Map<number, Entry>();
  const taken = new Map<string, string>();
  for (const door of doors) {
    for (const node of door.node.children ?? []) {
      if (node.name === 'default') throw new Error(`${door.name} has a default export, and the reference can only show names. Export it by a name instead.`);
      if (node.kind === KIND.again) continue;
      const kind = KINDS[node.kind as keyof typeof KINDS];
      if (!kind) throw new Error(`${door.name} hands out ${node.name}, and the reference has no page for its kind (${node.kind}).`);
      const [folder, label] = kind;
      const entry: Entry = { node, name: node.name, title: titleOf(node.name, label), also: [], door: door.name, folder, label, at: `${door.at}/${folder}/${fileOf(node.name)}` };
      const other = taken.get(entry.at.toLowerCase());
      if (other) throw new Error(`${entry.at} and ${other} have the same address.`);
      taken.set(entry.at.toLowerCase(), entry.at);
      door.entries.push(entry);
      byId.set(node.id, entry);
    }
  }
  for (const door of doors)
    for (const node of door.node.children ?? []) {
      const { kind, target, name } = node;
      if (kind !== KIND.again) continue;
      const entry = byId.get(target!);
      if (!entry) throw new Error(`${door.name} hands out ${name} again, and no door has it first.`);
      door.again.push({ name, title: titleOf(name, entry.label), entry, node });
      entry.also.push({ door: door.name, name });
    }
  const entries = doors.flatMap((door) => door.entries);
  const members = new Map<number, Place>();
  for (const entry of entries) {
    const inside = (node: Node, place: Place) => {
      if (!byId.has(node.id) && !members.has(node.id)) members.set(node.id, place);
      for (const list of [node.children, node.signatures, node.parameters, node.typeParameters]) for (const child of list ?? []) inside(child, place);
      for (const one of [node.getSignature, node.setSignature]) if (one) inside(one, place);
      if (node.type?.type === 'reflection') inside(node.type.declaration, place);
    };
    for (const { member, anchor } of outline(entry.node)) if (member) inside(member, { entry, anchor });
    inside(entry.node, { entry });
  }
  return {
    name: project.name, version: project.packageVersion, doors, entries,
    place: (id) => (byId.has(id) ? { entry: byId.get(id)! } : members.get(id)),
  };
}
