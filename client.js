window.__ModuleLoader__.load({
  id: 'dsh-t100-platform',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    // ============ Apple-style design tokens ============
    // Colors still resolve from the live DSH theme so the panel follows
    // light/dark; shape, type and motion follow Apple HIG conventions.
    const T = {
      bgBase: 'var(--dsw-alias-bg-base, #ffffff)',
      bgLayer1: 'var(--dsw-alias-bg-layer-1, #f7f8fa)',
      bgLayer2: 'var(--dsw-alias-bg-layer-2, #eef0f4)',
      sidebarFill: 'var(--dsw-specific-sidebar-fill, #f2f3f5)',
      borderL1: 'var(--dsw-alias-border-l1, #e3e5e8)',
      borderL2: 'var(--dsw-alias-border-l2, #c9cdd4)',
      brand: 'var(--dsw-alias-brand-primary, #3370ff)',
      brandSoft: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #3370ff) 12%, transparent)',
      ringSoft: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #3370ff) 28%, transparent)',
      // Official button pair tokens (see DSH Primary-Action Token Contract v1):
      // fill = background, hover = hovered background, foreground = text on fill.
      // NOTE: --dsw-alias-brand-primary is an ACCENT/foreground token, not a
      // button fill — using it as button background made text unreadable.
      buttonFill: 'var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary, #3370ff))',
      buttonHover: 'var(--dsw-alias-button-primary-hover, color-mix(in srgb, var(--dsw-alias-brand-primary, #3370ff) 86%, black))',
      buttonForeground: 'var(--dsw-alias-label-primary-foreground, #ffffff)',
      labelPrimary: 'var(--dsw-alias-label-primary, #1f2329)',
      labelSecondary: 'var(--dsw-alias-label-secondary, #6b7280)',
      // Solid form-field surface + matching text, set explicitly so native
      // <select> popups stay readable whichever direction the theme goes.
      inputFill: 'var(--dsw-alias-bg-base, #ffffff)',
      inputText: 'var(--dsw-alias-label-primary, #1f2329)',
      idle: 'var(--dsw-alias-state-idle-primary, #8a919f)',
      error: 'var(--dsw-alias-state-error-primary, #d92d20)',
      success: 'var(--dsw-alias-state-success-primary, #12b76a)',
    };

    // Apple system font stack — SF on Apple platforms, PingFang for Chinese,
    // Segoe UI as the Windows native fallback.
    const FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Helvetica Neue", "Segoe UI", "Microsoft YaHei", sans-serif';

    // Scoped stylesheet: gives us real :hover / :active / :focus-visible and
    // a prefers-reduced-motion override that inline styles cannot express.
    // Idempotent — re-injection replaces the previous copy on HMR reload.
    (function injectStyles() {
      const STYLE_ID = 't100-platform-styles';
      const css = `
.t100-root, .t100-root * { box-sizing: border-box; }
.t100-root { font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased; }

/* ---- Filled button (Apple "filled" style, official button tokens) ---- */
.t100-btn {
  appearance: none; border: none; cursor: pointer;
  height: 36px; padding: 0 20px; border-radius: 10px;
  font-family: ${FONT_STACK}; font-size: 13.5px; font-weight: 600;
  letter-spacing: .1px; color: ${T.buttonForeground}; background: ${T.buttonFill};
  transition: background-color .18s ease, transform .12s ease, opacity .18s ease;
  white-space: nowrap;
}
.t100-btn:hover:not(:disabled) { background: ${T.buttonHover}; }
.t100-btn:active:not(:disabled) { transform: scale(.965); filter: brightness(.97); }
.t100-btn:focus-visible { outline: none; box-shadow: 0 0 0 3.5px ${T.ringSoft}; }
.t100-btn:disabled { opacity: .4; cursor: default; }

/* ---- Secondary button (subtle tinted, for less-primary actions) ---- */
.t100-btn-secondary {
  appearance: none; cursor: pointer;
  height: 36px; padding: 0 16px; border-radius: 10px;
  font-family: ${FONT_STACK}; font-size: 13.5px; font-weight: 500;
  color: ${T.labelPrimary};
  background: color-mix(in srgb, ${T.labelSecondary} 11%, transparent);
  border: 1px solid color-mix(in srgb, ${T.labelSecondary} 18%, transparent);
  transition: background-color .18s ease, transform .12s ease, border-color .18s ease;
  white-space: nowrap;
}
.t100-btn-secondary:hover:not(:disabled) {
  background: color-mix(in srgb, ${T.labelSecondary} 16%, transparent);
  border-color: color-mix(in srgb, ${T.labelSecondary} 26%, transparent);
}
.t100-btn-secondary:active:not(:disabled) { transform: scale(.965); }
.t100-btn-secondary:focus-visible { outline: none; box-shadow: 0 0 0 3.5px ${T.ringSoft}; }
.t100-btn-secondary:disabled { opacity: .4; cursor: default; }

/* ---- Inset-grouped text field (iOS style) ---- */
.t100-input {
  width: 100%; height: 36px; padding: 0 12px;
  border: 1px solid transparent; border-radius: 10px;
  font-family: ${FONT_STACK}; font-size: 13.5px; color: ${T.labelPrimary};
  background: color-mix(in srgb, ${T.labelSecondary} 9%, transparent);
  transition: background-color .18s ease, border-color .18s ease, box-shadow .18s ease;
}
.t100-input::placeholder { color: color-mix(in srgb, ${T.labelSecondary} 75%, transparent); }
.t100-input:hover:not(:disabled) { background: color-mix(in srgb, ${T.labelSecondary} 13%, transparent); }
.t100-input:focus {
  outline: none; background: ${T.bgBase};
  border-color: ${T.brand}; box-shadow: 0 0 0 3.5px ${T.ringSoft};
}
.t100-input:disabled { opacity: .5; }

/* ---- Select: the native dropdown renders its OWN popup surface, so the
   control itself must carry a solid (not translucent) background and an
   explicit text color, otherwise dark themes show dark text on dark glass. ---- */
.t100-select {
  width: 100%; height: 36px; padding: 0 30px 0 12px;
  border: 1px solid ${T.borderL1}; border-radius: 10px;
  font-family: ${FONT_STACK}; font-size: 13.5px; color: ${T.labelPrimary};
  background-color: ${T.bgBase};
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.6 6 6.4l5-4.8' fill='none' stroke='%23888' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 11px center;
  -webkit-appearance: none; -moz-appearance: none; appearance: none;
  cursor: pointer; text-overflow: ellipsis;
  transition: background-color .18s ease, border-color .18s ease, box-shadow .18s ease;
}
.t100-select:hover:not(:disabled) { border-color: color-mix(in srgb, ${T.labelSecondary} 34%, transparent); }
.t100-select:focus {
  outline: none; border-color: ${T.brand}; box-shadow: 0 0 0 3.5px ${T.ringSoft}; background-color: ${T.bgBase};
}
.t100-select:disabled { opacity: .55; cursor: default; }
/* Native option list: force readable colors in both themes. */
.t100-select option, .t100-select optgroup { color: ${T.inputText}; background-color: ${T.inputFill}; }
/* The DSH shell switches themes by stamping body[data-ds-dark-theme], not
   data-theme — the native popup otherwise keeps the browser's light default. */
body[data-ds-dark-theme] .t100-select,
body[data-ds-dark-theme] .t100-select option,
body[data-ds-dark-theme] .t100-select optgroup { color: ${T.inputText}; background-color: ${T.inputFill}; }
body[data-ds-dark-theme] .t100-select { background-color: ${T.bgLayer1}; border-color: ${T.borderL2}; }
body[data-ds-dark-theme] .t100-select option { background-color: ${T.bgLayer1}; }
/* Keep the selected text readable when the OS renders options natively. */
@media (forced-colors: active) {
  .t100-select { color: CanvasText; background-color: Canvas; }
}

/* ---- iOS segmented control ---- */
.t100-seg {
  display: inline-flex; gap: 2px; padding: 2px;
  border-radius: 9px;
  background: color-mix(in srgb, ${T.labelSecondary} 13%, transparent);
}
.t100-seg-item {
  appearance: none; border: none; cursor: pointer;
  padding: 5px 16px; border-radius: 7px;
  font-family: ${FONT_STACK}; font-size: 13px; font-weight: 500;
  color: ${T.labelSecondary}; background: transparent;
  transition: background-color .2s ease, color .2s ease, box-shadow .2s ease;
}
.t100-seg-item:hover:not([data-active="true"]) { color: ${T.labelPrimary}; }
.t100-seg-item[data-active="true"] {
  color: ${T.labelPrimary}; background: ${T.bgBase}; font-weight: 600;
  box-shadow: 0 1px 2.5px rgba(0,0,0,.14), 0 0 .5px rgba(0,0,0,.1);
}
.t100-seg-item:focus-visible { outline: none; box-shadow: 0 0 0 3px ${T.ringSoft}; }

/* ---- Sidebar rows ---- */
.t100-navrow {
  appearance: none; border: none; width: 100%; text-align: left; cursor: pointer;
  padding: 7px 10px; border-radius: 8px;
  font-family: ${FONT_STACK}; font-size: 13px;
  color: ${T.labelSecondary}; background: transparent;
  display: flex; align-items: center; gap: 7px;
  transition: background-color .15s ease, color .15s ease;
  user-select: none;
}
.t100-navrow:hover { background: color-mix(in srgb, ${T.labelSecondary} 10%, transparent); color: ${T.labelPrimary}; }
.t100-navrow:active { transform: none; }
.t100-navrow:focus-visible { outline: none; box-shadow: 0 0 0 3px ${T.ringSoft}; }
.t100-navrow[data-active="true"] {
  color: ${T.brand}; background: ${T.brandSoft}; font-weight: 600;
}
.t100-navgroup { color: ${T.labelPrimary}; font-weight: 600; }

.t100-chev { transition: transform .2s cubic-bezier(.25,.1,.25,1); flex-shrink: 0; }
.t100-chev[data-open="true"] { transform: rotate(90deg); }

/* ---- Content card (grouped surface) ---- */
.t100-card {
  border: 1px solid ${T.borderL1}; border-radius: 14px;
  background: color-mix(in srgb, ${T.bgLayer1} 55%, ${T.bgBase});
  box-shadow: 0 1px 2px rgba(0,0,0,.04);
  padding: 20px; display: flex; flex-direction: column; gap: 16px;
}

/* ---- Frosted sidebar ---- */
.t100-sidebar {
  background: color-mix(in srgb, ${T.sidebarFill} 78%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(1.5);
  backdrop-filter: blur(24px) saturate(1.5);
}

/* ---- Progress bar (indeterminate job) ---- */
.t100-progress { position: relative; }
.t100-progress-runner {
  animation: t100-progress-slide 1.5s ease-in-out infinite;
}
@keyframes t100-progress-slide {
  0% { left: -35%; }
  100% { left: 100%; }
}

/* ---- Reduced motion: keep everything functional, drop the movement ---- */
@media (prefers-reduced-motion: reduce) {
  .t100-root *, .t100-root *::before, .t100-root *::after {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
  }
}
`;
      const old = document.getElementById(STYLE_ID);
      if (old) old.remove();
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = css;
      document.head.appendChild(style);
    })();

    // ============ Navigation tree ============
    // Each leaf carries its OWN tabs (grouped under the nav node).
    const NAV_TREE = [
      {
        id: 'material-info',
        label: '资料信息',
        children: [
          {
            id: 'material-data',
            label: '料件资料',
            children: [
              {
                id: 'attachment-fetch',
                label: '附件获取',
                tabs: [
                  { id: 'attachment-query', label: '附件查询' },
                  { id: 'attachment-download', label: '附件下载' },
                ],
              },
            ],
          },
          {
            id: 'report-info',
            label: '报表信息',
            children: [
              {
                id: 'cinq008-fetch',
                label: 'cinq008资料获取',
                tabs: [
                  { id: 'cinq008-query', label: '附件下载' },
                  { id: 'cinq008-analysis', label: '报表分析' },
                  { id: 'cinq008-directional', label: '定向BI' },
                  { id: 'cinq008-bi', label: '报表BI看板' },
                ],
              },
            ],
          },
        ],
      },
    ];

    // ============ Shared UI helpers ============
    function Input(props) {
      return h('input', {
        type: 'text',
        className: 't100-input',
        value: props.value,
        placeholder: props.placeholder,
        disabled: props.disabled,
        onChange: (e) => props.onChange(e.target.value),
        onKeyDown: props.onKeyDown,
      });
    }

    function Field(props) {
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
        h('label', {
          style: {
            fontSize: '12px',
            fontWeight: 500,
            color: T.labelSecondary,
            letterSpacing: '.1px',
          },
        }, props.label),
        props.children
      );
    }

    function Button(props) {
      return h('button', {
        type: 'button',
        className: 't100-btn',
        onClick: props.onClick,
        disabled: !!props.disabled,
      }, props.children);
    }

    function StatusBanner(props) {
      if (!props.status) return null;
      const isError = props.status.type === 'error';
      const color = isError ? T.error : T.success;
      return h('div', {
        role: 'status',
        style: {
          padding: '11px 14px',
          borderRadius: '12px',
          fontSize: '13px',
          lineHeight: 1.6,
          color,
          border: `1px solid color-mix(in srgb, ${color} 28%, transparent)`,
          backgroundColor: `color-mix(in srgb, ${color} 9%, transparent)`,
        },
      }, props.status.text);
    }

    function Chevron({ open }) {
      return h('svg', {
        className: 't100-chev',
        'data-open': open ? 'true' : 'false',
        viewBox: '0 0 16 16', width: 11, height: 11,
        'aria-hidden': true,
      },
        h('path', {
          d: 'M6 3.5l4.5 4.5L6 12.5',
          fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        })
      );
    }

    // The T100 data root shared by every prompt. It is deliberately EMPTY by
    // default: a shared build must never assume the author's own layout
    // (e.g. G:\dsh-pro\t100). Until the operator sets it, the pages ask for it
    // instead of silently pointing prompts at someone else's disk.
    const T100_HOME_HINT = 'D:\\T100';
    const DEFAULT_T100_HOME = '';
    const T100_HOME_STORAGE_KEY = '__T100_WORKSPACE_HOME__';
    // A browser profile that ran an older build can still hold the plugin's own
    // development folder as the "workspace"; that silently points every prompt
    // (and the dashboard write path) at G:\dsh-pro\插件 instead of the T100
    // workspace, so such a value is dropped on load.
    const STALE_HOME_RE = /[\\\/](t100-platform|插件)$/i;
    function migrateStaleT100Home() {
      let changed = false;
      try {
        const saved = globalThis.localStorage && globalThis.localStorage.getItem(T100_HOME_STORAGE_KEY);
        if (saved && saved.trim() && STALE_HOME_RE.test(saved.trim())) {
          globalThis.localStorage.setItem(T100_HOME_STORAGE_KEY, DEFAULT_T100_HOME);
          changed = true;
        }
        const rawDirs = globalThis.localStorage && globalThis.localStorage.getItem(DASH_DIRS_STORAGE_KEY);
        if (rawDirs) {
          const arr = JSON.parse(rawDirs);
          if (Array.isArray(arr)) {
            const kept = arr.filter((d) => typeof d === 'string' && d.trim() && !STALE_HOME_RE.test(d.trim()));
            if (kept.length !== arr.length) {
              globalThis.localStorage.setItem(
                DASH_DIRS_STORAGE_KEY,
                JSON.stringify(kept.length > 0 ? kept : defaultDashDirs())
              );
              changed = true;
            }
          }
        }
      } catch (_) {}
      return changed;
    }
    function getT100Home() {
      try {
        const saved = globalThis.localStorage && globalThis.localStorage.getItem(T100_HOME_STORAGE_KEY);
        if (saved && saved.trim()) return saved.trim();
      } catch (_) {}
      return DEFAULT_T100_HOME;
    }
    function hasT100Home() {
      return !!getT100Home();
    }
    function setT100Home(value) {
      const next = typeof value === 'string' ? value.trim() : '';
      try { globalThis.localStorage.setItem(T100_HOME_STORAGE_KEY, next); } catch (_) {}
      return next;
    }
    function t100DownloadsDir() {
      const home = getT100Home().replace(/[\\\/]+$/, '');
      return home ? home + '\\downloads' : '';
    }
    function requireT100Home() {
      if (hasT100Home()) return true;
      throw new Error('请先设置 T100 工作空间：点面板顶部的「更改」，选 T100 数据根目录（例如 ' + T100_HOME_HINT + '）。');
    }
    // A job that needs the T100 root fails fast with an actionable message
    // instead of prompting the agent with an empty path.
    function failJobWithoutHome(kind) {
      if (hasT100Home()) return false;
      const state = jobState(kind);
      jobPatch(kind, {
        running: false,
        finishedAt: Date.now(),
        seq: state.seq + 1,
        message: '未设置 T100 工作空间',
        error: '请先设置 T100 工作空间：点面板顶部的「更改」，选 T100 数据根目录（例如 ' + T100_HOME_HINT + '），再重试。',
      });
      return true;
    }
    function withSep(dir) {
      return dir.endsWith('\\') || dir.endsWith('/') ? dir : dir + '\\';
    }

    // ============ Dashboard (BI HTML) search settings ============
    // Where "已生成看板" looks for *.html. Default: the T100 home AND its
    // downloads folder, recursively (so dashboards written next to the
    // report packages are found automatically). The operator can point it at
    // any other folder from the BI tab.
    const DASH_DIRS_STORAGE_KEY = '__T100_BI_DASH_DIRS__';
    const DASH_RECURSE_STORAGE_KEY = '__T100_BI_DASH_RECURSE__';
    // Per-tab folder memory. Each tab keeps its OWN last folder instead of
    // inheriting the single hard-wired <home>\downloads.
    const ATTACH_DL_DIR_KEY = '__T100_ATTACH_DL_DIR__';
    const CINQ_DL_DIR_KEY = '__T100_CINQ_DL_DIR__';
    const CINQ_ANALYZE_DIR_KEY = '__T100_CINQ_ANALYZE_DIR__';
    // Last-used cinq008 conditions, so the next download does not retype them.
    const CINQ_DL_SITE_KEY = '__T100_CINQ_SITE__';
    const CINQ_DL_VERSION_KEY = '__T100_CINQ_VERSION__';
    const CINQ_DL_REVISION_KEY = '__T100_CINQ_REVISION__';
    function defaultDashDirs() {
      // The workspace, its downloads/ and the BI output folder are all scanned
      // by default: a report the plugin renders locally lands in bi-reports/,
      // and it must show up in the dashboard list without extra setup.
      const dirs = [getT100Home(), t100DownloadsDir(), getBiOutDir()].filter(Boolean);
      const seen = new Set();
      return dirs.filter((d) => {
        const k = d.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }
    function getDashDirs() {
      // The T100 workspace (and its downloads/) always stay in the scan list,
      // even if an older build had saved a different folder: a dashboard that
      // was just written to G:\dsh-pro\t100\bi-dashboard.html must show up
      // without the operator re-typing the path. Saved folders that point at
      // the plugin's own repo are dropped, and the cleaned list is persisted.
      const dirs = defaultDashDirs();
      let dropped = false;
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(DASH_DIRS_STORAGE_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            for (const dir of arr) {
              if (typeof dir !== 'string' || !dir.trim()) continue;
              if (STALE_HOME_RE.test(dir.trim())) { dropped = true; continue; }
              dirs.push(dir.trim());
            }
          }
        }
      } catch (_) {}
      const seen = new Set();
      const merged = dirs.filter((d) => {
        const k = d.toLowerCase().replace(/[\\\/]+$/, '');
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (dropped) {
        try { globalThis.localStorage.setItem(DASH_DIRS_STORAGE_KEY, JSON.stringify(merged)); } catch (_) {}
      }
      return merged;
    }
    function setDashDirs(dirs) {
      const clean = (Array.isArray(dirs) ? dirs : String(dirs || '').split(/[\r\n;]+/))
        .map((d) => String(d || '').trim())
        .filter(Boolean);
      const value = clean.length > 0 ? clean : defaultDashDirs();
      try { globalThis.localStorage.setItem(DASH_DIRS_STORAGE_KEY, JSON.stringify(value)); } catch (_) {}
      return value;
    }
    function getDashRecurse() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(DASH_RECURSE_STORAGE_KEY);
        if (raw === '0') return false;
        if (raw === '1') return true;
      } catch (_) {}
      return true;
    }
    function setDashRecurse(value) {
      try { globalThis.localStorage.setItem(DASH_RECURSE_STORAGE_KEY, value ? '1' : '0'); } catch (_) {}
      return !!value;
    }

    // ============ Workspace bar (T100 home, editable + existence probe) ============
    // The T100 data root used by every prompt. It defaults to the operator's own
    // folder, so a shared copy of this plugin MUST let each machine point it at
    // its own path — and say so when the current path does not exist.
    function t100HomeExists(ctx, dir) {
      return new Promise((resolve) => {
        if (!dir) { resolve(false); return; }
        (async () => {
          try {
            const api = workspaceFilesApi(ctx);
            const sessionId = findMainSessionId(ctx);
            if (!api || !sessionId) { resolve(null); return; }
            const result = await api.stat(sessionId, dir);
            resolve(!!(result && result.ok));
          } catch (_) { resolve(null); }
        })();
      });
    }

    function WorkspaceBar({ ctx, onChange }) {
      const [editing, setEditing] = React.useState(false);
      const [draft, setDraft] = React.useState(getT100Home());
      const [saved, setSaved] = React.useState('');
      const home = getT100Home();
      const [exists, setExists] = React.useState(null);
      React.useEffect(() => {
        let alive = true;
        t100HomeExists(ctx, home).then((value) => { if (alive) setExists(value); });
        return () => { alive = false; };
      }, [ctx, home]);

      const smallBtn = (label, onClick, title) => h('button', {
        type: 'button',
        className: 't100-btn-secondary',
        title: title || label,
        onClick,
        style: { padding: '3px 10px', fontSize: '11.5px', borderRadius: '7px' },
      }, label);

      const commit = () => {
        const next = setT100Home(draft);
        setSaved(next);
        setEditing(false);
        if (onChange) onChange(next);
      };

      if (editing) {
        return h('div', {
          style: { flexBasis: '100%', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '10px' },
        },
          h('span', { style: { fontSize: '12px', color: T.labelSecondary } }, 'T100 工作空间'),
          h('div', { style: { flex: '1 1 320px', minWidth: '220px', maxWidth: '620px' } },
            h('input', {
              type: 'text',
              className: 't100-input',
              value: draft,
              placeholder: '例如 D:\\T100（每台机器填自己的）',
              onChange: (e) => setDraft(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter') commit(); },
            })),
          smallBtn('保存', commit, '保存工作空间（data 目录下应有 downloads）'),
          smallBtn('取消', () => { setDraft(getT100Home()); setEditing(false); }),
          smallBtn('恢复默认', () => setDraft(DEFAULT_T100_HOME), '清空（之后按提示重新选择）')
        );
      }

      const stateText = exists === false ? '目录不存在' : (exists === true ? '' : '');
      return h('div', {
        style: { flexBasis: '100%', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '10px' },
      },
        h('span', { style: { fontSize: '12px', color: T.labelSecondary } }, 'T100 工作空间'),
        h('code', {
          title: home || '未设置',
          style: {
            fontSize: '12px', color: home ? T.labelPrimary : T.error,
            background: T.inputFill, border: '1px solid ' + (home ? T.borderL1 : T.error), borderRadius: '6px',
            padding: '2px 7px', maxWidth: '560px',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          },
        }, home || '未设置'),
        smallBtn('更改', () => { setDraft(getT100Home()); setSaved(''); setEditing(true); }, '每台机器改成自己的 T100 数据目录'),
        !home
          ? h('span', { style: { fontSize: '11.5px', color: T.error } }, '点「更改」选 T100 数据根目录（例如 ' + T100_HOME_HINT + '），否则下载/分析/报告类操作不会执行')
          : (stateText
            ? h('span', { style: { fontSize: '11.5px', color: T.error } }, stateText + '（提示词会指向不存在的目录，请更改或先创建该目录）')
            : null),
        saved && exists !== false && home
          ? h('span', { style: { fontSize: '11.5px', color: T.success } }, '已保存')
          : null
      );
    }

    // ============ Session prompt helpers ============
    function findMainSessionId(ctx) {
      try {
        const snapshot = ctx.sessions.list.getSnapshot();
        const main = Object.values(snapshot.byId).find(
          (row) => (row.retainedBy && row.retainedBy.mainView) > 0
        );
        if (main) return main.id;
        if (snapshot.ids.length > 0) return snapshot.ids[0];
      } catch (_) { /* sessions service not ready */ }
      return null;
    }

    // Find a session we can actually talk to. `binding()` only exists for
    // sessions the client runtime has materialised, and the "main view" row is
    // the best candidate — but fall back to every other row before giving up,
    // otherwise actions fail with a bare "会话绑定不可用".
    function findBoundSessionId(ctx) {
      const tryBinding = (id) => {
        if (!id) return false;
        try {
          const binding = ctx.sessions.binding(id);
          return !!(binding && binding.session);
        } catch (_) { return false; }
      };
      try {
        const snapshot = ctx.sessions.list.getSnapshot();
        const rows = Object.values((snapshot && snapshot.byId) || {})
          .filter((row) => row && typeof row.id === 'string')
          .sort((a, b) => {
            const am = a.retainedBy && a.retainedBy.mainView ? 1 : 0;
            const bm = b.retainedBy && b.retainedBy.mainView ? 1 : 0;
            if (am !== bm) return bm - am;
            return ((b.updatedAt || 0) - (a.updatedAt || 0));
          });
        for (const row of rows) {
          if (tryBinding(row.id)) return row.id;
        }
        const ids = (snapshot && snapshot.ids) || [];
        for (const id of ids) {
          if (tryBinding(id)) return id;
        }
      } catch (_) { /* sessions service not ready */ }
      return null;
    }

    // Build a "run" function shared by all tabs.
    function makeRunner(ctx) {
      return async function run(promptLines, onSuccessText) {
        const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2);
        try {
          return await withSessionBinding(ctx, async (binding) => {
            const result = await binding.session.prompt([{ type: 'text', text: promptLines.join('\n') }], 'queue', undefined, requestId);
            if (result && result.ok) {
              try { ctx.layout.selectPanel(null); } catch (_) {}
              return { ok: true, text: onSuccessText };
            }
            return { ok: false, error: result && result.error ? result.error : { code: 'unknown', message: '未知错误' } };
          });
        } catch (err) {
          return { ok: false, error: { code: 'no-binding', message: err && err.message ? err.message : String(err) } };
        }
      };
    }

    // ============ In-page session runner (no conversation switch) ============
    // Sends a prompt to the main session and waits for the agent's reply by
    // subscribing to the session event feed. The result text is rendered
    // inside the panel instead of switching to the conversation view.
    //
    // IMPORTANT: the feed is polled (not event-driven) because the live
    // assistant text streams as transient 'assistant-stream' frames; the
    // durable 'assistant/message' settlement only lands when the turn ends.
    // Polling also survives HMR entry replacement (the old subscription dies
    // with the old entry; a new poll picks up the settled message by seq).
    function textOfContent(content) {
      if (!Array.isArray(content)) return '';
      return content
        .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('\n');
    }

    // Borrow (or open) a live session binding for the duration of `fn`.
    // The client runtime only materialises a binding for sessions some view
    // currently retains, so after a page reload `binding(id)` can be undefined
    // even while the conversation sits open on screen. `sessions.using` takes a
    // temporary reference (and releases it afterwards), which re-materialises
    // the binding — that is the supported public path, not a private hook.
    async function withSessionBinding(ctx, fn) {
      const id = findBoundSessionId(ctx) || findMainSessionId(ctx);
      if (!id) throw new Error('未找到可用的对话会话：请先打开一个对话窗口，再重试');
      let current;
      try { current = ctx.sessions.binding(id); } catch (_) { current = undefined; }
      if (current && current.session) return await fn(current, id);
      const sessions = ctx.sessions;
      if (typeof sessions.using !== 'function') {
        throw new Error('会话绑定不可用：请先打开一个对话窗口后重试');
      }
      return await sessions.using(id, { source: 't100-platform' }, async (ref) => {
        let binding = ref && ref.binding ? ref.binding : undefined;
        if ((!binding || !binding.session) && ref && ref.ready) {
          try { binding = await ref.ready; } catch (_) { binding = undefined; }
        }
        if (!binding || !binding.session) throw new Error('会话绑定不可用：请先打开一个对话窗口后重试');
        return await fn(binding, id);
      });
    }

    // Send a prompt and wait for the reply text — stays inside the panel.
    function makeInPageRunner(ctx) {
      return async function runInPage(promptLines, opts) {
        const options = opts || {};
        return withSessionBinding(ctx, async (binding) => {
        // Remember the feed position so we only match NEW assistant messages.
        let afterSeq = -1;
        try {
          const snap = binding.eventSource && binding.eventSource.getSnapshot();
          const entries = (snap && snap.entries) || [];
          if (entries.length > 0) afterSeq = entries[entries.length - 1].event.seq;
        } catch (_) {}
        const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2);
        let result;
        try {
          result = await binding.session.prompt([{ type: 'text', text: promptLines.join('\n') }], 'queue', undefined, requestId);
        } catch (err) {
          throw new Error(err && err.message ? err.message : String(err));
        }
        if (!result || !result.ok) {
          throw new Error(result && result.error ? result.error.code + ': ' + result.error.message : '发送失败');
        }
        // The agent may reply in several assistant/message events (interleaved
        // tool calls). Collect every NEW assistant text and return them joined,
        // so we capture the final answer even when earlier replies are interim.
        const text = await waitForAssistantReplies(binding, afterSeq, options.timeoutMs, options.settleMs);
        return text;
        });
      };
    }

    // Collect new assistant text until the turn actually ENDS. The turn/end
    // event is the authoritative "the agent is done" marker — waiting for the
    // feed to go quiet (or for an assistant/message that may only exist as a
    // stream delta) is what used to keep the progress bar spinning after the
    // answer was already on screen.
    function waitForAssistantReplies(binding, afterSeq, timeoutMs, settleMs) {
      const SETTLE = settleMs || 2500;
      const TOTAL = timeoutMs || 600000;
      const POLL_MS = 500;
      return new Promise((resolve, reject) => {
        const eventSource = binding.eventSource;
        if (!eventSource || typeof eventSource.getSnapshot !== 'function') {
          reject(new Error('会话事件源不可用'));
          return;
        }
        const collected = [];   // durable assistant/message texts
        const streamed = [];    // stream deltas (fallback when no durable text)
        let lastEventSeq = afterSeq;
        let done = false;
        let lastActivity = Date.now();
        const finish = (err, value) => {
          if (done) return;
          done = true;
          clearInterval(pollTimer);
          clearTimeout(totalTimer);
          if (err) reject(err); else resolve(value);
        };
        const currentText = () => (collected.length > 0
          ? collected.join('\n\n')
          : streamed.join('').trim());
        const check = () => {
          if (done) return;
          try {
            const snap = eventSource.getSnapshot();
            const entries = (snap && snap.entries) || [];
            let sawNew = false;
            let turnEnded = false;
            for (let i = 0; i < entries.length; i++) {
              const entry = entries[i];
              const ev = entry && entry.event;
              if (!ev || Number(ev.seq) <= lastEventSeq) continue;
              lastEventSeq = Math.max(lastEventSeq, Number(ev.seq));
              sawNew = true;
              if (ev.type === 'assistant/message') {
                const msg = ev.data && ev.data.message;
                const text = textOfContent(msg && msg.content);
                if (text.trim()) collected.push(text.trim());
              } else if (ev.type === 'assistant/chunk' || ev.type === 'assistant/live-chunk' || ev.type === 'assistant-stream') {
                const data = ev.data || {};
                const delta = data.delta ?? data.text ?? data.chunk ?? '';
                if (typeof delta === 'string' && delta) streamed.push(delta);
              } else if (ev.type === 'turn/end') {
                turnEnded = true;
              }
            }
            const joined = currentText();
            if (joined.trim()) {
              // Early exit when the full result is already present.
              if (joined.includes('<<<BI_HTML_END>>>') || /^NONE$/m.test(joined)) {
                finish(null, joined);
                return;
              }
            }
            if (turnEnded) {
              // The turn is over: whatever the agent said is final.
              finish(null, joined);
              return;
            }
            if (sawNew) {
              lastActivity = Date.now();
              // Safety net: some shells may not emit turn/end; accept a quiet
              // feed once we already have text.
              if (Date.now() - lastActivity >= SETTLE && collected.length > 0) {
                finish(null, joined);
              }
            }
          } catch (_) { /* snapshot not ready yet */ }
        };
        const pollTimer = setInterval(check, POLL_MS);
        const totalTimer = setTimeout(() => {
          const text = currentText();
          if (text) finish(null, text);
          else finish(new Error('等待会话响应超时（' + Math.round(TOTAL / 1000) + ' 秒）'));
        }, TOTAL);
        check();
      });
    }

    // Shared page header: large title + breadcrumb, Apple large-title style.
    function PageHeader({ title, subtitle, breadcrumb }) {
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
        breadcrumb
          ? h('div', { style: { fontSize: '12px', color: T.idle, letterSpacing: '.2px' } }, breadcrumb)
          : null,
        h('h2', {
          style: {
            margin: 0, fontSize: '22px', fontWeight: 700,
            letterSpacing: '-.3px', color: T.labelPrimary, lineHeight: 1.3,
          },
        }, title),
        subtitle
          ? h('p', { style: { margin: 0, fontSize: '13px', color: T.labelSecondary, lineHeight: 1.6 } }, subtitle)
          : null
      );
    }

    // ============ Reusable folder / file picker ============
    // Every tab that needs a folder used to hard-wire t100DownloadsDir(). The
    // picker below gives each tab its own remembered folder, a "recent" list,
    // parent/default shortcuts, and (for archives/html) an in-place scan so the
    // operator can pick a file by name instead of typing the path.
    const RECENT_DIRS_STORAGE_KEY = '__T100_RECENT_DIRS__';
    function getRecentDirs() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(RECENT_DIRS_STORAGE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        if (Array.isArray(arr)) {
          return arr.filter((d) => typeof d === 'string' && d.trim()).slice(0, 8);
        }
      } catch (_) {}
      return [];
    }
    function rememberDir(dir) {
      const value = String(dir || '').trim();
      if (!value) return [];
      const key = value.toLowerCase().replace(/[\\\/]+$/, '');
      const next = [value].concat(
        getRecentDirs().filter((d) => d.toLowerCase().replace(/[\\\/]+$/, '') !== key)
      ).slice(0, 8);
      try { globalThis.localStorage.setItem(RECENT_DIRS_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
      return next;
    }
    function getStoredDir(storageKey, fallback) {
      try {
        const saved = globalThis.localStorage && globalThis.localStorage.getItem(storageKey);
        if (saved && saved.trim()) return saved.trim();
      } catch (_) {}
      return fallback;
    }
    function setStoredDir(storageKey, value) {
      try { globalThis.localStorage.setItem(storageKey, String(value || '')); } catch (_) {}
    }

    function DirPicker(props) {
      const ctx = props.ctx;
      const label = props.label;
      const value = props.value || '';
      const onChange = props.onChange;
      const mode = props.mode || 'dir';   // 'dir' | 'archives' | 'html'
      // Optional: a dir picker may still want to LIST files (and offer the
      // Session listing) without turning the picked row into the folder value.
      const listMode = props.listMode || (mode === 'dir' ? null : mode);
      const disabled = !!props.disabled;
      const [entries, setEntries] = React.useState(null);
      const [open, setOpen] = React.useState(false);
      const [scanning, setScanning] = React.useState(false);
      const [note, setNote] = React.useState('');
      const [recent, setRecent] = React.useState(getRecentDirs());
      // The Session listing runs as a job, so switching tabs neither cancels it
      // nor loses its result.
      const wantKind = listMode || 'archives';
      const scanKind = dirScanJobKind(value, wantKind);
      const scanJob = useJob(scanKind);
      const scanRunning = !!scanJob.running;
      const scanElapsed = useJobElapsed(scanJob.running, scanJob.startedAt);

      // Show a previous listing the moment the tab (or the folder) comes back.
      React.useEffect(() => {
        if (!listMode) return;
        const dir = String(value || '').trim();
        if (!dir) return;
        const cached = scanCacheGet(dir, wantKind);
        if (cached) {
          setEntries(cached);
          setNote('已列出 ' + cached.length + ' 个文件（缓存结果；可点「刷新」重新列一次）');
        }
      }, [value, wantKind]);

      // A finished listing job fills the list even if the user was elsewhere.
      React.useEffect(() => {
        if (!listMode || scanJob.running) return;
        const data = scanJob.data;
        if (scanJob.error) {
          setNote('会话列目录失败（' + scanJob.error + '）；仍可直接填写文件的完整路径。');
          return;
        }
        if (!data || !Array.isArray(data.items) || !scanJob.seq) return;
        setEntries(data.items);
        setOpen(true);
        setRecent(rememberDir(data.dir));
        setNote(data.items.length === 0
          ? '该文件夹里没有匹配的文件（' + (wantKind === 'html' ? '.html' : '.zip / .rar / .7z') + '）。'
          : '会话列出 ' + data.items.length + ' 个文件，点文件名即可选中。');
      }, [scanJob.seq]);

      const scan = async () => {
        const dir = String(value || '').trim();
        if (!dir || scanning) return;
        setScanning(true); setNote(''); setEntries(null);
        try {
          if (mode === 'dir' && !listMode) {
            setRecent(rememberDir(dir));
            setNote('已记住该目录：' + dir);
            return;
          }
          const files = await listWithCache(ctx, dir, listMode);
          setEntries(files);
          setRecent(rememberDir(dir));
          if (files.length === 0) {
            setNote('该文件夹里没有匹配的文件（' + (listMode === 'html' ? '.html' : '.zip / .rar / .7z') + '）。');
          } else {
            setNote('已列出 ' + files.length + ' 个文件（' + (lastListChannel() || '缓存') + '），点文件名即可选中。');
          }
        } catch (err) {
          const message = String((err && err.message) || err);
          const target = String(value || '').trim();
          if (listMode && target && !scanRunning) {
            // Native listing declined (folder outside the Session workspace on
            // the desktop shell). Fall back on the Session itself, as a job, so
            // one click always produces the list — no dead end, no restart.
            setNote('直接读取不可用（' + message + '）：已改用当前会话列出该目录，正在获取…（切到别的页签也会继续）');
            setRecent(rememberDir(target));
            startDirScanJob({ ctx, dir: target, kind: wantKind });
          } else {
            setNote('无法在界面里预览该目录（' + message + '）；仍可直接填写目录或文件的完整路径。');
          }
        } finally {
          setScanning(false);
        }
      };

      // Desktop shell only: the GUI cannot read a folder index, so the user
      // explicitly asks the Session to list this one folder. It is a module-level
      // job: leaving the tab keeps it running and its result stays viewable.
      const scanBySession = () => {
        const dir = String(value || '').trim();
        if (!dir || scanRunning) return;
        if (listMode === 'dir') { setNote('目录选择框不需要列文件，直接用「上一级」或填写路径即可。'); return; }
        setRecent(rememberDir(dir));
        const started = startDirScanJob({ ctx, dir, kind: wantKind });
        setNote('正在让当前会话列出该目录…（对话里会出现一次请求；切到别的页签也会继续）');
        return started;
      };

      const smallStyle = { padding: '3px 10px', fontSize: '11.5px', borderRadius: '7px' };
      const smallBtn = (text, onClick, title) => h('button', {
        type: 'button',
        className: 't100-btn-secondary',
        title: title || text,
        onClick,
        disabled,
        style: smallStyle,
      }, text);

      return h(Field, { label },
        h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
          h('div', { style: { flex: '1 1 300px', minWidth: '200px' } },
            h('input', {
              type: 'text',
              className: 't100-input',
              value,
              placeholder: '绝对路径，或点「默认目录」',
              disabled,
              onChange: (e) => onChange(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter') scan(); },
            })),
          smallBtn('扫描', scan, listMode ? '列出该目录下的文件' : '扫描并记住该目录'),
          listMode && entries
            ? smallBtn('刷新', scan, '重新列一次')
            : null,
          smallBtn('上一级', () => { const up = parentFolderOf(value); if (up) onChange(up); }, '上一级目录'),
          smallBtn('默认目录', () => onChange(t100DownloadsDir()), t100DownloadsDir())
        ),
        scanRunning
          ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px' } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: T.labelSecondary } },
                h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  scanJob.message || '正在列出目录…'),
                h('span', { style: { fontVariantNumeric: 'tabular-nums', color: T.idle } }, formatElapsed(scanElapsed))),
              h(ProgressBar, { height: 4 }))
          : null,
        recent.length > 0
          ? h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center', marginTop: '2px' } },
              h('span', { style: { fontSize: '11px', color: T.idle } }, '最近：'),
              recent.map((dir) => h('button', {
                key: dir,
                type: 'button',
                title: dir,
                onClick: () => { if (!disabled) onChange(dir); },
                style: {
                  maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  fontSize: '11px', padding: '2px 8px', borderRadius: '999px', cursor: 'pointer',
                  border: '1px solid ' + T.borderL1, background: T.inputFill, color: T.labelSecondary,
                },
              }, dir)))
          : null,
        note ? h('div', { style: { fontSize: '11.5px', color: T.labelSecondary, lineHeight: 1.6 } }, note) : null,
        entries
          ? h('div', { style: { marginTop: '2px' } },
              h('button', {
                type: 'button',
                onClick: () => setOpen((v) => !v),
                style: {
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '2px 0', border: 'none', background: 'transparent',
                  cursor: 'pointer', fontSize: '11.5px', color: T.labelSecondary,
                },
              },
                h(Chevron, { open }),
                entries.length === 0
                  ? '明细（无匹配文件）'
                  : '明细 · ' + entries.length + ' 个文件（' + (open ? '收起' : '展开') + '）'
              ),
              open
                ? (entries.length > 0
                    ? h('div', {
                        style: {
                          marginTop: '4px', maxHeight: '180px', overflowY: 'auto',
                          border: '1px solid ' + T.borderL1, borderRadius: '10px', background: T.bgBase,
                        },
                      }, entries.slice(0, 80).map((f) => h('button', {
                        key: f.path,
                        type: 'button',
                        title: f.path,
                        disabled,
                        onClick: () => {
                          const onPickFile = props.onPickFile;
                          if (onPickFile) onPickFile(f.path);
                          else if (mode === 'dir') setNote('这是目录选择框：点「上一级」或直接填写目录');
                          else onChange(f.path);
                          setEntries(null);
                          setNote('已选择：' + f.name);
                        },
                        style: {
                          display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
                          padding: '6px 10px', border: 'none', background: 'transparent',
                          cursor: 'pointer', textAlign: 'left', fontSize: '12px', color: T.labelPrimary,
                          borderBottom: '1px solid ' + T.borderL1,
                        },
                      },
                        h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, f.name),
                        h('span', { style: { color: T.idle, fontSize: '11px', flexShrink: 0 } }, f.size || '')
                      )))
                    : h('div', { style: { fontSize: '11.5px', color: T.labelSecondary, padding: '2px 0' } },
                        '该文件夹里没有匹配的文件（' + (mode === 'html' ? '.html' : '.zip / .rar / .7z') + '）。'))
                : null
            )
          : null
      );
    }

    async function statViaWorkspaceFiles(ctx, path) {
      const api = workspaceFilesApi(ctx);
      if (!api || typeof api.stat !== 'function') return null;
      const sessionId = findMainSessionId(ctx);
      if (!sessionId) return null;
      try {
        const result = await api.stat(sessionId, path);
        if (result && result.ok) return true;
        return false;
      } catch (_) {
        return null;
      }
    }

    async function pollFileGone(ctx, path, totalMs) {
      const deadline = Date.now() + Math.max(1000, totalMs);
      while (Date.now() < deadline) {
        const exists = await statViaWorkspaceFiles(ctx, path);
        if (exists === false) return true;
        if (exists === null) return false; // channel unknown: cannot poll
        await new Promise((r) => setTimeout(r, 2000));
      }
      return false;
    }

    // Delete one managed local file (report archive / generated dashboard).
    // Transport order mirrors the read paths: the Host service (if reachable),
    // the same-origin HTTP route, and finally the session agent (a prompt), so
    // this also works in the desktop dsh-app:// window where fetch to the page
    // origin is unavailable.
    //
    // Nothing here blocks indefinitely: the HTTP probe is aborted after 3.5s,
    // and the agent fallback returns after a short disappearance poll so the
    // row never sits on "删除中…" forever.
    async function deleteManagedFile(ctx, path, runInPage) {
      const target = String(path || '').trim();
      if (!target) throw new Error('缺少文件路径');

      const api = t100FolderService();
      if (api && api.service && typeof api.service.removeFile === 'function') {
        const removed = await api.service.removeFile(target);
        return Object.assign({ ok: true, via: 'service' }, removed || { path: target });
      }

      // Only http(s) pages can reach the Host route at all; in the desktop
      // window (dsh-app://) the request would hang until the browser gives up.
      const scheme = typeof location !== 'undefined' ? String(location.protocol || '') : '';
      const httpAllowed = /^https?:$/i.test(scheme);
      let transportError = null;
      if (httpAllowed) {
        const origin = typeof location !== 'undefined' && location.origin ? location.origin : '';
        const url = !origin ? '/api/dsh-t100-platform/delete' : new URL('/api/dsh-t100-platform/delete', origin).toString();
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target }),
            signal: controller ? controller.signal : undefined,
          });
          const text = await response.text();
          let parsed = null;
          try { parsed = text ? JSON.parse(text) : null; } catch (_) { parsed = null; }
          if (response.ok && parsed && parsed.ok) return Object.assign({ via: 'http' }, parsed);
          if (parsed) {
            // A structured refusal (bad extension, directory, ...) is final: do
            // not retry through the agent, which would bypass the safety check.
            throw new Error(parsed.error || parsed.code || ('删除失败（HTTP ' + response.status + '）'));
          }
          transportError = new Error('删除接口不可达（HTTP ' + response.status + '）');
        } catch (error) {
          const message = error && error.message ? String(error.message) : '';
          const looksLikeTransportFailure = /^(Failed to fetch|NetworkError|Load failed|NetworkError when|The operation was aborted|AbortError)/i.test(message)
            || (error && error.name === 'AbortError');
          if (!looksLikeTransportFailure) throw error;
          transportError = error;
        } finally {
          if (timer) clearTimeout(timer);
        }
      } else {
        transportError = new Error('桌面窗口无法直接访问删除接口');
      }

      if (typeof runInPage !== 'function') {
        throw new Error('浏览器无法直接删除文件：' + (transportError && transportError.message ? transportError.message : '通道不可用'));
      }

      // Agent transport: ask the session to delete this one file, then poll for
      // its disappearance (bounded). Never await the agent's reply forever.
      const promptPromise = Promise.resolve()
        .then(() => runInPage([
          '请删除下面这一个本地文件（只删这一个文件，不要递归删除、不要动其它文件）：',
          target,
          '如果该文件已不存在，直接回答 DONE。完成后回复 DONE 及结果。',
        ], { timeoutMs: 180000, settleMs: 600 }))
        .catch(() => null);
      const gone = await pollFileGone(ctx, target, 6000);
      if (gone) return { ok: true, path: target, via: 'agent' };
      // Still there (or unverifiable): report as pending; the tab refreshes the
      // list again shortly, and the agent prompt keeps running in the session.
      promptPromise.catch(() => null);
      return { ok: true, path: target, via: 'agent', pending: true };
    }

    // One-line directory summary that expands into the full file list. Used
    // where the directory is already chosen (DirPicker above), so the list is
    // informational only — it starts collapsed to keep the card short.
    function FileListSummary(props) {
      const { summary, items, emptyText, loading, actions } = props;
      const onDelete = props.onDelete;
      const onPick = props.onPick;
      const selectedPath = props.selectedPath || '';
      const [open, setOpen] = React.useState(false);
      const [confirmKey, setConfirmKey] = React.useState('');
      const [busyKey, setBusyKey] = React.useState('');
      const [error, setError] = React.useState('');
      const canOpen = Array.isArray(items) && items.length > 0;

      const keyOf = (item) => item.path || item.name;
      const runDelete = async (item) => {
        if (!onDelete || busyKey) return;
        const key = keyOf(item);
        setBusyKey(key);
        setError('');
        try {
          await onDelete(item);
          setConfirmKey('');
        } catch (err) {
          setError(String(err && err.message ? err.message : err));
        } finally {
          setBusyKey('');
        }
      };

      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' } },
        h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
          h('button', {
            type: 'button',
            'aria-expanded': canOpen && open ? 'true' : 'false',
            onClick: () => { if (canOpen) setOpen((v) => !v); },
            style: {
              display: 'flex', alignItems: 'center', gap: '6px',
              flex: '1 1 320px', minWidth: 0, padding: 0, border: 'none', background: 'transparent',
              color: T.labelSecondary, fontFamily: FONT_STACK, fontSize: '12px', lineHeight: 1.6,
              textAlign: 'left', cursor: canOpen ? 'pointer' : 'default',
            },
          },
            h(Chevron, { open: canOpen && open }),
            h('span', { style: { minWidth: 0 } }, loading ? '正在扫描…' : summary)
          ),
          actions || null
        ),
        canOpen && open
          ? h('div', {
              style: {
                maxHeight: '180px', overflowY: 'auto',
                border: '1px solid ' + T.borderL1, borderRadius: '10px', background: T.bgBase,
              },
            }, items.slice(0, 120).map((f) => {
              const key = keyOf(f);
              const confirming = confirmKey === key;
              const busy = busyKey === key;
              const picked = !!onPick && selectedPath && (f.path || '') === selectedPath;
              return h('div', {
                key,
                title: onPick ? '点击选中这个文件：' + (f.path || f.name) : (f.path || f.name),
                onClick: onPick ? () => onPick(f) : undefined,
                style: {
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '6px 10px', borderBottom: '1px solid ' + T.borderL1,
                  fontSize: '12px', color: T.labelPrimary,
                  cursor: onPick ? 'pointer' : 'default',
                  background: picked ? T.brandSoft : 'transparent',
                  boxShadow: picked ? 'inset 3px 0 0 ' + T.brand : 'none',
                },
              },
                h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  (picked ? '✓ ' : '') + f.name),
                h('span', { style: { color: T.idle, fontSize: '11px', flexShrink: 0 } }, f.size || ''),
                (onDelete && !confirming)
                  ? h('button', {
                      type: 'button',
                      title: '删除这个文件',
                      onClick: () => { setError(''); setConfirmKey(key); },
                      style: {
                        flexShrink: 0, padding: '2px 8px', borderRadius: '6px', cursor: 'pointer',
                        border: '1px solid ' + T.borderL1, background: 'transparent',
                        color: T.labelSecondary, fontSize: '11px',
                      },
                    }, '删除')
                  : null,
                confirming
                  ? h('span', { style: { display: 'flex', gap: '6px', flexShrink: 0, alignItems: 'center' } },
                      h('span', { style: { fontSize: '11px', color: T.error } }, '确认删除？'),
                      h('button', {
                        type: 'button',
                        disabled: busy,
                        onClick: () => runDelete(f),
                        style: {
                          padding: '2px 8px', borderRadius: '6px', cursor: busy ? 'default' : 'pointer',
                          border: '1px solid ' + T.error, background: 'transparent',
                          color: T.error, fontSize: '11px', fontWeight: 600,
                        },
                      }, busy ? '删除中…' : '删除'),
                      h('button', {
                        type: 'button',
                        disabled: busy,
                        onClick: () => setConfirmKey(''),
                        style: {
                          padding: '2px 8px', borderRadius: '6px', cursor: 'pointer',
                          border: '1px solid ' + T.borderL1, background: 'transparent',
                          color: T.labelSecondary, fontSize: '11px',
                        },
                      }, '取消')
                    )
                  : null
              );
            }))
          : (canOpen ? null
              : h('div', { style: { fontSize: '11.5px', color: T.labelSecondary } }, emptyText || '该目录下没有匹配的文件。')),
        error ? h('div', { style: { fontSize: '11.5px', color: T.error } }, '删除失败：' + error) : null
      );
    }

    // ============ Tab: 附件查询 ============
    function AttachmentQueryTab({ ctx }) {
      const [materialNo, setMaterialNo] = React.useState('');
      const [status, setStatus] = React.useState(null);
      const job = useJob(JOB_KINDS.attachQuery);
      const jobRunning = job.running;
      const elapsedMs = useJobElapsed(job.running, job.startedAt);
      const runInPage = React.useMemo(() => makeInPageRunner(ctx), [ctx]);

      const execute = React.useCallback(() => {
        const no = String(materialNo || '').trim();
        if (!no || jobRunning) return;
        setStatus(null);
        // Fire-and-forget: the job lives at module scope, so a tab switch does
        // not cancel the query and the progress stays visible in the header.
        startAttachmentQueryJob({ runInPage, materialNo: no });
      }, [materialNo, jobRunning, runInPage]);

      return h('div', { style: { padding: '24px 28px', maxWidth: '760px' } },
        h(PageHeader, {
          title: '附件查询',
          subtitle: '输入料号，查询该料件挂接的附件资料（规格书 / 承认书 / RO 报告等）；切换页签不会中断。',
          breadcrumb: '来源接口：t100_query_material_docs',
        }),
        h('div', { style: { height: '18px' } }),
        h('div', { className: 't100-card' },
          h(Field, { label: '料号' },
            Input({
              value: materialNo,
              onChange: setMaterialNo,
              placeholder: '请输入料号（支持前缀模糊匹配）',
              disabled: jobRunning,
              onKeyDown: (e) => { if (e.key === 'Enter') execute(); },
            })
          ),
          h('div', { className: 't100-card-row' },
            h(Button, { onClick: execute, disabled: !materialNo.trim() || jobRunning },
              jobRunning ? '查询中…' : '查询附件')
          ),
          h(StatusBanner, { status }),
          h(JobCard, {
            job,
            elapsedMs,
            title: '正在查询料号 ' + (((job.data && job.data.materialNo) || materialNo || '').trim() || '—') + ' 的附件资料…',
            hint: '切到其它页签也会继续执行；面板顶部的进度胶囊可以直接跳回来。',
          })
        )
      );
    }

    // ============ Tab: 附件下载 ============
    function AttachmentDownloadTab({ ctx }) {
      const [materialNo, setMaterialNo] = React.useState('');
      const [status, setStatus] = React.useState(null);
      const [targetDir, setTargetDir] = React.useState(() => getStoredDir(ATTACH_DL_DIR_KEY, t100DownloadsDir()));
      const [subDir, setSubDir] = React.useState('');
      const job = useJob(JOB_KINDS.attachDownload);
      const jobRunning = job.running;
      const elapsedMs = useJobElapsed(job.running, job.startedAt);
      const runInPage = React.useMemo(() => makeInPageRunner(ctx), [ctx]);

      const changeDir = (next) => {
        setTargetDir(next);
        setStoredDir(ATTACH_DL_DIR_KEY, next);
        rememberDir(next);
      };

      const resolveTarget = () => {
        const base = String(targetDir || '').trim() || t100DownloadsDir();
        const sub = String(subDir || '').trim().replace(/^[\\\/]+|[\\\/]+$/g, '');
        return sub ? joinDir(base, sub) : base;
      };

      const execute = React.useCallback(() => {
        const no = String(materialNo || '').trim();
        if (!no || jobRunning) return;
        setStatus(null);
        startAttachmentDownloadJob({ runInPage, materialNo: no, targetDir: resolveTarget() });
      }, [materialNo, jobRunning, runInPage, targetDir, subDir]);

      return h('div', { style: { padding: '24px 28px', maxWidth: '760px' } },
        h(PageHeader, {
          title: '附件下载',
          subtitle: '输入料号，自动查询并下载该料件的全部附件；目标目录可自由指定（含子目录），切换页签不会中断。',
          breadcrumb: '来源接口：t100_download_material_docs',
        }),
        h('div', { style: { height: '18px' } }),
        h('div', { className: 't100-card' },
          h(Field, { label: '料号' },
            Input({
              value: materialNo,
              onChange: setMaterialNo,
              placeholder: '请输入料号',
              disabled: jobRunning,
              onKeyDown: (e) => { if (e.key === 'Enter') execute(); },
            })
          ),
          h(DirPicker, {
            ctx,
            label: '下载到（默认 T100 工作空间的 downloads，可改任意目录）',
            value: targetDir,
            onChange: changeDir,
            mode: 'dir',
            disabled: jobRunning,
          }),
          h(Field, { label: '子目录（可选，如 料件附件\\' + (materialNo.trim() || 'K3285') + '）' },
            Input({
              value: subDir,
              onChange: setSubDir,
              placeholder: '留空则直接放在上面的目录里',
              disabled: jobRunning,
            })
          ),
          h('div', {
            style: { fontSize: '11.5px', color: T.labelSecondary, lineHeight: 1.6 },
          }, '实际下载位置：' + resolveTarget()),
          h('div', null,
            h(Button, { onClick: execute, disabled: !materialNo.trim() || jobRunning },
              jobRunning ? '下载中…' : '下载附件')
          ),
          h(StatusBanner, { status }),
          h(JobCard, {
            job,
            elapsedMs,
            title: '正在下载料号 ' + (((job.data && job.data.materialNo) || materialNo || '').trim() || '—') + ' 的附件…',
            hint: ((job.data && job.data.targetDir) ? '目标目录：' + job.data.targetDir + '　·　' : '') + '切到其它页签也会继续执行。',
          })
        )
      );
    }

    // ============ Tab: 附件下载（cinq008 下载） ============
    // ============ Cross-tab async job (survives tab switches) ============
    // Switching tabs unmounts the tab component, so a running download cannot
    // live in tab state. One module-level record (plus a listener set) keeps the
    // in-flight runInPage promise alive and lets both the panel header and the
    // download tab render the live progress.
    // Job kinds: every long agent round-trip started from the panel is a named
    // job, so it keeps running while the user is on another tab and every tab
    // (plus the panel header) can render its live progress.
    const JOB_KINDS = {
      attachQuery: 'attach-query',
      attachDownload: 'attach-download',
      cinqDownload: 'cinq-download',
      cinqAnalysis: 'cinq-analysis',
      biGenerate: 'bi-generate',
    };
    const JOB_LABELS = {
      'attach-query': '附件查询',
      'attach-download': '附件下载',
      'cinq-download': '报表下载',
      'cinq-analysis': '报表分析',
      'bi-generate': 'BI看板生成',
    };
    const JOB_CHIP_ORDER = ['attach-query', 'attach-download', 'cinq-download', 'cinq-analysis', 'bi-generate'];
    // Where each job's owning tab lives, so the header chip can jump back to it.
    const JOB_TARGETS = {
      'attach-query': { nav: 'attachment-fetch', tab: 'attachment-query', groups: ['material-info', 'material-data'] },
      'attach-download': { nav: 'attachment-fetch', tab: 'attachment-download', groups: ['material-info', 'material-data'] },
      'cinq-download': { nav: 'cinq008-fetch', tab: 'cinq008-query', groups: ['report-info'] },
      'cinq-analysis': { nav: 'cinq008-fetch', tab: 'cinq008-analysis', groups: ['report-info'] },
      'bi-generate': { nav: 'cinq008-fetch', tab: 'cinq008-bi', groups: ['report-info'] },
    };
    const JOBS = new Map();
    const JOB_LISTENERS = new Map();
    // One listener set for "any job changed" (the header shows every running job,
    // including the per-folder directory listings).
    const JOB_ANY_LISTENERS = new Set();
    function jobState(kind) {
      if (!JOBS.has(kind)) {
        JOBS.set(kind, {
          kind, running: false, startedAt: 0, finishedAt: 0, message: '',
          error: '', resultText: '', seq: 0, data: null,
        });
      }
      return JOBS.get(kind);
    }
    function jobSnapshot(kind) { return Object.assign({}, jobState(kind)); }
    function jobPatch(kind, patch) {
      const next = Object.assign({}, jobState(kind), patch);
      JOBS.set(kind, next);
      const set = JOB_LISTENERS.get(kind);
      if (set) Array.from(set).forEach((fn) => { try { fn(next); } catch (_) {} });
      Array.from(JOB_ANY_LISTENERS).forEach((fn) => { try { fn(next); } catch (_) {} });
    }
    function subscribeJob(kind, fn) {
      if (!JOB_LISTENERS.has(kind)) JOB_LISTENERS.set(kind, new Set());
      const set = JOB_LISTENERS.get(kind);
      set.add(fn);
      return () => { set.delete(fn); };
    }
    function useJob(kind) {
      const [snap, setSnap] = React.useState(() => jobSnapshot(kind));
      React.useEffect(() => subscribeJob(kind, setSnap), [kind]);
      return snap;
    }
    // Subscribe to every job change (used by the header chip row).
    function useJobsTick() {
      const [tick, setTick] = React.useState(0);
      React.useEffect(() => {
        const fn = () => setTick((v) => v + 1);
        JOB_ANY_LISTENERS.add(fn);
        return () => { JOB_ANY_LISTENERS.delete(fn); };
      }, []);
      return tick;
    }
    // Directory listing asked from a picker is a job too: switching tabs must
    // not lose it, and its result must still be there when the tab comes back.
    const DIR_SCAN_PREFIX = 'dir-scan::';
    function dirScanJobKind(dir, kind) {
      return DIR_SCAN_PREFIX + (kind || 'archives') + '::' + String(dir || '').toLowerCase();
    }
    async function startDirScanJob(params) {
      const dir = String(params.dir || '').trim();
      if (!dir) return null;
      const kind = params.kind || 'archives';
      const jobKind = dirScanJobKind(dir, kind);
      return runAgentJob(jobKind, {
        message: '正在让当前会话列出 ' + dir + ' …',
        doneMessage: '目录已列出',
        failMessage: '列出目录失败',
        patch: { data: { dir, kind } },
        run: () => scanFolderViaAgent(params.ctx, dir, kind),
        onDone: (files) => {
          const items = Array.isArray(files) ? files : [];
          return { data: { dir, kind, items }, message: items.length === 0 ? '该目录里没有匹配的文件' : '已列出 ' + items.length + ' 个文件' };
        },
      });
    }
    // Back-compat wrappers for the cinq008 download job (used by tests).
    function cinqJobSnapshot() { return jobSnapshot(JOB_KINDS.cinqDownload); }
    function cinqJobPatch(patch) { jobPatch(JOB_KINDS.cinqDownload, patch); }
    function subscribeCinqJob(fn) { return subscribeJob(JOB_KINDS.cinqDownload, fn); }
    function useCinqJob() { return useJob(JOB_KINDS.cinqDownload); }

    // Run one agent round-trip as a named job: marks it running, stores the
    // reply text and whatever `onDone` returns, and never leaves the row stuck
    // (any throw becomes a recorded error).
    async function runAgentJob(kind, options) {
      if (jobState(kind).running) return null;
      const base = {
        running: true, startedAt: Date.now(), finishedAt: 0,
        resultText: '', error: '', data: null,
        message: options.message || ('正在执行：' + (JOB_LABELS[kind] || kind)),
      };
      if (options.patch) Object.assign(base, options.patch);
      jobPatch(kind, base);
      try {
        const text = await options.run();
        const extra = typeof options.onDone === 'function' ? options.onDone(text) : null;
        jobPatch(kind, {
          resultText: text || '',
          data: extra ? extra.data : null,
          message: (extra && extra.message) || options.doneMessage || '已完成',
          seq: jobState(kind).seq + 1,
        });
        return { ok: true, text, data: extra ? extra.data : null };
      } catch (err) {
        const message = err && err.message ? String(err.message) : String(err);
        jobPatch(kind, { error: message, message: options.failMessage || '执行失败', seq: jobState(kind).seq + 1 });
        return { ok: false, error: message };
      } finally {
        jobPatch(kind, { running: false, finishedAt: Date.now() });
      }
    }

    // ---- Job launchers (module level: a tab switch cannot cancel them) ----
    async function startAttachmentQueryJob(params) {
      if (failJobWithoutHome(JOB_KINDS.attachQuery)) return;
      const no = String(params.materialNo || '').trim();
      const dl = t100DownloadsDir();
      return runAgentJob(JOB_KINDS.attachQuery, {
        message: '正在查询料号 ' + no + ' 的附件资料…',
        doneMessage: '附件查询已结束',
        failMessage: '附件查询失败',
        patch: { data: { materialNo: no } },
        run: () => params.runInPage([
          `请帮我查询料号「${no}」的附件资料。`,
          `T100 工作空间：${getT100Home()}（数据目录 ${dl}，不是当前对话的工作区）。`,
          `步骤：`,
          `1. 先检查 T100 工作空间是否已存在该料号对应的附件文件（在 ${dl} 或工作空间根目录搜索文件名包含 ${no} 的文件）。`,
          `2. 使用 t100_query_material_docs 工具查询料号 ${no} 挂了哪些附件（规格书/承认书/RO 报告等），列出文件名、类型、版本。`,
          `3. 汇总结果：附件数量、文件名清单、附件类型与版本，并标注哪些已下载到本地、哪些未下载。`,
        ], { timeoutMs: 300000 }),
      });
    }

    async function startAttachmentDownloadJob(params) {
      if (failJobWithoutHome(JOB_KINDS.attachDownload)) return;
      const no = String(params.materialNo || '').trim();
      const dl = String(params.targetDir || '').trim() || t100DownloadsDir();
      return runAgentJob(JOB_KINDS.attachDownload, {
        message: '正在下载料号 ' + no + ' 的附件到 ' + dl + '…',
        doneMessage: '附件下载已结束',
        failMessage: '附件下载失败',
        patch: { data: { materialNo: no, targetDir: dl } },
        run: () => params.runInPage([
          `请帮我下载料号「${no}」的全部附件资料。`,
          `T100 工作空间：${getT100Home()}（目标目录 ${dl}，不是当前对话的工作区）。`,
          `步骤：`,
          `1. 先检查目标目录是否已存在该料号对应的附件文件（在 ${dl} 或工作空间根目录搜索文件名包含 ${no} 的文件），列出已下载的文件。`,
          `2. 使用 t100_query_material_docs 工具查询料号 ${no} 的附件清单。`,
          `3. 如果附件列表不为空，使用 t100_download_material_docs 工具为每个附件生成下载命令，并下载到 ${dl}（该目录不存在时先创建）。已存在的文件跳过，不重复下载。`,
          `4. 汇总结果：附件数量、文件名清单、下载位置，标注哪些是新下载的、哪些已存在。`,
        ], { timeoutMs: 600000 }),
      });
    }

    async function startCinqAnalysisJob(params) {
      if (failJobWithoutHome(JOB_KINDS.cinqAnalysis)) return;
      const dir = String(params.dir || '').trim() || t100DownloadsDir();
      const selected = String(params.archive || '').trim();
      const focus = String(params.focus || '').trim();
      const kind = String(params.analysisKind || 'none');
      const spec = kind === 'none' ? null : biAnalysisSpec(kind);
      const outDir = String(params.outDir || '').trim() || (spec ? getBiOutDir() : '');
      const meta = selected ? parseArchiveMeta(selected) : { version: '', revision: '' };
      const dataPath = spec ? joinDir(outDir, biAnalysisDataName(kind, meta)) : '';
      const dataPattern = spec ? joinDir(outDir, biAnalysisDataPrefix(kind) + '<时间戳>.json') : '';
      const promptLines = ['请帮我分析 cinq008 报表数据。'];
      promptLines.push(`T100 工作空间：${getT100Home()}（数据目录 ${dir}，不是当前对话的工作区）。`);
      if (selected) {
        promptLines.push('分析目标（已下载附件）：' + selected);
      } else {
        promptLines.push(`分析目标：未指定，请在 ${dir} 中选择最新的 cinq008 报表压缩包进行分析。`);
      }
      if (focus) promptLines.push('分析重点：' + focus);
      if (spec) {
        promptLines.push(`定向分析：${spec.label}（${spec.hint}）全量分析，不能抽样。`);
      }
      promptLines.push('要求：');
      promptLines.push('1. 仅使用已下载的压缩包（.zip/.rar/.7z，文件名包含 cinq008），不要重新下载。');
      promptLines.push('2. 解压后使用 t100_read_report_csv 读取 CSV（01_material.csv / 02_stock.csv / 03_purchase.csv / 04_workorder.csv）。');
      promptLines.push('3. 直接在回复中给出分析结论（关键发现、数据概览、建议），不要只说"请查看对话"。');
      if (spec) {
        promptLines.push(`4. 另外把这次定向分析的结构化数据写成 JSON 文件，路径必须是：${selected ? dataPath : dataPattern}`);
        promptLines.push('   文件名规则：analysis-' + kind + '-<版号>-<版次>-<YYYYMMDDHHmmss>.json（版号/版次取自源压缩包名，没有就省掉）。');
        promptLines.push('   格式：{"kind":"' + kind + '","generatedAt":"<ISO>","rows":[{"code":"料号","name":"品名","spec":"规格型号","supplier":"供应商简称","supplierId":"供应商ID","qty":123,"amount":456.78,"stock":7,"date":"2026-11-30"}]}');
        promptLines.push('   rows 必须是全量明细（每行一条料件-供应商/采购/库存记录，字段缺失就留空字符串或 0），不要抽样、不要省略；这是 BI 看板直接读取的数据源。');
        promptLines.push(`5. 如果目录 ${outDir} 不存在请先创建。`);
      }
      return runAgentJob(JOB_KINDS.cinqAnalysis, {
        message: selected ? '正在分析：' + selected.split(/[\\/]/).pop() : '正在分析 ' + dir + ' 中最新的报表…',
        doneMessage: '报表分析已完成',
        failMessage: '报表分析失败',
        patch: { data: { archive: selected, dir, analysisKind: kind, outDir, dataPath } },
        run: () => params.runInPage(promptLines, { timeoutMs: 300000, settleMs: 5000 }),
      });
    }

    // ---------------------------------------------------------------------------
    // Analysis data contract: the optional 定向分析 in the 报表分析 tab writes
    // analysis-<kind>.json into the chosen folder; the BI tab reads that file and
    // renders the report locally (no agent round-trip, so loading is instant).
    // ---------------------------------------------------------------------------
    // A cinq008 export name is "<seq>CINQ008_<version>_<revision>.zip"; the
    // version/revision pair identifies which report run produced the data, so
    // the analysis JSON carries them next to a timestamp.
    function parseArchiveMeta(filePath) {
      const name = String(filePath || '').split(/[\\\/]/).pop() || '';
      const hit = name.match(/CINQ008[_\-]([A-Za-z0-9]+)[_\-]([0-9A-Za-z_\-]+?)\.(?:zip|rar|7z)$/i);
      if (!hit) return { version: '', revision: '' };
      return { version: hit[1], revision: hit[2] };
    }

    function fileStamp(now) {
      const d = now instanceof Date ? now : new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate()) +
        pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
    }

    function safeNamePart(value) {
      return String(value == null ? '' : value).replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, '').slice(0, 40);
    }

    function biAnalysisFileName(kind, meta, now) {
      const parts = ['analysis', kind === 'supplier' ? 'supplier' : 'material'];
      const version = safeNamePart(meta && meta.version);
      const revision = safeNamePart(meta && meta.revision);
      if (version) parts.push(version);
      if (revision) parts.push(revision);
      parts.push(fileStamp(now));
      return parts.join('-') + '.json';
    }

    function biAnalysisDataName(kind, meta) {
      return biAnalysisFileName(kind, meta || {}, new Date());
    }

    function biAnalysisDataPrefix(kind) {
      return 'analysis-' + (kind === 'supplier' ? 'supplier' : 'material') + '-';
    }
    const ANALYSIS_FIELD_ALIASES = {
      code: ['code', 'materialCode', 'material', '料号', '料件'],
      name: ['name', 'productName', '品名'],
      spec: ['spec', 'specification', '规格型号', '规格'],
      supplier: ['supplier', 'supplierName', '供应商简称', '供应商'],
      supplierId: ['supplierId', 'supplierCode', '供应商ID', '供应商编号'],
      qty: ['qty', 'quantity', 'purchaseQty', '数量', '采购数量'],
      amount: ['amount', 'purchaseAmount', '金额', '采购金额'],
      stock: ['stock', 'inventory', '库存', '库存数量'],
      date: ['date', 'lastDate', 'lastDeliveryDate', '最近交期', '交期'],
    };
    const ANALYSIS_NUMERIC_FIELDS = { qty: 1, amount: 1, stock: 1 };

    function pickAnalysisField(row, field) {
      const names = ANALYSIS_FIELD_ALIASES[field] || [field];
      for (let i = 0; i < names.length; i += 1) {
        const key = names[i];
        if (row && Object.prototype.hasOwnProperty.call(row, key) && row[key] !== null && row[key] !== undefined && row[key] !== '') {
          return row[key];
        }
      }
      return '';
    }

    function normalizeAnalysisRows(list) {
      if (!Array.isArray(list)) return [];
      return list.map((row) => {
        const out = {};
        Object.keys(ANALYSIS_FIELD_ALIASES).forEach((field) => {
          const value = pickAnalysisField(row, field);
          if (ANALYSIS_NUMERIC_FIELDS[field]) {
            const num = Number(String(value).replace(/[,\s]/g, ''));
            out[field] = isFinite(num) ? num : 0;
          } else {
            out[field] = String(value == null ? '' : value);
          }
        });
        return out;
      }).filter((row) => row.code || row.name || row.amount);
    }

    // Accept an array, {rows}, {data}, or a fenced/inline JSON blob.
    function parseAnalysisPayload(text) {
      return normalizeAnalysisRows(parseAnalysisRowsRaw(text));
    }

    // Same shapes, but WITHOUT alias normalisation: the BI tab maps the columns
    // itself (料号 / 供应商字段 can be named anything in the analysis output).
    function parseAnalysisRowsRaw(text) {
      const raw = String(text || '').trim();
      if (!raw) return [];
      const candidates = [];
      const fenceMatch = raw.match(/\u0060\u0060\u0060(?:json)?\s*([\s\S]*?)\u0060\u0060\u0060/i);
      if (fenceMatch && fenceMatch[1]) candidates.push(fenceMatch[1].trim());
      candidates.push(raw);
      const objStart = raw.indexOf('{');
      const objEnd = raw.lastIndexOf('}');
      if (objStart >= 0 && objEnd > objStart) candidates.push(raw.slice(objStart, objEnd + 1));
      const arrStart = raw.indexOf('[');
      const arrEnd = raw.lastIndexOf(']');
      if (arrStart >= 0 && arrEnd > arrStart) candidates.push(raw.slice(arrStart, arrEnd + 1));
      for (let i = 0; i < candidates.length; i += 1) {
        try {
          const parsed = JSON.parse(candidates[i]);
          const list = Array.isArray(parsed)
            ? parsed
            : (parsed && Array.isArray(parsed.rows) ? parsed.rows
              : (parsed && Array.isArray(parsed.data) ? parsed.data : null));
          if (!list) continue;
          return list.filter((row) => row && typeof row === 'object' && !Array.isArray(row));
        } catch (_) { /* try the next candidate */ }
      }
      return [];
    }

    // ---- Field mapping (fixed BI reports) -------------------------------
    // A fixed report always reads the same five dimensions; the JSON an
    // analysis wrote may call them anything. The operator picks the source
    // column per dimension once, and it is remembered.
    const BI_FIELD_MAP_STORAGE_KEY = '__T100_BI_FIELD_MAP__';
    const BI_FIELD_LABELS = {
      code: '料号字段',
      name: '品名字段',
      spec: '规格型号字段',
      supplier: '供应商简称字段',
      supplierId: '供应商 ID 字段',
      qty: '数量字段',
      amount: '金额字段',
      stock: '库存字段',
    };

    function getBiFieldMap() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(BI_FIELD_MAP_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (_) { return {}; }
    }

    function persistBiFieldMap(map) {
      try {
        if (globalThis.localStorage) {
          globalThis.localStorage.setItem(BI_FIELD_MAP_STORAGE_KEY, JSON.stringify(map || {}));
        }
      } catch (_) { /* storage disabled */ }
    }

    // Union of the source columns, in first-seen order (null-prototype rows are
    // flattened so nothing from Object.prototype leaks into the picker).
    function biRowFields(rawRows) {
      const seen = new Set();
      const out = [];
      (rawRows || []).slice(0, 50).forEach((row) => {
        Object.keys(row || {}).forEach((key) => {
          if (!key || seen.has(key)) return;
          seen.add(key);
          out.push(key);
        });
      });
      return out;
    }

    // Defaults from the known aliases, so a well-named analysis needs no clicks.
    function detectBiFieldMap(rawRows) {
      const map = {};
      const sample = (rawRows || []).slice(0, 20);
      Object.keys(BI_FIELD_LABELS).forEach((field) => {
        const hit = sample
          .map((row) => pickAnalysisField(row, field))
          .find((value) => String(value == null ? '' : value).trim() !== '');
        if (hit !== undefined) {
          // pickAnalysisField resolved an alias; recover its key by probing.
          const key = Object.keys(sample[0] || {}).find((k) => {
            const source = sample.find((row) => pickAnalysisField(row, field) === hit);
            return source && String(source[k]) === String(hit);
          });
          if (key) map[field] = key;
        }
      });
      return map;
    }

    // Re-map source columns onto the canonical fields, then normalise (numeric
    // coercion + blank-row filtering) exactly like a direct parse.
    function applyBiFieldMap(rawRows, map) {
      const rows = Array.isArray(rawRows) ? rawRows : [];
      const mapping = map && typeof map === 'object' ? map : {};
      const mapped = rows.map((row) => {
        const out = Object.assign({}, row || {});
        Object.keys(mapping).forEach((field) => {
          const source = mapping[field];
          if (source && row && row[source] !== undefined && row[source] !== '') out[field] = row[source];
        });
        return out;
      });
      return normalizeAnalysisRows(mapped).filter((row) => {
        // A BI row must be identifiable: either a material code or a supplier.
        // Rows whose mapping produced neither are noise from a wrong file.
        return String(row.code || '').trim() !== '' || String(row.supplier || '').trim() !== '';
      });
    }

    // Resolve "which JSON do we load?": an explicit file wins; otherwise the
    // template's canonical name; otherwise the newest .json in the folder that
    // carries rows. Folder enumeration is best-effort — a listing channel that
    // declines must not turn into "no data file" (the canonical path is read
    // directly and only a genuinely missing file reports a problem).
    // Listing that survives a restart: the native channels (Host service /
    // Remote / HTTP) decline folders outside the Session workspace on the
    // desktop shell, so a folder the Session listed once keeps working from the
    // cached answer instead of failing until the agent runs again.
    async function listWithCache(ctx, dir, kind) {
      try {
        return await listFilesInFolder(ctx, dir, kind);
      } catch (err) {
        const cached = scanCacheGet(dir, kind) || scanCacheGetAny(dir, kind);
        if (cached && cached.length) return cached;
        throw err;
      }
    }

    async function listAnalysisJsonFiles(ctx, dir) {
      const folder = String(dir || '').trim();
      if (!folder) return [];
      try {
        return await listWithCache(ctx, folder, 'json');
      } catch (_) {
        return [];
      }
    }

    async function readAnalysisRowsAt(ctx, path) {
      const file = await readTextViaWorkspaceFiles(ctx, path);
      const text = (file && file.html) || '';
      return { raw: parseAnalysisRowsRaw(text), text, path };
    }

    async function loadAnalysisRows(ctx, dir, kind, fileName) {
      const folder = String(dir || '').trim();
      const explicit = String(fileName || '').trim();
      let target = explicit
        ? (/[\\\/]/.test(explicit) ? explicit : joinDir(folder || '.', explicit))
        : '';
      if (!target && folder) target = joinDir(folder, biAnalysisDataName(kind));
      if (!target && !folder) throw new Error('请先选择「分析内容文件」或「分析内容文件夹」。');
      let readError = '';
      let loaded = null;
      if (target) {
        try {
          loaded = await readAnalysisRowsAt(ctx, target);
        } catch (err) {
          readError = String((err && (err.message || err.code)) || '');
        }
      }
      if ((!loaded || !loaded.raw.length) && !explicit && folder) {
        // The folder holds timestamped runs; prefer this template's own files,
        // newest first, then fall back to any JSON in the folder.
        const files = await listAnalysisJsonFiles(ctx, folder);
        const prefix = biAnalysisDataPrefix(kind).toLowerCase();
        const ordered = files
          .filter((f) => String(f.name || '').toLowerCase().indexOf(prefix) === 0)
          .concat(files.filter((f) => String(f.name || '').toLowerCase().indexOf(prefix) !== 0));
        for (const item of ordered.slice(0, 8)) {
          try {
            const next = await readAnalysisRowsAt(ctx, item.path);
            if (next.raw.length) { loaded = next; target = item.path; break; }
          } catch (_) { /* try the next candidate */ }
        }
      }
      if (!loaded || !loaded.raw.length) {
        throw new Error('没有读到可用的分析数据：' + target + ' 里没有数据行。'
          + '请先在「报表分析」里选好定向分析跑一次（会写出 analysis-material.json / analysis-supplier.json），'
          + '或在上方选择产生结果的文件。'
          + (readError ? '（读取失败：' + readError + '）' : ''));
      }
      return { raw: loaded.raw, path: loaded.path || target };
    }

    function biEscapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Builds a self-contained report: five filter selects, KPIs, two SVG charts and
    // a paginated table all recompute client-side from the embedded rows, so the
    // data loads instantly and works offline in the sidebar iframe.
    function buildBiHtmlFromRows(spec, rows, title) {
      const data = normalizeAnalysisRows(rows);
      const heading = String(title || '').trim() || spec.report;
      const supplierView = spec.id === 'supplier';
      const payload = JSON.stringify(data).replace(/</g, '\\u003c');
      const parts = [];
      parts.push('<!doctype html>');
      parts.push('<html lang="zh-CN"><head><meta charset="utf-8">');
      parts.push('<meta name="viewport" content="width=device-width,initial-scale=1">');
      parts.push('<title>' + biEscapeHtml(heading) + '</title>');
      parts.push('<style>');
      parts.push(':root{--bg:#0f1115;--panel:#171a21;--line:#262b36;--fg:#e7eaf0;--dim:#98a2b3;--brand:#4c8dff}');
      parts.push('*{box-sizing:border-box}');
      parts.push('body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.55 "Segoe UI",system-ui,-apple-system,sans-serif}');
      parts.push('header{padding:20px 24px 12px;border-bottom:1px solid var(--line)}');
      parts.push('h1{margin:0 0 4px;font-size:18px;font-weight:600}');
      parts.push('.sub{color:var(--dim);font-size:12px}');
      parts.push('.filters{display:flex;flex-wrap:wrap;gap:10px;padding:14px 24px;border-bottom:1px solid var(--line);background:var(--panel)}');
      parts.push('.filters label{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--dim)}');
      parts.push('select{min-width:160px;max-width:280px;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:#11141a;color:var(--fg);font:inherit}');
      parts.push('main{padding:18px 24px;display:flex;flex-direction:column;gap:16px}');
      parts.push('.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}');
      parts.push('.kpi{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px}');
      parts.push('.kpi span{display:block;color:var(--dim);font-size:11.5px;margin-bottom:6px}');
      parts.push('.kpi strong{font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}');
      parts.push('.charts{display:grid;grid-template-columns:1fr 1fr;gap:12px}');
      parts.push('.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px;min-width:0}');
      parts.push('.card h2{margin:0 0 10px;font-size:13px;font-weight:600}');
      parts.push('table{width:100%;border-collapse:collapse;font-size:12.5px}');
      parts.push('th,td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}');
      parts.push('th{color:var(--dim);font-weight:500;position:sticky;top:0;background:var(--panel)}');
      parts.push('td.num{text-align:right;font-variant-numeric:tabular-nums}');
      parts.push('.pager{display:flex;gap:8px;align-items:center;justify-content:flex-end;padding-top:10px;color:var(--dim);font-size:12px}');
      parts.push('.pager button{padding:4px 10px;border-radius:7px;border:1px solid var(--line);background:#11141a;color:var(--fg);cursor:pointer;font:inherit}');
      parts.push('.pager button:disabled{opacity:.4;cursor:default}');
      parts.push('.empty{padding:28px;text-align:center;color:var(--dim)}');
      parts.push('@media (max-width:900px){.charts{grid-template-columns:1fr}}');
      parts.push('</style></head><body>');
      parts.push('<header><h1>' + biEscapeHtml(heading) + '</h1>');
      parts.push('<div class="sub">共 <b id="total">0</b> 条明细 · 筛选实时生效（纯前端，无网络请求）' + (supplierView ? ' · 供应商视角' : ' · 料件视角') + '</div></header>');
      parts.push('<section class="filters">');
      parts.push('  <label>料件<select id="fCode"><option value="all">全部</option></select></label>');
      parts.push('  <label>品名<select id="fName"><option value="all">全部</option></select></label>');
      parts.push('  <label>规格型号<select id="fSpec"><option value="all">全部</option></select></label>');
      parts.push('  <label>供应商简称<select id="fSupplier"><option value="all">全部</option></select></label>');
      parts.push('  <label>供应商 ID<select id="fSupplierId"><option value="all">全部</option></select></label>');
      parts.push('</section>');
      parts.push('<main>');
      parts.push('  <div class="kpis" id="kpis"></div>');
      parts.push('  <div class="charts">');
      parts.push('    <div class="card"><h2 id="barTitle">Top 10</h2><svg id="bar" viewBox="0 0 640 260" width="100%" height="260"></svg></div>');
      parts.push('    <div class="card"><h2 id="pieTitle">占比</h2><svg id="pie" viewBox="0 0 340 260" width="100%" height="260"></svg></div>');
      parts.push('  </div>');
      parts.push('  <div class="card">');
      parts.push('    <h2>明细</h2>');
      parts.push('    <div style="max-height:440px;overflow:auto"><table><thead id="thead"></thead><tbody id="tbody"></tbody></table></div>');
      parts.push('    <div class="pager"><span id="pageInfo"></span><button id="prev" type="button">上一页</button><button id="next" type="button">下一页</button></div>');
      parts.push('  </div>');
      parts.push('</main>');
      parts.push('<script>');
      parts.push('var ROWS = ' + payload + ';');
      parts.push('var PAGE_SIZE = 50;');
      parts.push('var SUPPLIER_VIEW = ' + (supplierView ? 'true' : 'false') + ';');
      parts.push('var page = 0;');
      parts.push('function uniq(key, rows){var seen={},out=[];rows.forEach(function(r){var v=r[key];if(v===""||v===null||v===undefined)return;if(seen[v])return;seen[v]=1;out.push(v);});out.sort(function(a,b){return String(a).localeCompare(String(b));});return out;}');
      parts.push('function fmt(n){var v=Number(n);if(!isFinite(v))return "-";return v.toLocaleString("zh-CN",{maximumFractionDigits:2});}');
      parts.push('function esc(t){return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}');
      parts.push('function fill(id,rows,key,withName){var sel=document.getElementById(id);var values=uniq(key,rows);while(sel.options.length>1)sel.remove(1);values.forEach(function(v){var opt=document.createElement("option");opt.value=v;opt.textContent=withName?(v+" · "+labelOf(v)):v;sel.appendChild(opt);});}');
      parts.push('function labelOf(code){for(var i=0;i<ROWS.length;i+=1){if(String(ROWS[i].code)===String(code))return ROWS[i].name||"";}return "";}');
      parts.push('function selected(id){return document.getElementById(id).value;}');
      parts.push('function filtered(){var code=selected("fCode"),name=selected("fName"),spec=selected("fSpec"),sup=selected("fSupplier"),supId=selected("fSupplierId");return ROWS.filter(function(r){if(code!=="all"&&String(r.code)!==code)return false;if(name!=="all"&&String(r.name)!==name)return false;if(spec!=="all"&&String(r.spec)!==spec)return false;if(sup!=="all"&&String(r.supplier)!==sup)return false;if(supId!=="all"&&String(r.supplierId)!==supId)return false;return true;});}');
      parts.push('function sum(rows,key){return rows.reduce(function(acc,r){return acc+(Number(r[key])||0);},0);}');
      parts.push('function byKey(rows,key,valueKey){var map={};rows.forEach(function(r){var k=String(r[key]==null?"":r[key]);if(!k)return;map[k]=(map[k]||0)+(Number(r[valueKey])||0);});return Object.keys(map).map(function(k){return {label:k,value:map[k]};}).sort(function(a,b){return b.value-a.value;});}');
      parts.push('function drawBar(items){var svg=document.getElementById("bar");var W=640,H=260,padL=16,padB=56,padT=12;var top=items.slice(0,10);var max=top.length?top[0].value:1;var innerW=W-padL*2,innerH=H-padT-padB;var bw=top.length?Math.min(48,innerW/top.length*0.62):0;var gap=top.length>1?(innerW-bw*top.length)/(top.length-1):0;var out=[];for(var i=0;i<top.length;i+=1){var h=max>0?innerH*(top[i].value/max):0;var x=padL+i*(bw+gap);var y=padT+innerH-h;out.push("<rect x=\\""+x.toFixed(1)+"\\" y=\\""+y.toFixed(1)+"\\" width=\\""+bw.toFixed(1)+"\\" height=\\""+Math.max(0,h).toFixed(1)+"\\" rx=\\"4\\" fill=\\"#4c8dff\\" opacity=\\"0.85\\"></rect>");out.push("<text x=\\""+(x+bw/2).toFixed(1)+"\\" y=\\""+(padT+innerH+16).toFixed(1)+"\\" fill=\\"#98a2b3\\" font-size=\\"9\\" text-anchor=\\"middle\\">"+esc(String(top[i].label).slice(0,8))+"</text>");out.push("<text x=\\""+(x+bw/2).toFixed(1)+"\\" y=\\""+(y-6).toFixed(1)+"\\" fill=\\"#e7eaf0\\" font-size=\\"9\\" text-anchor=\\"middle\\">"+esc(fmt(top[i].value))+"</text>");}svg.innerHTML=out.join("");}');
      parts.push('function drawPie(items){var svg=document.getElementById("pie");var top=items.slice(0,6);var rest=items.slice(6);if(rest.length){var other=0;rest.forEach(function(x){other+=x.value;});top.push({label:"其他",value:other});}var total=top.reduce(function(acc,x){return acc+x.value;},0);var cx=120,cy=130,r=92;var colors=["#4c8dff","#38b26a","#e0a33a","#a855f7","#ef4444","#14b8a6"];var out=[],start=-Math.PI/2;for(var i=0;i<top.length;i+=1){var frac=total>0?top[i].value/total:0;var end=start+frac*Math.PI*2;if(frac>0){var large=frac>0.5?1:0;var x1=cx+r*Math.cos(start),y1=cy+r*Math.sin(start);var x2=cx+r*Math.cos(end),y2=cy+r*Math.sin(end);out.push("<path d=\\"M"+cx+" "+cy+" L"+x1.toFixed(1)+" "+y1.toFixed(1)+" A"+r+" "+r+" 0 "+large+" 1 "+x2.toFixed(1)+" "+y2.toFixed(1)+" Z\\" fill=\\""+colors[i%colors.length]+"\\" opacity=\\"0.85\\"></path>");}out.push("<rect x=\\"232\\" y=\\""+(52+i*22)+"\\" width=\\"10\\" height=\\"10\\" rx=\\"2\\" fill=\\""+colors[i%colors.length]+"\\"></rect>");out.push("<text x=\\"248\\" y=\\""+(61+i*22)+"\\" fill=\\"#98a2b3\\" font-size=\\"10\\">"+esc(String(top[i].label).slice(0,6))+" "+(total>0?Math.round(frac*100):0)+"%</text>");start=end;}svg.innerHTML=out.join("");}');
      parts.push('function renderKpis(rows){var items=SUPPLIER_VIEW?[{label:"供应商数",value:uniq("supplier",rows).length},{label:"供货料件数",value:uniq("code",rows).length},{label:"采购金额合计",value:fmt(sum(rows,"amount"))},{label:"采购数量合计",value:fmt(sum(rows,"qty"))}]:[{label:"料件数",value:uniq("code",rows).length},{label:"供应商数",value:uniq("supplier",rows).length},{label:"采购金额合计",value:fmt(sum(rows,"amount"))},{label:"库存数量合计",value:fmt(sum(rows,"stock"))}];document.getElementById("kpis").innerHTML=items.map(function(item){return "<div class=\\"kpi\\"><span>"+esc(item.label)+"</span><strong>"+esc(item.value)+"</strong></div>";}).join("");}');
      parts.push('function renderTable(rows){var cols=[["code","料号"],["name","品名"],["spec","规格型号"],["supplier","供应商简称"],["supplierId","供应商 ID"],["qty","采购数量"],["amount","采购金额"]];if(SUPPLIER_VIEW)cols.push(["date","最近交期"]);else cols.push(["stock","库存数量"]);document.getElementById("thead").innerHTML="<tr>"+cols.map(function(c){return "<th>"+esc(c[1])+"</th>";}).join("")+"</tr>";var pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));if(page>=pages)page=pages-1;var slice=rows.slice(page*PAGE_SIZE,page*PAGE_SIZE+PAGE_SIZE);document.getElementById("tbody").innerHTML=slice.length?slice.map(function(r){return "<tr>"+cols.map(function(c){var raw=r[c[0]];var numeric=c[0]==="qty"||c[0]==="amount"||c[0]==="stock";return "<td"+(numeric?" class=\\"num\\"":"")+">"+esc(numeric?fmt(raw):raw)+"</td>";}).join("")+"</tr>";}).join(""):"<tr><td colspan=\\""+cols.length+"\\"><div class=\\"empty\\">没有符合条件的明细</div></td></tr>";document.getElementById("pageInfo").textContent="第 "+(page+1)+" / "+pages+" 页 · 共 "+rows.length+" 行";document.getElementById("prev").disabled=page<=0;document.getElementById("next").disabled=page>=pages-1;}');
      parts.push('function refresh(){var rows=filtered();document.getElementById("total").textContent=String(rows.length);var barItems=SUPPLIER_VIEW?byKey(rows,"code","amount"):byKey(rows,"supplier","amount");var pieItems=SUPPLIER_VIEW?byKey(rows,"supplier","amount"):byKey(rows,"name","amount");document.getElementById("barTitle").textContent=SUPPLIER_VIEW?"料件采购金额 Top 10":"供应商采购金额 Top 10";document.getElementById("pieTitle").textContent=SUPPLIER_VIEW?"供应商采购金额占比":"品名采购金额占比";renderKpis(rows);drawBar(barItems);drawPie(pieItems);renderTable(rows);}');
      parts.push('function init(){fill("fCode",ROWS,"code",true);fill("fName",ROWS,"name",false);fill("fSpec",ROWS,"spec",false);fill("fSupplier",ROWS,"supplier",false);fill("fSupplierId",ROWS,"supplierId",false);var codeSel=document.getElementById("fCode");codeSel.addEventListener("change",function(){var code=codeSel.value;if(code!=="all"){for(var i=0;i<ROWS.length;i+=1){if(String(ROWS[i].code)===code){document.getElementById("fName").value=ROWS[i].name||"all";document.getElementById("fSpec").value=ROWS[i].spec||"all";break;}}}page=0;refresh();});var supSel=document.getElementById("fSupplier");supSel.addEventListener("change",function(){var sup=supSel.value;if(sup!=="all"){for(var i=0;i<ROWS.length;i+=1){if(String(ROWS[i].supplier)===sup){document.getElementById("fSupplierId").value=ROWS[i].supplierId||"all";break;}}}page=0;refresh();});["fName","fSpec","fSupplierId"].forEach(function(id){document.getElementById(id).addEventListener("change",function(){page=0;refresh();});});document.getElementById("prev").addEventListener("click",function(){page=Math.max(0,page-1);refresh();});document.getElementById("next").addEventListener("click",function(){page+=1;refresh();});refresh();}');
      parts.push('init();');
      parts.push('</' + 'script>');
      parts.push('</body></html>');
      return parts.join('\n');
    }

    // Fixed report contract shared by both templates. Kept as one builder so the
    // prompt is testable and cannot drift between the two radio choices.
    function buildBiPrompt(params) {
      const spec = biAnalysisSpec(params.analysisKind);
      const srcPath = String(params.srcPath || '').trim();
      const outPath = String(params.outPath || '').trim();
      const subject = String(params.subject || '').trim();
      const isSupplier = spec.id === 'supplier';
      const lines = [
        '请基于本地已下载的附件生成一份「' + spec.report + '」HTML 看板（固定模板，' + spec.label + '，全量数据）。',
        '数据来源（本地已下载附件）：' + srcPath,
        '请直接处理这个文件：如果是压缩包，先解压到临时目录，再用 t100_read_report_csv 读取其中的 CSV；不要重新下载，也不要换别的文件。',
        '分析口径：' + spec.hint + '必须覆盖全部数据行，不得抽样、不得只看前 N 行。',
        subject ? '补充主题：围绕「' + subject + '」安排重点段落。' : '补充主题：未指定，按模板默认结构输出。',
        'T100 工作空间：' + getT100Home() + '（不是当前对话的工作区）。',
        '固定报告结构（必须全部实现）：',
        '1. 顶部筛选条，五个下拉框，每个都含「全部」选项，修改后页面数据立即变化（纯前端过滤，不发任何网络请求）：',
        '   - 料件：显示「料号 · 品名」，按料号过滤；',
        '   - 品名：产品品名；',
        '   - 规格型号：料件的规格型号；',
        '   - 供应商简称：供应商简称；',
        '   - 供应商 ID：供应商编码。',
        '   联动规则：选中料件时自动同步该料件的品名与规格型号；选中供应商时自动同步其 ID；任一筛选变化都要同时刷新 KPI、图表、明细表。',
        '2. KPI 卡（随筛选实时重算）：' + (isSupplier
          ? '供应商数、供货料件数、采购金额合计、采购单数。'
          : '料件数、供应商数、采购金额合计、库存数量合计。'),
        '3. 两张 SVG 图（随筛选重算）：' + (isSupplier
          ? '按料件的采购金额 Top10 柱状图、按品类的采购金额占比饼图。'
          : '按供应商的采购金额 Top10 柱状图、按品名的库存金额占比饼图。'),
        '4. 明细表（随筛选重算）：' + (isSupplier
          ? '供应商 / 供应商 ID / 料号 / 品名 / 规格型号 / 采购数量 / 采购金额 / 最近交期。'
          : '料号 / 品名 / 规格型号 / 供应商简称 / 供应商 ID / 采购数量 / 采购金额 / 库存数量。'),
        '   数据超过 120 行时表格分页显示（每页 50 行），但内嵌数据必须是全量。',
        '5. 数据必须整体内嵌为 const ROWS = [...];（含上述所有字段，字段名用简单英文），筛选与渲染全部由页面内联 JS 完成。',
        '6. 单文件 HTML：内联 CSS/JS，不引用外网资源；配色克制、信息密度高、适合桌面浏览，标题处写明「' + spec.report + '」。',
        '7. 将完整 HTML 写入这个绝对路径（不要写到别的目录）：' + outPath,
        '8. 最后把完整 HTML 用 <<<BI_HTML_START>>> 和 <<<BI_HTML_END>>> 包裹后输出，供面板内嵌展示。',
      ];
      return lines;
    }

    // Newer flow: the session renders the fixed template from the analysis JSON
    // the plugin already produced (no re-export, no CSV parsing in the agent).
    function buildBiJsonPrompt(params) {
      const spec = biAnalysisSpec(params.analysisKind);
      const dataPath = String(params.dataPath || '').trim();
      const outPath = String(params.outPath || '').trim();
      const subject = String(params.subject || '').trim();
      const isSupplier = spec.id === 'supplier';
      const lines = [
        '请读取这份定向分析数据 JSON，生成一份「' + spec.report + '」HTML 看板（固定模板，' + spec.label + '）。',
        '数据来源（本地 JSON）：' + dataPath,
        '该文件里是 {kind, generatedAt, rows:[...]}，rows 已是全量明细；直接使用它，不要重新下载、不要重新解压、不要重新查数。',
        '分析口径：' + spec.hint,
        subject ? '补充主题：围绕「' + subject + '」安排重点段落。' : '补充主题：未指定，按模板默认结构输出。',
        '固定报告结构（必须全部实现）：',
        '1. 顶部筛选条，五个下拉框，每个都含「全部」选项，修改后页面数据立即变化（纯前端过滤，不发任何网络请求）：料件（料号 · 品名）、品名、规格型号、供应商简称、供应商 ID；联动：选料件同步品名/规格，选供应商同步 ID。',
        '2. KPI 卡（随筛选实时重算）：' + (isSupplier ? '供应商数、供货料件数、采购金额合计、采购单数。' : '料件数、供应商数、采购金额合计、库存数量合计。'),
        '3. 两张 SVG 图（随筛选重算）：' + (isSupplier ? '按料件的采购金额 Top10、按品类的采购金额占比。' : '按供应商的采购金额 Top10、按品名的库存金额占比。'),
        '4. 明细表（随筛选重算，超过 120 行分页显示但数据全量）。',
        '5. 数据必须整体内嵌为 const ROWS = [...];（字段用简单英文 code/name/spec/supplier/supplierId/qty/amount/stock/date）。',
        '6. 单文件 HTML：内联 CSS/JS，不引用外网资源；标题写明「' + spec.report + '」。',
        '7. 将完整 HTML 写入这个绝对路径（不要写到别的目录）：' + outPath,
        '8. 最后把完整 HTML 用 <<<BI_HTML_START>>> 和 <<<BI_HTML_END>>> 包裹后输出。',
      ];
      return lines;
    }

    async function startBiGenerateJob(params) {
      if (failJobWithoutHome(JOB_KINDS.biGenerate)) return;
      const analysisKind = params.analysisKind === 'supplier' ? 'supplier' : 'material';
      const spec = biAnalysisSpec(analysisKind);
      const subject = String(params.subject || '').trim();
      const srcPath = String(params.srcPath || '').trim();
      const dataPath = String(params.dataPath || '').trim();
      const outDir = String(params.outDir || '').trim() || getBiOutDir();
      const outName = biDashboardFileName(new Date(), analysisKind, subject);
      const outPath = joinDir(outDir, outName);
      const promptLines = dataPath
        ? buildBiJsonPrompt({ analysisKind, dataPath, outPath, subject })
        : buildBiPrompt({ analysisKind, srcPath, outPath, subject });
      return runAgentJob(JOB_KINDS.biGenerate, {
        message: '正在生成「' + spec.report + '」…（全量数据，首次较大，约需数分钟）',
        doneMessage: spec.report + '已生成',
        failMessage: spec.report + '生成失败',
        patch: { data: { analysisKind, srcPath, dataPath, outName, outPath, outDir } },
        run: () => params.runInPage(promptLines, { timeoutMs: 900000 }),
        onDone: (text) => {
          const dashHtml = extractBiHtml(text);
          if (!dashHtml) throw new Error('已生成内容，但没有找到 HTML 标记（<<<BI_HTML_START>>>），请重试或到对话窗口查看。');
          return { data: { analysisKind, srcPath, dataPath, outName, outPath, outDir, html: dashHtml }, message: '已生成报告：' + outName };
        },
      });
    }
    // Re-render once a second while a job runs, so the elapsed clock ticks.
    function useJobElapsed(running, startedAt) {
      const [now, setNow] = React.useState(() => Date.now());
      React.useEffect(() => {
        if (!running) return undefined;
        const timer = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(timer);
      }, [running]);
      if (!running || !startedAt) return 0;
      return Math.max(0, Date.now() - startedAt);
    }
    function formatElapsed(ms) {
      const total = Math.max(0, Math.floor(ms / 1000));
      const mm = String(Math.floor(total / 60)).padStart(2, '0');
      const ss = String(total % 60).padStart(2, '0');
      return mm + ':' + ss;
    }
    function ProgressBar(props) {
      // The agent round-trip has no trustworthy percentage, so an explicit
      // percent is optional; otherwise the bar animates (indeterminate).
      const percent = typeof props.percent === 'number' ? Math.max(0, Math.min(100, props.percent)) : null;
      return h('div', {
        className: 't100-progress',
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': percent === null ? undefined : Math.round(percent),
        'aria-label': props.label || '任务进度',
        style: { height: props.height || '6px', borderRadius: '999px', background: T.inputFill, overflow: 'hidden', position: 'relative' },
      },
        percent === null
          ? h('div', { className: 't100-progress-runner', style: { position: 'absolute', top: 0, bottom: 0, width: '35%', borderRadius: '999px', background: T.brand } })
          : h('div', { style: { height: '100%', width: percent + '%', borderRadius: '999px', background: T.brand, transition: 'width .3s ease' } })
      );
    }
    // Shared progress card for a long job: status dot, live message, elapsed
    // clock, indeterminate bar and the optional result text.
    function JobCard({ job, elapsedMs, title, hint, showResult }) {
      if (!job) return null;
      if (!job.running && !job.error && job.seq === 0) return null;
      const dotColor = job.running ? T.brand : (job.error ? T.error : T.success);
      return h('div', { className: 't100-card', style: { gap: '10px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
          h('span', {
            style: {
              width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
              background: dotColor,
              boxShadow: job.running ? '0 0 0 4px ' + T.ringSoft : 'none',
            },
          }),
          h('span', {
            style: {
              fontSize: '13.5px', fontWeight: 600, color: T.labelPrimary,
              minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            },
          }, job.running ? (title || job.message) : (job.message || '已结束')),
          h('div', { style: { flex: 1 } }),
          job.running
            ? h('span', { style: { fontSize: '11.5px', color: T.labelSecondary, fontVariantNumeric: 'tabular-nums' } }, formatElapsed(elapsedMs))
            : null
        ),
        job.running ? h(ProgressBar, { height: '6px', label: title || job.message }) : null,
        hint ? h('div', { style: { fontSize: '11.5px', color: T.labelSecondary, lineHeight: 1.6 } }, hint) : null,
        job.error ? h('div', { style: { fontSize: '12.5px', color: T.error, lineHeight: 1.6 } }, job.error) : null,
        (showResult !== false && !job.running && job.resultText)
          ? h('div', {
              style: {
                border: '1px solid ' + T.borderL1,
                borderRadius: '10px',
                background: T.bgBase,
                padding: '12px 14px',
                fontSize: '13px',
                lineHeight: 1.7,
                color: T.labelPrimary,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: '360px',
                overflowY: 'auto',
              },
            }, job.resultText)
          : null
      );
    }

    // Fire the cinq008 download prompt; resolves when the agent round-trip ends.
    // Kept outside the component so switching tabs never cancels it.
    async function startCinqDownloadJob(params) {
      if (jobState(JOB_KINDS.cinqDownload).running) return;
      if (failJobWithoutHome(JOB_KINDS.cinqDownload)) return;
      const runInPage = params.runInPage;
      const dir = String(params.targetDir || '').trim() || t100DownloadsDir();
      const conditions = [];
      if (params.siteNo && params.siteNo.trim()) conditions.push('据点=' + params.siteNo.trim());
      if (params.version && params.version.trim()) conditions.push('版本=' + params.version.trim());
      if (params.revision && params.revision.trim()) conditions.push('版次=' + params.revision.trim());
      const promptLines = [
        '请帮我下载 cinq008 报表附件。',
        conditions.length > 0 ? `查询条件：${conditions.join('，')}。` : '',
        '要求：',
        `T100 工作空间：${getT100Home()}（数据目录 ${dir}，不是当前对话的工作区）。`,
        `1. 先检查该数据目录是否已存在对应附件（搜索文件名包含 cinq008 或 Cinq008 的 .zip/.rar/.7z），列出已存在的文件。`,
        '2. 使用 t100_query_cinq008 / t100_fetch_cinq008 查询报表（report_code=cinq008，batch_no 根据上述条件确定；缺批次号时可先用 t100_query_cinq008 的查询能力或向用户说明需要批次号）。',
        `3. 报表生成后使用 t100_download_cinq008 下载到 ${dir}（目录不存在时先创建）。已存在的文件跳过，不重复下载。`,
        '4. 最后直接在回复中汇总：文件名清单、下载位置，标注哪些是新下载的、哪些已存在（不要只说"请查看对话"）。',
      ].filter(Boolean);

      cinqJobPatch({
        running: true, startedAt: Date.now(), finishedAt: 0, resultText: '', error: '',
        message: '正在查询并下载报表附件…', targetDir: dir,
      });
      try {
        const text = await runInPage(promptLines, { timeoutMs: 600000 });
        cinqJobPatch({ resultText: text || '', message: '下载流程已结束', seq: cinqJobSnapshot().seq + 1 });
      } catch (err) {
        cinqJobPatch({ error: err && err.message ? err.message : String(err), message: '下载失败', seq: cinqJobSnapshot().seq + 1 });
      } finally {
        cinqJobPatch({ running: false, finishedAt: Date.now() });
      }
    }

    function Cinq008DownloadTab({ ctx }) {
      const job = useCinqJob();
      const jobRunning = job.running;
      const elapsedMs = useJobElapsed(job.running, job.startedAt);
      const [siteNo, setSiteNo] = React.useState(() => getStoredDir(CINQ_DL_SITE_KEY, ''));
      const [version, setVersion] = React.useState(() => getStoredDir(CINQ_DL_VERSION_KEY, ''));
      const [revision, setRevision] = React.useState(() => getStoredDir(CINQ_DL_REVISION_KEY, ''));
      const [status, setStatus] = React.useState(null);
      const [attachments, setAttachments] = React.useState([]);
      const [loadingAttachments, setLoadingAttachments] = React.useState(false);
      const [targetDir, setTargetDir] = React.useState(() => getStoredDir(CINQ_DL_DIR_KEY, t100DownloadsDir()));
      const runInPage = React.useMemo(() => makeInPageRunner(ctx), [ctx]);
      const seenJobSeq = React.useRef(0);

      const changeDir = (next) => {
        setTargetDir(next);
        setStoredDir(CINQ_DL_DIR_KEY, next);
        rememberDir(next);
      };

      // Auto-scan downloaded archives once when the tab opens (direct local
      // scan, no agent round-trip); afterwards the user drives everything
      // (重新扫描 / 下载).
      const loadAttachments = React.useCallback(async () => {
        setLoadingAttachments(true);
        try {
          const files = await scanDownloadedArchives(ctx, targetDir);
          setAttachments(files);
        } catch (err) {
          setAttachments([]);
          // A folder outside the session workspace cannot be *listed* on desktop
          // (dsh-app://), but the download still writes to it — so this is a
          // preview limitation, not a reason to block the action.
          setStatus({ type: 'info', text: '当前界面不能直接读取这个文件夹的清单：可直接填写目录/文件的完整路径。「下载报表附件」仍会按这个目录执行。' });
        } finally {
          setLoadingAttachments(false);
        }
      }, [ctx, targetDir]);

      React.useEffect(() => { loadAttachments(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

      // Session listing fallback: on the desktop shell the folder index is not
      // readable, so the Session lists it once and the result fills this list.
      const folderScanKind = dirScanJobKind(targetDir, 'archives');
      const folderScan = useJob(folderScanKind);
      const seenFolderScan = React.useRef(0);
      const listBySession = () => { startDirScanJob({ ctx, dir: targetDir, kind: 'archives' }); };
      React.useEffect(() => {
        if (folderScan.running || !folderScan.seq || folderScan.seq === seenFolderScan.current) return;
        seenFolderScan.current = folderScan.seq;
        const items = (folderScan.data && folderScan.data.items) || [];
        setAttachments(items);
        if (!items.length) setStatus({ type: 'info', text: '会话没有在这个目录里列出压缩包。' });
      }, [folderScan.running, folderScan.seq, folderScan.data]);

      // Delete one archive from the expanded list (confirm happens in the list).
      // In the desktop window the actual removal runs through the session agent,
      // so a pending result refreshes the list again after a short delay.
      const deleteAttachment = React.useCallback(async (item) => {
        const result = await deleteManagedFile(ctx, item.path, runInPage);
        await loadAttachments();
        if (result && result.pending) {
          setStatus({ type: 'info', text: '已把删除请求交给会话 agent（' + item.name + '），正在后台删除；稍后列表会自动刷新，也可点「重新扫描」。' });
          setTimeout(() => { loadAttachments(); }, 12000);
        }
      }, [ctx, runInPage, loadAttachments]);

      // A finished job (possibly started before this tab was mounted) refreshes
      // the local attachment list once, so switching back shows the new files.
      React.useEffect(() => {
        if (job.running || !job.seq || job.seq === seenJobSeq.current) return;
        seenJobSeq.current = job.seq;
        loadAttachments();
      }, [job.running, job.seq, loadAttachments]);

      const execute = React.useCallback(() => {
        if (jobRunning) return;
        setStatus(null);
        setStoredDir(CINQ_DL_SITE_KEY, siteNo.trim());
        setStoredDir(CINQ_DL_VERSION_KEY, version.trim());
        setStoredDir(CINQ_DL_REVISION_KEY, revision.trim());
        // Fire-and-forget: the job lives at module scope, so switching tabs
        // mid-download keeps it running and its progress visible.
        startCinqDownloadJob({ runInPage, targetDir, siteNo, version, revision });
      }, [jobRunning, runInPage, targetDir, siteNo, version, revision]);

      const jobStatus = job.error
        ? { type: 'error', text: '下载失败：' + job.error }
        : (!job.running && job.seq > 0
            ? { type: 'success', text: '下载流程已结束，结果如下（本地附件列表已刷新）。' }
            : null);

      return h('div', { style: { padding: '24px 28px', maxWidth: '720px' } },
        h(PageHeader, {
          title: 'cinq008 附件下载',
          subtitle: '输入据点、版本、版次下载报表附件；切换页签不会中断，回来还能看到进度和结果。',
          breadcrumb: '来源接口：t100_download_cinq008',
        }),
        h('div', { style: { height: '18px' } }),
        // Running / just-finished job: progress bar + elapsed clock. Lives here
        // (not in tab state) so it stays truthful after switching tabs.
        (job.running || job.seq > 0)
          ? h('div', { className: 't100-card', style: { gap: '10px', padding: '14px 18px' } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: T.labelPrimary } },
                h('span', {
                  style: {
                    width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
                    background: job.running ? T.brand : (job.error ? T.error : T.success),
                    boxShadow: job.running ? '0 0 0 3px ' + T.brandSoft : 'none',
                  },
                }),
                h('span', { style: { flex: 1, minWidth: 0 } }, job.running ? (job.message || '正在执行…') : (job.message || '已结束')),
                job.running
                  ? h('span', { style: { fontSize: '12px', color: T.labelSecondary, fontVariantNumeric: 'tabular-nums' } }, formatElapsed(elapsedMs))
                  : null
              ),
              job.running ? h(ProgressBar, { label: '下载进度' }) : null,
              h('div', { style: { fontSize: '11.5px', color: T.labelSecondary } },
                '目标目录：' + (job.targetDir || targetDir)
                + (job.running ? '　·　切到其它页签也会继续执行' : ''))
            )
          : null,
        h('div', { style: { height: '18px' } }),
        // Top: already-downloaded attachments (auto-scanned, refreshable)
        h('div', { className: 't100-card' },
          h(DirPicker, {
            ctx,
            label: '报表下载／扫描目录（可改任意目录，会记住）',
            value: targetDir,
            onChange: changeDir,
            mode: 'dir',
            // The list below shows archives of this folder; the picker can list
            // them too (including through the Session on the desktop shell).
            listMode: 'archives',
            onPickFile: (path) => {
              const parent = parentFolderOf(String(path || ''));
              if (parent && parent !== targetDir) {
                changeDir(parent);
                setTimeout(() => { loadAttachments(); }, 0);
              }
            },
            disabled: jobRunning,
          }),
          h(FileListSummary, {
            loading: loadingAttachments,
            summary: '该目录下已有 ' + attachments.length + ' 个报表压缩包'
              + (attachments.length > 0 ? '（点击展开清单，可删除）' : ''),
            items: attachments.map((f) => ({ name: f.name, path: f.path, size: f.size })),
            emptyText: '该目录下还没有报表压缩包。',
            onDelete: deleteAttachment,
            actions: h('div', { style: { display: 'flex', gap: '8px', flexShrink: 0, flexWrap: 'wrap' } },
              h('button', {
                type: 'button',
                className: 't100-btn-secondary',
                onClick: loadAttachments,
                disabled: jobRunning || loadingAttachments,
                style: { padding: '4px 12px', fontSize: '12px', borderRadius: '8px' },
              }, loadingAttachments ? '扫描中…' : '重新扫描'),
            ),
          })
        ),
        h('div', { style: { height: '18px' } }),
        // Bottom: query conditions + download
        h('div', { className: 't100-card' },
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' } },
            h(Field, { label: '据点' }, Input({ value: siteNo, onChange: setSiteNo, placeholder: '如: YGZB', disabled: jobRunning })),
            h(Field, { label: '版本' }, Input({ value: version, onChange: setVersion, placeholder: '如: A', disabled: jobRunning })),
            h(Field, { label: '版次' }, Input({ value: revision, onChange: setRevision, placeholder: '如: 1', disabled: jobRunning })),
          ),
          h('div', null,
            h(Button, { onClick: execute, disabled: jobRunning }, jobRunning ? '下载中…' : '下载报表附件')
          ),
          h(StatusBanner, { status }),
          h(StatusBanner, { status: jobStatus }),
          job.resultText && h('div', {
            style: {
              border: '1px solid ' + T.borderL1,
              borderRadius: '12px',
              background: T.bgBase,
              padding: '16px',
              fontSize: '13.5px',
              lineHeight: 1.7,
              color: T.labelPrimary,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              maxHeight: '420px',
              overflowY: 'auto',
            },
          }, job.resultText)
        )
      );
    }

    // ============ Shared: scan downloaded attachments (direct local scan, instant) ============
    // Returns [{ name, path, size }] of downloaded archives in the workspace
    // downloads/ directory. Uses the DSH workspace-files remote API directly —
    // no agent round-trip, so the scan returns in milliseconds.
    function formatFileSize(bytes) {
      if (typeof bytes !== 'number' || !isFinite(bytes) || bytes < 0) return '';
      if (bytes < 1024) return '0 KB';
      if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
      if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
      return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    // ============ Local folder access: Remote API first, HTTP routes, then file:// ============
    // Preferred path: the package's own Host Service `t100folder`, which lists
    // arbitrary absolute folders on the local host.
    function t100FolderService() {
      const ctx = globalThis.dsh && (globalThis.dsh.ctx || globalThis.dsh.context);
      if (ctx && ctx.t100folder && typeof ctx.t100folder.listArchives === 'function') return { service: ctx.t100folder, base: '' };
      if (ctx && typeof ctx.get === 'function') {
        try {
          const svc = ctx.get('t100folder');
          if (svc && typeof svc.listArchives === 'function') return { service: svc, base: '' };
        } catch (_) {}
      }
      const remote = ctx && ctx.remote;
      const r = remote && remote.t100folder;
      if (r && (typeof r.listArchives === 'function' || typeof r.t100folder === 'function')) {
        const svc = typeof r.listArchives === 'function' ? r : r.t100folder;
        return { service: svc, base: 'remote' };
      }
      // Fallback: same-origin HTTP routes registered on the DSH web server
      // (`/api/dsh-t100-platform/*`). They work even when the Remote API
      // wrapper is unavailable in a given browser build.
      if (typeof fetch === 'function' && typeof location !== 'undefined' && /^https?:$/i.test(location.protocol || '')) {
        return { base: 'http' };
      }
      return null;
    }

    async function httpList(dir, kind, recurse) {
      const url = new URL('/api/dsh-t100-platform/list', location.origin);
      url.searchParams.set('path', dir);
      url.searchParams.set('kind', kind);
      url.searchParams.set('recurse', recurse ? '1' : '0');
      let res;
      try {
        res = await fetch(url.toString(), { cache: 'no-store' });
      } catch (err) {
        const e = new Error('无法访问本插件的 Host HTTP 接口（' + (err && err.message ? err.message : 'fetch failed') + '）。请重启 DSH 后再试。');
        e.code = 'http-blocked';
        throw e;
      }
      let payload = null;
      try { payload = await res.json(); } catch (_) { payload = null; }
      if (!res.ok || !payload || payload.ok === false) {
        const e = new Error((payload && payload.error) || ('HTTP ' + res.status));
        if (res.status === 404) e.code = 'ENOENT';
        else e.code = (payload && payload.code) || 'http-error';
        throw e;
      }
      return (payload && payload.entries) || [];
    }

    async function httpRead(path) {
      const url = new URL('/api/dsh-t100-platform/read', location.origin);
      url.searchParams.set('path', path);
      let res;
      try {
        res = await fetch(url.toString(), { cache: 'no-store' });
      } catch (err) {
        const e = new Error('无法访问本插件的 Host HTTP 接口（' + (err && err.message ? err.message : 'fetch failed') + '）。请重启 DSH 后再试。');
        e.code = 'http-blocked';
        throw e;
      }
      let payload = null;
      try { payload = await res.json(); } catch (_) { payload = null; }
      if (!res.ok || !payload || payload.ok === false) {
        const e = new Error((payload && payload.error) || ('HTTP ' + res.status));
        if (res.status === 404) e.code = 'ENOENT';
        else e.code = (payload && payload.code) || 'http-error';
        throw e;
      }
      return { path: payload.path || path, name: payload.name || path.split(/[\\/]/).pop(), size: payload.size, mtime: payload.mtime || 0, html: payload.html };
    }

    // ---- file:// fallback -------------------------------------------------
    // Used when the Host half is missing (service not registered / DSH not
    // restarted since the Host code changed). Chromium refuses to read a
    // directory listing over file://, so instead we fetch a directory INDEX
    // and parse it: Chromium's JSON auto-index ({"files":[{"name":…}]}) and
    // the classic `<a href="…">` listing. When the browser blocks even that,
    // the error tells the operator to restart DSH so the service loads.
    function dirHref(dir) {
      const norm = withSep(String(dir || '').replace(/\\/g, '/')).replace(/\\/g, '/');
      return 'file:///' + encodeURI(norm).replace(/#/g, '%23').replace(/\?/g, '%3F');
    }

    function isFileUrl(value) {
      return /^file:\/\//i.test(String(value || ''));
    }

    function decodeHrefName(href) {
      let s = String(href || '').replace(/^file:\/\/\//i, '/');
      s = s.replace(/[?#].*$/, '');
      try { s = decodeURIComponent(s); } catch (_) {}
      const parts = s.replace(/\\/g, '/').split('/').filter(Boolean);
      return parts.length ? parts[parts.length - 1] : '';
    }

    function joinDir(dir, relName) {
      return withSep(String(dir || '')) + String(relName || '').replace(/^[\\/]+/, '');
    }

    // Parse a directory index page/text into [{name, size, isDir}].
    function parseDirListing(text, dir) {
      const out = [];
      const seen = new Set();
      const push = (name, size, isDir) => {
        if (!name || name === '.' || name === '..' || seen.has(name)) return;
        seen.add(name);
        out.push({ name, size: typeof size === 'number' ? size : null, isDir: !!isDir });
      };
      // 1) Chromium JSON auto-index.
      const trimmed = String(text || '').trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const json = JSON.parse(trimmed);
          const files = Array.isArray(json) ? json : (json.files || []);
          for (const f of files) {
            if (!f || typeof f.name !== 'string') continue;
            push(f.name, typeof f.size === 'number' ? f.size : null, f.isDirectory === true || f.type === 'directory');
          }
          if (out.length > 0) return out;
        } catch (_) { /* not JSON — fall through to HTML */ }
      }
      // 2) HTML anchor listing.
      const rx = /<a\s[^>]*href\s*=\s*["']?([^"'>\s]+)["']?[^>]*>(.*?)<\/a>/gi;
      const selfPath = String(dir || '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
      let m;
      while ((m = rx.exec(text)) !== null) {
        const href = m[1];
        if (!href || href.startsWith('?') || href.startsWith('#') || /^(javascript|mailto):/i.test(href)) continue;
        const rawName = decodeHrefName(href);
        if (!rawName) continue;
        let full = href.replace(/[?#].*$/, '').replace(/\\/g, '/');
        if (!/^\//.test(full)) full = '/' + selfPath + '/' + full;
        full = full.replace(/\/+$/, '');
        if (full.toLowerCase() === selfPath) continue;
        const isDir = /\/$/.test(href) || !/\.[A-Za-z0-9]{1,8}$/.test(rawName);
        push(rawName, null, isDir);
      }
      return out;
    }

    async function fetchDirList(dir) {
      let res;
      try {
        res = await fetch(dirHref(dir), { cache: 'no-store' });
      } catch (err) {
        const e = new Error('浏览器拒绝通过 file:// 读取目录 ' + dir + '（' + (err && err.message ? err.message : 'fetch failed') +
          '）。这是 DSH 的 Host 服务 t100folder 没有加载导致的，重启 DSH 后即可正常扫描。');
        e.code = 'file-access-blocked';
        throw e;
      }
      if (!res.ok) {
        const e = new Error('目录不可读（HTTP ' + res.status + '）：' + dir);
        e.code = res.status === 404 ? 'ENOENT' : 'file-access-failed';
        throw e;
      }
      let text = '';
      try { text = await res.text(); } catch (_) { text = ''; }
      return parseDirListing(text, dir);
    }

    // Scan one folder for downloaded report archives (any folder the picker
    // points at). Uses the same channel chain as the pickers, so a folder
    // outside the session workspace still works through workspaceFiles.
    async function scanDownloadedArchives(ctx, dir) {
      const downloads = String(dir || '').trim() || t100DownloadsDir();
      let entries;
      try {
        entries = await listWithCache(ctx, downloads, 'archives');
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        // Directory not there yet (nothing downloaded) → "no archives", not an error.
        if (/ENOENT|not[-_ ]?found/i.test(code) || /ENOENT|not[-_ ]?found/i.test(err && err.message ? err.message : '')) return [];
        // The desktop shell cannot list an outside folder: reuse the last
        // Session listing instead of failing the whole tab.
        const cached = typeof scanCacheGet === 'function' ? scanCacheGet(downloads, 'archives') : null;
        if (cached) return toArchiveRows(downloads, cached);
        throw err;
      }
      return toArchiveRows(downloads, entries || []);
    }

    // Map raw directory entries to the archive rows the UI consumes.
    function toArchiveRows(downloads, entries) {
      const files = [];
      for (const entry of (entries || [])) {
        if (!entry || !entry.name) continue;
        const name = entry.name;
        if (!/\.(zip|rar|7z)$/i.test(name)) continue;
        files.push({
          name,
          path: entry.path && /[\\/]/.test(entry.path) ? entry.path : withSep(downloads) + name,
          size: formatFileSize(entry.size),
          sizeBytes: typeof entry.size === 'number' ? entry.size : -1,
        });
      }
      // Largest first when size is known; name order otherwise (backend stable).
      files.sort((a, b) => (b.sizeBytes - a.sizeBytes) || a.name.localeCompare(b.name));
      return files;
    }

    async function scanArchivesViaFileUrl(downloads) {
      let entries;
      try {
        entries = await fetchDirList(downloads);
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        if (/ENOENT/.test(code)) return [];
        throw err;
      }
      return toArchiveRows(downloads, entries);
    }

    // ============ Tab: 报表分析（cinq008 分析）— in-page, no conversation switch ============
    function Cinq008AnalysisTab({ ctx, embedded, directional }) {
      const showDirectional = directional !== false;
      const [attachments, setAttachments] = React.useState([]);
      const [loadingAttachments, setLoadingAttachments] = React.useState(false);
      const [selected, setSelected] = React.useState('');
      const [analyzeDir, setAnalyzeDir] = React.useState(() => getStoredDir(CINQ_ANALYZE_DIR_KEY, t100DownloadsDir()));
      const [focus, setFocus] = React.useState('');
      const [analysisKind, setAnalysisKind] = React.useState(() => (directional !== false ? 'material' : 'none'));
      const [outDir, setOutDir] = React.useState(() => getBiOutDir());
      const [outDirDraft, setOutDirDraft] = React.useState(() => getBiOutDir());
      const [status, setStatus] = React.useState(null);
      const job = useJob(JOB_KINDS.cinqAnalysis);
      const jobRunning = job.running;
      const elapsedMs = useJobElapsed(job.running, job.startedAt);
      const runInPage = React.useMemo(() => makeInPageRunner(ctx), [ctx]);

      const changeDir = (next) => {
        setAnalyzeDir(next);
        setStoredDir(CINQ_ANALYZE_DIR_KEY, next);
        rememberDir(next);
      };

      // Auto-scan once when the tab opens; afterwards the user drives
      // everything (重新扫描 / 开始分析) — no auto actions afterwards.
      const loadAttachments = React.useCallback(async () => {
        setLoadingAttachments(true);
        setStatus(null);
        try {
          const files = await scanDownloadedArchives(ctx, analyzeDir);
          setAttachments(files);
          setSelected('');
          if (files.length === 0) {
            setStatus({ type: 'info', text: '该目录未找到 cinq008 报表压缩包。可换一个目录，或先在「附件下载」页签下载。' });
          }
        } catch (err) {
          setAttachments([]);
          setStatus({ type: 'info', text: '当前界面不能直接读取这个文件夹的清单：可直接填文件的完整路径。不选具体附件时，分析会直接使用该目录中最新的报表。' });
        } finally {
          setLoadingAttachments(false);
        }
      }, [runInPage, analyzeDir]);

      React.useEffect(() => { loadAttachments(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

      // Delete one archive from the expanded list (confirm happens in the list).
      const deleteAttachment = React.useCallback(async (item) => {
        const result = await deleteManagedFile(ctx, item.path, runInPage);
        if (selected && item.path === selected) setSelected('');
        await loadAttachments();
        if (result && result.pending) {
          setStatus({ type: 'info', text: '已把删除请求交给会话 agent（' + item.name + '），正在后台删除；稍后列表会自动刷新，也可点「重新扫描」。' });
          setTimeout(() => { loadAttachments(); }, 12000);
        }
      }, [ctx, runInPage, loadAttachments, selected]);

      const execute = React.useCallback(() => {
        if (jobRunning) return;
        setStatus(null);
        // Module-level job: the analysis keeps running across tab switches and
        // its result is still here when the tab is mounted again.
        startCinqAnalysisJob({
          runInPage,
          archive: selected,
          dir: analyzeDir,
          focus,
          analysisKind: showDirectional ? analysisKind : 'none',
          outDir,
        });
      }, [jobRunning, runInPage, selected, analyzeDir, focus, analysisKind, outDir, showDirectional]);

      // Folder listing as a module-level job: the desktop shell (`dsh-app://`)
      // cannot read a folder index, so the Session lists it once and the result
      // lands here — same behaviour as the BI tab.
      const folderScanKind = dirScanJobKind(analyzeDir, 'archives');
      const folderScan = useJob(folderScanKind);
      const seenFolderScan = React.useRef(0);
      const listBySession = () => {
        startDirScanJob({ ctx, dir: analyzeDir, kind: 'archives' });
      };
      React.useEffect(() => {
        if (folderScan.running || !folderScan.seq || folderScan.seq === seenFolderScan.current) return;
        seenFolderScan.current = folderScan.seq;
        const items = (folderScan.data && folderScan.data.items) || [];
        if (items.length) {
          setAttachments(items);
          setSelected(items[0].path);
          setStatus({ type: 'success', text: '会话列出 ' + items.length + ' 个压缩包，已选中最新一个。' });
        } else {
          setStatus({ type: 'info', text: '会话没有在这个目录里列出压缩包。' });
        }
      }, [folderScan.running, folderScan.seq, folderScan.data]);

      const applyOutDir = () => {
        const next = String(outDirDraft || '').trim() || getBiOutDir();
        setOutDir(next);
        setOutDirDraft(next);
        persistBiOutDir(next);
        rememberDir(next);
      };

      return h('div', { style: embedded ? { display: 'flex', flexDirection: 'column', gap: '14px' } : { padding: '24px 28px', maxWidth: '760px' } },
        embedded ? null : h(PageHeader, {
          title: '报表分析',
          subtitle: '选一个已下载的 cinq008 报表压缩包做分析，或让它直接用目录里最新的那个；结果直接显示在本页。',
          breadcrumb: '来源接口：t100_read_report_csv',
        }),
        embedded ? null : h('div', { style: { height: '18px' } }),
        embedded ? h('div', { style: { fontWeight: 600, fontSize: '14px', color: T.labelPrimary } }, '① 选报表并定向分析')
          : null,
        h('div', { className: 't100-card' },
          h(DirPicker, {
            ctx,
            label: '扫描目录（可改任意目录，会记住；点「扫描」后可点文件名直接选中）',
            value: analyzeDir,
            onChange: (next) => { changeDir(next); setSelected(''); },
            onPickFile: (filePath) => setSelected(filePath),
            mode: 'archives',
            disabled: jobRunning,
          }),
          h(FileListSummary, {
            loading: loadingAttachments,
            summary: selected
              ? '已选附件：' + selected
              : ('未选具体附件（将用该目录下最新的报表；该目录共 ' + attachments.length + ' 个压缩包）'),
            items: attachments.map((f) => ({ name: f.name, path: f.path, size: f.size })),
            emptyText: '该目录下还没有报表压缩包。',
            onDelete: deleteAttachment,
            onPick: (f) => { setSelected(f.path); setStatus(null); },
            selectedPath: selected,
            actions: h('div', { style: { display: 'flex', gap: '8px', flexShrink: 0, flexWrap: 'wrap' } },
              selected
                ? h('button', {
                    type: 'button', className: 't100-btn-secondary',
                    onClick: () => setSelected(''),
                    disabled: jobRunning,
                    style: { padding: '4px 12px', fontSize: '12px', borderRadius: '8px' },
                  }, '清除选择')
                : null,
              h('button', {
                type: 'button', className: 't100-btn-secondary',
                onClick: loadAttachments,
                disabled: jobRunning || loadingAttachments,
                style: { padding: '4px 12px', fontSize: '12px', borderRadius: '8px' },
              }, loadingAttachments ? '扫描中…' : '重新扫描')
            ),
          }),
          showDirectional ? null : h(Field, { label: '分析重点（可选）' },
            h('textarea', {
              value: focus,
              onChange: (e) => setFocus(e.target.value),
              placeholder: '如: 库存异常料件、未交订单跟进…',
              disabled: jobRunning,
              className: 't100-input',
              style: {
                minHeight: '80px',
                padding: '8px 12px',
                resize: 'vertical',
                fontFamily: FONT_STACK,
                fontSize: '13.5px',
                lineHeight: '1.5',
                height: 'auto',
              },
            })
          ),
          showDirectional ? h(React.Fragment, null,
            h(Field, { label: '定向分析（必选）' },
            h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
              BI_ANALYSIS_KINDS.map((k) => h('button', {
                key: k.id,
                type: 'button',
                onClick: () => setAnalysisKind(k.id),
                disabled: jobRunning,
                className: analysisKind === k.id ? 't100-btn' : 't100-btn-secondary',
                style: { padding: '6px 12px', fontSize: '12.5px', borderRadius: '9px' },
              }, k.label))
            ),
            h('div', { style: { color: T.labelSecondary, fontSize: '12px', marginTop: '6px', lineHeight: '1.5' } },
              '分析结果会写成一份带时间戳的 JSON 数据文件，下面的「生成看板」直接读这份数据渲染固定模板，不重新查数。')
          ),
          showDirectional && analysisKind !== 'none' ? h('div', null,
            h(Field, { label: '分析内容文件夹（定向分析的数据文件写在这里，BI 看板也从这里读）' },
              h('div', { style: { display: 'flex', gap: '8px' } },
                h(Input, {
                  value: outDirDraft,
                  onChange: setOutDirDraft,
                  placeholder: getBiOutDir(),
                  disabled: jobRunning,
                  onKeyDown: (e) => { if (e.key === 'Enter') applyOutDir(); },
                }),
                h(Button, { onClick: applyOutDir, disabled: jobRunning }, '应用')
              )
            ),
            h('div', { style: { color: T.labelSecondary, fontSize: '12px', marginTop: '-6px' } }, '当前：' + outDir)
          ) : null
          ) : null,
          h('div', null,
            h(Button, { onClick: execute, disabled: jobRunning }, jobRunning ? '分析中…' : '开始分析')
          ),
          h(StatusBanner, { status }),
          h(JobCard, {
            job,
            elapsedMs,
            title: '正在分析 cinq008 报表…',
            hint: '切到其它页签也会继续执行，结果会保留在本页和面板顶部的时间胶囊里。',
          })
        )
      );
    }

    // ============ Host Remote API (works on every page protocol) ============
    // The desktop shell serves the GUI from the `dsh-app://` custom protocol,
    // so neither a same-origin `/api/...` route nor a `file://` fetch is
    // available there. DSH's own Remote namespaces are protocol independent:
    //   ctx.remote.workspaceFiles.list(sessionId, dir, signal) → RemoteResult<{entries:[{name,type,size}]}>
    //   ctx.remote.workspaceFiles.readBytes(sessionId, path, {}, signal) → RemoteResult<{data:Uint8Array}>
    // Reads follow the Session header and are NOT confined to the workspace;
    // directory LISTING is confined to the Session's workspace root, so it is
    // offered as a fallback that silently declines outside paths.
    function workspaceFilesApi(ctx) {
      const remote = ctx && ctx.remote;
      return remote && remote.workspaceFiles ? remote.workspaceFiles : null;
    }

    function unwrapRemoteResult(result, what) {
      if (result && result.ok === true) return result.value;
      const err = result && result.error;
      const e = new Error(what + '：' + ((err && (err.code + ' ' + err.message)) || '未知错误'));
      e.code = err && err.code;
      e.remote = true;
      throw e;
    }

    async function readTextViaWorkspaceFiles(ctx, path) {
      const api = workspaceFilesApi(ctx);
      if (!api || typeof api.readBytes !== 'function') return null;
      const sessionId = findMainSessionId(ctx);
      if (!sessionId) return null;
      const value = unwrapRemoteResult(await api.readBytes(sessionId, path, {}, undefined), '读取文件失败');
      const bytes = value && value.data;
      const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
      const html = new TextDecoder('utf-8').decode(data);
      return {
        path: (value && value.absolutePath) || path,
        name: String(path).split(/[\\/]/).pop(),
        size: data.length,
        mtime: 0,
        html,
      };
    }

    async function listViaWorkspaceFiles(ctx, dir, kind) {
      const api = workspaceFilesApi(ctx);
      if (!api || typeof api.list !== 'function') return null;
      const sessionId = findMainSessionId(ctx);
      if (!sessionId) return null;
      let result;
      try {
        result = await api.list(sessionId, dir, undefined);
      } catch (_) {
        return null;
      }
      // A failure is almost always "outside the workspace" — not an error the
      // operator must see, just a channel that cannot answer.
      if (!result || result.ok !== true || !result.value) return null;
      const entries = (result.value.entries || [])
        .filter((entry) => entry && entry.type === 'file' && entry.name)
        .map((entry) => ({
          name: entry.name,
          path: joinDir(dir, entry.name),
          relPath: entry.name,
          size: entry.size,
          mtime: 0,
        }));
      const pattern = kind === 'json' ? /\.json$/i : (kind === 'html' ? /\.html?$/i : /\.(zip|rar|7z)$/i);
      return entries.filter((entry) => pattern.test(entry.name));
    }

    // ============ Workspace-bound Session listing（T100 工作空间） ============
    // DSH confines `remote.workspaceFiles.list` to the Session's workspace, so
    // the panel's own "T100 工作空间" setting grants no file permission by
    // itself. A headless Session created with `cwd` = the T100 root DOES carry
    // that scope, so list through it and the folder becomes readable again.
    // One session per root is remembered in localStorage and reused.
    const WS_SESSION_STORAGE_KEY = '__T100_WS_SESSIONS__';
    const WS_SESSION_PROMISES = new Map();

    function readWsSessions() {
      try {
        const raw = localStorage.getItem(WS_SESSION_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (_) {
        return {};
      }
    }

    function writeWsSessions(next) {
      try { localStorage.setItem(WS_SESSION_STORAGE_KEY, JSON.stringify(next)); } catch (_) { /* quota */ }
    }

    // The workspace a listing should be scoped to: the T100 root when the folder
    // lives inside it, otherwise the folder itself.
    function wsRootOf(dir) {
      const home = String(getT100Home() || '').replace(/[\\/]+$/, '');
      const target = String(dir || '').trim().replace(/[\\/]+$/, '');
      if (!target) return home;
      const a = target.toLowerCase();
      const b = home.toLowerCase();
      return a === b || a.indexOf(b + '\\') === 0 || a.indexOf(b + '/') === 0 ? home : target;
    }

    async function ensureWorkspaceSession(ctx, root) {
      const sessions = ctx && ctx.sessions;
      if (!sessions || typeof sessions.create !== 'function') return null;
      const key = String(root).toLowerCase();
      if (WS_SESSION_PROMISES.has(key)) return WS_SESSION_PROMISES.get(key);
      const promise = (async () => {
        const stored = readWsSessions();
        if (stored[key]) return stored[key];
        const sessionId = await sessions.create({ cwd: root });
        if (!sessionId) return null;
        writeWsSessions(Object.assign({}, stored, { [key]: sessionId }));
        return sessionId;
      })().catch(() => null);
      WS_SESSION_PROMISES.set(key, promise);
      return promise;
    }

    async function listViaWorkspaceSession(ctx, dir, kind) {
      const api = workspaceFilesApi(ctx);
      if (!api || typeof api.list !== 'function') return null;
      const root = wsRootOf(dir);
      const sessionId = await ensureWorkspaceSession(ctx, root);
      if (!sessionId) return null;
      let result;
      try {
        result = await api.list(sessionId, dir, undefined);
      } catch (_) {
        result = null;
      }
      if (!result || result.ok !== true || !result.value) {
        // Stale remembered session: forget it so the next attempt re-creates one.
        const key = String(root).toLowerCase();
        const stored = readWsSessions();
        if (stored[key]) {
          const next = Object.assign({}, stored);
          delete next[key];
          writeWsSessions(next);
          WS_SESSION_PROMISES.delete(key);
        }
        return null;
      }
      const pattern = kind === 'json' ? /\.json$/i : (kind === 'html' ? /\.html?$/i : /\.(zip|rar|7z)$/i);
      return (result.value.entries || [])
        .filter((entry) => entry && entry.type === 'file' && entry.name)
        .map((entry) => ({
          name: entry.name,
          path: joinDir(dir, entry.name),
          relPath: entry.name,
          size: entry.size,
          mtime: 0,
        }))
        .filter((entry) => pattern.test(entry.name));
    }

    // ============ Session-assisted folder listing（desktop shell） ============
    // On the `dsh-app://` protocol the GUI cannot read a directory index: the
    // Remote listing is confined to the Session workspace, the Host HTTP routes
    // are not reachable from that protocol, and `file://` is blocked. The
    // Session itself can list a folder, so — only on an explicit user request —
    // ask the agent once and take its JSON answer. The answer is cached per
    // folder so the list survives remounts without spending another turn.
    const SCAN_CACHE_STORAGE_KEY = '__T100_SCAN_CACHE__';
    // Long enough to survive a restart (the desktop shell cannot re-list a
    // folder outside the Session workspace on its own), short enough to stay
    // fresh for a working session.
    const SCAN_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

    function scanCacheKey(dir, kind) {
      return String(kind || '') + '::' + String(dir || '').trim().toLowerCase();
    }

    function readScanCache() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(SCAN_CACHE_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (_) { return {}; }
    }

    function scanCacheGet(dir, kind) {
      const hit = readScanCache()[scanCacheKey(dir, kind)];
      if (!hit || !Array.isArray(hit.items)) return null;
      if (Date.now() - (Number(hit.at) || 0) > SCAN_CACHE_TTL_MS) return null;
      return hit.items;
    }

    // Same lookup without the age check: used only as a last resort so a folder
    // that was listed once still opens after a restart.
    function scanCacheGetAny(dir, kind) {
      const hit = readScanCache()[scanCacheKey(dir, kind)];
      return hit && Array.isArray(hit.items) ? hit.items : null;
    }

    function scanCachePut(dir, kind, items) {
      try {
        const cache = readScanCache();
        cache[scanCacheKey(dir, kind)] = { at: Date.now(), items };
        globalThis.localStorage.setItem(SCAN_CACHE_STORAGE_KEY, JSON.stringify(cache));
      } catch (_) { /* storage full or blocked: caching is optional */ }
    }

    // Pull the first JSON array out of an agent reply (plain, fenced, or prose).
    function parseScanPayload(text) {
      const raw = String(text || '');
      const candidates = [];
      const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
      if (fenced && fenced[1]) candidates.push(fenced[1]);
      const start = raw.indexOf('[');
      const end = raw.lastIndexOf(']');
      if (start !== -1 && end > start) candidates.push(raw.slice(start, end + 1));
      candidates.push(raw);
      for (const candidate of candidates) {
        try {
          const parsed = JSON.parse(String(candidate).trim());
          if (Array.isArray(parsed)) return parsed;
        } catch (_) { /* try the next shape */ }
      }
      return null;
    }

    function scanCacheHint(dir, kind) {
      const cached = scanCacheGet(dir, kind);
      return cached ? cached : null;
    }

    function scanItemsFromPayload(target, kind, parsed) {
      const wantHtml = kind === 'html';
      const pattern = kind === 'json' ? /\.json$/i : (wantHtml ? /\.html?$/i : /\.(zip|rar|7z)$/i);
      return (Array.isArray(parsed) ? parsed : [])
        .map((entry) => {
          const name = String((entry && (entry.name || entry.file || entry.path)) || '').trim().split(/[\\\/]/).pop();
          if (!name || !pattern.test(name)) return null;
          const size = Number(entry && entry.size);
          const known = Number.isFinite(size) && size >= 0;
          return {
            name,
            path: joinDir(target, name),
            relPath: name,
            size: known ? formatFileSize(size) : '',
            sizeBytes: known ? size : -1,
            mtime: 0,
          };
        })
        .filter(Boolean)
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    }

    // Collect every string inside an event payload (any depth, bounded): the
    // reply text may arrive as assistant/message blocks, as stream deltas, or
    // as tool output — we do not need to know which, we only look for JSON.
    function collectEventTexts(value, out, depth) {
      if (!value || depth > 6 || out.size > 400000) return;
      if (typeof value === 'string') {
        out.add(value);
        return;
      }
      if (Array.isArray(value)) {
        for (const item of value) collectEventTexts(item, out, depth + 1);
        return;
      }
      if (typeof value === 'object') {
        for (const key of Object.keys(value)) {
          // Skip base64/media payloads: never contains our file list.
          if (/^(data|image|base64)$/i.test(key)) continue;
          collectEventTexts(value[key], out, depth + 1);
        }
      }
    }

    // Send the prompt, then watch the Session feed and resolve as soon as the
    // reply parses into a file list. Deliberately does NOT wait for the turn to
    // settle (that could hang for minutes when the agent keeps working), and
    // always gives up after `timeoutMs` so the UI leaves "扫描中…".
    async function waitForJsonInFeed(binding, afterSeq, timeoutMs) {
      const eventSource = binding && binding.eventSource;
      if (!eventSource || typeof eventSource.getSnapshot !== 'function') {
        throw new Error('会话事件源不可用');
      }
      const TOTAL = timeoutMs || 45000;
      const POLL_MS = 500;
      let lastSeq = afterSeq;
      const texts = new Set();
      const deadline = Date.now() + TOTAL;
      return new Promise((resolve, reject) => {
        const timer = setInterval(tick, POLL_MS);
        const giveUp = setTimeout(() => {
          clearInterval(timer);
          reject(new Error('会话在 ' + Math.round(TOTAL / 1000) + ' 秒内没有返回文件清单（可改用「文件完整路径」直接指定文件）'));
        }, TOTAL);
        function tick() {
          try {
            const snap = eventSource.getSnapshot();
            const entries = (snap && snap.entries) || [];
            let changed = false;
            for (const entry of entries) {
              const ev = entry && entry.event;
              if (!ev || Number(ev.seq) <= lastSeq) continue;
              lastSeq = Number(ev.seq);
              changed = true;
              collectEventTexts(ev.data, texts, 0);
            }
            if (!changed) return;
            const joined = Array.from(texts).join('\n');
            if (parseScanPayload(joined)) {
              clearInterval(timer);
              clearTimeout(giveUp);
              resolve(joined);
            }
          } catch (_) { /* snapshot not ready yet */ }
        }
      });
    }

    async function scanFolderViaAgent(ctx, dir, kind, opts) {
      const target = String(dir || '').trim();
      if (!target) throw new Error('请先指定文件夹路径');
      const wantHtml = kind === 'html';
      const extensions = wantHtml ? '.html / .htm' : '.zip / .rar / .7z';
      const options = opts || {};
      const prompt = [
        '只做一件事：列出下面这个本地文件夹里的文件。不要递归，不要读取文件内容，不要修改任何文件。',
        '文件夹：' + target,
        '只保留扩展名为 ' + extensions + ' 的文件。',
        "Windows 上可以这样列（PowerShell）：Get-ChildItem -LiteralPath '" + target + "' -File | Select-Object Name,Length | ConvertTo-Json",
        '最后只回复一个 JSON 数组，每个文件一项，形如 [{"name":"a.zip","size":12345}]。',
        '没有文件就回复 []。不要输出任何解释文字。',
      ];
      let text;
      if (options.runInPage) {
        text = await options.runInPage(prompt, {
          timeoutMs: options.timeoutMs || 180000,
          settleMs: options.settleMs || 4000,
        });
      } else {
        // Default channel: fire the prompt, then watch the feed for JSON. This
        // resolves the moment the list shows up, whatever event shape carries
        // it, and cannot leave the caller hanging forever.
        text = await withSessionBinding(ctx, async (binding) => {
          let afterSeq = -1;
          try {
            const snap = binding.eventSource && binding.eventSource.getSnapshot();
            const entries = (snap && snap.entries) || [];
            if (entries.length > 0) afterSeq = Number(entries[entries.length - 1].event.seq);
          } catch (_) {}
          const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2);
          const result = await binding.session.prompt(
            [{ type: 'text', text: prompt.join('\n') }], 'queue', undefined, requestId
          );
          if (!result || !result.ok) {
            throw new Error(result && result.error ? result.error.code + ': ' + result.error.message : '发送失败');
          }
          return await waitForJsonInFeed(binding, afterSeq, options.timeoutMs || 45000);
        });
      }
      const parsed = parseScanPayload(text);
      if (!parsed) throw new Error('会话没有返回可解析的文件清单，请改用「文件完整路径」');
      const items = scanItemsFromPayload(target, kind, parsed);
      scanCachePut(target, kind, items);
      return items;
    }

    // ============ Tab: 报表BI看板（cinq008 BI dashboard） ============
    async function loadHtmlFile(ctx, path) {
      const handle = t100FolderService();
      if (!handle) {
        const viaRemote = await readTextViaWorkspaceFiles(ctx, path);
        if (viaRemote) return viaRemote;
        try {
          return await httpRead(path);
        } catch (_) { /* no HTTP proxy behind this protocol */ }
        return fetchHtmlViaFileUrl(path);
      }
      if (handle.base === 'http') return httpRead(path);
      if (typeof handle.service.readHtml !== 'function') {
        // Host half is an older build (readHtml missing) — read it directly.
        return fetchHtmlViaFileUrl(path);
      }
      let out = await handle.service.readHtml(path);
      if (handle.base === 'remote' && out && out.value && !out.html) out = out.value;
      return out;
    }

    // file:// fallback for reading a single HTML file.
    async function fetchHtmlViaFileUrl(path) {
      let res;
      try {
        res = await fetch(dirHref(path), { cache: 'no-store' });
      } catch (err) {
        const e = new Error('浏览器拒绝通过 file:// 读取 ' + path + '（' + (err && err.message ? err.message : 'fetch failed') +
          '）。请重启 DSH 让 Host 服务 t100folder 加载后重试。');
        e.code = 'file-access-blocked';
        throw e;
      }
      if (!res.ok) {
        const e = new Error('文件不可读（HTTP ' + res.status + '）：' + path);
        e.code = res.status === 404 ? 'ENOENT' : 'file-access-failed';
        throw e;
      }
      const html = await res.text();
      let mtime = 0;
      try { mtime = Date.parse(res.headers.get('last-modified') || '') || 0; } catch (_) { mtime = 0; }
      return { path, name: path.split(/[\\/]/).pop(), size: html.length, mtime, html };
    }

    // Scan every configured search folder (recursively unless disabled) for
    // already-generated dashboard HTML files, newest first.
    async function scanGeneratedDashboards(ctx) {
      const dirs = getDashDirs();
      const recurse = getDashRecurse();
      const handle = t100FolderService();
      const out = [];
      const seen = new Set();
      const errors = [];

      const pushEntry = (dir, entry) => {
        if (!entry || !entry.path) return;
        if (!/\.html?$/i.test(entry.name || entry.path)) return;
        const key = String(entry.path).toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        out.push({
          name: entry.name,
          path: entry.path,
          relPath: entry.relPath || entry.name,
          root: dir,
          size: formatFileSize(entry.size),
          sizeBytes: typeof entry.size === 'number' ? entry.size : -1,
          mtime: entry.mtime || 0,
          isDefault: /^bi-dashboard\.html?$/i.test(entry.name || ''),
        });
      };

      // Resolve entries for one folder. Host service first; when the Remote API
      // wrapper is missing, fall back to the same-origin HTTP routes; when
      // those are unavailable too (file:// page), parse the folder index.
      const listDir = async (dir) => {
        if (handle && typeof handle.service === 'undefined' && handle.base === 'http') {
          return httpList(dir, 'html', recurse);
        }
        if (handle && typeof handle.service.listHtml === 'function') {
          let listing = await handle.service.listHtml(dir, recurse);
          if (handle.base === 'remote' && listing && listing.value && !listing.entries) listing = listing.value;
          return (listing && listing.entries) || [];
        }
        if (handle && typeof handle.service.listArchives === 'function') {
          // Host half predates listHtml (no recursive scan): top level only.
          let listing = await handle.service.listArchives(dir);
          if (handle.base === 'remote' && listing && listing.value && !listing.entries) listing = listing.value;
          return (listing && listing.entries) || [];
        }
        return listViaFileUrl(dir, recurse, 0);
      };

      for (const dir of dirs) {
        try {
          for (const entry of await listDir(dir)) pushEntry(dir, entry);
        } catch (err) {
          const code = err && err.code ? String(err.code) : '';
          const msg = err && err.message ? err.message : String(err);
          if (/ENOENT|not[-_ ]?found/i.test(code) || /not[-_ ]?found|ENOENT/i.test(msg)) continue;
          errors.push(dir + '：' + msg);
        }
      }
      out.sort((a, b) => b.mtime - a.mtime);
      out.errors = errors;
      return out;
    }

    // file:// fallback listing: walk the folder index, recursing into
    // sub-directories up to the same depth the Host service allows.
    async function listViaFileUrl(dir, recurse, depth) {
      if (depth > 8) return [];
      let entries;
      try {
        entries = await fetchDirList(dir);
      } catch (err) {
        if (depth > 0) return []; // unreadable sub-folder — skip quietly
        throw err;
      }
      const out = [];
      for (const entry of entries) {
        if (entry.isDir) {
          if (!recurse || depth >= 8) continue;
          if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
          const child = joinDir(dir, entry.name);
          const nested = await listViaFileUrl(child, recurse, depth + 1);
          for (const n of nested) out.push(n);
          continue;
        }
        out.push({ name: entry.name, path: joinDir(dir, entry.name), relPath: entry.name, size: entry.size, mtime: 0 });
      }
      return out;
    }

    // ============ Tab: 报表BI看板（本地已下载附件 → 看板；可拖拽侧栏列表） ============
    // Two modes:
    //   generate — pick one local downloaded archive (zip/rar/7z) in a chosen
    //              folder and ask the agent to build a fresh HTML dashboard.
    //   open     — pick one already-generated HTML dashboard in a chosen folder.
    // Both the freshly generated and the previously generated dashboards appear
    // in the right-hand list, which is collapsible (default) and resizable.
    const BI_SIDEBAR_STORAGE_KEY = '__T100_BI_SIDEBAR__';
    const BI_SRC_DIR_STORAGE_KEY = '__T100_BI_SRC_DIR__';

    function getBiSidebarState() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(BI_SIDEBAR_STORAGE_KEY);
        if (raw) {
          const value = JSON.parse(raw);
          if (value && typeof value === 'object') {
            const width = Number(value.width);
            return {
              width: isFinite(width) ? Math.min(1600, Math.max(220, width)) : 460,
              collapsed: value.collapsed !== false,
            };
          }
        }
      } catch (_) {}
      return { width: 460, collapsed: true };
    }
    function persistBiSidebar(next) {
      try { globalThis.localStorage.setItem(BI_SIDEBAR_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
    }
    function getBiSrcDir() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(BI_SRC_DIR_STORAGE_KEY);
        if (raw && String(raw).trim()) return String(raw).trim();
      } catch (_) {}
      return t100DownloadsDir();
    }
    function persistBiSrcDir(dir) {
      try {
        const next = String(dir || '').trim();
        if (next) globalThis.localStorage.setItem(BI_SRC_DIR_STORAGE_KEY, next);
      } catch (_) {}
    }
    const BI_ANALYSIS_KIND_STORAGE_KEY = '__T100_BI_ANALYSIS_KIND__';
    const BI_OUT_DIR_STORAGE_KEY = '__T100_BI_OUT_DIR__';
    const BI_DATA_DIR_STORAGE_KEY = '__T100_BI_DATA_DIR__';
    // Two fixed report templates: full-volume material analysis and full-volume
    // supplier analysis. The report itself carries the filter selects; the panel
    // only chooses which template to run.
    const BI_ANALYSIS_KINDS = [
      {
        id: 'material',
        label: '料件分析',
        report: '料件分析报告',
        hint: '按料件维度全量汇总：采购、库存、工单与供应商分布。',
      },
      {
        id: 'supplier',
        label: '供应商分析',
        report: '供应商分析报告',
        hint: '按供应商维度全量汇总：供货料件、采购金额、交期与占比。',
      },
    ];
    function getBiAnalysisKind() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(BI_ANALYSIS_KIND_STORAGE_KEY);
        if (raw === 'supplier' || raw === 'material') return raw;
      } catch (_) {}
      return 'material';
    }
    function persistBiAnalysisKind(kind) {
      try {
        const next = kind === 'supplier' ? 'supplier' : 'material';
        globalThis.localStorage.setItem(BI_ANALYSIS_KIND_STORAGE_KEY, next);
      } catch (_) {}
    }
    function biAnalysisSpec(kind) {
      return BI_ANALYSIS_KINDS.find((item) => item.id === kind) || BI_ANALYSIS_KINDS[0];
    }
    // Reports and their intermediate attachments live in one folder so the
    // operator can pick an earlier run straight from the panel.
    function getBiOutDir() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(BI_OUT_DIR_STORAGE_KEY);
        if (raw && String(raw).trim()) return String(raw).trim();
      } catch (_) {}
      const home = getT100Home();
      return home ? joinDir(home, 'bi-reports') : '';
    }
    function persistBiOutDir(dir) {
      try {
        const next = String(dir || '').trim();
        if (next) globalThis.localStorage.setItem(BI_OUT_DIR_STORAGE_KEY, next);
      } catch (_) {}
    }
    function getBiDataDir() {
      try {
        const raw = globalThis.localStorage && globalThis.localStorage.getItem(BI_DATA_DIR_STORAGE_KEY);
        if (raw && String(raw).trim()) return String(raw).trim();
      } catch (_) {}
      return getBiOutDir();
    }
    function persistBiDataDir(dir) {
      try {
        const next = String(dir || '').trim();
        if (next) globalThis.localStorage.setItem(BI_DATA_DIR_STORAGE_KEY, next);
      } catch (_) {}
    }
    function biDashboardFileName(now, kind, subject) {
      const pad = (n) => (n < 10 ? '0' + n : '' + n);
      const d = now || new Date();
      const spec = biAnalysisSpec(kind);
      const topic = safeNamePart(String(subject || '').trim());
      return spec.report + (topic ? '-' + topic : '') + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
        pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + '.html';
    }
    function parentFolderOf(path) {
      const raw = String(path || '').replace(/[\\\/]+$/, '');
      const cut = Math.max(raw.lastIndexOf('\\'), raw.lastIndexOf('/'));
      if (cut < 0) return '';
      if (cut === 0) return raw.slice(0, 1);
      // "C:\file.html" -> "C:\" (drive root), not the file itself.
      if (cut === 2 && /^[A-Za-z]:/.test(raw)) return raw.slice(0, 3);
      return raw.slice(0, cut);
    }

    // List the matching files of ONE folder (no recursion): HTML dashboards for
    // the "open" mode, report archives for the "generate" mode.
    // Which channel actually answered the last listing — shown in the UI so an
    // operator can tell a real directory read from the Session fallback.
    let LAST_LIST_CHANNEL = '';
    function lastListChannel() { return LAST_LIST_CHANNEL; }

    // Map a UI kind onto the Host API kind string ("json" is a client-side
    // extension: the Host API only knows html / archives).
    function patternKind(kind) {
      if (kind === 'json') return 'json';
      return kind === 'html' ? 'html' : 'archives';
    }

    async function listFilesInFolder(ctx, dir, kind) {
      const target = String(dir || '').trim();
      if (!target) throw new Error('请先指定文件夹路径');
      const wantHtml = kind === 'html';
      const apiKind = patternKind(kind);
      LAST_LIST_CHANNEL = '';
      const pattern = kind === 'json' ? /\.json$/i : (wantHtml ? /\.html?$/i : /\.(zip|rar|7z)$/i);
      const normalize = (entries) => (entries || [])
        .filter((entry) => entry && entry.path && pattern.test(String(entry.name || entry.path)))
        .map((entry) => ({
          name: String(entry.name || String(entry.path).split(/[\\\/]/).pop()),
          path: String(entry.path),
          size: typeof entry.size === 'number' ? formatFileSize(entry.size) : '',
          sizeBytes: typeof entry.size === 'number' ? entry.size : -1,
          mtime: Number(entry.mtime) || 0,
        }))
        .sort((a, b) => (b.mtime || 0) - (a.mtime || 0) || String(a.name).localeCompare(String(b.name)));
      const handle = t100FolderService();
      if (handle && handle.base === 'http') {
        LAST_LIST_CHANNEL = 'Host HTTP';
        return normalize(await httpList(target, apiKind, false));
      }
      if (handle && handle.service) {
        const method = kind === 'json' ? null : (wantHtml ? handle.service.listHtml : handle.service.listArchives);
        if (typeof method === 'function') {
          let listing = await method.call(handle.service, target);
          if (handle.base === 'remote' && listing && !Array.isArray(listing) && listing.value) listing = listing.value;
          // The Host Service returns a plain array; a Remote wrapper may nest it
          // under `.value` / `.entries`. Accept every shape instead of guessing.
          LAST_LIST_CHANNEL = 'Host 服务';
          if (Array.isArray(listing)) return normalize(listing);
          return normalize(listing && listing.entries);
        }
      }
      // Scope a listing through a Session created in the T100 folder itself:
      // this is the "工作空间" the operator set in the panel, and it is the only
      // way to read a folder outside the conversation's own workspace.
      const viaSession = await listViaWorkspaceSession(ctx, target, apiKind);
      if (viaSession) {
        LAST_LIST_CHANNEL = 'T100 工作空间';
        return normalize(viaSession);
      }
      // Directories outside the Session workspace cannot be listed by the
      // Remote API; a null answer means "channel declined", not "empty folder".
      const viaRemote = await listViaWorkspaceFiles(ctx, target, apiKind);
      if (viaRemote) {
        LAST_LIST_CHANNEL = '会话工作空间';
        return normalize(viaRemote);
      }
      // Some shells proxy their custom protocol onto the Host HTTP server; if
      // so a same-origin request works even though location.protocol is not
      // http(s). Cheap to try, and it fails fast when there is no proxy.
      try {
        const viaHttp = await httpList(target, apiKind, false);
        LAST_LIST_CHANNEL = '同源 HTTP';
        return normalize(viaHttp);
      } catch (_) { /* no proxy behind this protocol */ }
      // Last resort (plain browser only): parse the file:// folder index. On
      // the desktop shell this always fails, so the message must point at the
      // manual path input instead of asking for a restart.
      try {
        LAST_LIST_CHANNEL = 'file://';
        return normalize(await listViaFileUrl(target, false, 0));
      } catch (err) {
        const e = new Error(
          '无法列出文件夹 ' + target +
          '。当前界面协议为「' + String((typeof location !== 'undefined' && location.protocol) || '未知') + '」，' +
          '只支持读取完整文件路径：请在下方「文件完整路径」中直接填写该文件的绝对路径（例如 ' +
          withSep(target) + 'xxx.zip）。'
        );
        e.code = (err && err.code) || 'list-unavailable';
        throw e;
      }
    }

    function extractBiHtml(text) {
      const raw = String(text || '');
      const startMark = '<<<BI_HTML_START>>>';
      const endMark = '<<<BI_HTML_END>>>';
      const start = raw.indexOf(startMark);
      const end = raw.indexOf(endMark);
      if (start !== -1 && end > start) {
        const body = raw.slice(start + startMark.length, end).trim();
        if (body) return body;
      }
      return '';
    }

    // ---- BI 固定模板（本地填充渲染） ----
    const BI_TEMPLATES_DIR_STORAGE_KEY = '__T100_BI_TEMPLATES_DIR__';

    function getBiTemplatesDir() {
      try {
        const value = localStorage.getItem(BI_TEMPLATES_DIR_STORAGE_KEY);
        if (value && String(value).trim()) return String(value).trim();
      } catch (_) {}
      const home = getT100Home();
      return home ? joinDir(home, 'bi-templates') : '';
    }

    function persistBiTemplatesDir(dir) {
      try { localStorage.setItem(BI_TEMPLATES_DIR_STORAGE_KEY, String(dir || '').trim()); } catch (_) {}
    }

    async function listBiTemplates(ctx, dir) {
      const target = String(dir || '').trim();
      if (!target) return [];
      return await listFilesInFolder(ctx, target, 'html');
    }

    // 模板契约：优先替换一行 `var ROWS = [];`（占位数据数组，最稳），
    // 没有数据数组声明时才替换 `__BI_ROWS__` 标记。
    // 注意：模板里的空态提示文字本身也含 __BI_ROWS__，所以必须先认数据数组，
    // 否则会把数据填进提示文字、而 ROWS 仍是空数组（已踩过）。
    function fillBiTemplate(templateHtml, rows) {
      const text = String(templateHtml || '');
      const payload = JSON.stringify(rows || []).replace(/</g, '\\u003c');
      const decl = /((?:var|let|const)\s+ROWS\s*=\s*)\[\s*\]/;
      if (decl.test(text)) return text.replace(decl, function (_m, prefix) { return prefix + payload; });
      if (text.indexOf('__BI_ROWS__') >= 0) return text.replace('__BI_ROWS__', function () { return payload; });
      throw new Error('模板里缺少数据占位符：请保留一行 var ROWS = [];（或写入 __BI_ROWS__）。');
    }

    function biTinyBtn(label, onClick, title) {
      return h('button', {
        type: 'button', title: title || label, onClick,
        style: {
          border: '1px solid ' + T.borderL1, background: 'transparent', color: T.labelSecondary,
          borderRadius: 8, padding: '4px 7px', fontSize: 11, lineHeight: 1.3, cursor: 'pointer', fontFamily: FONT_STACK,
        },
      }, label);
    }

    // 左右两栏（左内容 + 右看板）通用：可拖拽、双击均分、放大、收起。
    function useBiPane(defaultWidth) {
      const [width, setWidth] = React.useState(defaultWidth || 560);
      const [rowWidth, setRowWidth] = React.useState(0);
      const [open, setOpen] = React.useState(true);
      const rowRef = React.useRef(null);
      const dragRef = React.useRef(null);

      React.useEffect(() => {
        const node = rowRef.current;
        if (!node) return undefined;
        const measure = () => setRowWidth(Math.max(0, node.clientWidth - 56));
        measure();
        if (typeof ResizeObserver !== 'function') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
      }, []);

      const row = rowWidth || 1200;
      const clamp = React.useCallback((w) => {
        const max = Math.max(320, row - 380 - 8);
        return Math.min(Math.max(280, Math.round(w)), max);
      }, [row]);

      const apply = (w) => setWidth(clamp(w));

      const startDrag = (ev) => {
        ev.preventDefault();
        dragRef.current = { startX: ev.clientX, startW: width };
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';
        const move = (e) => {
          const drag = dragRef.current;
          if (!drag) return;
          apply(drag.startW - (e.clientX - drag.startX));
        };
        const up = () => {
          dragRef.current = null;
          document.body.style.userSelect = '';
          document.body.style.cursor = '';
          window.removeEventListener('mousemove', move);
          window.removeEventListener('mouseup', up);
        };
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);
      };

      return {
        rowRef, width, open, setOpen, startDrag,
        widen: () => apply(row * 0.62),
        split: () => apply(row / 2),
      };
    }

    function BiResizer({ pane, title }) {
      if (!pane.open) return null;
      return h('div', {
        className: 't100-bi-resizer',
        title,
        onMouseDown: pane.startDrag,
        onDoubleClick: pane.split,
        style: { width: 8, flexShrink: 0, cursor: 'col-resize', alignSelf: 'stretch' },
      });
    }

    function BiPane({ pane, title, name, html, emptyTitle, emptyLines }) {
      if (!pane.open) {
        return h('div', { style: { width: 44, flexShrink: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 10 } },
          h('button', {
            type: 'button', className: 't100-btn-secondary', title: '展开' + title,
            onClick: () => pane.setOpen(true),
            style: { padding: '6px 8px', fontSize: 12, borderRadius: 8, writingMode: 'vertical-rl' },
          }, '« ' + title));
      }
      return h('div', { style: { width: pane.width, minWidth: 280, flexShrink: 0, alignSelf: 'stretch', display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
          h('span', { style: { fontSize: 14, fontWeight: 600, color: T.labelPrimary } }, title),
          h('span', { style: { flex: 1, minWidth: 0, fontSize: 12, color: T.labelSecondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, name || ''),
          h('button', { type: 'button', className: 't100-btn-secondary', title: '放大到整个右侧', onClick: pane.widen, style: { padding: '4px 10px', fontSize: 12, borderRadius: 8 } }, '⤢'),
          h('button', { type: 'button', className: 't100-btn-secondary', title: '收起', onClick: () => pane.setOpen(false), style: { padding: '4px 10px', fontSize: 12, borderRadius: 8 } }, '»')
        ),
        html
          ? h('iframe', {
              title: name || title, srcDoc: html, sandbox: 'allow-scripts',
              style: { flex: '1 1 auto', width: '100%', minHeight: 460, border: '1px solid ' + T.borderL1, borderRadius: 12, background: '#fff' },
            })
          : h('div', {
              className: 't100-card',
              style: { flex: '1 1 auto', minHeight: 460, alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: T.labelSecondary, fontSize: 12.5, lineHeight: 1.9 },
            },
              h('div', { style: { fontWeight: 600, color: T.labelPrimary, fontSize: 13 } }, emptyTitle),
              (emptyLines || []).map((line, i) => h('div', { key: String(i) }, line))
            )
      );
    }

    // ============ Tab: 报表BI看板（选已生成报告 → 加载显示） ============
    function Cinq008BiTab({ ctx }) {
      const pane = useBiPane(520);
      const [reportDir, setReportDir] = React.useState(() => getBiOutDir());
      const [reportFile, setReportFile] = React.useState('');
      const [html, setHtml] = React.useState('');
      const [activeName, setActiveName] = React.useState('');
      const [status, setStatus] = React.useState(null);
      const [loading, setLoading] = React.useState(false);
      const [srcDir, setSrcDir] = React.useState(() => getStoredDir(CINQ_DL_DIR_KEY, t100DownloadsDir()));
      const [srcFile, setSrcFile] = React.useState('');
      const [subject, setSubject] = React.useState('');
      const genJob = useJob(JOB_KINDS.biGenerate);
      const genRunning = !!genJob.running;
      const genElapsed = useJobElapsed(genJob.running, genJob.startedAt);
      const seenGenSeq = React.useRef(0);
      const [generated, setGenerated] = React.useState([]);
      const [loadingGenerated, setLoadingGenerated] = React.useState(false);
      const [dashFoldersDraft, setDashFoldersDraft] = React.useState(() => getDashDirs().join('\n'));
      const [dashRecurse, setDashRecurse] = React.useState(() => getDashRecurse());
      const [foldersSaving, setFoldersSaving] = React.useState(false);
      const [scanErrors, setScanErrors] = React.useState([]);

      const reloadDashboards = React.useCallback(async () => {
        setLoadingGenerated(true);
        try {
          const rows = await scanGeneratedDashboards(ctx);
          setGenerated(rows || []);
          setScanErrors((rows && rows.errors) || []);
        } catch (err) {
          setScanErrors([String((err && err.message) || err)]);
        } finally {
          setLoadingGenerated(false);
        }
      }, [ctx]);

      React.useEffect(() => { reloadDashboards(); }, [reloadDashboards]);

      const openTarget = async (target, name) => {
        const path = String(target || '').trim();
        if (!path) {
          setStatus({ type: 'error', text: '先选择一份已生成的 HTML 报告。' });
          return;
        }
        setLoading(true);
        setStatus({ type: 'info', text: '正在读取 HTML…' });
        try {
          const handle = await loadHtmlFile(ctx, path);
          const text = (handle && handle.html) || '';
          if (!text) throw new Error('这个文件里没有可显示的内容。');
          setHtml(text);
          setActiveName(name || path.replace(/^.*[\\/]/, ''));
          setReportFile(path);
          pane.setOpen(true);
          setStatus({ type: 'success', text: '已加载：' + (name || path) });
        } catch (err) {
          setStatus({ type: 'error', text: '读取失败：' + String((err && err.message) || err) });
        } finally {
          setLoading(false);
        }
      };

      const produceReport = () => {
        const path = String(srcFile || '').trim();
        if (!path) {
          setStatus({ type: 'error', text: '先选一个附件（.zip / .rar / .7z）再产生报告。' });
          return;
        }
        if (genRunning) return;
        startBiGenerateJob({
          runInPage: makeInPageRunner(ctx),
          srcPath: path,
          subject,
          outDir: getBiOutDir(),
          analysisKind: getBiAnalysisKind(),
        });
        setStatus({ type: 'info', text: '已提交：正在分析并生成报告，切到别的页签也会继续。' });
      };

      // The generation is a module-level job: switching tabs neither cancels it
      // nor loses its result, and the finished report is loaded right here.
      React.useEffect(() => {
        if (genJob.running || !genJob.seq || genJob.seq === seenGenSeq.current) return;
        seenGenSeq.current = genJob.seq;
        if (genJob.error) {
          setStatus({ type: 'error', text: '生成失败：' + genJob.error });
          return;
        }
        const data = genJob.data || {};
        setStatus({ type: 'success', text: '已生成报告：' + (data.outPath || data.outName || '') });
        reloadDashboards();
        if (data.outPath) {
          setReportFile(data.outPath);
          if (data.html) {
            setHtml(data.html);
            setActiveName(data.outName || String(data.outPath).replace(/^.*[\\/]/, ''));
            pane.setOpen(true);
          } else {
            openTarget(data.outPath, data.outName);
          }
        }
      }, [genJob.seq, genJob.running]);

      const applyFolders = async () => {
        setFoldersSaving(true);
        try {
          setDashDirs(String(dashFoldersDraft || '').split('\n'));
          await reloadDashboards();
          setStatus({ type: 'success', text: '扫描目录已更新。' });
        } catch (err) {
          setStatus({ type: 'error', text: '应用失败：' + String((err && err.message) || err) });
        } finally {
          setFoldersSaving(false);
        }
      };

      const resetFolders = async () => {
        setFoldersSaving(true);
        try {
          setDashDirs(defaultDashDirs());
          setDashFoldersDraft(getDashDirs().join('\n'));
          await reloadDashboards();
        } finally {
          setFoldersSaving(false);
        }
      };

      const downloadsOnly = async () => {
        setFoldersSaving(true);
        try {
          setDashDirs([t100DownloadsDir()]);
          setDashFoldersDraft(getDashDirs().join('\n'));
          await reloadDashboards();
        } finally {
          setFoldersSaving(false);
        }
      };

      const changeRecurse = async (next) => {
        setDashRecurse(!!next);
        await reloadDashboards();
      };

      return h('div', { ref: pane.rowRef, style: { display: 'flex', alignItems: 'stretch', padding: '24px 28px', boxSizing: 'border-box', minHeight: '100%' } },
        h('div', { style: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16, paddingRight: pane.open ? 16 : 8 } },
          h(PageHeader, {
            title: '报表BI看板',
            subtitle: '1 扫描目录、选附件、写分析重点 → 产生报告；2 选已生成的 HTML 报告 → 加载到右侧。',
            breadcrumb: '资料信息 › 报表信息 › cinq008资料获取',
          }),
          h('div', { style: { fontWeight: 600, fontSize: '14px', color: T.labelPrimary } }, '1 扫描目录、选择附件、分析重点 → 产生报告'),
          h('div', { className: 't100-card' },
            h(DirPicker, {
              ctx,
              label: '扫描目录（本地已下载的 cinq008 报表压缩包）',
              value: srcDir,
              onChange: (next) => { setSrcDir(next); setStoredDir(CINQ_DL_DIR_KEY, next); },
              mode: 'archives',
              onPickFile: (path) => { setSrcFile(path); setStatus({ type: 'info', text: '已选附件：' + path }); },
              disabled: genRunning,
            }),
            h('div', { style: { fontSize: 11.5, color: T.labelSecondary, lineHeight: 1.6, wordBreak: 'break-all' } },
              srcFile ? ('已选附件：' + srcFile) : '还没选附件：点上面的「扫描」，再点文件名即可选中。'),
            h(Field, { label: '分析重点（可选）' },
              h('textarea', {
                value: subject,
                rows: 3,
                spellCheck: false,
                placeholder: '如：库存异常料件、未交订单跟进…',
                onChange: (e) => setSubject(e.target.value),
                style: { width: '100%', boxSizing: 'border-box', resize: 'vertical', background: T.inputFill, color: T.inputText, border: '1px solid ' + T.borderL1, borderRadius: 8, padding: '7px 8px', fontFamily: FONT_STACK, fontSize: 12, lineHeight: '1.6' },
              })),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
              h(Button, { onClick: produceReport, disabled: genRunning }, genRunning ? '生成中…' : '产生报告'),
              h('span', { style: { fontSize: 11.5, color: T.labelSecondary, flex: 1, minWidth: 0, wordBreak: 'break-all' } },
                '报告写入 ' + getBiOutDir() + '，生成完自动加载到右侧')
            ),
            genRunning
              ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: T.labelSecondary } },
                    h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      genJob.message || '正在分析并生成报告…'),
                    h('span', { style: { fontVariantNumeric: 'tabular-nums', color: T.idle } }, formatElapsed(genElapsed))),
                  h(ProgressBar, { height: 4 }))
              : null,
            h(JobCard, { job: genJob, elapsedMs: genElapsed, title: '正在分析并生成报告…', showResult: false }),
            status ? h(StatusBanner, { status }) : null
          ),
          h('div', { style: { fontWeight: 600, fontSize: '14px', color: T.labelPrimary } }, '2 选择已生成的报告'),
          h('div', { className: 't100-card' },
            h(DirPicker, {
              ctx,
              label: '报告文件夹（点「扫描」后可点文件名直接选中）',
              value: reportDir,
              onChange: (next) => { setReportDir(next); persistBiOutDir(next); },
              mode: 'html',
              onPickFile: (path) => { setReportFile(path); setStatus({ type: 'info', text: '已选中：' + path }); },
              disabled: loading,
            }),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
              h(Button, { onClick: () => openTarget(reportFile), disabled: loading }, loading ? '加载中…' : '加载到右侧'),
              h('span', { style: { fontSize: 11.5, color: T.labelSecondary, wordBreak: 'break-all', flex: 1, minWidth: 0 } }, reportFile || '（还没有选中文件）')
            )
          ),
          h('div', { className: 't100-card' },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
              h('div', { style: { flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: T.labelPrimary } },
                '已生成报告',
                h('span', { style: { marginLeft: 6, fontSize: 11, fontWeight: 500, color: T.labelSecondary } }, '(' + generated.length + ')')
              ),
              biTinyBtn(loadingGenerated ? '扫描中…' : '重新扫描', () => reloadDashboards()),
              biTinyBtn(pane.open ? '收起内容' : '展开内容', () => pane.setOpen(!pane.open))
            ),
            h('div', { className: 't100-bi-sidebar-list', style: { maxHeight: 360, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, margin: '0 -4px', padding: '0 4px' } },
              generated.length === 0
                ? h('div', { style: { padding: '10px 4px', fontSize: 12, lineHeight: '1.7', color: T.labelSecondary } },
                    loadingGenerated ? '正在扫描已生成的报告…' : '还没有扫到报告。把报告放进上面的文件夹，再点「重新扫描」。')
                : generated.map((item) => {
                    const key = String(item.path || item.name);
                    const active = reportFile === key;
                    const meta = item.size || (item.sizeBytes > 0 ? formatFileSize(item.sizeBytes) : '');
                    return h('button', {
                      key, type: 'button', title: item.path,
                      onClick: () => openTarget(item.path, item.name),
                      style: {
                        display: 'block', width: '100%', textAlign: 'left', padding: '9px 10px',
                        borderRadius: 10, border: '1px solid ' + (active ? T.ringSoft : 'transparent'),
                        background: active ? T.brandSoft : 'transparent',
                        color: active ? T.brand : T.labelPrimary,
                        cursor: 'pointer', fontFamily: FONT_STACK, lineHeight: '1.45',
                      },
                    },
                      h('div', { style: { fontSize: 12.5, fontWeight: 600, wordBreak: 'break-all' } }, item.name),
                      h('div', { style: { marginTop: 2, fontSize: 11, color: T.labelSecondary, wordBreak: 'break-all' } }, meta || '报告')
                    );
                  })
            )
          ),
          h('details', { style: { borderTop: '1px solid ' + T.borderL1, paddingTop: 12 } },
            h('summary', { style: { cursor: 'pointer', fontSize: 12, color: T.labelSecondary } }, '报告列表的扫描目录设置'),
            h('div', { style: { fontSize: 11.5, lineHeight: 1.6, color: T.labelSecondary, margin: '10px 0 6px' } },
              '每行一个目录，用于自动收集报告；默认包含 ' + getT100Home() + '、downloads 与 ' + getBiOutDir() + '。'),
            h('textarea', {
              value: dashFoldersDraft,
              onChange: (e) => setDashFoldersDraft(e.target.value),
              rows: 4, spellCheck: false,
              style: { width: '100%', boxSizing: 'border-box', resize: 'vertical', background: T.inputFill, color: T.inputText, border: '1px solid ' + T.borderL1, borderRadius: 8, padding: '7px 8px', fontFamily: 'Consolas, monospace', fontSize: 11, lineHeight: '1.5' },
            }),
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 11.5, color: T.labelSecondary, cursor: 'pointer' } },
              h('input', { type: 'checkbox', checked: dashRecurse, onChange: (e) => changeRecurse(!!e.target.checked) }),
              '递归扫描子目录'
            ),
            h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 } },
              biTinyBtn('应用并扫描', applyFolders),
              biTinyBtn('恢复默认', resetFolders),
              biTinyBtn('只看 downloads', downloadsOnly)
            ),
            scanErrors.length > 0
              ? h('div', { style: { marginTop: 8, fontSize: 11, lineHeight: 1.5, color: T.labelSecondary, whiteSpace: 'pre-wrap', wordBreak: 'break-all' } }, '未能扫描：' + scanErrors.slice(0, 2).join('；'))
              : null
          )
        ),
        h(BiResizer, { pane, title: '左右拖动调整报告宽度；双击均分' }),
        h(BiPane, {
          pane,
          title: '② 已生成报告内容',
          name: activeName || '选择报告后在这里显示',
          html,
          emptyTitle: '还没有加载报告',
          emptyLines: ['在左侧选择一份已生成的 HTML 报告，点「加载到右侧」。', '报告目录默认是 ' + getBiOutDir() + '。'],
        })
      );
    }

    // ============ Panel Icon ============
    function T100Icon({ size }) {
      return h('svg', {
        viewBox: '0 0 64 64', width: size, height: size,
        'aria-hidden': true,
        style: { display: 'block', pointerEvents: 'none' },
      },
        h('defs', null,
          h('linearGradient', { id: 't100-icon-grad', x1: '0', y1: '0', x2: '0', y2: '1' },
            h('stop', { offset: '0%', stopColor: '#4a8dff' }),
            h('stop', { offset: '100%', stopColor: '#1e5fe0' })
          )
        ),
        h('rect', { width: 64, height: 64, rx: 14, fill: 'url(#t100-icon-grad)' }),
        h('path', {
          d: 'M16 22h32M16 32h20M16 42h26',
          stroke: '#fff', strokeWidth: 5, strokeLinecap: 'round', fill: 'none',
        })
      );
    }

    // ============ Tab registry: nav leaf id -> tab components ============
    // ============ Tab: 定向BI（定向分析 + 看板加载，一条流水线） ============
    // One flow on one page: analyse the cinq008 report with a fixed BI template,
    // the analysis writes a JSON data file next to the report, and step ② loads
    // that JSON and renders the dashboard locally. The same two steps remain
    // available on their own tabs (报表分析 / 报表BI看板) for ad-hoc work.
    // ============ Tab: 定向BI（定向分析 → 选固定模板 → 本地渲染） ============
    function DirectionalBiTab({ ctx }) {
      const analysisJob = useJob(JOB_KINDS.cinqAnalysis);
      const pane = useBiPane(640);
      const [templateDir, setTemplateDir] = React.useState(() => getBiTemplatesDir());
      const [templateFile, setTemplateFile] = React.useState('');
      const [templateNote, setTemplateNote] = React.useState('');
      const [data, setData] = React.useState({ rows: [], path: '' });
      const [dataNote, setDataNote] = React.useState('');
      const [dataDir, setDataDir] = React.useState(() => getBiDataDir());
      const [dataFile, setDataFile] = React.useState('');
      const [dataFiles, setDataFiles] = React.useState([]);
      const [dataLoading, setDataLoading] = React.useState(false);
      const [manualDataPath, setManualDataPath] = React.useState('');
      const [rendering, setRendering] = React.useState(false);
      const [status, setStatus] = React.useState(null);
      const [content, setContent] = React.useState({ html: '', name: '' });

      const refreshTemplates = React.useCallback(async () => {
        const dir = String(templateDir || '').trim();
        if (!dir) { setTemplateNote('先填模板文件夹。'); return; }
        try {
          const items = await listBiTemplates(ctx, dir);
          setTemplateNote(items.length ? ('共 ' + items.length + ' 个模板，点文件名选择。') : '这个文件夹里没有 .html 模板文件。');
        } catch (err) {
          setTemplateNote('读不到模板清单：' + String((err && err.message) || err));
        }
      }, [ctx, templateDir]);

      React.useEffect(() => { refreshTemplates(); }, [refreshTemplates]);

      const loadData = React.useCallback(async () => {
        const kind = getBiAnalysisKind();
        setDataLoading(true);
        try {
          const loaded = await loadAnalysisRows(ctx, dataDir, kind, dataFile);
          setData({ rows: loaded.raw, path: loaded.path });
          setDataNote('已加载 ' + loaded.raw.length + ' 行（' + loaded.path + '）');
        } catch (err) {
          setData({ rows: [], path: '' });
          setDataNote('没有读到分析数据：' + String((err && err.message) || err));
        } finally {
          setDataLoading(false);
        }
      }, [ctx, dataDir, dataFile]);

      React.useEffect(() => { loadData(); }, [loadData, analysisJob.seq]);

      const refreshDataFiles = React.useCallback(async () => {
        const dir = String(dataDir || '').trim();
        if (!dir) { setDataFiles([]); return; }
        try {
          const items = await listWithCache(ctx, dir, 'json');
          setDataFiles(items);
        } catch (_) {
          setDataFiles([]);
        }
      }, [ctx, dataDir]);

      React.useEffect(() => { refreshDataFiles(); }, [refreshDataFiles]);

      const render = async () => {
        const spec = biAnalysisSpec(getBiAnalysisKind());
        let rows = [];
        try { rows = applyBiFieldMap(data.rows || [], getBiFieldMap()); } catch (_) { rows = data.rows || []; }
        if (!rows.length) {
          setStatus({ type: 'error', text: '还没有可渲染的数据：先在 ① 选报表并跑一次定向分析（会写出 JSON）。' });
          return;
        }
        setRendering(true);
        try {
          const target = String(templateFile || '').trim();
          let outHtml = '';
          let name = spec.report;
          if (target) {
            const handle = await loadHtmlFile(ctx, target);
            const text = (handle && handle.html) || '';
            if (!text) throw new Error('模板文件是空的：' + target);
            outHtml = fillBiTemplate(text, rows);
            name = target.replace(/^.*[\\/]/, '');
          } else {
            outHtml = buildBiHtmlFromRows(spec, rows, spec.report);
            name = spec.report + '（内置模板）';
          }
          setContent({ html: outHtml, name });
          pane.setOpen(true);
          setStatus({ type: 'success', text: '已用「' + name + '」本地渲染 ' + rows.length + ' 行数据（不占会话）。' });
        } catch (err) {
          setStatus({ type: 'error', text: '渲染失败：' + String((err && err.message) || err) });
        } finally {
          setRendering(false);
        }
      };

      return h('div', { style: { padding: '24px 28px', boxSizing: 'border-box' } },
        h(PageHeader, {
          title: '定向BI',
          subtitle: '① 选报表 + 定向分析（写出 JSON）→ ② 选固定模板并本地渲染 → ③ 看板显示在右侧。'
            + (hasT100Home() ? ('模板在 ' + getBiTemplatesDir() + '（可留空，留空用内置模板）。') : '先点面板顶部「更改」设置 T100 工作空间。'),
          breadcrumb: '资料信息 › 报表信息 › cinq008资料获取',
        }),
        h('div', { style: { height: '16px' } }),
        h('div', { ref: pane.rowRef, style: { display: 'flex', alignItems: 'stretch', gap: 0 } },
          h('div', { style: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14, paddingRight: pane.open ? 16 : 8 } },
            h(Cinq008AnalysisTab, { ctx, embedded: true, directional: true }),
            h('div', { style: { fontWeight: 600, fontSize: '14px', color: T.labelPrimary } }, '② 选模板并本地渲染'),
            h('div', { className: 't100-card' },
              h(DirPicker, {
                ctx,
                label: '分析结果文件夹（定向分析写出的 JSON 就在这里；换目录会自动重新加载）',
                value: dataDir,
                onChange: (next) => { setDataDir(next); persistBiDataDir(next); setDataFile(''); },
                mode: 'dir',
                disabled: rendering,
              }),
              h(Field, { label: '加载哪个分析结果文件（默认自动：按模板优先，否则该目录里最新的 .json）' },
                h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
                  h('select', {
                    className: 't100-select',
                    value: dataFile,
                    disabled: rendering || dataLoading,
                    onChange: (e) => setDataFile(e.target.value),
                  },
                    h('option', { value: '' }, '自动选择'),
                    dataFiles.map((item) => h('option', { key: item.path, value: item.path }, item.name))
                  ),
                  biTinyBtn('刷新文件', refreshDataFiles),
                  biTinyBtn(dataLoading ? '读取中…' : '重新加载数据', loadData)
                )
              ),
              h(Field, { label: '或直接填分析结果的完整路径（桌面端列目录失败时用这个）' },
                h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
                  h(Input, {
                    value: manualDataPath,
                    placeholder: joinDir(getBiDataDir(), 'analysis-supplier-xxx.json'),
                    disabled: rendering,
                    onChange: (next) => setManualDataPath(next),
                  }),
                  biTinyBtn('使用此路径', () => setDataFile(String(manualDataPath || '').trim()))
                )
              ),
              h(DirPicker, {
                ctx,
                label: '模板文件夹（固定 HTML 模板，内含 __BI_ROWS__ 占位符）',
                value: templateDir,
                onChange: (next) => { setTemplateDir(next); persistBiTemplatesDir(next); },
                mode: 'html',
                onPickFile: (path) => { setTemplateFile(path); setStatus({ type: 'info', text: '已选模板：' + path }); },
                disabled: rendering,
              }),
              h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
                h(Button, { onClick: render, disabled: rendering }, rendering ? '渲染中…' : '渲染到右侧'),
                biTinyBtn('刷新模板', refreshTemplates),
                h('span', { style: { fontSize: 11.5, color: T.labelSecondary, flex: 1, minWidth: 0, wordBreak: 'break-all' } },
                  templateFile ? ('已选：' + templateFile) : '未选模板时用内置模板渲染')
              ),
              h('div', { style: { fontSize: 11.5, color: T.labelSecondary, lineHeight: 1.6 } }, templateNote),
              h('div', { style: { fontSize: 11.5, color: data.rows.length ? T.success : T.labelSecondary, lineHeight: 1.6 } }, dataNote),
              status ? h(StatusBanner, { status }) : null
            )
          ),
          h(BiResizer, { pane, title: '左右拖动调整看板宽度；双击均分' }),
          h(BiPane, {
            pane,
            title: '③ 看板内容',
            name: content.name || '渲染后在这里显示',
            html: content.html,
            emptyTitle: '还没有看板内容',
            emptyLines: ['① 选报表并定向分析 → ② 选模板并点「渲染到右侧」。', '渲染是纯本地的：同一份 JSON 换不同模板就能出不同看板。'],
          })
        )
      );
    }

    // 报表分析 tab: generic analysis only — the directional options moved to
    // the 定向BI tab, which pairs them with the dashboard loader.
    function AnalysisOnlyTab({ ctx }) {
      return h(Cinq008AnalysisTab, { ctx, directional: false });
    }

    // ============ Tab registry ============
    const TAB_COMPONENTS = {
      'attachment-query': AttachmentQueryTab,
      'attachment-download': AttachmentDownloadTab,
      'cinq008-query': Cinq008DownloadTab,
      'cinq008-analysis': AnalysisOnlyTab,
      'cinq008-directional': DirectionalBiTab,
      'cinq008-bi': Cinq008BiTab,
    };

    // ============ Main Panel ============
    // Compact "still running" pill for the panel header: visible from any tab,
    // click jumps back to the download tab.
    // One header pill per running job: label + elapsed clock + mini bar.
    // Clicking it jumps back to the tab that owns the job.
    function jobLabel(kind) {
      if (JOB_LABELS[kind]) return JOB_LABELS[kind];
      if (String(kind).indexOf(DIR_SCAN_PREFIX) === 0) return '列目录';
      return kind;
    }

    function JobChip({ kind, onOpen }) {
      const job = useJob(kind);
      const elapsedMs = useJobElapsed(job.running, job.startedAt);
      if (!job.running) return null;
      return h('button', {
        type: 'button',
        onClick: onOpen,
        title: '点击回到「' + jobLabel(kind) + '」查看进度',
        style: {
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '4px 10px', borderRadius: '999px', cursor: 'pointer',
          border: '1px solid ' + T.borderL1, background: T.brandSoft, color: T.labelPrimary,
          fontSize: '11.5px', whiteSpace: 'nowrap',
        },
      },
        h('span', { style: { width: '6px', height: '6px', borderRadius: '50%', background: T.brand, flexShrink: 0 } }),
        h('span', null, jobLabel(kind) + ' ' + formatElapsed(elapsedMs)),
        h('span', { style: { width: '56px', display: 'flex' } }, h(ProgressBar, { height: '4px', label: jobLabel(kind) }))
      );
    }

    function JobChips({ onOpen }) {
      // Re-render whenever any job changes so folder listings appear too.
      useJobsTick();
      const extra = [];
      JOBS.forEach((job, kind) => {
        if (kind.indexOf(DIR_SCAN_PREFIX) !== 0) return;
        if (job.running) extra.push(kind);
      });
      return h(React.Fragment, null,
        JOB_CHIP_ORDER.map((kind) => h(JobChip, { key: kind, kind, onOpen: () => onOpen(kind) })),
        extra.map((kind) => h(JobChip, { key: kind, kind, onOpen: () => onOpen(kind) }))
      );
    }

    function T100Panel({ ctx }) {
      const [expanded, setExpanded] = React.useState(new Set(['material-info', 'material-data', 'report-info']));
      // activeNav = leaf node id (e.g. 'attachment-fetch'); activeTab = tab id within that nav
      const [activeNav, setActiveNav] = React.useState('attachment-fetch');
      const [activeTab, setActiveTab] = React.useState('attachment-query');
      const [wsRev, setWsRev] = React.useState(0);

      const toggle = React.useCallback((id) => {
        setExpanded((prev) => {
          const next = new Set(prev);
          if (next.has(id)) { next.delete(id); } else { next.add(id); }
          return next;
        });
      }, []);

      // Find the active leaf node + its tabs
      const activeLeaf = React.useMemo(() => {
        for (const group of NAV_TREE) {
          for (const sub of group.children || []) {
            for (const leaf of sub.children || []) {
              if (leaf.id === activeNav) return leaf;
            }
          }
        }
        return null;
      }, [activeNav]);

      const selectNav = React.useCallback((leaf) => {
        setActiveNav(leaf.id);
        // Reset to the first tab of the newly selected nav group
        if (leaf.tabs && leaf.tabs.length > 0) setActiveTab(leaf.tabs[0].id);
      }, []);

      const renderNavNode = React.useCallback((node, depth) => {
        if (depth === undefined) depth = 0;
        const hasChildren = node.children && node.children.length > 0;
        const isLeaf = !hasChildren;
        const isExpanded = expanded.has(node.id);
        const isActive = isLeaf && node.id === activeNav;

        return h('div', { key: node.id },
          h('button', {
            type: 'button',
            className: 't100-navrow' + (hasChildren && !isLeaf ? ' t100-navgroup' : ''),
            'data-active': isActive ? 'true' : 'false',
            'aria-expanded': hasChildren ? isExpanded : undefined,
            onClick: () => {
              if (hasChildren) {
                toggle(node.id);
              } else {
                selectNav(node);
              }
            },
            style: { marginLeft: depth > 0 ? '10px' : '0' },
          },
            hasChildren
              ? h(Chevron, { open: isExpanded })
              : h('span', { style: { width: '11px', flexShrink: 0 } }),
            node.label
          ),
          hasChildren && isExpanded && node.children.map((child) => renderNavNode(child, depth + 1))
        );
      }, [expanded, activeNav, toggle, selectNav]);

      // Tab bar for the active nav group
      const tabCount = activeLeaf && activeLeaf.tabs ? activeLeaf.tabs.length : 0;
      const TabContent = activeTab ? TAB_COMPONENTS[activeTab] : null;

      return h('div', {
        className: 't100-root',
        style: {
          display: 'flex',
          height: '100%',
          backgroundColor: T.bgBase,
          color: T.labelPrimary,
        },
      },
        // Left navigation column — frosted sidebar
        h('div', {
          className: 't100-sidebar',
          style: {
            width: '224px',
            borderRight: `1px solid ${T.borderL1}`,
            padding: '16px 10px',
            overflowY: 'auto',
            flexShrink: 0,
          },
        },
          h('div', {
            style: {
              padding: '2px 10px 12px',
              fontSize: '11px',
              fontWeight: 700,
              color: T.idle,
              textTransform: 'uppercase',
              letterSpacing: '.8px',
            },
          }, '功能导航'),
          NAV_TREE.map((node) => renderNavNode(node))
        ),
        // Right content: header + segmented tabs + body
        h('div', {
          style: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 },
        },
          // Header: which nav group is active
          h('div', {
            style: {
              padding: '20px 28px 0',
              display: 'flex',
              alignItems: 'baseline',
              gap: '10px',
              flexWrap: 'wrap',
            },
          },
            h('span', {
              style: {
                fontSize: '17px', fontWeight: 700,
                letterSpacing: '-.2px', color: T.labelPrimary,
              },
            }, activeLeaf ? activeLeaf.label : 'T100资料平台'),
            activeLeaf && h('span', { style: { fontSize: '12px', color: T.idle } },
              '资料信息 › 料件资料 › ' + activeLeaf.label),
            h(WorkspaceBar, { ctx, onChange: () => setWsRev((v) => v + 1) }),
            h(JobChips, {
              onOpen: (kind) => {
                const target = JOB_TARGETS[kind];
                if (!target) return;
                setExpanded((prev) => {
                  const next = new Set(prev);
                  (target.groups || []).forEach((g) => next.add(g));
                  return next;
                });
                setActiveNav(target.nav);
                setActiveTab(target.tab);
              },
            })
          ),
          // Segmented control — grouped per navigation node
          tabCount > 1 && h('div', {
            style: {
              padding: '14px 28px 0',
              borderBottom: `1px solid ${T.borderL1}`,
            },
          },
            h('div', { className: 't100-seg', role: 'tablist' },
              activeLeaf.tabs.map((tab) => {
                const active = tab.id === activeTab;
                return h('button', {
                  key: tab.id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': active,
                  'data-active': active ? 'true' : 'false',
                  className: 't100-seg-item',
                  onClick: () => setActiveTab(tab.id),
                }, tab.label);
              })
            )
          ),
          // Single tab: no tab bar, just the separator
          tabCount <= 1 && h('div', { style: { borderBottom: `1px solid ${T.borderL1}`, marginTop: '14px' } }),
          // Body
          h('div', { style: { flex: 1, overflowY: 'auto' } },
            TabContent ? h(TabContent, { ctx, key: activeTab + ':' + wsRev }) : null
          )
        )
      );
    }

    // ============ Plugin Entry ============
    const PANEL_ID = 't100-platform';
    // One-time fix-up for browsers that still store the plugin repo as the
    // T100 workspace.
    migrateStaleT100Home();

    return {
      inject: ['slots', 'layout', 'sessions', 'remote', 'remote.workspaceFiles'],
      apply(ctx) {
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 5,
            label: () => 'T100资料平台',
          },
          T100Icon
        ));

        ctx.slots.inject('main', () => ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
          },
          () => h(T100Panel, { ctx })
        ));
      },
    };
  },
});