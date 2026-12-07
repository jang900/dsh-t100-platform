// Runner smoke test: the reply collector must finish when the TURN ends, not
// when the feed merely goes quiet. Before 1.1.1 the progress bar kept counting
// after the answer was already in the conversation, because only
// `assistant/message` was inspected and the settle timer was the only exit.
// Plain ESM, no deps: loads client.js with a stub loader + minimal React.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CLIENT = new URL('../client.js', import.meta.url);
const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(CLIENT, 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__RUNNER_TEST__ = { waitForAssistantReplies };\n' + MARK);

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

const sandbox = { window, document, localStorage, navigator: { userAgent: 'runner-smoke' }, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto };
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

const T = sandbox.__RUNNER_TEST__;
if (!T) throw new Error('test exports missing');

let failures = 0;
const check = (label, cond, extra) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (cond || extra === undefined ? '' : ' → ' + JSON.stringify(extra)));
  if (!cond) failures++;
};

const feedOf = (events) => ({ eventSource: { getSnapshot: () => ({ entries: events.map((event, i) => ({ event: Object.assign({ seq: i + 1 }, event) })) }) } });

// 1) turn/end is the completion signal: resolve at once, never wait SETTLE.
{
  const binding = feedOf([
    { type: 'assistant/chunk', data: { delta: '下载完成，' } },
    { type: 'assistant/chunk', data: { delta: '共 2 个文件。' } },
    { type: 'turn/end', data: {} },
  ]);
  const startedAt = Date.now();
  const text = await T.waitForAssistantReplies(binding, -1, 20000, 60000);
  const elapsed = Date.now() - startedAt;
  check('turn/end ends the run immediately', elapsed < 1500, elapsed);
  check('streamed deltas assembled', text.includes('共 2 个文件'), text);
}

// 2) durable message wins over deltas (no duplicated text).
{
  const binding = feedOf([
    { type: 'assistant/chunk', data: { delta: 'thinking…' } },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '最终结果：OK' }] } } },
    { type: 'turn/end', data: {} },
  ]);
  const text = await T.waitForAssistantReplies(binding, -1, 20000, 60000);
  check('durable message returned', text === '最终结果：OK', text);
}

// 3) a turn that ends silently must not throw (the job shows an empty result).
{
  const binding = feedOf([{ type: 'turn/end', data: {} }]);
  const text = await T.waitForAssistantReplies(binding, -1, 20000, 60000);
  check('silent turn resolves empty', text === '', text);
}

// 4) events published after the run starts are still picked up.
{
  const entries = [];
  const binding = { eventSource: { getSnapshot: () => ({ entries }) } };
  setTimeout(() => {
    entries.push({ event: { seq: 1, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '迟到的结果' }] } } } });
    entries.push({ event: { seq: 2, type: 'turn/end', data: {} } });
  }, 300);
  const text = await T.waitForAssistantReplies(binding, -1, 5000, 60000);
  check('late events picked up', text === '迟到的结果', text);
}

// 5) nothing at all → timeout error (never an infinite spinner).
{
  const binding = { eventSource: { getSnapshot: () => ({ entries: [] }) } };
  let error = null;
  try {
    await T.waitForAssistantReplies(binding, -1, 900, 60000);
  } catch (err) {
    error = err;
  }
  check('silent feed times out', !!error && /超时/.test(error.message), error && error.message);
}

console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
