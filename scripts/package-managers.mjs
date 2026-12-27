// The guides and archive checks use the same local binaries. Never fetch a CLI on demand.
export const managers = [
  { name: 'npm', add: 'install', exec: ['exec', '--offline', '--no', '--'] },
  { name: 'pnpm', add: 'add', exec: ['exec'] },
  { name: 'bun', add: 'add', exec: ['run'] },
];

export function installCommand(manager, name, version) {
  const dev = name === '@publikit/cli' ? ' -D' : '';
  return manager.name + ' ' + manager.add + dev + ' ' + name + '@' + version;
}
