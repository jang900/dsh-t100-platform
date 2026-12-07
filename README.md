# T100 资料平台（dsh-t100-platform）

DeepSeek Harness 面板插件：把 T100 的料件附件查询/下载、cinq008 报表获取与分析、报表 BI 看板放进一个侧边面板。

## 功能

| 页签 | 作用 |
| --- | --- |
| 资料信息 › 附件查询 | 按料号查询 IMAA 附件档挂接的附件 |
| 资料信息 › 附件下载 | 批量下载料号附件（压缩包），目录可改、可加子目录、最近目录一键切 |
| 报表信息 › cinq008 附件下载 | 按报表代码 + 批次号查询/下载 cinq008 报表压缩包；目录可改并记住，带进度条，**切换页签不中断**，侧栏顶部有迷你进度药丸；展开清单可逐个删除旧压缩包 |
| 报表信息 › 报表分析 | 选一个已下载的压缩包（目录可改；也可直接用目录里最新的），让 agent 解压读 CSV 做通用分析（只给结论、不写数据文件）；展开清单可删除 |
| 报表信息 › 定向BI | **左右布局**：左侧 ① 选报表 + 定向分析（料件/供应商，结论外把全量明细写成 `analysis-*.json`）② 选固定模板并**本地渲染** ③ 右侧看板内容实时显示（拖中间线调宽、双击均分、`⤢` 放大、`»` 收起） |
| 报表信息 › 报表 BI 看板 | 只做「选择已生成的 HTML 报告 → 加载到右侧」；报告目录可自选（默认 `<T100 工作空间>\bi-reports`），右侧内容栏可拖拽调宽 / 收起 / 双击均分 |

**定向分析 → 模板 → 本地渲染（1.4.4 起）**：

1. 新页签「定向BI」把三步放在同一页：① 选报表并定向分析（可选 **料件分析** 或 **供应商分析**），会把全量明细写成 `analysis-<kind>-<版号>-<版次>-<时间戳>.json`（字段 `code/name/spec/supplier/supplierId/qty/amount/stock/date`），文件写到「分析内容文件夹」（默认 `<T100 工作空间>\bi-reports`）。
2. ② 选分析结果 + 选模板并**本地渲染**：先指定「分析结果文件夹」（默认 `<T100 工作空间>\bi-reports`），可挑具体的 `analysis-*.json`（默认自动：优先当前模板对应的文件，否则取该目录里最新的），也可直接粘贴 JSON 的完整路径；再选模板并点「渲染到右侧」。模板是固定的独立 HTML 文件，放在模板文件夹（默认 `<T100 工作空间>\bi-templates`，随插件附送「料件分析报告.html」「供应商分析报告.html」两份）。插件读取模板、把数据填进占位符后直接显示，**不占会话、瞬时完成**。
3. 不选模板时用插件内置模板渲染。同一份 JSON 可以换不同模板反复渲染，后面加模板只需往文件夹里放新的 HTML 文件。

**模板契约**：模板里放 `__BI_ROWS__` 占位符（推荐），或保留一行 `var ROWS = [];`，插件会把该处替换成数据数组。

- 顶部五个下拉筛选：料件（料号 · 品名）、品名、规格型号、供应商简称、供应商 ID，每个都含「全部」；选中料件自动带出品名与规格，选中供应商自动带出 ID；
- 筛选是纯前端实时过滤（数据整体内嵌），不发网络请求，改一个选项 KPI / 两张 SVG 图 / 明细表同时刷新；
- 明细表超过 50 行只做分页显示，内嵌数据仍是全量。

这样数据加载完全在本地完成：同样一份 `analysis-*.json` 可以反复换模板重新出报告，不需要再让会话跑一遍。

面板实现方式：左列是功能导航，右侧是页签正文；页签里的按钮不做业务，而是把一段结构化提示词投给当前会话，由会话里的 agent 调用 MCP 工具完成。

## 环境要求

1. **DSH**（桌面版或 `dsh web`）——面板与宿主路由依赖 DSH 的插件机制。
2. **T100 MCP 服务**——本插件不自带工具，必须另外配置提供 `t100_*` 工具的 MCP Server（本机验证时是 `http://10.10.2.51:8231/mcp`，内网地址，项目级连接）。缺它时页签里的「查询/下载/读 CSV/生成看板」都会失败，但页签本身能正常打开。

## 安装

```
# 目录安装（开发态）
plugin_manager install_bundle target=<插件目录>

# 或用打包产物
plugin_manager install_bundle target=<dsh-t100-platform-<version>.tgz>
```

装完刷新页面（F5）即可在侧边栏面板列表看到「T100资料平台」。

打包分享：执行 `npm pack`，或直接压缩本目录。运行期只需要 `package.json`、`index.js`、`client.js`、`cordis.patch.yml`、`icon.svg`（`tests/` 不参与运行）。

## 首次使用：设置工作空间（必做一次）

面板右上角有 **T100 工作空间** 一栏：

- **插件没有内置默认路径**（不会指向作者机器的磁盘）。首次打开时显示「未设置」，点「更改」→ 填自己的 T100 数据根目录 → 保存；其下的 `downloads/` 放下载的压缩包；
- 没有设置时，下载 / 分析 / 生成报告这类会写文件的操作会直接给出「请先设置 T100 工作空间」的提示，不会瞎跑；
- 设置会存进浏览器 localStorage，所有页签的提示词立即跟着变；目录不存在时标题旁会有红字提示。

BI 页签里还有独立的「分析内容文件夹」「模板文件夹」「报告扫描目录」，都可以各自指定，互不影响。

## 路径与便携性

- **代码里没有任何作者机器的路径、主机名、端口或凭据**；工作空间由使用者首次使用时填入，模板文件夹/报告文件夹都由它推导，也可以各自覆盖。
- 下载目录、看板扫描目录都从「T100 工作空间」推导（`<home>\downloads`、`<home>\bi-reports`），可在界面上单独覆盖。
- 宿主侧 HTTP 路由（`/api/dsh-t100-platform/{status,list,read,delete}`）接受任意绝对路径，不依赖仓库位置；仅允许回环地址调用。
- 删除（`POST /api/dsh-t100-platform/delete`）只 unlink 单个普通文件，扩展名必须是 `.zip/.rar/.7z/.html/.htm`，拒绝目录、拒绝递归；界面上还需二次确认（「删除 → 确认删除？」）。桌面端该路由不可达时，会退回让会话里的 agent 删这一个文件。
- 持久化都用带前缀的 localStorage 键（`__T100_*`），不写注册表、不写插件目录。
- 模板文件夹可以留空：留空时「渲染到右侧」用插件内置的报告模板，装完就能出图，不需要先准备模板文件。

## 已知限制

- **桌面端不能直接读取任意文件夹的清单**：DSH 的 `workspaceFiles.list` 只允许列当前对话工作区内的目录（越界会报 `workspace-file/outside-workspace`），`directoryPicker` 只返回目录不返回文件，桌面窗口又是 `dsh-app://` 协议用不了同源 HTTP）。因此：
  - 工作区外的文件夹：插件会在「扫描」失败时**自动改用当前会话列一次目录**（走跨页签作业，带进度条与计时，切页签不中断，顶部进度药丸可点回来）；结果按目录缓存 12 小时，清单旁有「刷新」可重新列一次；
  - 或者直接把文件的**完整路径**粘贴到「文件完整路径 / 使用此路径」输入框；
  - 工作区内的目录可以直接「扫描」，不需要会话参与。
- **需要自备 T100 MCP**：料号/附件/报表的查询与下载由外部 MCP 连接提供的 `t100_*` 工具完成（当前环境里是 `t100-remote2`）。没有这个 MCP 时，查询/下载类按钮会报工具不存在；列目录、选文件、加载报告、本地渲染不需要它。
- 生成 BI 看板（会话方式）时 HTML 由会话里的 agent 写盘，需要该会话有写文件的权限；「渲染到右侧」是纯本地渲染，不需要。
- 面板标题依赖 DSH 的 locale 机制；本包未附带 `locale/*.json`，因此在部分版本上标题会回退成包名 `dsh-t100-platform`。
- 未附带类型声明与打包步骤：`client.js` 是手写的 `__ModuleLoader__.load({ factory })` 形式，改完刷新页面即可生效。

## 脚本（scripts/）

三个脚本覆盖「装 → 发」全流程，仓库里可直接用。

| 脚本 | 作用 |
| --- | --- |
| `node scripts/bump.mjs <x.y.z>` | 把版本同时写进 `package.json` 的 `version` 与 `index.js` 的 `BUILD` |
| `node scripts/bump.mjs <x.y.z> <repoDir>` | 同上，指定仓库目录 |

### 发版：`scripts/release.ps1`

一条命令完成 **改版本 → 校验 → 提交 → 打 tag → 推送**，打 tag 会触发 `Release` 工作流生成 `.tgz` 附件。

```powershell
# Windows 默认禁止运行未签名脚本，用这个方式调用
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\release.ps1 1.4.11

# 常用变体
.\scripts\release.ps1 1.5.0 -Message "feat: 定向BI 支持自定义模板目录"
.\scripts\release.ps1 1.4.12 -DryRun      # 只打印将执行的命令
.\scripts\release.ps1 1.4.12 -NoPack      # 跳过本地 npm pack
.\scripts\release.ps1 1.4.12 -NoPush      # 只在本地提交+打 tag，不推送
.\scripts\release.ps1 1.4.12 -Force       # 允许同版本号 / 无改动 / 覆盖已有 tag
```

脚本会依次做：仓库与分支检查 → 版本同步 → `node --check client.js index.js` → `npm test` → `npm pack` 到 `../dist` 并打印 SHA256 → `git add -A`、`commit`、附注 tag → `push` + `push origin vX.Y.Z`，最后打印提交哈希、tag 对象和 Release 链接。任何一步失败都会停下并说明原因。

### 安装：`scripts/install.ps1`

把插件装进本机某个 DSH profile（默认 `desktop`，即 `~/.dsh/profiles/desktop`）。

```powershell
.\scripts\install.ps1                 # 目录链接方式（指向本仓库，改代码即时生效，适合开发）
.\scripts\install.ps1 -Profile web    # 装到另一个 profile
.\scripts\install.ps1 -FromTarball    # 用 dist 下最新的 .tgz 做「复制安装」（适合分享包到手）
.\scripts\install.ps1 -Tarball .\dist\dsh-t100-platform-1.4.10.tgz
.\scripts\install.ps1 -Status         # 只看当前装了什么
.\scripts\install.ps1 -Uninstall      # 卸载（链接方式只删链接，不删源码）
```

装完需要**重启 DSH** 让 Host 半（`index.js`）加载，客户端界面 F5 刷新即可。

## 版本

- 插件版本见 `package.json`（Host 侧 `/api/dsh-t100-platform/status` 返回的 `build` 与之一致）。

## 目录

```
t100-platform/
├── client.js          # 面板与页签（手写 module-loader 客户端模块，只 require('react')）
├── index.js           # Host 半：HTTP 路由 + createService()（不 import cordis）
├── cordis.patch.yml   # 挂载补丁：insert dsh-t100-platform
├── icon.svg           # 面板图标
├── package.json
└── tests/             # 离线冒烟测试（host / scan / render / path-migration）
```
