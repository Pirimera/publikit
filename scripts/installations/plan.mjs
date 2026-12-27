import assert from 'node:assert/strict';

export function optionalPeers(rows) {
  const peers = new Set();
  for (const { archive: { manifest } } of rows.values()) {
    for (const [name, meta] of Object.entries(manifest.peerDependenciesMeta ?? {})) {
      if (meta.optional) peers.add(name);
    }
  }
  return [...peers].sort();
}

export function mediaEntries(peers) {
  return peers.filter(name => name.startsWith('@videojs/')).map(name => name.replace('@videojs/', '@videojs/react/media/'));
}

export function publicPaths(pkg, chart = false) {
  const paths = [];
  for (const key of Object.keys(pkg.exports)) {
    if (key === './chart' && !chart) continue;
    const entry = pkg.name + key.slice(1);
    if (key === './i18n/*.json') {
      for (const lang of ['ar', 'en', 'tr']) paths.push(entry.replace('*', lang));
    } else paths.push(entry);
  }
  return paths;
}

// Only the requested package is declared by the host. The registry exposes
// exactly the packages reachable through that archive's dependency graph.
export function installationCases(plan) {
  const cases = [];
  const groups = new Map();
  for (const [name, { wave }] of plan) {
    const reachable = new Set();
    function visit(id) {
      if (reachable.has(id)) return;
      const row = plan.get(id);
      assert(row, 'Missing package ' + id);
      reachable.add(id);
      for (const dep of row.requires) visit(dep);
    }
    visit(name);
    cases.push({ id: name, direct: [name], available: [...plan.keys()].filter(id => reachable.has(id)) });
    if (!groups.has(wave)) groups.set(wave, []);
    groups.get(wave).push(name);
  }
  const available = [];
  for (const [wave, members] of groups) {
    available.push(...members);
    for (const name of members) for (const dep of plan.get(name).requires) {
      assert(available.includes(dep), name + ' needs a later wave');
    }
    cases.push({ id: wave, direct: [...available], available: [...available], wave });
  }
  return cases;
}
