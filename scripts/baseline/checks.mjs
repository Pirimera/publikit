import { version } from '../pack.mjs';

export function checks(probe) {
  const { hooksVersion, workspace, packed, filterVisible, readOnly } = probe;
  return [
    ['hooks', hooksVersion, version],
    ['icon', packed.icon, workspace.icon],
    ['dialog', packed.dialog, workspace.dialog],
    ['filter', filterVisible, true],
    ['kanban', [readOnly.offered, readOnly.ok].join('/'), 'false/false'],
  ].map(([id, observed, expected]) => ({
    id,
    observed,
    expected,
    status: observed === expected ? 'PASS' : 'FAIL',
  }));
}
