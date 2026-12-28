import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { basename } from 'node:path';
import { releaseTag } from '../versions.mjs';

// An immutable scope-only registry. It has no proxy, write route, or filesystem path derived from a request.
export async function startRegistry(rows, { unpublished = [] } = {}) {
  // npm checks the target name during publish --dry-run, even for a first release.
  const absent = new Set(unpublished);
  for (const name of absent) {
    assert.match(name, /^@publikit\/[a-z0-9-]+$/);
    assert(!rows.has(name), name + ' cannot be both installed and unpublished');
  }
  const routes = new Map();
  const downloads = new Set();
  const rejected = [];
  const server = createServer((req, res) => {
    const answer = (code, type, body) => {
      res.writeHead(code, { 'content-type': type, 'content-length': body.length, 'cache-control': 'no-store' });
      res.end(body);
    };
    const error = (code) => answer(code, 'application/json', Buffer.from('{"error":"unavailable"}'));
    if (!['GET', 'HEAD'].includes(req.method)) {
      rejected.push(req.method);
      return error(405);
    }
    let key;
    try {
      key = decodeURIComponent(req.url.split('?')[0].slice(1));
    } catch {
      return error(400);
    }
    const route = routes.get(key);
    if (!route) {
      if (key.startsWith('@publikit/') && !absent.has(key)) rejected.push(key);
      return error(404);
    }
    if (route.archive && req.method === 'GET') downloads.add(route.archive);
    answer(200, route.type, route.body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  function close() {
    server.close();
    server.closeAllConnections();
  }
  try {
    for (const {
      name,
      path,
      requires,
      archive: { manifest, integrity },
    } of rows.values()) {
      assert.equal(name, manifest.name);
      assert.match(name, /^@publikit\/[a-z0-9-]+$/);
      for (const dep of requires) assert(routes.has(dep), name + ' before ' + dep);
      const data = readFileSync(path);
      assert.equal('sha512-' + createHash('sha512').update(data).digest('base64'), integrity);
      const key = name + '/-/' + basename(path);
      const dist = { integrity, tarball: url + key, shasum: createHash('sha1').update(data).digest('hex') };
      const metadata = {
        name,
        'dist-tags': { [releaseTag(manifest.version)]: manifest.version },
        versions: { [manifest.version]: { ...manifest, dist } },
      };
      routes.set(name, { body: Buffer.from(JSON.stringify(metadata)), type: 'application/json' });
      routes.set(key, { archive: name, body: data, type: 'application/octet-stream' });
    }
    return { url, downloads, rejected, close };
  } catch (error) {
    close();
    throw error;
  }
}
