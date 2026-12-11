#!/usr/bin/env node
// 批量生成 KVS 站点插件。
//
// 站点清单从 stdin 逐行读取，每行格式：<key>\t<baseUrl>\t<listPath>\t<name>\t<category>
// 用 tab 分隔，方便从探测结果直接生成。输出到 assets/sources/<key>.js。
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = await readFile(path.join(root, 'tools', 'source-templates', 'kvs.js'), 'utf8');

// 各语言只填必填项，没有译文的键回退到简体中文原文。
const LOCALES = ['zh-Hant', 'ja', 'ko', 'en', 'es', 'ru', 'ar'];

const CATEGORY_LABEL = {
  adult: '成人视频',
  jav: 'JAV',
  recording: '录播',
  live: '直播',
  anime: '里番',
  other: '成人视频',
};

function buildI18n(messages) {
  const i18n = {};
  for (const locale of LOCALES) {
    i18n[locale] = Object.fromEntries(messages.map(message => [message, message]));
  }
  return i18n;
}

function render(key, base, listPath, name, category) {
  const description = `${CATEGORY_LABEL[category] || '成人视频'}，支持最新与搜索`;
  const searchHint = '用标题关键词搜索';
  const config = {
    key,
    name,
    version: '0.0.1',
    category,
    color: '#455A64',
    language: 'en',
    description,
    base,
    domains: [new URL(base).hostname.replace(/^www\./, '')],
    // 不配置 detailPath / idPattern，模板按 KVS 常见详情路径自动识别。
    feeds: [{ key: 'latest', label: '最新', path: listPath }],
    defaultFeed: 'latest',
    searchHint,
    i18n: buildI18n([description, searchHint, '视频编号无效', '视频列表解析失败',
      '视频页面解析失败', '此视频没有可用的媒体地址', '未知列表', '标签']),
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
  const [key, base, listPath, name, category] = text.split('\t');
  if (!key || !base || !listPath) continue;
  const code = render(key, base, listPath, name || key, category || 'adult');
  await writeFile(path.join(root, 'assets', 'sources', key + '.js'), code, 'utf8');
  console.log('已生成 assets/sources/' + key + '.js');
  count += 1;
}
console.log('共生成', count, '个 KVS 站点插件');
