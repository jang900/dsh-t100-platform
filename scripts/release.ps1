#Requires -Version 5.1
<#
.SYNOPSIS
  T100 资料平台插件发版：改版本号 → 校验 → 提交 → 打 tag → 推送（打 tag 会触发 GitHub Release）。

.DESCRIPTION
  一条命令完成发版。默认顺序：
    1. 校验版本号 / 仓库状态 / 是否已有同名 tag
    2. 改 package.json 的 version 与 index.js 的 BUILD（调用 _dev\bump.cjs）
    3. node --check 两个入口文件
    4. npm test（离线冒烟测试）
    5. npm pack 到 ..\dist（本地安装包，并打印 SHA256）
    6. git add -A → commit → 附注 tag vX.Y.Z → push 分支与 tag

  任何一步失败立即停止并给出原因；全部完成会打印提交哈希与 Release 链接。

  如果系统禁止运行未签名脚本，用：
    powershell -NoProfile -ExecutionPolicy Bypass -File .\release.ps1 1.4.11

.PARAMETER Version
  目标版本，必须严格是 x.y.z（例：1.4.11）。

.PARAMETER Message
  提交信息正文，缺省为 "chore: release vX.Y.Z"。

.PARAMETER NoPack
  跳过本地 npm pack（CI 会自己打包）。

.PARAMETER NoPush
  只提交和打 tag，不推送（方便先本地检查）。

.PARAMETER DryRun
  只打印将执行的命令，不改文件、不提交、不推送。

.PARAMETER Force
  允许版本号与当前相同、允许工作区无改动、允许覆盖已存在的 tag。

.EXAMPLE
  .\release.ps1 1.4.11

.EXAMPLE
  .\release.ps1 1.5.0 -Message "feat: 定向BI 支持自定义模板目录" -DryRun
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [string]$Version,

  [Parameter(Position = 1)]
  [string]$Message,

  [switch]$NoPack,
  [switch]$NoPush,
  [switch]$DryRun,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

# ---------- 路径与工具 ----------
$RepoDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$DistDir = [IO.Path]::GetFullPath((Join-Path (Split-Path $PSScriptRoot -Parent) '..\dist'))
$BumpScript = Join-Path $PSScriptRoot 'bump.mjs'

$NodeExe = $null
$cmd = Get-Command node -ErrorAction SilentlyContinue
if ($cmd) { $NodeExe = $cmd.Source }
if (-not $NodeExe) {
  foreach ($candidate in @('C:\nvm4w\nodejs\node.exe', 'C:\Program Files\nodejs\node.exe')) {
    if (Test-Path $candidate) { $NodeExe = $candidate; break }
  }
}
if (-not $NodeExe) { Write-Host '✗ 找不到 node（请确认 Node 已安装或在 PATH 里）' -ForegroundColor Red; exit 1 }

$NpmCmd = Join-Path (Split-Path $NodeExe -Parent) 'npm.cmd'
if (-not (Test-Path $NpmCmd)) { $NpmCmd = 'npm' }

$GitCmd = $null
$gitFound = Get-Command git.exe -ErrorAction SilentlyContinue
if ($gitFound) { $GitCmd = $gitFound.Source }
if (-not $GitCmd) { $GitCmd = 'git' }

function Info($text) { Write-Host $text -ForegroundColor Cyan }
function Ok($text) { Write-Host "✓ $text" -ForegroundColor Green }
function Warn($text) { Write-Host "! $text" -ForegroundColor Yellow }
function Fail($text) { Write-Host "✗ $text" -ForegroundColor Red; exit 1 }

# 原生命令不会自动抛异常，统一检查退出码
function Invoke-Native {
  param(
    [Parameter(Mandatory = $true)][string]$Exe,
    [string[]]$Arguments = @(),
    [Parameter(Mandatory = $true)][string]$Label,
    [switch]$Quiet
  )
  Info "→ $Label"
  if ($DryRun) {
    Write-Host ("  [dry-run] {0} {1}" -f $Exe, ($Arguments -join ' ')) -ForegroundColor DarkGray
    return
  }
  if ($Quiet) { & $Exe @Arguments *> $null } else { & $Exe @Arguments }
  if ($LASTEXITCODE -ne 0) { Fail "$Label 失败（exit $LASTEXITCODE）" }
}

function Get-GitText {
  param([string[]]$GitArgs)
  $out = & $GitCmd @GitArgs 2>$null
  return (($out | Out-String).Trim())
}

function Read-Version($file, $pattern) {
  $text = Get-Content -LiteralPath $file -Raw -Encoding UTF8
  $m = [regex]::Match($text, $pattern)
  if (-not $m.Success) { return '' }
  return $m.Groups[1].Value
}

# ---------- 1. 校验 ----------
Info "仓库: $RepoDir"
if (-not (Test-Path (Join-Path $RepoDir 'package.json'))) { Fail "不是插件仓库：$RepoDir" }
if (-not (Test-Path $BumpScript)) { Fail "缺少版本同步脚本：$BumpScript" }
if ($Version -notmatch '^\d+\.\d+\.\d+$') { Fail "版本号必须是 x.y.z（收到：$Version）" }

Push-Location $RepoDir
try {
  $inside = Get-GitText @('rev-parse', '--is-inside-work-tree')
  if ($LASTEXITCODE -ne 0 -or ($inside -ne 'true')) { Fail "$RepoDir 不是 git 仓库" }

  $branch = Get-GitText @('rev-parse', '--abbrev-ref', 'HEAD')
  if ($branch -ne 'main') { Warn "当前分支是 $branch（不是 main），继续执行" }

  $current = Read-Version (Join-Path $RepoDir 'package.json') '"version"\s*:\s*"([^"]+)"'
  $currentBuild = Read-Version (Join-Path $RepoDir 'index.js') "const BUILD = '([^']+)'"
  Info "当前版本: package.json=$current  index.js BUILD=$currentBuild"

  if ($current -ne $currentBuild) {
    Warn "版本本来就不一致（$current vs $currentBuild），本次会一起改成 $Version"
  }
  if ($current -eq $Version -and -not $Force) {
    Fail "版本已经是 $Version；如需重新发同一版本请加 -Force"
  }

  $existingTag = Get-GitText @('tag', '--list', "v$Version")
  if ($existingTag -and -not $Force) { Fail "tag 已存在：$existingTag（加 -Force 覆盖，会先删本地旧 tag）" }

  $changes = (& $GitCmd status --porcelain | Measure-Object -Line).Lines
  Info "待提交改动: $changes 个文件"
  if ($changes -eq 0) { Warn "工作区没有改动：本次只会改版本号（如需发相同内容的新版本可加 -Force）" }

  # ---------- 2. 改版本 ----------
  Invoke-Native -Exe $NodeExe -Arguments @($BumpScript, $Version, $RepoDir) -Label "同步版本到 $Version"
  if (-not $DryRun) {
    $newPkg = Read-Version (Join-Path $RepoDir 'package.json') '"version"\s*:\s*"([^"]+)"'
    $newBuild = Read-Version (Join-Path $RepoDir 'index.js') "const BUILD = '([^']+)'"
    if ($newPkg -ne $Version -or $newBuild -ne $Version) {
      Fail "版本同步失败：package.json=$newPkg index.js=$newBuild（期望 $Version）"
    }
    Ok "版本已同步：$newPkg"
  }

  # ---------- 3. 语法检查 ----------
  Invoke-Native -Exe $NodeExe -Arguments @('--check', 'client.js') -Label 'node --check client.js' -Quiet
  Invoke-Native -Exe $NodeExe -Arguments @('--check', 'index.js') -Label 'node --check index.js' -Quiet

  # ---------- 4. 测试 ----------
  Invoke-Native -Exe $NpmCmd -Arguments @('test') -Label 'npm test（离线冒烟测试）' -Quiet

  # ---------- 5. 本地打包 ----------
  $tgz = Join-Path $DistDir "dsh-t100-platform-$Version.tgz"
  if (-not $NoPack) {
    if (-not (Test-Path $DistDir)) { New-Item -ItemType Directory -Path $DistDir -Force | Out-Null }
    Invoke-Native -Exe $NpmCmd -Arguments @('pack', '--pack-destination', $DistDir) -Label 'npm pack 到 dist'
    if (-not $DryRun -and (Test-Path $tgz)) {
      $hash = (Get-FileHash -LiteralPath $tgz -Algorithm SHA256).Hash
      $size = (Get-Item -LiteralPath $tgz).Length
      Ok ("本地安装包: {0}（{1:N0} 字节）" -f $tgz, $size)
      Info "SHA256: $hash"
    }
  }

  # ---------- 6. 提交 + tag + 推送 ----------
  if (-not $Message) { $Message = "chore: release v$Version" }
  Invoke-Native -Exe $GitCmd -Arguments @('add', '-A') -Label 'git add -A'
  Invoke-Native -Exe $GitCmd -Arguments @('commit', '-m', $Message) -Label "git commit（$Message）"
  if ($existingTag -and $Force) {
    Invoke-Native -Exe $GitCmd -Arguments @('tag', '-d', "v$Version") -Label "删除本地旧 tag v$Version"
  }
  Invoke-Native -Exe $GitCmd -Arguments @('tag', '-a', "v$Version", '-m', "dsh-t100-platform $Version") -Label "打附注 tag v$Version"

  if ($NoPush) {
    Warn '已跳过推送（-NoPush）。确认无误后执行：'
    Write-Host "  git push; git push origin v$Version" -ForegroundColor DarkGray
  } else {
    Invoke-Native -Exe $GitCmd -Arguments @('push') -Label 'git push（main）'
    Invoke-Native -Exe $GitCmd -Arguments @('push', 'origin', "v$Version") -Label "git push origin v$Version"
  }

  # ---------- 7. 汇总 ----------
  if (-not $DryRun) {
    $sha = Get-GitText @('rev-parse', 'HEAD')
    $tagObj = Get-GitText @('rev-parse', "v$Version")
    $remote = Get-GitText @('config', '--get', 'remote.origin.url')
    $slug = ''
    if ($remote -match 'github\.com[:/](?<slug>[^/]+/[^/.]+)') { $slug = $Matches['slug'] }
    Write-Host ''
    Ok "发版完成：v$Version"
    Info "提交:     $sha"
    Info "tag 对象: $tagObj → $sha"
    if ($slug) {
      Info "Release: https://github.com/$slug/releases/tag/v$Version"
      Info "Actions: https://github.com/$slug/actions"
    }
    if ($NoPush) { Warn '尚未推送，Release 不会生成' }
    else { Warn 'CI 约 1-2 分钟后生成 Release 附件（.tgz）' }
  } else {
    Write-Host ''
    Ok 'dry-run 结束：以上命令均未执行'
  }
}
finally {
  Pop-Location
}
