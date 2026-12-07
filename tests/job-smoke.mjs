// Job-store smoke test: proves a cinq008 download keeps running (and keeps its
// state) outside the tab component, so switching tabs cannot cancel or lose it.
// Plain ESM, no deps: loads client.js with a stub loader + minimal React.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CLIENT = new URL('../client.js', import.meta.url);
const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(CLIENT, 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__JOB_TEST__ = { startCinqDownloadJob, cinqJobSnapshot, subscribeCinqJob, formatElapsed };\n' + MARK);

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
// A real install always has the operator's T100 root set; jobs refuse to run
// without it (the plugin has no author-machine default any more).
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
  location: { href: 'http://127.0.0.1:52810/' },
};

const sandbox = { window, document, localStorage, navigator: { userAgent: 'job-smoke' }, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto };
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

const T = sandbox.__JOB_TEST__;
if (!T) throw new Error('test exports missing');

let failures = 0;
const check = (label, cond, extra) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (cond || extra === undefined ? '' : ' → ' + JSON.stringify(extra)));
  if (!cond) failures++;
};

check('formatElapsed 65s', T.formatElapsed(65000) === '01:05', T.formatElapsed(65000));
check('idle snapshot', T.cinqJobSnapshot().running === false && T.cinqJobSnapshot().seq === 0);

// --- happy path: state is observable from outside, then completes -----------
const seen = [];
const unsubscribe = T.subscribeCinqJob((snap) => seen.push({ running: snap.running, message: snap.message }));

let release;
const gate = new Promise((resolve) => { release = resolve; });
const runInPage = (lines) => {
  seen.prompt = lines;
  return gate.then(() => 'DONE: 2 files');
};

T.startCinqDownloadJob({ runInPage, targetDir: 'G:\\dsh-pro\\t100\\downloads', siteNo: 'YGZB', version: 'A', revision: '1' });
check('running right after start (no await needed)', T.cinqJobSnapshot().running === true);
check('listener saw running=true', seen.some((s) => s.running === true), seen);
check('prompt carries conditions', Array.isArray(seen.prompt) && seen.prompt.join('\n').includes('据点=YGZB，版本=A，版次=1'));
check('prompt carries target dir', seen.prompt.join('\n').includes('G:\\dsh-pro\\t100\\downloads'));

// A second start while running must be ignored (no double submit).
T.startCinqDownloadJob({ runInPage: () => Promise.resolve('should not run'), targetDir: '', siteNo: '', version: '', revision: '' });
check('second start ignored while running', T.cinqJobSnapshot().running === true);

release();
await new Promise((r) => setTimeout(r, 30));
const done = T.cinqJobSnapshot();
check('finished', done.running === false && done.seq === 1, done);
check('result captured', done.resultText === 'DONE: 2 files', done.resultText);
check('no error', !done.error);
check('targetDir remembered', done.targetDir === 'G:\\dsh-pro\\t100\\downloads', done.targetDir);

// --- failure path: error surfaced, seq advances, still not running ----------
await T.startCinqDownloadJob({ runInPage: () => Promise.reject(new Error('boom')), targetDir: 'D:\\x', siteNo: '', version: '', revision: '' });
const failed = T.cinqJobSnapshot();
check('failure recorded', failed.running === false && failed.error === 'boom', failed);
check('failure advanced seq', failed.seq === 2, failed.seq);

unsubscribe();
check('unsubscribe stops listener', (() => {
  const before = seen.length;
  T.startCinqDownloadJob({ runInPage: () => Promise.resolve('x'), targetDir: '', siteNo: '', version: '', revision: '' });
  return seen.length === before;
})());

console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
