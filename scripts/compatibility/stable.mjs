import assert from 'node:assert/strict';
import { json } from '../workspace.mjs';
import { releaseTag } from '../versions.mjs';

export const stable = json(new URL('./stable.json', import.meta.url));
assert.equal(releaseTag(stable.version), 'latest');
assert.match(stable.commit, /^[a-f0-9]{40}$/);

// Only the exact published baseline may reuse a version in local tests.
export function checkHistory(name, version, { status, before, versions, unpublished }, maintenance) {
  if (!maintenance) {
    assert(!versions?.includes(version), name + ' version already used');
    return;
  }
  assert.equal(version, stable.version);
  assert(Object.hasOwn(stable.integrity, name));
  assert.equal(status, 200);
  assert.equal(unpublished, false);
  assert.equal(before?.latest, version, name + ' stable baseline drift');
  assert(versions?.includes(version), name + ' missing published baseline');
}

export function requireRelease(record) {
  assert(!record.maintenance, 'Maintenance builds cannot be approved for publication');
}
