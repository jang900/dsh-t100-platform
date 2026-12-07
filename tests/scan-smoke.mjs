// Directory-scan smoke test: the desktop shell cannot read a folder index, so
// the panel asks the Session once and parses a JSON answer. This test proves
// the parsing/mapping/caching contract without any live Host.
// Plain ESM, no deps: loads client.js with a stub loader + minimal React.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CLIENT = new URL('../client.js', import.meta.url);
const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(CLIENT, 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__SCAN_TEST__ = { parseScanPayload, scanItemsFromPayload, scanCacheGet, scanCacheGetAny, scanCachePut, listWithCache, scanFolderViaAgent, waitForJsonInFeed, startDirScanJob, jobSnapshot, dirScanJobKind, listViaWorkspaceSession, wsRootOf, withSessionBinding, findBoundSessionId };\n' + MARK);

const React = {
  createElement(type, props, ...children) {
    const kids = children.length === 0 ? undefined : children.length === 1 ? children[0] : children;
    const p = Object.assign({}, props || {});
    if (kids !== undefined) p.children = kids;
    return { $$el: true, type, props: p };
  },
  useState(init) { return [typeof init === 'function' ? init() : init, () => {}]; },
  useEffect() {},
  useMemo(fn) { return fn(); },
  useCallback(fn) { return fn; },
  useRef(v) { return { current: v }; },
};

const document = {
  head: { appendChild() {} },
  body: { style: {} },
  getElementById() { return null; },
  createElement() { return { textContent: '', setAttribute() {} }; },
};
const localStore = new Map();
// The T100 root is operator-configured (no author default): seed it here so the
// scan assertions exercise a real install's state.
localStore.set('__T100_WORKSPACE_HOME__', 'G:\\dsh-pro\\t100');
const localStorage = {
  getItem: (k) => (localStore.has(k) ? localStore.get(k) : null),
  setItem: (k, v) => { localStore.set(k, String(v)); },
  removeItem: (k) => { localStore.delete(k); },
};
let captured = null;
const window = {
  __ModuleLoader__: { load(def) { captured = def; } },
  addEventListener() {}, removeEventListener() {},
  setTimeout, clearTimeout, setInterval, clearInterval,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: { href: 'dsh-app://local/', protocol: 'dsh-app:' },
};

const sandbox = { window, document, localStorage, navigator: { userAgent: 'scan-smoke' }, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'client.js' });

const mod = captured.factory((name) => {
  if (name === 'react') return React;
  throw new Error('unexpected require: ' + name);
});
mod.apply({
  effect(fn) { fn(); }, on() {}, get() { return null; },
  slots: { inject(_n, fn) { fn(); }, register() { return () => {}; } },
  layout: {}, sessions: { list: { getSnapshot: () => ({ byId: {}, ids: [] }) } }, remote: {},
});

const T = sandbox.__SCAN_TEST__;
if (!T) throw new Error('test exports missing');

let failures = 0;
const check = (label, cond, extra) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (cond || extra === undefined ? '' : ' → ' + JSON.stringify(extra)));
  if (!cond) failures++;
};

// --- reply parsing: bare, fenced, and buried in prose ------------------------
const bare = T.parseScanPayload('[{"name":"a.zip","size":10}]');
check('bare JSON array parsed', Array.isArray(bare) && bare.length === 1, bare);
const fenced = T.parseScanPayload('结果如下：\n```json\n[{"name":"b.rar","size":0}]\n```\n');
check('fenced JSON parsed', Array.isArray(fenced) && fenced[0].name === 'b.rar', fenced);
const prose = T.parseScanPayload('我列好了：[{"name":"c.7z","size":2048}] 以上。');
check('array inside prose parsed', Array.isArray(prose) && prose[0].size === 2048, prose);
check('garbage → null', T.parseScanPayload('none') === null);

// --- mapping: only the requested extension, absolute paths built ------------
const dir = 'G:\\dsh-pro\\t100\\downloads';
const mapped = T.scanItemsFromPayload(dir, 'archives', [
  { name: 'A.zip', size: 1024 },
  { name: 'B.html', size: 10 },
  { name: 'keep.rar' },
  { name: 'nested\\dir\\C.7Z', size: 5 },
  { name: '' },
]);
check('only archives kept', mapped.map((m) => m.name).join(',') === 'A.zip,C.7Z,keep.rar', mapped.map((m) => m.name));
check('absolute path joined', mapped.every((m) => m.path.startsWith(dir + '\\')), mapped.map((m) => m.path));
check('missing size tolerated', mapped.find((m) => m.name === 'keep.rar').sizeBytes === -1);
const html = T.scanItemsFromPayload(dir, 'html', [{ name: 'x.html', size: 20 }, { name: 'y.zip' }]);
check('html mode filters', html.length === 1 && html[0].name === 'x.html', html);

// --- end-to-end: agent reply → items → cache --------------------------------
const entries = [];
const binding = {
  session: {
    async prompt() {
      entries.push({
        event: {
          seq: entries.length + 1,
          type: 'assistant/message',
          data: { message: { content: [{ type: 'text', text: '[{"name":"from-agent.zip","size":42}]' }] } },
        },
      });
      return { ok: true };
    },
  },
  eventSource: { getSnapshot: () => ({ entries }) },
};
const ctx = {
  sessions: {
    list: { getSnapshot: () => ({ byId: { s1: { id: 's1', retainedBy: { mainView: 1 } } }, ids: ['s1'] }) },
    binding: () => binding,
  },
};
const items = await T.scanFolderViaAgent(ctx, dir, 'archives', { timeoutMs: 4000 });
check('agent reply became items', items.length === 1 && items[0].name === 'from-agent.zip', items);
const cached = T.scanCacheGet(dir, 'archives');
check('result cached for the folder', Array.isArray(cached) && cached.length === 1, cached);
check('cache is keyed by kind', T.scanCacheGet(dir, 'html') === null);

// --- the reply may stream instead of landing as a durable message -----------
// Before 1.1.1 this shape left the UI stuck on "扫描中…": only
// assistant/message was inspected and the runner waited for the turn to settle.
const streamEntries = [];
const streamBinding = {
  session: {
    async prompt() {
      streamEntries.push({
        event: { seq: 1, type: 'assistant-stream', data: { delta: '好的，列好了：' } },
      });
      streamEntries.push({
        event: { seq: 2, type: 'assistant-stream', data: { delta: '[{"name":"streamed.7z","size":9}]' } },
      });
      return { ok: true };
    },
  },
  eventSource: { getSnapshot: () => ({ entries: streamEntries }) },
};
const streamed = await T.scanFolderViaAgent(
  { sessions: { list: { getSnapshot: () => ({ byId: { s1: { id: 's1' } }, ids: ['s1'] }) }, binding: () => streamBinding } },
  'G:\\dsh-pro\\t100\\live', 'archives', { timeoutMs: 4000 }
);
check('streamed delta reply parsed', streamed.length === 1 && streamed[0].name === 'streamed.7z', streamed);

// --- and it must give up instead of hanging forever -------------------------
const silent = {
  session: { async prompt() { return { ok: true }; } },
  eventSource: { getSnapshot: () => ({ entries: [] }) },
};
let rejected = null;
try {
  await T.waitForJsonInFeed(silent, -1, 1200);
} catch (err) {
  rejected = err;
}
check('times out instead of hanging', !!rejected && /秒/.test(rejected.message), rejected && rejected.message);

// --- the listing is a job: it survives leaving the tab and keeps its result --
const jobEntries = [];
const jobBinding = {
  session: {
    async prompt() {
      jobEntries.push({ event: { seq: 1, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '[{"name":"job-a.zip","size":7}]' }] } } } });
      jobEntries.push({ event: { seq: 2, type: 'turn/end', data: {} } });
      return { ok: true };
    },
  },
  eventSource: { getSnapshot: () => ({ entries: jobEntries }) },
};
const jobCtx = {
  sessions: {
    list: { getSnapshot: () => ({ byId: { s1: { id: 's1' } }, ids: ['s1'] }) },
    binding: () => jobBinding,
  },
};
const jobDir = 'G:\\dsh-pro\\t100\\jobdir';
const jobKind = T.dirScanJobKind(jobDir, 'archives');
T.startDirScanJob({ ctx: jobCtx, dir: jobDir, kind: 'archives' });
check('dir scan runs as a job', T.jobSnapshot(jobKind).running === true, T.jobSnapshot(jobKind));
await new Promise((r) => setTimeout(r, 1200));
const jobDone = T.jobSnapshot(jobKind);
check('dir scan job finished', jobDone.running === false && jobDone.seq >= 1, jobDone);
check('dir scan job keeps its result', !!jobDone.data && Array.isArray(jobDone.data.items) && jobDone.data.items[0].name === 'job-a.zip', jobDone.data);
check('dir scan job remembers the folder', jobDone.data.dir === jobDir, jobDone.data && jobDone.data.dir);


// --- workspace-scoped listing through a headless Session --------------------
const wsCreated = [];
const wsCtx = {
  sessions: {
    list: { getSnapshot: () => ({ byId: {}, ids: [] }) },
    async create(opts) { wsCreated.push(opts); return 'ws-1'; },
  },
  remote: {
    workspaceFiles: {
      async list(sessionId, dir) {
        if (sessionId !== 'ws-1') return { ok: false, error: { code: 'workspace-file/outside-workspace' } };
        return {
          ok: true,
          value: {
            path: dir,
            truncated: false,
            entries: [
              { name: 'a.zip', type: 'file', size: 10 },
              { name: 'notes.txt', type: 'file' },
              { name: 'sub', type: 'directory' },
            ],
          },
        };
      },
    },
  },
};
check('wsRootOf scopes a folder under the T100 root to the root', /t100$/i.test(T.wsRootOf('G:\\dsh-pro\\t100\\downloads')), T.wsRootOf('G:\\dsh-pro\\t100\\downloads'));
check('wsRootOf keeps an unrelated folder as its own root', T.wsRootOf('D:\\elsewhere') === 'D:\\elsewhere', T.wsRootOf('D:\\elsewhere'));
const wsListed = await T.listViaWorkspaceSession(wsCtx, 'G:\\dsh-pro\\t100\\downloads', 'archives');
check('workspace session created with the T100 cwd', wsCreated.length === 1 && /t100$/i.test(String(wsCreated[0] && wsCreated[0].cwd)), wsCreated);
check('workspace session listing filters to archives', Array.isArray(wsListed) && wsListed.length === 1 && wsListed[0].name === 'a.zip', wsListed);
check('workspace session listing joins the path', wsListed && wsListed[0].path === 'G:\\dsh-pro\\t100\\downloads\\a.zip', wsListed && wsListed[0].path);
const wsHtml = await T.listViaWorkspaceSession(wsCtx, 'G:\\dsh-pro\\t100\\downloads', 'html');
check('workspace session html mode excludes archives', Array.isArray(wsHtml) && wsHtml.length === 0, wsHtml);
// a stale remembered session must be forgotten instead of blocking the folder
localStorage.setItem('__T100_WS_SESSIONS__', JSON.stringify({ 'd:\\elsewhere': 'gone' }));
const staleCtx = {
  sessions: { async create() { return null; } },
  remote: { workspaceFiles: { async list() { return { ok: false, error: { code: 'stale' } }; } } },
};
const stale = await T.listViaWorkspaceSession(staleCtx, 'D:\\elsewhere', 'archives');
check('stale workspace session declines quietly', stale === null, stale);
check('stale workspace session is forgotten', !JSON.parse(localStorage.getItem('__T100_WS_SESSIONS__') || '{}')['d:\\elsewhere']);

// A page reload leaves every view-scope released: `binding()` is empty even
// though the conversation is open. `sessions.using` must be able to borrow a
// live binding, otherwise every action stalls with "会话绑定不可用".
const borrowedCtx = {
  sessions: {
    list: { getSnapshot: () => ({ ids: ['s1'], byId: { s1: { id: 's1', retainedBy: { mainView: 1 } } } }) },
    binding: () => undefined,
    using: async (id, options, operation) => operation({
      binding: { session: { prompt: async () => ({ ok: true }) } },
    }),
  },
};
let borrowed = '';
await T.withSessionBinding(borrowedCtx, async (binding) => {
  borrowed = binding && binding.session ? 'ok' : 'missing';
});
check('borrows a live binding through sessions.using', borrowed === 'ok', borrowed);

const noSessionCtx = { sessions: { list: { getSnapshot: () => ({ ids: [], byId: {} }) }, binding: () => undefined } };
let noSessionMessage = '';
try {
  await T.withSessionBinding(noSessionCtx, async () => {});
} catch (err) {
  noSessionMessage = err && err.message ? err.message : String(err);
}
check('explains how to recover without a session', /打开一个对话窗口/.test(noSessionMessage), noSessionMessage);

// --- restart resilience ----------------------------------------------------
T.scanCachePut('G:\\dsh-pro\\t100\\downloads', 'archives', [
  { name: 'cached.zip', path: 'G:\\dsh-pro\\t100\\downloads\\cached.zip', size: '1 KB', sizeBytes: 1024, mtime: 0 },
]);
const deadCtx = {
  sessions: { list: { getSnapshot: () => ({ ids: [], byId: {} }) } },
  remote: { workspaceFiles: { list: async () => { throw new Error('outside workspace'); }, readBytes: async () => { throw new Error('nope'); } } },
};
const cachedList = await T.listWithCache(deadCtx, 'G:\\dsh-pro\\t100\\downloads', 'archives');
check('a listed folder still lists after the channel dies', cachedList.length === 1 && cachedList[0].name === 'cached.zip', JSON.stringify(cachedList));
let deadError = '';
try { await T.listWithCache(deadCtx, 'G:\\dsh-pro\\t100\\missing', 'archives'); } catch (err) { deadError = String(err && err.message); }
check('an unlisted folder still reports why', deadError.length > 0, deadError);

console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
