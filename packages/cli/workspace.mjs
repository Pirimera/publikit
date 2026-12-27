// Source-only entry. The packer ships bin/ and lib/ with prebuilt manifests.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packages = dirname(import.meta.dirname);
export const skill = fileURLToPath(new URL('../../skills/publikit/SKILL.md', import.meta.url));

export async function workspaceCatalog() {
  const { sourceCatalog } = await import('../../scripts/catalog/in-memory.mjs');
  const { packages: catalogs, sources } = sourceCatalog();
  const byPath = new Map(catalogs.map((catalog) => [join(packages, catalog.name.slice('@publikit/'.length)), catalog]));
  return { byPath, sources };
}
