// Functional smoke test for the Host half: no Cordis required.
// Mounts `apply` against a fake ctx/webServer, then drives every route.
import { mkdtemp, mkdir, writeFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../index.js';

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch (_) {
    return false;
  }
}

let failures = 0;
function check(name, ok, detail) {
  if (ok) {
    console.log('PASS', name);
  } else {
    failures += 1;
    console.log('FAIL', name, detail === undefined ? '' : detail);
  }
}

function fakeResponse() {
  return {
    statusCode: 0,
    headers: null,
    body: '',
    writeHead(code, headers) { this.statusCode = code; this.headers = headers; },
    end(chunk) { this.body = chunk; },
    json() { try { return JSON.parse(this.body); } catch (_) { return null; } },
  };
}

const routes = new Map();
const disposed = [];
const ctx = {
  get(name) { return name === 'webServer' ? webServer : undefined; },
  effect(fn, label) { disposed.push(label); fn(); },
};
const webServer = {
  register(route) { routes.set(route.path, route.handler); return () => routes.delete(route.path); },
};

const root = await mkdtemp(join(tmpdir(), 't100-host-'));
await writeFile(join(root, 'dash.html'), '<h1>ok</h1>');
await writeFile(join(root, 'bundle.zip'), 'x');
await writeFile(join(root, 'notes.txt'), 'x');
await mkdir(join(root, 'nested'));
await writeFile(join(root, 'nested', 'deep.htm'), 'x');

apply(ctx);

check('apply registers four routes', routes.size === 4, [...routes.keys()]);
check('routes live under the client prefix',
  [...routes.keys()].every((p) => p.startsWith('/api/dsh-t100-platform/')),
  [...routes.keys()]);

async function call(path, { remoteAddress = '127.0.0.1', query = '', method = 'GET', body = null } = {}) {
  const handler = routes.get(path);
  if (!handler) throw new Error('route missing: ' + path);
  const res = fakeResponse();
  const request = {
    url: path + query,
    method,
    socket: { remoteAddress },
    async *[Symbol.asyncIterator]() {
      if (body !== null) yield Buffer.from(body, 'utf8');
    },
  };
  await handler(request, res);
  return res;
}

const status = await call('/api/dsh-t100-platform/status');
check('status 200 + ok', status.statusCode === 200 && status.json()?.ok === true, status.body);
check('status reports build', typeof status.json()?.build === 'string', status.body);

const nonLoopback = await call('/api/dsh-t100-platform/status', { remoteAddress: '10.1.2.3' });
check('non-loopback rejected 403', nonLoopback.statusCode === 403, nonLoopback.body);

const html = await call('/api/dsh-t100-platform/list', { query: '?path=' + encodeURIComponent(root) + '&kind=html' });
const htmlNames = (html.json()?.entries || []).map((e) => e.relPath).sort();
check('list html finds recursive entries', htmlNames.join(',') === 'dash.html,nested/deep.htm', htmlNames.join(','));

const archives = await call('/api/dsh-t100-platform/list', { query: '?path=' + encodeURIComponent(root) + '&kind=archives' });
const archiveNames = (archives.json()?.entries || []).map((e) => e.name);
check('list archives non-recursive + no txt', archiveNames.join(',') === 'bundle.zip', archiveNames.join(','));

const missing = await call('/api/dsh-t100-platform/list', { query: '?path=' + encodeURIComponent(join(root, 'nope')) });
check('missing dir -> 404', missing.statusCode === 404, missing.body);

const read = await call('/api/dsh-t100-platform/read', { query: '?path=' + encodeURIComponent(join(root, 'dash.html')) });
check('read html returns content', read.statusCode === 200 && read.json()?.html === '<h1>ok</h1>', read.body);

const readTxt = await call('/api/dsh-t100-platform/read', { query: '?path=' + encodeURIComponent(join(root, 'notes.txt')) });
check('read refuses non-html -> 400', readTxt.statusCode === 400, readTxt.body);

const readNoPath = await call('/api/dsh-t100-platform/read');
check('read without path -> 400', readNoPath.statusCode === 400, readNoPath.body);

const del = await call('/api/dsh-t100-platform/delete', {
  method: 'POST',
  body: JSON.stringify({ path: join(root, 'bundle.zip') }),
});
check('delete zip -> 200', del.statusCode === 200 && del.json()?.ok === true, del.body);
check('delete zip removed the file', !(await exists(join(root, 'bundle.zip'))));
check('delete reports name', del.json()?.name === 'bundle.zip', del.body);

const delTxt = await call('/api/dsh-t100-platform/delete', {
  method: 'POST',
  body: JSON.stringify({ path: join(root, 'notes.txt') }),
});
check('delete refuses non-managed ext -> 400', delTxt.statusCode === 400, delTxt.body);
check('refused delete kept the file', await exists(join(root, 'notes.txt')));

const delDir = await call('/api/dsh-t100-platform/delete', {
  method: 'POST',
  body: JSON.stringify({ path: join(root, 'nested') }),
});
check('delete refuses directory -> 400', delDir.statusCode === 400, delDir.body);
check('directory still exists', await exists(join(root, 'nested')));

const delMissing = await call('/api/dsh-t100-platform/delete', {
  method: 'POST',
  body: JSON.stringify({ path: join(root, 'gone.zip') }),
});
check('delete missing file -> 404', delMissing.statusCode === 404, delMissing.body);

const delGet = await call('/api/dsh-t100-platform/delete', { query: '?path=' + encodeURIComponent(join(root, 'dash.html')) });
check('delete rejects GET -> 405', delGet.statusCode === 405, delGet.body);
check('GET delete kept the file', await exists(join(root, 'dash.html')));

const delRemote = await call('/api/dsh-t100-platform/delete', {
  remoteAddress: '10.1.2.3',
  method: 'POST',
  body: JSON.stringify({ path: join(root, 'dash.html') }),
});
check('delete non-loopback -> 403', delRemote.statusCode === 403, delRemote.body);

const delBadBody = await call('/api/dsh-t100-platform/delete', { method: 'POST', body: 'not json' });
check('delete bad body -> 400', delBadBody.statusCode === 400, delBadBody.body);

// Mounting without a webServer must not throw.
apply({ get: () => undefined });
check('apply survives missing webServer', true);

await rm(root, { recursive: true, force: true });
console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
