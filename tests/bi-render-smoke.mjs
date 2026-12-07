// Local BI rendering test: the BI tab renders the fixed report template straight
// from the analysis JSON, so no agent is involved. This proves the parser and
// the generated HTML without any live Host.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CLIENT = new URL('../client.js', import.meta.url);
const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(CLIENT, 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__BI_RENDER_TEST__ = { parseAnalysisPayload, parseAnalysisRowsRaw, normalizeAnalysisRows, buildBiHtmlFromRows, biAnalysisSpec, biAnalysisDataName, loadAnalysisRows, biRowFields, detectBiFieldMap, applyBiFieldMap, getBiFieldMap, persistBiFieldMap, BI_FIELD_LABELS, fillBiTemplate };\n' + MARK);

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

const sandbox = { window, document, localStorage, navigator: { userAgent: 'bi-render-smoke' }, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'client.js' });

const mod = captured.factory((name) => {
  if (name === 'react') return React;
  throw new Error('unexpected require: ' + name);
});
mod.apply({
  effect(fn) { fn(); }, on() {}, get() { return null; },
  slots: { inject() {}, register() {} },
  locale: { register() {} },
  reflect: { provide() {} },
});

const T = sandbox.globalThis.__BI_RENDER_TEST__;
if (!T) throw new Error('test exports missing');

let failed = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || detail === undefined ? '' : ' — ' + detail));
  if (!ok) failed += 1;
}

const ROWS = [
  { code: 'M-001', name: '彩盒 A', spec: '200x100', supplier: '粤昌', supplierId: 'S01', qty: 100, amount: 1500.5, stock: 30, date: '2026-11-01' },
  { code: 'M-002', name: '彩盒 B', spec: '250x120', supplier: '瑞凡', supplierId: 'S02', qty: 50, amount: 900, stock: 12, date: '2026-11-20' },
];

// --- parsing ---------------------------------------------------------------
const wrapped = T.parseAnalysisPayload(JSON.stringify({ kind: 'material', generatedAt: 'x', rows: ROWS }));
check('parses {rows}', wrapped.length === 2 && wrapped[0].code === 'M-001', JSON.stringify(wrapped[0]));
const bare = T.parseAnalysisPayload(JSON.stringify(ROWS));
check('parses bare array', bare.length === 2 && bare[1].supplier === '瑞凡');
const fenced = T.parseAnalysisPayload('好的，数据如下：\n```json\n' + JSON.stringify(ROWS) + '\n```');
check('parses fenced json inside prose', fenced.length === 2);
const cn = T.parseAnalysisPayload(JSON.stringify([{ 料号: 'M-9', 品名: '中文键', 金额: '1,200.5' }]));
check('accepts chinese field names', cn.length === 1 && cn[0].code === 'M-9' && cn[0].amount === 1200.5, JSON.stringify(cn[0]));
check('garbage yields no rows', T.parseAnalysisPayload('not json at all').length === 0);
check('empty yields no rows', T.parseAnalysisPayload('').length === 0);

// --- rendering -------------------------------------------------------------
const spec = T.biAnalysisSpec('material');
const html = T.buildBiHtmlFromRows(spec, ROWS, '料件分析报告');
check('report has doctype', html.indexOf('<!doctype html>') === 0);
check('report embeds rows', html.indexOf('"code":"M-001"') > 0);
check('report has ROWS constant', html.indexOf('var ROWS = [') > 0);
check('report has five filters', ['fCode', 'fName', 'fSpec', 'fSupplier', 'fSupplierId'].every((id) => html.indexOf(id) > 0));
check('report has paging', html.indexOf('PAGE_SIZE = 50') > 0);
check('report has two charts', (html.match(/<svg /g) || []).length === 2);
check('report is titled', html.indexOf('<title>料件分析报告</title>') > 0);
check('report has no remote asset', !/https?:\/\//i.test(html));
check('report closes script tag', html.indexOf('</' + 'script>') > 0);
check('report escapes user title', T.buildBiHtmlFromRows(spec, ROWS, '<b>x</b>').indexOf('&lt;b&gt;x&lt;/b&gt;') > 0);

const supplierHtml = T.buildBiHtmlFromRows(T.biAnalysisSpec('supplier'), ROWS, '供应商分析报告');
check('supplier view flags itself', supplierHtml.indexOf('SUPPLIER_VIEW = true') > 0 && supplierHtml.indexOf('供货料件数') > 0);
check('data file names per template', T.biAnalysisDataName('material', { version: 'BK3', revision: '20261204220511' }).indexOf('analysis-material-BK3-20261204220511-') === 0
  && /\.json$/.test(T.biAnalysisDataName('supplier')));

// --- loading through the Remote read channel -------------------------------
let readCalls = [];
let listCalls = [];
const fakeCtx = {
  remote: {
    workspaceFiles: {
      readBytes: async (sessionId, path) => {
        readCalls.push(String(path));
        if (String(path).endsWith('analysis-other.json')) {
          return { ok: true, value: { absolutePath: path, version: 'v1', data: new TextEncoder().encode(JSON.stringify([{ code: 'X-1', name: '其它', supplier: '备选' }])), length: 10 } };
        }
        if (!String(path).includes('analysis-material-')) return { ok: false, error: { code: 'ENOENT', message: 'missing' } };
        return { ok: true, value: { absolutePath: path, version: 'v1', data: new TextEncoder().encode(JSON.stringify({ rows: ROWS })), length: 10 } };
      },
      list: async (sessionId, dir) => {
        listCalls.push(String(dir));
        return { ok: true, value: { path: dir, entries: [
          { name: 'analysis-other.json', type: 'file', size: 10 },
          { name: 'analysis-material-BK3-20261204220511-20261207101010.json', type: 'file', size: 10 },
        ], truncated: false } };
      },
    },
  },
  sessions: { list: { getSnapshot: () => ({ ids: ['s1'], byId: { s1: { id: 's1', retainedBy: { mainView: 1 } } } }) } },
};
const loaded = await T.loadAnalysisRows(fakeCtx, 'G:\\data\\bi', 'material');
check('loads rows from analysis json', loaded.raw.length === 2 && /analysis-material-.*\.json$/.test(loaded.path), String(loaded.path));
const explicit = await T.loadAnalysisRows(fakeCtx, 'G:\\data\\bi', 'material', 'G:\\data\\bi\\analysis-other.json');
check('explicit data file wins', explicit.raw.length === 1 && explicit.raw[0].code === 'X-1', JSON.stringify(explicit.raw[0]));
const fallback = await T.loadAnalysisRows(fakeCtx, 'G:\\data\\bi', 'supplier');
check('falls back to another json in the folder', fallback.raw.length >= 1 && /analysis-.*\.json$/.test(fallback.path), String(fallback.path));
let missing = '';
try { await T.loadAnalysisRows(fakeCtx, 'G:\\data\\bi', 'supplier', 'G:\\nope\\missing.json'); } catch (err) { missing = String(err && err.message); }
check('missing data file explains itself', /没有读到可用的分析数据/.test(missing) && /报表分析/.test(missing), missing);

// --- field mapping ---------------------------------------------------------
const CN_ROWS = [
  { 料号: 'M-9', 品名: '中文键', 供应商简称: '粤昌', 供应商ID: 'S09', 金额: '1,200.5' },
];
const fields = T.biRowFields(CN_ROWS);
check('lists source fields', fields.indexOf('供应商简称') >= 0 && fields.indexOf('料号') >= 0, JSON.stringify(fields));
const detected = T.detectBiFieldMap(CN_ROWS);
check('detects material and supplier columns', detected.code === '料号' && detected.supplier === '供应商简称' && detected.supplierId === '供应商ID', JSON.stringify(detected));
const mappedRows = T.applyBiFieldMap(CN_ROWS, { code: '料号', name: '品名', supplier: '供应商简称', supplierId: '供应商ID', amount: '金额' });
check('maps custom columns onto canonical names', mappedRows.length === 1 && mappedRows[0].code === 'M-9' && mappedRows[0].supplierId === 'S09' && mappedRows[0].amount === 1200.5, JSON.stringify(mappedRows[0]));
const zeroMapped = T.applyBiFieldMap([{ foo: 1, bar: 2 }], {});
check('rows with no material or supplier are dropped', zeroMapped.length === 0, JSON.stringify(zeroMapped));
check('field labels cover the supplier fields', /供应商/.test(T.BI_FIELD_LABELS.supplier) && /供应商/.test(T.BI_FIELD_LABELS.supplierId));

// --- template fill (regression: __BI_ROWS__ also appears in hint text) ----
const TPL = '<div>hint: fill __BI_ROWS__ here</div>\n<script>var ROWS = [];</script>';
const filled = T.fillBiTemplate(TPL, [{ code: 'A1', amount: 1 }]);
check('fills the ROWS data array', filled.indexOf('var ROWS = [{"code":"A1","amount":1}]') >= 0, filled.slice(0, 90));
check('keeps the hint text intact', filled.indexOf('fill __BI_ROWS__ here') >= 0);
const markerTpl = '<script>const ROWS = __BI_ROWS__;</script>';
check('still supports the __BI_ROWS__ marker', T.fillBiTemplate(markerTpl, [{ code: 'B' }]).indexOf('__BI_ROWS__') < 0);

console.log(failed === 0 ? 'ALL OK' : failed + ' FAILED');
process.exit(failed === 0 ? 0 : 1);
