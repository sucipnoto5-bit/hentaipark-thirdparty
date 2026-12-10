#!/usr/bin/env node
// 从 tools/source-templates/wp-gallery.js 批量生成 WordPress 图集站点插件。
// 新增站点时只改下面的 SITES 表，然后重跑本脚本。
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = await readFile(path.join(root, 'tools', 'source-templates', 'wp-gallery.js'), 'utf8');

const SITES = {
  adultovip: {
    base: 'https://adulto.vip',
    name: 'Adulto VIP',
    category: 'gallery',
    language: 'pt',
    color: '#8E24AA',
    description: '巴西成人图集，走官方 REST 接口',
    domains: ['adulto.vip'],
    searchHint: '用标题关键词搜索',
  },
  bodgirls: {
    base: 'https://bodgirls.com',
    name: 'BodGirls',
    category: 'gallery',
    language: 'en',
    color: '#D81B60',
    description: '欧美写真图集，走官方 REST 接口',
    domains: ['bodgirls.com'],
    searchHint: '用标题关键词搜索',
  },
  hentai4free: {
    base: 'https://hentai4free.net',
    name: 'Hentai4Free',
    category: 'doujin',
    language: 'en',
    color: '#F4511E',
    description: '英文本子图集，走官方 REST 接口',
    domains: ['hentai4free.net'],
    searchHint: '用标题关键词搜索',
  },
  nudostar: {
    base: 'https://nudostar.com',
    name: 'NudoStar',
    category: 'gallery',
    language: 'en',
    color: '#6D4C41',
    description: '欧美图集与写真，走官方 REST 接口',
    domains: ['nudostar.com'],
    searchHint: '用标题关键词搜索',
  },
  reachporn: {
    base: 'https://reachporn.com',
    name: 'ReachPorn',
    category: 'gallery',
    language: 'en',
    color: '#00897B',
    description: '欧美图集与评测，走官方 REST 接口',
    domains: ['reachporn.com'],
    searchHint: '用标题关键词搜索',
  },
  thepornlist: {
    base: 'https://thepornlist.net',
    name: 'ThePornList',
    category: 'gallery',
    language: 'en',
    color: '#455A64',
    description: '欧美图集与站点评测，走官方 REST 接口',
    domains: ['thepornlist.net'],
    searchHint: '用标题关键词搜索',
  },
};

// 七个语言里只填必填项；没有译文的键会回退到简体中文原文。
const LOCALES = ['zh-Hant', 'ja', 'ko', 'en', 'es', 'ru', 'ar'];

function buildI18n(site) {
  const messages = [site.description, site.searchHint, '作品编号无效', '站点返回的数据无效',
    '未知列表', '此作品没有可读的图片', '标签'];
  const i18n = {};
  for (const locale of LOCALES) {
    i18n[locale] = Object.fromEntries(messages.map(message => [message, message]));
  }
  return i18n;
}

function render(key, site) {
  const config = {
    key,
    name: site.name,
    version: '0.0.1',
    category: site.category,
    color: site.color,
    language: site.language,
    description: site.description,
    base: site.base,
    domains: site.domains,
    searchHint: site.searchHint,
    i18n: buildI18n(site),
  };
  const serialized = JSON.stringify(config, null, 2);
  return template.replace('__CONFIG__', () => serialized);
}

for (const [key, site] of Object.entries(SITES)) {
  const code = render(key, site);
  await writeFile(path.join(root, 'assets', 'sources', key + '.js'), code, 'utf8');
  console.log('已生成 assets/sources/' + key + '.js');
}
console.log('共生成', Object.keys(SITES).length, '个 WordPress 图集插件');
