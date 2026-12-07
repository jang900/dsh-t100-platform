// End-to-end check of the workspace/dashboard path rules with a stubbed
// localStorage: paths that pointed at the plugin's own repo (written by an
// older build) must be dropped, and the plugin must not fall back to the
// author's machine (there is no hard-coded default any more).
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

const store = new Map();
let plugin = null;
const stubReact = {
  createElement: () => null,
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useCallback: (fn) => fn,
  useMemo: (fn) => { try { return fn(); } catch { return null; } },
  useEffect: () => {},
};
globalThis.window = { __ModuleLoader__: { load: (m) => { plugin = m.factory(() => stubReact); } } };
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
globalThis.document = { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } };
globalThis.fetch = async () => { throw new Error('offline'); };

// Seed the exact bad state the user described.
store.set('__T100_WORKSPACE_HOME__', 'G:\\dsh-pro\\插件');
store.set('__T100_BI_DASH_DIRS__', JSON.stringify(['G:\\dsh-pro\\插件', 'G:\\dsh-pro\\插件\\t100-platform']));
store.set('__T100_BI_DASH_RECURSE__', '1');

// eslint-disable-next-line no-eval
eval(src);
plugin.apply({ slots: { inject(_n, fn) { fn(); }, register() {} }, layout: {}, sessions: { list: { getSnapshot: () => ({ byId: {}, ids: [] }) }, binding: () => null }, remote: {} });

let failures = 0;
const check = (label, cond, extra) => {
  if (!cond) { failures++; console.log('FAIL', label, extra === undefined ? '' : extra); } else { console.log('ok  ', label); }
};

check('stale home cleared (no author default)', store.get('__T100_WORKSPACE_HOME__') === '', JSON.stringify(store.get('__T100_WORKSPACE_HOME__')));
const dirs = JSON.parse(store.get('__T100_BI_DASH_DIRS__') || 'null');
check('stale dash dirs dropped', Array.isArray(dirs) && !dirs.some((d) => /插件|t100-platform/.test(d)), JSON.stringify(dirs));
check('no author path leaks into the defaults', Array.isArray(dirs) && !dirs.some((d) => /dsh-pro/i.test(d)), JSON.stringify(dirs));

console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures ? 1 : 0;
