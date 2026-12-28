import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { isDeepStrictEqual } from 'node:util';
import { needsWithdrawal, releaseTag } from '../versions.mjs';

export const integrity = (bytes) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');

// Only the test process knows the write key. No forwarding, configurable origin,
// filesystem paths from requests, npm credentials or npm publication endpoint.
export async function startRehearsal(rows, faults = new Map()) {
  const key = randomUUID();
  const records = new Map();
  const files = new Map();
  const downloads = new Set();
  const downloaded = new Map();
  const rejected = [];
  const attempts = [];
  const interruptions = new Map(faults);
  for (const { name, before, manifest } of rows.values()) {
    assert.match(name, /^@publikit\/[a-z0-9-]+$/);
    const versions = Object.fromEntries(Object.values(before ?? {}).map((version) => [version, { name, version }]));
    assert(!versions[manifest.version]);
    records.set(name, { name, versions, 'dist-tags': { ...before } });
  }

  const server = createServer(async (req, res) => {
    const reply = (status, data) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    try {
      const path = decodeURIComponent(req.url.slice(1).split('?')[0]);
      if (req.method === 'GET' && files.has(path)) {
        const { name, bytes } = files.get(path);
        downloads.add(name);
        downloaded.set(name, integrity(bytes));
        res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': bytes.length });
        return res.end(bytes);
      }
      const row = rows.get(path);
      const record = records.get(path);
      if (!row) {
        rejected.push(path);
        return reply(404, {});
      }
      const { name, manifest, sha512, file, before } = row;
      const { version } = manifest;
      const tag = releaseTag(version);
      const current = record.versions[version];
      if (req.method === 'GET') return !current && before === null ? reply(404, {}) : reply(200, record);
      if (req.headers['x-rehearsal-key'] !== key) return reply(403, {});
      if (req.method === 'PATCH') {
        if (!current || !isDeepStrictEqual(record['dist-tags'], { ...before, [tag]: version })) return reply(409, {});
        record['dist-tags'] = !before?.latest && tag === 'latest' ? { ...before, latest: version } : { ...before };
        if (needsWithdrawal(before, version)) current.deprecated = 'Withdrawn during local rehearsal';
        return reply(200, {});
      }
      if (req.method !== 'PUT') return reply(405, {});
      attempts.push(name);
      if (current || !isDeepStrictEqual(record['dist-tags'], { ...before })) return reply(409, {});
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > row.bytes.length) return reply(413, {});
        chunks.push(chunk);
      }
      const bytes = Buffer.concat(chunks);
      if (integrity(bytes) !== sha512) return reply(422, {});
      const fault = interruptions.get(name);
      interruptions.delete(name);
      if (fault === 'before') return res.destroy();
      const route = name + '/-/' + file;
      files.set(route, { name, bytes });
      record.versions[version] = { ...manifest, dist: { integrity: sha512, tarball: url + route } };
      record['dist-tags'][tag] = version;
      if (fault === 'after') return res.destroy();
      reply(201, {});
    } catch {
      reply(400, {});
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const request = (route, options) => fetch(url + route, {
    ...options, redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  async function write(name, method, body) {
    assert(rows.has(name));
    const response = await request(name, { method, body, headers: { 'x-rehearsal-key': key } });
    await response.text();
    assert(response.ok, name + ' ' + method + ' HTTP ' + response.status);
  }
  return {
    url, downloads, downloaded, rejected, attempts,
    async read(name) {
      assert(rows.has(name));
      const response = await request(name);
      if (response.status === 404) return null;
      assert(response.ok);
      return response.json();
    },
    async download(name, tarball) {
      const route = name + '/-/' + rows.get(name).file;
      assert.equal(tarball, url + route);
      const response = await request(route);
      assert(response.ok);
      return Buffer.from(await response.arrayBuffer());
    },
    upload: (row) => write(row.name, 'PUT', row.bytes),
    restore: (name) => write(name, 'PATCH'),
    close() {
      server.close();
      server.closeAllConnections();
    },
  };
}
