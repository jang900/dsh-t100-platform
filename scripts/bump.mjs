// 版本同步：把目标版本号同时写进 package.json 的 version 与 index.js 的 BUILD。
//
// 用法：node scripts/bump.mjs <x.y.z>
//   仓库根默认取本脚本的上一级目录（即 package.json 所在处），可用第二个参数覆盖。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const version = process.argv[2];
const repoDir = resolve(process.argv[3] || join(dirname(fileURLToPath(import.meta.url)), '..'));

if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('用法: node scripts/bump.mjs <x.y.z> [repoDir]');
  process.exit(1);
}

const pkgPath = join(repoDir, 'package.json');
const pkg = readFileSync(pkgPath, 'utf8');
const next = pkg.replace(/("version"\s*:\s*")([^"]*)(")/, `$1${version}$3`);
if (next === pkg && !pkg.includes(`"version": "${version}"`)) {
  console.error('package.json 里没找到 version 字段');
  process.exit(1);
}
writeFileSync(pkgPath, next, 'utf8');

const idxPath = join(repoDir, 'index.js');
const idx = readFileSync(idxPath, 'utf8');
const nextIdx = idx.replace(/(const BUILD = ')[^']*(')/, `$1${version}$2`);
if (nextIdx === idx && !idx.includes(`const BUILD = '${version}'`)) {
  console.error('index.js 里没找到 const BUILD');
  process.exit(1);
}
writeFileSync(idxPath, nextIdx, 'utf8');

const pkgVersion = JSON.parse(readFileSync(pkgPath, 'utf8')).version;
const buildMatch = readFileSync(idxPath, 'utf8').match(/const BUILD = '([^']+)'/);
console.log(`pkg ${pkgVersion} build ${buildMatch ? buildMatch[1] : '?'}`);
