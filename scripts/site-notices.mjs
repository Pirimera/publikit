import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { json, packages, repo } from './workspace.mjs';
import { dependencyDirectory, noticesName, siteNotices } from './notices.mjs';

const web = join(repo, 'apps/web');
const fonts = ['inter', 'space-grotesk', 'jetbrains-mono'].map(name => '@fontsource-variable/' + name);
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');

function baseFolders() {
  // CSS imports, Astro's inline runtime and the two virtual client helpers do not
  // necessarily appear as JS module paths in the output chunks.
  const folders = new Set([...fonts, 'astro', '@tailwindcss/typography', 'tailwindcss', 'vite']
    .map(name => dependencyDirectory(web, name)));
  folders.add(dependencyDirectory(join(packages, 'ui'), 'tw-animate-css'));
  folders.add(dependencyDirectory(dependencyDirectory(web, 'vite'), 'rolldown'));
  return folders;
}

export function clientPackage(id) {
  const file = id.replaceAll('\\', '/').replace(/^\0/, '');
  if (!file.includes('/node_modules/')) return;
  const folder = file.match(/^(.+\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
  assert(folder && existsSync(join(folder, 'package.json')), 'Cannot identify client module ' + id);
  return resolve(folder);
}

export function verifyAssets(dist) {
  const allowed = new Map();
  const add = (folder, owner, accept) => {
    for (const file of readdirSync(folder, { withFileTypes: true })) {
      if (file.isFile() && accept(file.name)) allowed.set(hash(join(folder, file.name)), owner);
    }
  };
  add(join(repo, 'brand/favicon'), 'Pirimera', () => true);
  add(join(repo, 'brand/social'), 'Pirimera', name => name === 'publikit-og-1200x630.png');
  for (const font of fonts) {
    add(join(dependencyDirectory(web, font), 'files'), font, name => name.endsWith('.woff2'));
  }
  const assets = {};
  for (const file of readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || ['.js', '.css', '.html', '.json'].includes(extname(file.name)) || file.name === noticesName) continue;
    // These two Astro endpoints are generated from the public page inventory.
    // check-site.mjs verifies their full contents against that inventory.
    if (resolve(file.parentPath) === resolve(dist) && ['robots.txt', 'sitemap.xml'].includes(file.name)) {
      assets[file.name] = 'Pirimera';
      continue;
    }
    const owner = allowed.get(hash(join(file.parentPath, file.name)));
    assert(owner, 'Review new or modified public asset ' + file.name);
    assets[file.name] = owner;
  }
  for (const font of fonts) assert(Object.values(assets).includes(font), 'Missing licensed font ' + font);
  return assets;
}

export function notices() {
  const folders = baseFolders();
  return {
    name: 'publikit-notices',
    hooks: {
      'astro:config:setup'({ updateConfig }) {
        updateConfig({ vite: { plugins: [{
          name: 'publikit-client-modules',
          generateBundle(_, bundle) {
            if (this.environment.name !== 'client') return;
            for (const chunk of Object.values(bundle)) {
              if (chunk.type !== 'chunk') continue;
              for (const id of Object.keys(chunk.modules)) {
                const folder = clientPackage(id);
                if (folder) folders.add(folder);
              }
            }
          },
        }] } });
      },
      'astro:server:setup'({ server }) {
        server.middlewares.use('/' + noticesName, (_, res) => {
          const built = join(web, 'dist', noticesName);
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(existsSync(built) ? readFileSync(built) :
            'Development preview. Build the website to include all client chunks.\n\n' + siteNotices(folders));
        });
      },
      'astro:build:done'({ dir }) {
        const dist = fileURLToPath(dir);
        const ids = [...folders].map(folder => {
          const pkg = json(join(folder, 'package.json'));
          return pkg.name + '@' + pkg.version;
        }).sort();
        for (const name of ['react', 'lucide-react', '@ui-sdk/react', 'sugar-high']) {
          assert(ids.some(id => id.startsWith(name + '@')), 'Missing client modules for ' + name);
        }
        const assets = verifyAssets(dist);
        writeFileSync(join(dist, noticesName), siteNotices(folders));
        const out = join(repo, 'test-results');
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, 'site-licenses.json'), JSON.stringify({ ids, assets }, null, 2) + '\n');
      },
    },
  };
}
