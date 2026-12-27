import assert from 'node:assert/strict';
import test from 'node:test';
import { checks } from './checks.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { publicRepository } from '../project.mjs';
import { checkGrant } from '../licenses.mjs';
import { releaseHolds, releaseManifest, version } from '../pack.mjs';
import { stylesheet } from '../styles.mjs';
import { libraries, packages, repo, publicationOrder } from '../workspace.mjs';

test('orders internal dependencies and peers once, without dev dependencies', () => {
  const packages = [
    { name: '@publikit/app', dependencies: { '@publikit/ui': '*' }, peerDependencies: { '@publikit/hooks': '*' } },
    { name: '@publikit/ui', dependencies: { '@publikit/hooks': '*', react: '*' } },
    { name: '@publikit/hooks', devDependencies: { '@publikit/app': '*' } },
  ];
  assert.deepEqual([...publicationOrder(packages).keys()], ['@publikit/hooks', '@publikit/ui', '@publikit/app']);
  assert.throws(() => publicationOrder(packages.slice(0, 2)), /Missing workspace package.*hooks/);
  packages[2].dependencies = { '@publikit/ui': '*' };
  assert.throws(() => publicationOrder(packages), /cycle: .*hooks -> @publikit\/ui -> @publikit\/hooks/);
});

test('distinguishes the five measured regressions from new failures and corrected behavior', () => {
  const workspace = { icon: 12, dialog: 512 };
  const green = {
    workspace,
    packed: workspace,
    hooksVersion: version,
    filterVisible: true,
    readOnly: { offered: false, ok: false },
  };
  assert.deepEqual(
    checks(green).map((test) => test.status),
    Array(5).fill('PASS'),
  );
  const before = {
    workspace,
    packed: { icon: 24, dialog: 1024 },
    hooksVersion: '0.1.0-beta.0',
    filterVisible: false,
    readOnly: { offered: true, ok: true },
  };
  assert.deepEqual(
    checks(before).map((test) => test.status),
    Array(5).fill('FAIL'),
  );
  const changed = checks({ ...green, packed: { icon: 0, dialog: 512 } });
  assert.deepEqual(
    changed.filter((test) => test.status === 'FAIL').map((test) => test.id),
    ['icon'],
  );
});

test('orders each visual dependency once and keeps nonvisual packages out of CSS', () => {
  assert.deepEqual(stylesheet(['filtersbar', '@publikit/ui', 'rulebuilder']).imports, [
    '@publikit/ui',
    '@publikit/rulebuilder',
    '@publikit/filtersbar',
  ]);
  assert.deepEqual(stylesheet(['hooks']).imports, []);
  assert.throws(() => stylesheet(['not-a-package']), /Unknown library/);
  const all = libraries();
  const result = stylesheet(all.keys(), all);
  const file = 'apps/web/src/styles/publikit.css';
  assert.equal(readFileSync(join(repo, file), 'utf8').replaceAll('\r\n', '\n'), result.css, file);
});

test('converts every public entry without mutating source manifests or bundling peers', () => {
  const all = libraries();
  for (const [name, source] of all) {
    const before = structuredClone(source);
    const pkg = releaseManifest(source, false);
    assert.deepEqual(source, before);
    assert.equal(source.private, true);
    assert.equal(pkg.scripts, undefined);
    assert.equal(pkg.devDependencies, undefined);
    assert.deepEqual(Object.keys(pkg.exports), Object.keys(source.exports));
    if (pkg.bin?.publikit) {
      assert.equal(pkg.bin.publikit, './bin/publikit.mjs');
      continue;
    }
    assert.equal(pkg.main, './dist/index.js');
    assert.equal(pkg.types, './dist/index.d.ts');
    assert.equal(pkg.type, 'module');
    for (const [key, entry] of Object.entries(pkg.exports)) {
      if (typeof entry === 'string') {
        assert.match(entry, /^\.\/dist\//);
        if (key.endsWith('.css')) assert(pkg.sideEffects.includes('**/*.css'));
      } else {
        assert.match(entry.import, /\.js$/);
        assert.match(entry.types, /\.d\.ts$/);
      }
    }
    for (const [dep, range] of Object.entries({ ...pkg.dependencies, ...pkg.peerDependencies })) {
      if (dep.startsWith('@publikit/')) assert.equal(range, version, name);
    }
    assert.equal(pkg.dependencies?.react, undefined);
    assert.equal(pkg.dependencies?.['react-dom'], undefined);
    if (pkg.exports['./styles.css']) {
      const css = readFileSync(join(packages, name.slice(10), source.exports['./styles.css']), 'utf8');
      assert.match(css, /@source "/);
      assert.match(css, /@source not /);
      assert.doesNotMatch(css, /tailwindcss\/utilities|@tailwind |@import "tailwindcss"|node_modules/);
    }
    assert.equal(releaseManifest(source, true).private, true);
  }
});

test('requires the complete Pirimera MIT grant on every library including private candidates', () => {
  for (const [name, pkg] of libraries()) {
    const text = readFileSync(join(packages, name.slice(10), 'LICENSE'), 'utf8');
    checkGrant(pkg, text);
    assert.throws(() => checkGrant({ ...pkg, license: undefined }, text), /license identifier/);
    assert.throws(() => checkGrant(pkg, text.replace('Pirimera', 'Another author')), /copyright/);
    assert.throws(
      () => checkGrant(pkg, text.replace('Permission is hereby granted', 'Permission removed')),
      /MIT text/,
    );
  }
});

test('keeps experimental decoders out of the archive and preserves private dependency holds', () => {
  const manifests = libraries();
  const generative = manifests.get('@publikit/generative');
  const cli = manifests.get('@publikit/cli');
  const built = new Map([[generative.name, { archive: { manifest: releaseManifest(generative, true) } }]]);
  const project = publicRepository ? [] : ['Independent source repository pending'];
  assert.deepEqual(releaseHolds(generative, [], built), project);
  assert.equal(generative.exports['./openui'], undefined);
  assert.equal(generative.peerDependencies['@openuidev/lang-core'], undefined);
  assert.throws(() => releaseHolds({ ...generative, exports: { './openui': {} } }, [], built), /OpenUI/);
  assert.deepEqual(releaseHolds(cli, [], built), project);
  assert.deepEqual(releaseHolds(cli, [generative.name], built), [
    ...project,
    'Private dependency @publikit/generative',
  ]);
});
