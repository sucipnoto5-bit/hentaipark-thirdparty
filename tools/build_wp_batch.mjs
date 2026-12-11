#!/usr/bin/env node
// 批量生成 WordPress 图集站点插件。
//
// 站点清单从 stdin 逐行读取，每行格式：<key>\t<baseUrl>\t<name>\t<category>
// 用 tab 分隔。输出到 assets/sources/<key>.js。
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = await readFile(path.join(root, 'tools', 'source-templates', 'wp-gallery.js'), 'utf8');

const LOCALES = ['zh-Hant', 'ja', 'ko', 'en', 'es', 'ru', 'ar'];

const CATEGORY_LABEL = {
  gallery: '三次元图集',
  doujin: '本子图集',
  illustration: '二次元图集',
  adult: '成人图集',
};

function buildI18n(messages) {
  const i18n = {};
  for (const locale of LOCALES) {
    i18n[locale] = Object.fromEntries(messages.map(message => [message, message]));
  }
  return i18n;
}

function render(key, base, name, category) {
  const label = CATEGORY_LABEL[category] || '图集';
  const description = `${label}，走官方 REST 接口，支持搜索`;
  const searchHint = '用标题关键词搜索';
  const config = {
    key,
    name,
    version: '0.0.1',
    category,
    color: '#546E7A',
    language: 'en',
    description,
    base,
    domains: [new URL(base).hostname.replace(/^www\./, '')],
    searchHint,
    i18n: buildI18n([description, searchHint, '作品编号无效', '站点返回的数据无效',
      '未知列表', '此作品没有可读的图片', '标签']),
  };
  const serialized = JSON.stringify(config, null, 2);
  return template.replace('__CONFIG__', () => serialized);
}

const lines = [];
for await (const chunk of process.stdin) {
  lines.push(...chunk.toString('utf8').split('\n'));
}

let count = 0;
for (const line of lines) {
  const text = line.trim();
  if (!text || text.startsWith('#')) continue;
  const [key, base, name, category] = text.split('\t');
  if (!key || !base) continue;
  const code = render(key, base, name || key, category || 'gallery');
  await writeFile(path.join(root, 'assets', 'sources', key + '.js'), code, 'utf8');
  console.log('已生成 assets/sources/' + key + '.js');
  count += 1;
}
console.log('共生成', count, '个 WordPress 图集插件');
