/** The real TypeDoc reads some files, and gives what it would write to `api-docs.json`. */
import { fileURLToPath } from 'node:url';
import { Application } from 'typedoc';

export const file = (name) => fileURLToPath(new URL(name, import.meta.url));

export async function read(name, entryPoints, tsconfig, more = {}) {
  const app = await Application.bootstrap({
    name, entryPoints, tsconfig, readme: 'none', logLevel: 'Error', sortEntryPoints: false,
    excludePrivate: true, excludeProtected: true, excludeInternal: true, excludeExternals: true, ...more,
  });
  return JSON.parse(JSON.stringify(app.serializer.projectToObject(await app.convert(), file('.'))));
}
