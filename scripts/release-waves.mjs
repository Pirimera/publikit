import assert from 'node:assert/strict';
import { publicationOrder } from './workspace.mjs';

// Within each wave the list breaks ties between packages ready at the same time.
// Packages that are not on npm yet come first, because the owner has to send them.
const waves = {
  A: ['utils', 'hooks', 'ui', 'rulebuilder', 'filtersbar', 'views', 'generative', 'cli'],
  B: ['gridlayout', 'activity', 'bottomnavigation', 'colorpicker', 'filebrowser', 'imagepicker', 'media', 'navigationrail', 'timeline'],
  C: ['liquid-glass', 'live-activity', 'dynamicbar', 'block-editor'],
};

export function releasePlan(manifests) {
  const graph = publicationOrder(manifests);
  const plan = new Map();
  for (const [wave, members] of Object.entries(waves)) {
    const pending = members.map((member) => '@publikit/' + member);
    for (const name of pending) assert(graph.has(name), 'Missing wave package ' + name);
    while (pending.length) {
      const next = pending.findIndex((name) => graph.get(name).every((dep) => plan.has(dep)));
      assert(next >= 0, 'Wave ' + wave + ' needs a later package for ' + pending.join(', '));
      const [name] = pending.splice(next, 1);
      assert(!plan.has(name), 'Repeated wave package ' + name);
      plan.set(name, { wave, requires: graph.get(name) });
    }
  }
  assert.equal(plan.size, graph.size, 'Unassigned release package');
  return plan;
}
