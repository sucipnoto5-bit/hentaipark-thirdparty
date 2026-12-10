#!/usr/bin/env node
// 把 assets/sources/index.json 转成应用可直接导入的发布清单：
// 每个条目的 file 换成带提交号的 raw 绝对地址，并附上脚本 sha256。
//
// 用法：
//   node tools/build_index.mjs --repo <owner/repo> --commit <40 位 SHA> --output <路径>
//   node tools/build_index.mjs --repo <owner/repo> --commit <SHA> --previous <旧清单> --output <路径>
//
// 只使用 Node 内置模块，和官方发布脚本一样不引入依赖。
import { createHash } from 'node:crypto';
import { readFile, writeFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const KEY = /^[A-Za-z0-9_-]+$/;
const FILE = /^[A-Za-z0-9_-]+\.js$/;
const COMMIT = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-fA-F0-9]{64}$/;
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const CATEGORIES = new Set(['feed', 'doujin', 'anime', 'aiDrama', 'jav', 'adult', 'shortvideo',
  'recording', 'gallery', 'illustration', 'novel', 'tavern', 'game', 'onlineGame', 'other', 'live', 'asmr']);

const sha256 = value => createHash('sha256').update(value).digest('hex');

function versionParts(value, label) {
  if (typeof value !== 'string' || !VERSION.test(value)) {
    throw new Error(`${label} 必须是无前导零的三段数字`);
  }
  return value.split('.').map(BigInt);
}

function compareVersions(a, b) {
  const left = versionParts(a, 'version'), right = versionParts(b, 'version');
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] > right[i] ? 1 : -1;
  }
  return 0;
}

async function readUtf8(filename) {
  const bytes = await readFile(filename);
  const text = bytes.toString('utf8');
  if (!bytes.equals(Buffer.from(text, 'utf8'))) throw new Error(`${filename} 不是有效 UTF-8 文件`);
  return text;
}

function requiredText(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} 必须是非空字符串`);
  return value;
}

// 脚本路径必须落在 sources 根目录内，且是普通文件，不允许符号链接逃逸。
async function scriptPath(sourceRoot, file) {
  if (typeof file !== 'string' || !FILE.test(file)) {
    throw new Error(`无效源文件路径 ${JSON.stringify(file)}：必须是 sources 根目录下的 [A-Za-z0-9_-]+.js`);
  }
  const target = await realpath(path.join(sourceRoot, file));
  const relative = path.relative(sourceRoot, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`源文件路径越过 sources 目录边界：${file}`);
  }
  const info = await lstat(path.join(sourceRoot, file));
  if (info.isSymbolicLink()) throw new Error(`源文件路径不允许符号链接：${file}`);
  if (!info.isFile()) throw new Error(`源文件不是普通文件：${file}`);
  return target;
}

function previousVersions(previous) {
  const map = new Map();
  if (!previous || !Array.isArray(previous.sources)) throw new Error('旧清单缺少 sources 数组');
  for (const row of previous.sources) {
    const key = requiredText(row && row.key, '旧清单 key');
    versionParts(row.version, `旧清单 ${key} 的 version`);
    map.set(key, row);
  }
  return map;
}

async function generate({ root = defaultRoot, repo, commit, previous } = {}) {
  if (typeof repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    throw new Error('repo 必须是 owner/name 形式');
  }
  if (typeof commit !== 'string' || !COMMIT.test(commit)) {
    throw new Error('commit 必须是完整 40 位小写十六进制 SHA');
  }
  const sourceRoot = await realpath(path.resolve(root, 'assets', 'sources'));
  const index = JSON.parse(await readUtf8(path.join(sourceRoot, 'index.json')));
  requiredText(index.name, '清单 name');
  if (!Array.isArray(index.sources) || !index.sources.length) throw new Error('清单 sources 必须是非空数组');
  if (!Number.isSafeInteger(index.apiVersion) || index.apiVersion < 1) throw new Error('清单 apiVersion 无效');

  const old = previous ? previousVersions(previous) : new Map();
  const keys = new Set();
  const sources = [];
  for (const entry of index.sources) {
    const key = requiredText(entry && entry.key, '清单 key');
    if (!KEY.test(key) || key.length > 100 || key === '_app') throw new Error(`无效 key：${key}`);
    if (keys.has(key)) throw new Error(`清单存在重复 key：${key}`);
    keys.add(key);
    requiredText(entry.name, `${key} name`);
    if (typeof entry.description !== 'string') throw new Error(`${key} description 必须是字符串`);
    if (!CATEGORIES.has(entry.category)) throw new Error(`${key} category 无效`);
    versionParts(entry.version, `${key} version`);
    versionParts(entry.minAppVersion, `${key} minAppVersion`);
    if (entry.file !== `${key}.js`) throw new Error(`${key} 的文件名必须是 ${key}.js`);
    const code = await readUtf8(await scriptPath(sourceRoot, entry.file));
    const digest = sha256(code);
    const prior = old.get(key);
    if (prior) {
      const comparison = compareVersions(entry.version, prior.version);
      if (comparison < 0) throw new Error(`${key} 禁止降版：${prior.version} → ${entry.version}`);
      if (comparison === 0 && prior.sha256 && digest !== String(prior.sha256).toLowerCase()) {
        throw new Error(`${key} 同版本 ${entry.version} 的脚本内容已改变，请同时提升版本`);
      }
    }
    sources.push({
      key,
      name: entry.name,
      version: entry.version,
      minAppVersion: entry.minAppVersion,
      type: entry.type,
      category: entry.category,
      description: entry.description,
      url: `https://raw.githubusercontent.com/${repo}/${commit}/assets/sources/${entry.file}`,
      sha256: digest,
      apiVersion: index.apiVersion,
    });
  }
  return {name: index.name, apiVersion: index.apiVersion, sources};
}

async function main() {
  const { values } = parseArgs({ options: {
    root: { type: 'string' },
    repo: { type: 'string' },
    commit: { type: 'string' },
    previous: { type: 'string' },
    output: { type: 'string' },
  } });
  requiredText(values.output, '--output');
  requiredText(values.repo, '--repo');
  const previous = values.previous ? JSON.parse(await readUtf8(values.previous)) : undefined;
  const index = await generate({ root: values.root, repo: values.repo, commit: values.commit, previous });
  await writeFile(values.output, JSON.stringify(index, null, 2) + '\n', 'utf8');
  console.log(`已生成 ${index.sources.length} 个第三方源：${values.output}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(`生成失败：${error.message}`);
    process.exitCode = 1;
  });
}
