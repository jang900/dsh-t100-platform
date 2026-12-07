// Deletion transport smoke test: proves the delete path picks the right
// transport (Host service -> same-origin HTTP -> session agent) and never falls
// back to the agent for a structured refusal from the Host.
// Plain ESM, no deps: loads client.js with a stub loader + minimal React.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__DEL_TEST__ = { deleteManagedFile };\n' + MARK);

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

let captured = null;
const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const sandbox = {
  window: {
    __ModuleLoader__: { load(def) { captured = def; } },
    addEventListener() {}, removeEventListener() {},
    setTimeout, clearTimeout, setInterval, clearInterval,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  },
  document: {
    head: { appendChild() {} },
    body: { style: {} },
    getElementById() { return null; },
    createElement() { return { textContent: '', setAttribute() {} }; },
  },
  localStorage,
  navigator: { userAgent: 'delete-smoke' },
  location: { protocol: 'http:', origin: 'http://127.0.0.1:52810' },
  console,
  setTimeout, clearTimeout, setInterval, clearInterval,
  URL, TextEncoder, TextDecoder, crypto: globalThis.crypto,
};
sandbox.window.location = sandbox.location;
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

const { deleteManagedFile } = sandbox.__DEL_TEST__;
if (typeof deleteManagedFile !== 'function') throw new Error('deleteManagedFile export missing');

let failures = 0;
const check = (label, cond, extra) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (cond || extra === undefined ? '' : ' → ' + JSON.stringify(extra)));
  if (!cond) failures++;
};

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  async text() { return JSON.stringify(body); },
});
const fetchCalls = [];
const setFetch = (impl) => { sandbox.fetch = (url, init) => { fetchCalls.push({ url, init }); return impl(url, init); }; };

// --- 1. Host service wins when it exposes removeFile -------------------------
let serviceCalls = [];
sandbox.dsh = { ctx: { t100folder: { listArchives() {}, removeFile(p) { serviceCalls.push(p); return { ok: true, path: p }; } } } };
fetchCalls.length = 0;
const viaService = await deleteManagedFile(null, ' G:\\t\\a.zip ', null);
check('service transport used', serviceCalls.length === 1 && serviceCalls[0] === 'G:\\t\\a.zip', serviceCalls);
check('service transport skips fetch', fetchCalls.length === 0, fetchCalls);
check('service result returned', viaService && viaService.path === 'G:\\t\\a.zip', viaService);

// --- 2. same-origin HTTP when no service ------------------------------------
sandbox.dsh = undefined;
setFetch(() => Promise.resolve(jsonResponse(200, { ok: true, path: 'C:\\t\\b.zip', name: 'b.zip' })));
const viaHttp = await deleteManagedFile(null, 'C:\\t\\b.zip', null);
check('HTTP transport posts JSON', fetchCalls.length === 1 && JSON.parse(fetchCalls[0].init.body).path === 'C:\\t\\b.zip', fetchCalls);
check('HTTP transport URL', fetchCalls[0].url === 'http://127.0.0.1:52810/api/dsh-t100-platform/delete', fetchCalls[0].url);
check('HTTP result returned', viaHttp && viaHttp.ok === true, viaHttp);

// --- 3. structured refusal must NOT fall back to the agent ------------------
const prompts = [];
setFetch(() => Promise.resolve(jsonResponse(400, { ok: false, code: 'not-allowed-ext', error: '只允许删除 .zip/.rar/.7z/.html/.htm 文件：C:\\t\\x.txt' })));
let refusal = null;
try {
  await deleteManagedFile(null, 'C:\\t\\x.txt', async (lines) => { prompts.push(lines); return 'DONE'; });
} catch (error) {
  refusal = error;
}
check('refusal surfaces Host message', refusal && /只允许删除/.test(refusal.message), refusal && refusal.message);
check('refusal does not invoke agent', prompts.length === 0, prompts);

// --- 4. transport failure falls back to the session agent -------------------
setFetch(() => Promise.reject(new TypeError('Failed to fetch')));
const agentPrompts = [];
const viaAgent = await deleteManagedFile(null, 'C:\\t\\c.zip', async (lines) => { agentPrompts.push(lines); return 'DONE'; });
check('agent fallback invoked', agentPrompts.length === 1, agentPrompts.length);
check('agent prompt names the file', agentPrompts[0].join('\n').includes('C:\\t\\c.zip'), agentPrompts[0]);
check('agent fallback result', viaAgent && viaAgent.ok === true, viaAgent);

// --- 5. transport failure without an agent -> explicit error ---------------
setFetch(() => Promise.reject(new TypeError('Failed to fetch')));
let noAgent = null;
try {
  await deleteManagedFile(null, 'C:\\t\\d.zip', null);
} catch (error) {
  noAgent = error;
}
check('no-agent failure is explicit', noAgent && /无法直接删除/.test(noAgent.message), noAgent && noAgent.message);

// --- 6. empty path is rejected early --------------------------------------
let emptyPath = null;
try {
  await deleteManagedFile(null, '   ', null);
} catch (error) {
  emptyPath = error;
}
check('empty path rejected', emptyPath && /缺少文件路径/.test(emptyPath.message), emptyPath && emptyPath.message);

// --- 7. non-JSON 404 (foreign scheme / static page) falls back to agent -----
setFetch(() => Promise.resolve({ ok: false, status: 404, async text() { return '<!doctype html><h1>Not Found</h1>'; } }));
const htmlPrompt = [];
await deleteManagedFile(null, 'C:\\t\\e.zip', async (lines) => { htmlPrompt.push(lines); return 'DONE'; });
check('non-JSON 404 -> agent fallback', htmlPrompt.length === 1, htmlPrompt.length);

console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
