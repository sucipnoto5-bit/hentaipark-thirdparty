#!/usr/bin/env node
// 用最新模板重写所有 WordPress 图集插件，保留各站原有 CONFIG（名称、分类、描述等）。
//
// 用途：模板调整（例如 per_page、请求字段）后批量同步到已生成的插件。
// 已发布过的插件内容会变化，版本同步提升到 0.0.2，清单与脚本一起更新。
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sources = path.join(root, 'assets', 'sources');
const template = await readFile(path.join(root, 'tools', 'source-templates', 'wp-gallery.js'), 'utf8');
const manifestPath = path.join(sources, 'index.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

// 已发布的清单用于判断哪些插件内容变化后需要升版本。
let published = new Set();
try {
  const previous = JSON.parse(await readFile('/tmp/published-index.json', 'utf8'));
  published = new Set(previous.sources.map(entry => entry.key));
} catch (_) {
  console.log('未找到已发布清单，全部保持原版本');
}

// per_page 统一回到模板默认值，去掉早期为慢站写下的个别覆盖。
const DROP = new Set(['perPage']);

let count = 0;
const bumped = [];
for (const entry of manifest.sources) {
  const file = path.join(sources, entry.file);
  const code = await readFile(file, 'utf8');
  const match = /const CONFIG = (\{[\s\S]*?\n\});/.exec(code);
  // 只处理模板生成的 WordPress 插件，手写插件原样跳过。
  if (!match || !code.includes('/wp-json/wp/v2')) continue;
  const config = JSON.parse(match[1]);
  for (const key of DROP) delete config[key];
  if (published.has(entry.key)) {
    config.version = '0.0.2';
    if (entry.version !== '0.0.2') {
      entry.version = '0.0.2';
      bumped.push(entry.key);
    }
  }
  const rendered = template.replace('__CONFIG__', () => JSON.stringify(config, null, 2));
  await writeFile(file, rendered, 'utf8');
  count += 1;
}

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`已重写 ${count} 个 WordPress 插件，版本提升 ${bumped.length} 个：${bumped.join(', ') || '无'}`);
