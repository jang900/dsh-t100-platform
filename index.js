// T100资料平台 — host half.
//
// Exposes one Host Service (`t100folder`) through the DSH Remote API, and the
// same capability over two same-origin HTTP routes registered on the DSH web
// server:
//
//   GET /api/dsh-t100-platform/status
//   GET /api/dsh-t100-platform/list?path=<abs dir>&kind=archives|html
//   GET /api/dsh-t100-platform/read?path=<abs .html file>
//   POST /api/dsh-t100-platform/delete   {"path": "<abs file>"}
//
// The HTTP routes exist because the client half must reach arbitrary local
// folders (e.g. G:\dsh-pro\t100\downloads) that the built-in workspaceFiles API
// deliberately confines to the session workspace. If the Remote API wrapper for
// `t100folder` is unavailable in a given browser build, the client falls back
// to the routes, which are always same-origin with the page.
//
// Safety: only loopback peers may call the routes; `list` is restricted to
// .zip/.rar/.7z and .html/.htm entries, `read` refuses anything that is not a
// regular .html/.htm file below 8 MB, and `delete` only unlinks a single
// regular file whose extension is one of .zip/.rar/.7z/.html/.htm (never a
// directory, never a recursive remove).
//
// The Host half deliberately imports nothing from Cordis. A profile-installed
// bundle is resolved from its own directory, where neither `cordis` nor
// `@deepseek-ai/cordis` is available; importing either leaves the plugin row
// enabled but never mounted (fiberPhase null). `apply(ctx)` alone is enough to
// register the routes.

import { readdir, readFile, stat, unlink } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join, resolve as resolvePath } from 'node:path';

const ARCHIVE_RE = /\.(zip|rar|7z)$/i;
const HTML_RE = /\.html?$/i;
const ROUTE_PREFIX = '/api/dsh-t100-platform';
const MAX_HTML_BYTES = 8 * 1024 * 1024;
const SERVICE_NAME = 't100folder';
const BUILD = '1.4.10';

function isWindows() {
  return process.platform === 'win32';
}

function isLoopbackAddress(address) {
  if (typeof address !== 'string' || address === '') return false;
  if (address === '::1' || address === 'localhost') return true;
  // IPv4-mapped IPv6 loopback, e.g. ::ffff:127.0.0.1
  if (/^::ffff:127\./i.test(address)) return true;
  return /^127\./.test(address);
}

export function apply(ctx) {
  const webServer = ctx.get ? ctx.get('webServer') : undefined;
  if (webServer && typeof webServer.register === 'function') {
    registerRoutes(ctx, webServer);
  } else {
    console.warn('[t100-platform] webServer service unavailable; HTTP routes were not registered');
  }

  // Best-effort Remote API exposure for `t100folder`. Some Cordis builds only
  // accept Service instances; the HTTP routes below carry the client either way.
  exposeService(ctx);
}

/**
 * The service object handed to the Remote API wrapper, kept separate from a
 * Cordis Service class so this file imports nothing from Cordis.
 */
export function createService() {
  return {
    /**
     * List archive files directly under `path` (non-recursive).
     */
    async listArchives(path) {
      const listing = await listByPattern(path, ARCHIVE_RE, false);
      return listing.entries;
    },

    /**
     * List *.html / *.htm files under `path`, recursive by default.
     */
    async listHtml(path, recursive) {
      const listing = await listByPattern(path, HTML_RE, recursive !== false);
      return listing.entries;
    },

    /**
     * Read an already-generated dashboard HTML file from an absolute path.
     */
    async readHtml(path) {
      return readHtmlFile(path);
    },

    /**
     * Delete one managed file (.zip/.rar/.7z/.html/.htm) from an absolute path.
     */
    async removeFile(path) {
      return deleteLocalFile(path);
    },
  };
}

function exposeService(ctx) {
  try {
    const registry = typeof ctx.set === 'function' ? ctx : undefined;
    if (!registry) return;
    const service = createService();
    const undo = registry.set(SERVICE_NAME, service);
    if (typeof undo === 'function' && typeof ctx.effect === 'function') {
      ctx.effect(undo, `t100-platform service ${SERVICE_NAME}`);
    }
  } catch (error) {
    // A Service-key mismatch must not break the HTTP routes the client depends on.
    console.warn('[t100-platform] t100folder service registration skipped:', error && error.message ? error.message : error);
  }
}

// ---------------------------------------------------------------------------
// HTTP routes (registered on the DSH web server, same origin as the page)
// ---------------------------------------------------------------------------

function registerRoutes(ctx, webServer) {
  const register = (path, handler) => {
    const dispose = () => webServer.register({ kind: 'exact', path: ROUTE_PREFIX + path, handler });
    if (typeof ctx.effect === 'function') {
      try {
        ctx.effect(dispose, `t100-platform route ${path}`);
        return;
      } catch (_) {
        // fall through to a direct registration
      }
    }
    dispose();
  };

  register('/status', async (request, response) => {
    if (!isLoopbackAddress(request.socket && request.socket.remoteAddress)) {
      sendJson(response, 403, { ok: false, error: '已拒绝非本机请求' });
      return;
    }
    sendJson(response, 200, { ok: true, service: SERVICE_NAME, build: BUILD });
  });

  register('/list', async (request, response) => {
    if (!isLoopbackAddress(request.socket && request.socket.remoteAddress)) {
      sendJson(response, 403, { ok: false, error: '已拒绝非本机请求' });
      return;
    }
    const url = new URL(request.url || '/', 'http://localhost');
    const path = url.searchParams.get('path') || '';
    const kind = (url.searchParams.get('kind') || 'archives').toLowerCase();
    const recurse = url.searchParams.get('recurse') !== '0';
    const pattern = kind === 'html' ? HTML_RE : ARCHIVE_RE;
    try {
      const listing = kind === 'html'
        ? await listByPattern(path, pattern, recurse)
        : await listByPattern(path, pattern, false);
      sendJson(response, 200, { ok: true, entries: listing.entries });
    } catch (error) {
      const code = error && error.code ? String(error.code) : 'list-failed';
      sendJson(response, code === 'ENOENT' ? 404 : 400, { ok: false, code, error: String(error && error.message ? error.message : error) });
    }
  });

  register('/read', async (request, response) => {
    if (!isLoopbackAddress(request.socket && request.socket.remoteAddress)) {
      sendJson(response, 403, { ok: false, error: '已拒绝非本机请求' });
      return;
    }
    const url = new URL(request.url || '/', 'http://localhost');
    const path = url.searchParams.get('path') || '';
    try {
      const file = await readHtmlFile(path);
      sendJson(response, 200, { ok: true, path: file.path, name: file.name, size: file.size, mtime: file.mtime, html: file.html });
    } catch (error) {
      const code = error && error.code ? String(error.code) : 'read-failed';
      sendJson(response, code === 'ENOENT' ? 404 : 400, { ok: false, code, error: String(error && error.message ? error.message : error) });
    }
  });
  register('/delete', async (request, response) => {
    if (!isLoopbackAddress(request.socket && request.socket.remoteAddress)) {
      sendJson(response, 403, { ok: false, error: '已拒绝非本机请求' });
      return;
    }
    if (String(request.method || 'GET').toUpperCase() !== 'POST') {
      sendJson(response, 405, { ok: false, error: '请用 POST 提交 { path }' });
      return;
    }
    try {
      const body = await readJsonBody(request);
      const removed = await deleteLocalFile(body && body.path);
      sendJson(response, 200, { ok: true, path: removed.path, name: removed.name, size: removed.size });
    } catch (error) {
      const code = error && error.code ? String(error.code) : 'delete-failed';
      sendJson(response, code === 'ENOENT' ? 404 : 400, { ok: false, code, error: String(error && error.message ? error.message : error) });
    }
  });
}

function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

async function readHtmlFile(path) {
  const raw = typeof path === 'string' ? path.trim() : '';
  if (!raw) {
    const error = new Error('缺少文件路径');
    error.code = 'missing-path';
    throw error;
  }
  const target = normalizeDir(raw);
  if (!HTML_RE.test(target)) {
    const error = new Error('只允许读取 .html/.htm 文件：' + target);
    error.code = 'not-html';
    throw error;
  }
  const statResult = await stat(target);
  if (!statResult.isFile()) {
    const error = new Error('不是文件：' + target);
    error.code = 'not-a-file';
    throw error;
  }
  if (statResult.size > MAX_HTML_BYTES) {
    const error = new Error('文件过大（>8MB）：' + target);
    error.code = 'file-too-large';
    throw error;
  }
  const html = await readFile(target, 'utf8');
  return { path: target, name: basename(target), size: statResult.size, mtime: statResult.mtimeMs, html };
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 64 * 1024) {
      const error = new Error('请求体过大');
      error.code = 'body-too-large';
      throw error;
    }
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    const error = new Error('请求体不是合法 JSON');
    error.code = 'bad-body';
    throw error;
  }
}

// Delete exactly one regular file whose extension is one of the ones this
// plugin manages. Never touches directories, never recursive.
async function deleteLocalFile(path) {
  const raw = typeof path === 'string' ? path.trim() : '';
  if (!raw) {
    const error = new Error('缺少文件路径');
    error.code = 'missing-path';
    throw error;
  }
  const target = normalizeDir(raw);
  if (!ARCHIVE_RE.test(target) && !HTML_RE.test(target)) {
    const error = new Error('只允许删除 .zip/.rar/.7z/.html/.htm 文件：' + target);
    error.code = 'not-allowed-ext';
    throw error;
  }
  const statResult = await stat(target);
  if (!statResult.isFile()) {
    const error = new Error('不是文件（拒绝删除目录）：' + target);
    error.code = 'not-a-file';
    throw error;
  }
  await unlink(target);
  return { path: target, name: basename(target), size: statResult.size };
}

async function listByPattern(path, pattern, recursive) {
  const raw = typeof path === 'string' ? path.trim() : '';
  if (!raw) {
    const error = new Error('缺少文件夹路径');
    error.code = 'missing-path';
    throw error;
  }
  const target = normalizeDir(raw);
  const statResult = await stat(target);
  if (!statResult.isDirectory()) {
    const error = new Error('不是文件夹：' + target);
    error.code = 'not-a-directory';
    throw error;
  }
  const files = [];
  await collect(target, '', 0);
  files.sort((a, b) => (b.mtime || 0) - (a.mtime || 0) || a.name.localeCompare(b.name));
  const parent = parentOf(target);
  return {
    path: target,
    parent,
    crumbs: crumbsOf(target),
    home: homedir(),
    sep: isWindows() ? '\\' : '/',
    entries: files,
  };

  async function collect(dir, rel, depth) {
    if (depth > 8) return;
    let dirents;
    try {
      dirents = await readdir(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const dirent of dirents) {
      const full = join(dir, dirent.name);
      if (dirent.isDirectory()) {
        if (!recursive) continue;
        if (dirent.name.startsWith('.') || dirent.name === 'node_modules') continue;
        await collect(full, rel ? rel + '/' + dirent.name : dirent.name, depth + 1);
        continue;
      }
      if (!dirent.isFile()) continue;
      if (!pattern.test(dirent.name)) continue;
      let size = null;
      let mtime = null;
      try {
        const entryStat = await stat(full);
        size = entryStat.size;
        mtime = entryStat.mtimeMs;
      } catch (_) {
        // File vanished between readdir and stat — still list the name.
      }
      files.push({ name: dirent.name, path: full, relPath: rel ? rel + '/' + dirent.name : dirent.name, size, mtime });
    }
  }
}

function normalizeDir(raw) {
  let value = raw;
  if (value === '' || value === '~') value = homedir();
  else if (value.startsWith('~/') || value.startsWith('~\\')) value = join(homedir(), value.slice(2));
  // Forward slashes are fine on Windows too, but normalise them so crumbs and
  // joins stay consistent with what the OS dialog returned.
  if (isWindows()) value = value.replace(/\//g, '\\');
  return resolvePath(value);
}

function parentOf(target) {
  const parent = resolvePath(target, '..');
  return parent === target ? target : parent;
}

function crumbsOf(target) {
  if (isWindows()) {
    const root = /^([a-zA-Z]:\\)/.exec(target);
    const crumbs = [];
    if (root) {
      crumbs.push({ name: root[1].replace(/\\$/, '') || root[1], path: root[1] });
      const rest = target.slice(root[1].length).split('\\').filter(Boolean);
      let acc = root[1];
      for (const part of rest) {
        acc = acc.endsWith('\\') ? acc + part : acc + '\\' + part;
        crumbs.push({ name: part, path: acc });
      }
      return crumbs;
    }
    return [{ name: target, path: target }];
  }
  const crumbs = [{ name: '/', path: '/' }];
  let acc = '';
  for (const part of target.split('/').filter(Boolean)) {
    acc = acc + '/' + part;
    crumbs.push({ name: part, path: acc });
  }
  return crumbs;
}
