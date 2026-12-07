// Fixed BI report contract: both directional templates must always demand the
// same five filter selects, a full-volume embedded dataset, and the chosen
// output folder. This test pins the prompt so the two radio options cannot drift.
// Plain ESM, no deps: loads client.js with a stub loader + minimal React.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CLIENT = new URL('../client.js', import.meta.url);
const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(CLIENT, 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__BI_TEST__ = { buildBiPrompt, biDashboardFileName, biAnalysisSpec, BI_ANALYSIS_KINDS };\n' + MARK);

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

const sandbox = { window, document, localStorage, navigator: { userAgent: 'bi-prompt-smoke' }, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto };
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

const T = sandbox.__BI_TEST__;
if (!T) throw new Error('test exports missing');

let failures = 0;
const check = (label, cond, extra) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (cond || extra === undefined ? '' : ' → ' + JSON.stringify(extra)));
  if (!cond) failures++;
};
const joined = (lines) => lines.join('\n');

// --- the two templates exist and are the only choices -----------------------
check('two analysis templates', T.BI_ANALYSIS_KINDS.length === 2 && T.BI_ANALYSIS_KINDS.map((k) => k.id).join(',') === 'material,supplier', T.BI_ANALYSIS_KINDS.map((k) => k.id));
check('unknown kind falls back to material', T.biAnalysisSpec('nonsense').id === 'material', T.biAnalysisSpec('nonsense').id);

// --- every template must carry the fixed filter contract --------------------
for (const kind of ['material', 'supplier']) {
  const text = joined(T.buildBiPrompt({ analysisKind: kind, srcPath: 'G:\\dsh-pro\\t100\\downloads\\a.zip', outPath: 'G:\\dsh-pro\\t100\\bi-reports\\out.html', subject: '测试主题' }));
  for (const label of ['料件', '品名', '规格型号', '供应商简称', '供应商 ID']) {
    check(kind + ': filter select ' + label, text.indexOf(label) >= 0);
  }
  check(kind + ': five selects announced', /五个下拉框/.test(text));
  check(kind + ': live filtering is client side', /纯前端过滤/.test(text));
  check(kind + ': full volume, no sampling', /全量/.test(text) && /不得抽样/.test(text));
  check(kind + ': embedded dataset required', /const ROWS = /.test(text));
  check(kind + ': exact output path pinned', text.indexOf('G:\\dsh-pro\\t100\\bi-reports\\out.html') >= 0);
  check(kind + ': html markers required', /<<<BI_HTML_START>>>/.test(text) && /<<<BI_HTML_END>>>/.test(text));
  check(kind + ': no external assets', /不引用外网资源/.test(text));
  check(kind + ': pagination only for display', /分页显示/.test(text));
}
const supplierText = joined(T.buildBiPrompt({ analysisKind: 'supplier', srcPath: 'x.zip', outPath: 'y.html', subject: '' }));
check('supplier template names its report', supplierText.indexOf('供应商分析报告') >= 0);
check('supplier KPI list is supplier-shaped', /采购单数/.test(supplierText));
const materialText = joined(T.buildBiPrompt({ analysisKind: 'material', srcPath: 'x.zip', outPath: 'y.html', subject: '' }));
check('material template names its report', materialText.indexOf('料件分析报告') >= 0);
check('material KPI list is material-shaped', /库存数量合计/.test(materialText));
check('empty subject keeps the template default', /未指定，按模板默认结构输出/.test(materialText));

// --- generated file name carries the template ------------------------------
const when = new Date(2026, 11, 7, 9, 5, 3);
check('material file name', T.biDashboardFileName(when, 'material') === '料件分析报告-20261207-090503.html', T.biDashboardFileName(when, 'material'));
check('supplier file name', T.biDashboardFileName(when, 'supplier') === '供应商分析报告-20261207-090503.html', T.biDashboardFileName(when, 'supplier'));

console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
