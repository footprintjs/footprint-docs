/** `src` as JavaScript with its types, and the Astro files as they are. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
rmSync(at('dist'), { recursive: true, force: true });
execFileSync(process.execPath, [at('node_modules/typescript/bin/tsc'), '-p', at('tsconfig.json')], { stdio: 'inherit' });
for (const file of ['Card.astro', 'CopyForAgent.astro']) copyFileSync(at(`src/starlight/${file}`), at(`dist/starlight/${file}`));
