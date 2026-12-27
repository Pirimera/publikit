import assert from 'node:assert/strict';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { json, repo, run } from '../workspace.mjs';
import { stylesheet, theme } from '../../packages/cli/lib/styles.mjs';
import { uiEntry } from '../baseline/ui-entry.mjs';
import { assertInside } from './install.mjs';

export function checkInstalledTools(dir, rows, skillSource = join(dir, 'node_modules/@publikit/cli/skills/publikit/SKILL.md')) {
  const base = join(dir, 'node_modules');
  const cli = json(join(base, '@publikit/cli/package.json'));
  assert.equal(cli.version, rows.get('@publikit/cli').archive.manifest.version);
  const info = JSON.parse(run(dir, process.execPath, join(base, cli.name, cli.bin.publikit), 'info', '--json'));
  assert.deepEqual(info.packages.map((pkg) => pkg.name).sort(), [...rows.keys()].sort());
  const skill = (action) => JSON.parse(run(dir, process.execPath, join(base, cli.name, cli.bin.publikit), 'skill', action, '--json'));
  const installed = skill('install');
  assert.equal(installed.changed, true);
  assert.equal(installed.version, cli.version);
  assert.equal(installed.file, '.agents/skills/publikit/SKILL.md');
  const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const source = read(join(repo, 'skills/publikit/SKILL.md'));
  assert.equal(read(skillSource), source);
  const digest = createHash('sha256').update(cli.version + '\n' + source).digest('hex');
  const expected = source + '\n<!-- publikit-skill ' + cli.version + ' ' + digest + ' -->\n';
  assert.equal(read(join(dir, installed.file)), expected);
  assert.equal(skill('check').version, cli.version);
  assert.equal(skill('update').changed, false);
  assert.equal(read(join(dir, installed.file)), expected);
  run(
    dir,
    process.execPath,
    '--input-type=module',
    '-e',
    `
    import assert from 'node:assert/strict';
    import {validateLayout} from '@publikit/generative/schema';
    const sources=[{type:'Metric',key:'total',description:'Total'}];
    const layout={type:'Report',sections:[{type:'Metric',source:'total'}]};
    assert.equal(validateLayout(layout,sources).status,'ready');
    assert.notEqual(validateLayout(layout,[]).status,'ready');
  `,
  );
  return info;
}

export function checkConsumer(dir, rows, optional) {
  const base = join(dir, 'node_modules');
  const resolve = createRequire(join(dir, 'package.json')).resolve;
  const manifests = new Map();
  const entries = [],
    css = [],
    imports = [],
    keys = [];
  if (optional) assertInside(dir, resolve('recharts'));
  else assert.throws(() => resolve('recharts'), { code: 'MODULE_NOT_FOUND' });
  assert.throws(() => resolve('@openuidev/lang-core'), { code: 'MODULE_NOT_FOUND' });
  assert.throws(() => resolve('@publikit/generative/openui'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  for (const { name, requires } of rows.values()) {
    const path = realpathSync(join(base, name));
    const pkg = json(join(path, 'package.json'));
    manifests.set(name, pkg);
    const from = createRequire(join(path, 'package.json')).resolve;
    for (const dep of requires) {
      const linked = from
        .paths(dep)
        .map((root) => join(root, dep))
        .find(existsSync);
      assert.equal(realpathSync(linked), realpathSync(join(base, dep)), name + ' duplicate ' + dep);
    }
    for (const key of Object.keys(pkg.exports)) {
      const entry = name + key.slice(1);
      if (key.endsWith('.css')) {
        css.push(entry);
        continue;
      }
      if (!optional && key === './chart') continue;
      if (key === './i18n/*.json') {
        for (const lang of ['ar', 'en', 'tr']) entries.push(entry.replace('*', lang));
      } else entries.push(entry);
    }
  }
  for (const [index, entry] of entries.entries()) {
    const id = 'api' + index;
    imports.push('import * as ' + id + ' from ' + JSON.stringify(entry) + ';');
    keys.push('Object.keys(' + id + ').sort()');
  }
  checkInstalledTools(dir, rows);
  const styles = stylesheet(manifests.keys(), manifests);
  const extras = css.filter((key) => !key.endsWith('/styles.css') && !key.endsWith('/palette.css'));
  const sheet = [
    theme.layers,
    '@import "tailwindcss" source(none);',
    styles.css,
    ...extras.map((key) => '@import "' + key + '";'),
    theme.palette,
    theme.dark,
    '@source "./main.tsx";',
  ];
  writeFileSync(join(dir, 'app.css'), sheet.join('\n'));
  const installedCli = manifests.get('@publikit/cli');
  const doctor = JSON.parse(run(dir, process.execPath, join(base, installedCli.name, installedCli.bin.publikit), 'doctor', '--json'));
  assert.deepEqual(doctor.issues, []);
  writeFileSync(
    join(dir, 'index.html'),
    '<link rel="icon" href="data:,"><div id="root"></div><script type="module" src="/main.tsx"></script>',
  );
  // Sentinels live outside the published dist tree. Even with a package symlink they must never affect the host.
  writeFileSync(join(base, '@publikit/ui/docs/examples/excluded.tsx'), '<div className="w-[92713px]" />');
  writeFileSync(join(base, '@publikit/ui/excluded.test.tsx'), '<div className="w-[92714px]" />');
  writeFileSync(
    join(dir, 'main.tsx'),
    [
      '/// <reference types="vite/client" />',
      'import "./app.css";',
      ...imports,
      uiEntry,
      'document.body.dataset.exports=JSON.stringify([' + keys.join(',') + ']);',
      'document.body.className="min-w-[31px]";',
    ].join('\n'),
  );
  // A source build sees every module augmentation. A pack author only sees the published declarations.
  writeFileSync(
    join(dir, 'editor-command.ts'),
    `import type { CommandItem } from '@publikit/block-editor/pack-kit';

export const mediaCommand: CommandItem['command'] = ({ editor }) => {
  editor.chain().focus().openMediaPicker('video').run();
  editor.commands.openMediaPicker('image');
  editor.storage.hostBridge.runAiTool?.('demo', {});
  // @ts-expect-error Media filters are a closed set.
  editor.commands.openMediaPicker('unknown');
};
`,
  );
  const checkTypes = (entry) => run(
    dir,
    process.execPath,
    join(base, 'typescript/bin/tsc6'),
    '--noEmit',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    '--target',
    'es2022',
    '--jsx',
    'react-jsx',
    '--strict',
    '--skipLibCheck',
    '--resolveJsonModule',
    '--noUncheckedSideEffectImports',
    entry,
  );
  checkTypes('editor-command.ts');
  checkTypes('main.tsx');
  return { entries, css };
}
