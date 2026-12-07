#Requires -Version 5.1
<#
.SYNOPSIS
  T100 资料平台插件：查看 / 安装 / 卸载到本机 DSH profile。

.DESCRIPTION
  安装到某个 DSH profile = 让该 profile 的 node_modules 里出现名为
  dsh-t100-platform 的包。本脚本支持两种方式：

    -Source（默认）  目录链接：在 <profile>\node_modules\dsh-t100-platform 建一个
                     junction 指向插件源码目录。改代码即时生效，适合开发。
    -Tarball         把 dist\*.tgz 解包复制到 node_modules 下的独立目录（真实安装，
                     适合分享包到手后的落地）。已存在时需 -Force 覆盖。

  装好后需要「重启 DSH」才会加载 Host 半（index.js 路由 / 服务）；客户端界面 F5 刷新即可。

.PARAMETER Profile
  profile 名称（默认 desktop）或直接传 profile 目录的完整路径。

.PARAMETER Source
  插件源码目录（默认 <本脚本上级>\t100-platform）。

.PARAMETER Tarball
  安装包路径；给 -Tarball 而不给值时使用 dist 下最新的 dsh-t100-platform-*.tgz。

.PARAMETER Uninstall
  删除 node_modules\dsh-t100-platform（junction 或目录）。

.PARAMETER Status
  只显示当前安装状态，不做修改。

.PARAMETER Force
  目标已存在时强制覆盖。

.PARAMETER ProfileDir
  直接指定 profile 目录（覆盖 -Profile）。

.EXAMPLE
  .\install.ps1
  .\install.ps1 -Profile web
  .\install.ps1 -Tarball
  .\install.ps1 -Tarball .\dist\dsh-t100-platform-1.4.10.tgz -Force
  .\install.ps1 -Uninstall
  .\install.ps1 -Status
#>
[CmdletBinding(DefaultParameterSetName = 'Install')]
param(
  [string]$Profile = 'desktop',
  [string]$Source,
  [string]$Tarball,
  [switch]$FromTarball,
  [switch]$Uninstall,
  [switch]$Status,
  [Parameter(ParameterSetName = 'Install')]
  [switch]$Force,
  [string]$ProfileDir
)

$ErrorActionPreference = 'Stop'

function Info($t) { Write-Host $t -ForegroundColor Cyan }
function Ok($t) { Write-Host "✓ $t" -ForegroundColor Green }
function Warn($t) { Write-Host "! $t" -ForegroundColor Yellow }
function Fail($t) { Write-Host "✗ $t" -ForegroundColor Red; exit 1 }

$PackageName = 'dsh-t100-platform'
$ScriptDir = $PSScriptRoot

# ---------- 定位 profile ----------
if (-not $ProfileDir) {
  if (Test-Path $Profile) {
    $ProfileDir = (Resolve-Path $Profile).Path
  } else {
    $homeDir = $env:USERPROFILE
    $candidate = Join-Path $homeDir ".dsh\profiles\$Profile"
    if ($env:DSH_PROFILE -eq $Profile -and $env:DSH_PROFILE_DIR) { $candidate = $env:DSH_PROFILE_DIR }
    if (-not (Test-Path $candidate)) {
      $profilesRoot = Join-Path $homeDir '.dsh\profiles'
      $found = @()
      if (Test-Path $profilesRoot) {
        $found = Get-ChildItem -LiteralPath $profilesRoot -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name
      }
      $hint = if ($found.Count -gt 0) { "可用 profile: " + ($found -join ', ') } else { "没有找到 $profilesRoot" }
      Fail "找不到 profile「$Profile」：$candidate`n  $hint"
    }
    $ProfileDir = (Resolve-Path $candidate).Path
  }
}
$ProfileDir = $ProfileDir.TrimEnd('\')
$NodeModules = Join-Path $ProfileDir 'node_modules'
$Target = Join-Path $NodeModules $PackageName

if (-not (Test-Path $ProfileDir)) { Fail "profile 目录不存在：$ProfileDir" }
Info "profile:      $ProfileDir"
Info "安装目标:     $Target"

# ---------- 判断安装方式 ----------
$useTarball = $FromTarball -or $PSBoundParameters.ContainsKey('Tarball')
if (-not $Source) { $Source = (Resolve-Path (Join-Path $ScriptDir '..') -ErrorAction SilentlyContinue).Path }
if ($useTarball -and -not $Tarball) {
  $distDir = [IO.Path]::GetFullPath((Join-Path (Split-Path $ScriptDir -Parent) '..\dist'))
  $latest = Get-ChildItem -LiteralPath $distDir -Filter "$PackageName-*.tgz" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $latest) { Fail "dist 里没有 $PackageName-*.tgz，请先 npm pack 或显式传 -Tarball <路径>" }
  $Tarball = $latest.FullName
}

# ---------- 状态 ----------
function Get-InstallState {
  if (-not (Test-Path $Target)) { return @{ kind = 'absent' } }
  $item = Get-Item -LiteralPath $Target -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    return @{ kind = 'link'; target = @($item.Target)[0] }
  }
  $pkgJson = Join-Path $Target 'package.json'
  $version = ''
  if (Test-Path $pkgJson) {
    try { $version = (Get-Content -LiteralPath $pkgJson -Raw -Encoding UTF8 | ConvertFrom-Json).version } catch { $version = '?' }
  }
  return @{ kind = 'dir'; version = $version }
}

function Show-State {
  $state = Get-InstallState
  switch ($state.kind) {
    'absent' { Warn "未安装（$Target 不存在）" }
    'link' { Ok "已安装（目录链接）→ $($state.target)" }
    'dir' { Ok "已安装（复制安装）version=$($state.version)" }
  }
}

if ($Status) { Show-State; exit 0 }

# ---------- 卸载 ----------
if ($Uninstall) {
  $state = Get-InstallState
  if ($state.kind -eq 'absent') { Warn '本来就没装，无需卸载'; exit 0 }
  $item = Get-Item -LiteralPath $Target -Force
  if ($state.kind -eq 'link') {
    # junction 用 Remove-Item 只删链接，不删源码
    [System.IO.Directory]::Delete($Target.TrimEnd('\'), $false)
    Ok "已删除链接：$Target"
  } else {
    Remove-Item -LiteralPath $Target -Recurse -Force
    Ok "已删除目录：$Target"
  }
  Warn '重启 DSH 后插件才会停止加载'
  exit 0
}

# ---------- 安装 ----------
if (-not (Test-Path $NodeModules)) { New-Item -ItemType Directory -Path $NodeModules -Force | Out-Null }

$state = Get-InstallState
if ($state.kind -ne 'absent' -and -not $Force) {
  Show-State
  Fail "已存在同名包；确需覆盖请加 -Force"
}
if ($state.kind -eq 'link') {
  [System.IO.Directory]::Delete($Target.TrimEnd('\'), $false)
} elseif ($state.kind -eq 'dir') {
  Remove-Item -LiteralPath $Target -Recurse -Force
}

if ($useTarball) {
  if (-not (Test-Path $Tarball)) { Fail "安装包不存在：$Tarball" }
  Info "安装包:       $Tarball"
  # 解包到临时目录，再取 package/ 复制到 node_modules
  $temp = Join-Path ([IO.Path]::GetTempPath()) ("dsh-install-" + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $temp -Force | Out-Null
  try {
    & tar.exe -xzf $Tarball -C $temp
    if ($LASTEXITCODE -ne 0) { Fail "解包失败（exit $LASTEXITCODE）：$Tarball" }
    $inner = Join-Path $temp 'package'
    if (-not (Test-Path (Join-Path $inner 'package.json'))) { Fail "安装包里没有 package.json：$Tarball" }
    Copy-Item -LiteralPath $inner -Destination $Target -Recurse -Force
  } finally {
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
  }
} else {
  if (-not $Source -or -not (Test-Path (Join-Path $Source 'package.json'))) { Fail "插件源码目录无效：$Source" }
  Info "源码目录:     $Source"
  cmd.exe /c "mklink /J `"$Target`" `"$Source`"" | Out-Null
  if ($LASTEXITCODE -ne 0) { Fail "创建目录链接失败（exit $LASTEXITCODE）" }
}

# ---------- 校验 ----------
$pkgJson = Join-Path $Target 'package.json'
if (-not (Test-Path $pkgJson)) { Fail "安装后找不到 package.json：$pkgJson" }
$pkg = Get-Content -LiteralPath $pkgJson -Raw -Encoding UTF8 | ConvertFrom-Json
$hasClient = Test-Path (Join-Path $Target 'client.js')
$hasHost = Test-Path (Join-Path $Target 'index.js')
$hasPatch = Test-Path (Join-Path $Target 'cordis.patch.yml')
Write-Host ''
Ok "安装完成：$($pkg.name)@$($pkg.version)"
Info ("文件检查: client.js={0} index.js={1} cordis.patch.yml={2}" -f $hasClient, $hasHost, $hasPatch)
if (-not ($hasClient -and $hasHost -and $hasPatch)) { Warn '有必需文件缺失，插件可能加载失败' }
Show-State
Write-Host ''
Warn '请重启 DSH（让 Host 加载 index.js），然后 F5 刷新页面'
Info "卸载: .\install.ps1 -ProfileDir $ProfileDir -Uninstall"
