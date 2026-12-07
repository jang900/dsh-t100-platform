// Render smoke test: run client.js against a fake module loader + stub React,
// then render the panel and every tab to catch reference/logic errors.
import { readFileSync } from 'node:fs';

const MARK = '    // ============ Plugin Entry ============';
let src = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
if (src.indexOf(MARK) < 0) throw new Error('anchor for test export not found');
src = src.replace(MARK,
  '    globalThis.__JOB_TEST__ = { startAttachmentQueryJob, startAttachmentDownloadJob, startCinqAnalysisJob, startBiGenerateJob, jobSnapshot };\n' + MARK);

// ---- per-component hook state (emulates React's instance-scoped hooks) ----
let state = [];
let cursor = 0;
let depth = 0;

const React = {
  createElement(type, props, ...children) {
    const kids = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== true);
    if (typeof type === 'function') return renderComp(type, props || {}, kids);
    return { type, props: props || {}, children: kids };
  },
  useState(init) {
    const i = cursor++;
    if (globalThis.__comp === 'T100Panel' && globalThis.__override && i in globalThis.__override) return [globalThis.__override[i], () => {}];
    if (!(i in state)) state[i] = typeof init === 'function' ? init() : init;
    const set = (v) => { state[i] = typeof v === 'function' ? v(state[i]) : v; };
    return [state[i], set];
  },
  useCallback(fn) { cursor++; return fn; },
  useMemo(fn) { cursor++; try { return fn(); } catch (_) { return null; } },
  useRef(init) { cursor++; return { current: init }; },
  useEffect() { cursor++; },
};

function renderComp(type, props, kids) {
  const savedState = state;
  const savedCursor = cursor;
  state = [];
  cursor = 0;
  depth++;
  const prevComp = globalThis.__comp;
  globalThis.__comp = type.name;
  let out;
  if (!out && false) {}
  try {
    out = type({ ...props, children: kids });
  } finally {
    depth--;
    state = savedState;
    cursor = savedCursor;
  }
  return out;
}

function render(node) {
  if (node === null || node === undefined || node === false || node === true) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(render).join('');
  if (typeof node === 'object' && typeof node.type === 'function') return render(renderComp(node.type, node.props, node.children));
  if (typeof node === 'object') return (node.children || []).map(render).join('');
  return '';
}

const registered = { panes: [], main: [] };
let plugin = null;
globalThis.window = {
  __ModuleLoader__: {
    load(mod) {
      plugin = mod.factory((name) => {
        if (name === 'react') return React;
        throw new Error('unexpected require: ' + name);
      });
    },
  },
};
globalThis.document = { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } };
globalThis.localStorage = {
  _m: Object.create(null),
  getItem(k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
  setItem(k, v) { this._m[k] = String(v); },
  removeItem(k) { delete this._m[k]; },
};
globalThis.fetch = async () => { throw new Error('offline'); };

// eslint-disable-next-line no-eval
eval(src);

const ctx = {
  slots: {
    inject(_n, fn) { fn(); },
    register(spec, comp) {
      (spec.name === 'sidebar.panellist' ? registered.panes : registered.main).push({ spec, comp });
    },
  },
  layout: { selectPanel() {} },
  sessions: { list: { getSnapshot: () => ({ byId: {}, ids: [] }) }, binding: () => null },
  remote: {},
};

// Seed one recent folder so the picker's "最近" chips render in the DOM, and
// set the T100 workspace the way a real install does (it has no default now).
globalThis.localStorage.setItem('__T100_RECENT_DIRS__', JSON.stringify(['G:\\dsh-pro\\t100\\downloads']));
globalThis.localStorage.setItem('__T100_WORKSPACE_HOME__', 'G:\\dsh-pro\\t100');

plugin.apply(ctx);
console.log('panes:', registered.panes.length, 'main:', registered.main.length, 'inject:', JSON.stringify(plugin.inject));

// Render the sidebar icon and the panel.
console.log('icon render chars:', render({ type: registered.panes[0].comp, props: { size: 20 }, children: [] }).length);

const panel = registered.main[0].comp;
const tree = render({ type: panel, props: {}, children: [] });
console.log('panel chars:', tree.length);

let failures = 0;
function expect(label, cond) {
  if (!cond) { failures++; console.log('FAIL', label); }
}

// Sanity: shell renders, nav tree has all three leaf groups, default tab shown.
expect('nav: 资料信息', tree.includes('资料信息'));
expect('nav: cinq008资料获取', tree.includes('cinq008资料获取'));
expect('nav: 附件下载', tree.includes('附件下载'));
expect('default tab: 附件查询', tree.includes('料件挂接的附件资料'));
expect('workspace bar: 可修改的工作空间', tree.includes('T100 工作空间'));
expect('workspace bar: 更改按钮', tree.includes('更改'));

// Render every tab by overriding the panel's hook slots 0..2
// (0 = expanded set, 1 = activeNav, 2 = activeTab). Leaf tab labels appear
// only once their nav group is active, so BI checks live in the BI case.
// Start the four jobs with a runInPage that never settles: the rendered tabs
// must show a progress card (and the header must show jump-back pills).
const pending = () => new Promise(() => {});
const jobs = globalThis.__JOB_TEST__;
if (!jobs) throw new Error('job test exports missing');
jobs.startAttachmentQueryJob({ runInPage: pending, materialNo: 'TEST-1' });
jobs.startAttachmentDownloadJob({ runInPage: pending, materialNo: 'TEST-1', targetDir: 'G:\\dsh-pro\\t100\\downloads' });
jobs.startCinqAnalysisJob({ runInPage: pending, archive: 'G:\\x.zip', dir: 'G:\\dsh-pro\\t100\\downloads', focus: '' });
jobs.startBiGenerateJob({ runInPage: pending, srcPath: 'G:\\x.zip', subject: '测试主题' });

const CASES = [
  ['attachment-fetch', 'attachment-query', ['附件查询', '查询附件']],
  ['attachment-fetch', 'attachment-download', ['附件下载', '料号', '可改任意目录', '实际下载位置', '最近', '下载中…']],
  ['cinq008-fetch', 'cinq008-query', ['附件下载', '报表分析', '报表BI看板', '可改任意目录', '重新扫描', '个报表压缩包']],
  ['cinq008-fetch', 'cinq008-analysis', ['报表分析', '可改任意目录', '未选具体附件', '个压缩包']],
  ['cinq008-fetch', 'cinq008-directional', ['定向BI', '① 选报表并定向分析', '定向分析（必选）', '料件分析', '供应商分析', '② 选模板并本地渲染', '模板文件夹', '渲染到右侧', '还没有看板内容']],
  ['cinq008-fetch', 'cinq008-bi', ['报表BI看板', '1 扫描目录、选择附件、分析重点 → 产生报告', '扫描目录（本地已下载的 cinq008 报表压缩包）', '分析重点（可选）', '产生报告', '2 选择已生成的报告', '报告文件夹', '加载到右侧', '已生成报告', '还没有加载报告']],
];
// Progress card text per tab (rendered only while the job is running).
const JOB_CASES = [
  ['attachment-query', '正在查询料号'],
  ['attachment-download', '正在下载料号'],
  ['cinq008-analysis', '正在分析 cinq008 报表'],
];
const jobNeeds = new Map(JOB_CASES);
for (const [nav, tab, needles] of CASES) {
  globalThis.__override = { 0: new Set(['material-info', 'material-data', 'report-info']), 1: nav, 2: tab };
  let out = '';
  try {
    out = render({ type: panel, props: {}, children: [] });
  } catch (e) {
    failures++;
    console.log('THROW', tab, e && e.message);
  }
  const missing = needles.filter((n) => !out.includes(n));
  const jobNeed = jobNeeds.get(tab);
  if (jobNeed) {
    if (!out.includes(jobNeed)) missing.push('job-card:' + jobNeed);
    if (!/切到其它页签也会继续/.test(out)) missing.push('job-hint');
  }
  console.log(tab.padEnd(22), 'chars', String(out.length).padStart(5), missing.length ? 'MISSING ' + missing.join(',') : 'ok');
  if (missing.length) failures++;
}
globalThis.__override = null;
console.log(failures === 0 ? 'ALL OK' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
