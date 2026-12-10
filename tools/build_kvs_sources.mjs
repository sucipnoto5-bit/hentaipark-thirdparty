#!/usr/bin/env node
// 从 tools/source-templates/kvs.js 批量生成 KVS 系站点插件。
// 新增站点时只改下面的 SITES 表，然后重跑本脚本。
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = await readFile(path.join(root, 'tools', 'source-templates', 'kvs.js'), 'utf8');

const SITES = {
  anyshemale: {
    base: 'https://www.anyshemale.com',
    name: 'AnyShemale',
    category: 'adult',
    color: '#7B1FA2',
    description: '跨性别成人视频，支持最新与搜索',
    domains: ['anyshemale.com'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['anyshemale\\.com/(/videos/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'AnyShemale',
      description: '跨性别成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  bemyhole: {
    base: 'https://www.bemyhole.com',
    name: 'BeMyHole',
    category: 'adult',
    color: '#D32F2F',
    description: '欧美成人视频，支持热门与搜索',
    domains: ['bemyhole.com'],
    // 该站只有 /popular/ 返回完整列表；详情是 /v/{slug}/，不带数字 ID。
    detailPath: '^/v/[^/]+/$',
    idPattern: '^/v/[^/]+/$',
    linkPatterns: ['bemyhole\\.com/(/v/[^/]+/)'],
    feeds: [{ key: 'popular', label: '热门', path: '/popular/' }],
    defaultFeed: 'popular',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'BeMyHole',
      description: '欧美成人视频，支持热门与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  camstreams: {
    base: 'https://camstreams.tv',
    name: 'CamStreams',
    category: 'recording',
    color: '#5C6BC0',
    description: '欧美录播视频，支持最新、热门与搜索',
    domains: ['camstreams.tv'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['camstreams\\.tv/(/videos/\\d+/[^/]+/)'],
    feeds: [
      { key: 'latest', label: '最新', path: '/latest-updates/' },
      { key: 'popular', label: '热门', path: '/popular/' },
    ],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'CamStreams',
      description: '欧美录播视频，支持最新、热门与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  cloudbate: {
    base: 'https://www.cloudbate.com',
    name: 'CloudBate',
    category: 'recording',
    color: '#0288D1',
    description: '直播录播视频，支持最新与搜索',
    domains: ['cloudbate.com'],
    detailPath: '^/video/\\d+/[^/]+/$',
    idPattern: '^/video/\\d+/[^/]+/$',
    linkPatterns: ['cloudbate\\.com/(/video/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'CloudBate',
      description: '直播录播视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  femdomvc: {
    base: 'https://www.femdomvc.com',
    name: 'FemdomVC',
    category: 'adult',
    color: '#6A1B9A',
    description: '女性主导题材成人视频，支持最新与搜索',
    domains: ['femdomvc.com'],
    detailPath: '^/video/\\d+/[^/]+/$',
    idPattern: '^/video/\\d+/[^/]+/$',
    linkPatterns: ['femdomvc\\.com/(/video/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'FemdomVC',
      description: '女性主导题材成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  hardsexvids: {
    base: 'https://hardsexvids.com',
    name: 'HardSexVids',
    category: 'adult',
    color: '#C62828',
    description: '欧美成人视频，支持最新与搜索',
    domains: ['hardsexvids.com'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['hardsexvids\\.com/(/videos/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'HardSexVids',
      description: '欧美成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  kissjav: {
    base: 'https://kissjav.li',
    name: 'KissJAV',
    category: 'jav',
    color: '#E91E63',
    description: '韩国与日本成人视频，支持最新与搜索',
    domains: ['kissjav.li'],
    detailPath: '^/video/\\d+/[^/]+/$',
    idPattern: '^/video/\\d+/[^/]+/$',
    linkPatterns: ['kissjav\\.li/(/video/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'KissJAV',
      description: '韩国与日本成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  theyarehuge: {
    base: 'https://www.theyarehuge.com',
    name: 'TheyAreHuge',
    category: 'adult',
    color: '#FF7043',
    description: '欧美巨乳视频，支持最新、热门与搜索',
    domains: ['theyarehuge.com'],
    detailPath: '^/v/[^/]+$',
    idPattern: '^/v/[^/]+$',
    linkPatterns: ['theyarehuge\\.com/(/v/[^/]+)'],
    feeds: [
      { key: 'latest', label: '最新', path: '/latest-updates/' },
      { key: 'popular', label: '热门', path: '/popular/' },
    ],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'TheyAreHuge',
      description: '欧美巨乳视频，支持最新、热门与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  punishbang: {
    base: 'https://www.punishbang.com',
    name: 'PunishBang',
    category: 'adult',
    color: '#4E342E',
    description: '成人视频，支持最新与搜索',
    domains: ['punishbang.com'],
    detailPath: '^/video/\\d+/[^/]+/$',
    idPattern: '^/video/\\d+/[^/]+/$',
    linkPatterns: ['punishbang\\.com/(/video/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'PunishBang',
      description: '成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  ruleporn: {
    base: 'https://ruleporn.com',
    name: 'RulePorn',
    category: 'adult',
    color: '#FF6F00',
    description: '同人题材成人视频，支持最新与搜索',
    domains: ['ruleporn.com'],
    detailPath: '^/video/\\d+/[^/]+/$',
    idPattern: '^/video/\\d+/[^/]+/$',
    linkPatterns: ['ruleporn\\.com/(/video/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'RulePorn',
      description: '同人题材成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  shemale6: {
    base: 'https://www.shemale6.com',
    name: 'Shemale6',
    category: 'adult',
    color: '#AD1457',
    description: '跨性别成人视频，支持最新与搜索',
    domains: ['shemale6.com'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['shemale6\\.com/(/videos/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'Shemale6',
      description: '跨性别成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  sunporno: {
    base: 'https://www.sunporno.com',
    name: 'SunPorno',
    category: 'adult',
    color: '#F57C00',
    description: '综合成人视频，支持最新与搜索',
    domains: ['sunporno.com'],
    // 该站详情路径是 /v/{id}/{slug}/，列表只有首页可用；搜索是 /s/{q}/。
    detailPath: '^/v/\\d+/[^/]+/$',
    idPattern: '^/v/\\d+/[^/]+/$',
    linkPatterns: ['sunporno\\.com/(/v/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/', singlePage: true }],
    searchPath: '/s/{q}/{n}',
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'SunPorno',
      description: '综合成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  thothub: {
    base: 'https://thothub.lol',
    name: 'ThotHub',
    category: 'adult',
    color: '#00897B',
    description: '创作者泄露视频，支持最新与搜索',
    domains: ['thothub.lol'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['thothub\\.lol/(/videos/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'ThotHub',
      description: '创作者泄露视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  watchporn: {
    base: 'https://watchporn.to',
    name: 'WatchPorn',
    category: 'adult',
    color: '#455A64',
    description: '综合成人视频，支持最新与搜索',
    domains: ['watchporn.to'],
    detailPath: '^/video/\\d+/[^/]+/$',
    idPattern: '^/video/\\d+/[^/]+/$',
    linkPatterns: ['watchporn\\.to/(/video/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'WatchPorn',
      description: '综合成人视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  xhomealone: {
    base: 'https://xhomealone.com',
    name: 'XHomeAlone',
    category: 'recording',
    color: '#5D4037',
    description: '直播录播视频，支持最新与搜索',
    domains: ['xhomealone.com'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['xhomealone\\.com/(/videos/\\d+/[^/]+/)'],
    feeds: [{ key: 'latest', label: '最新', path: '/latest-updates/' }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'XHomeAlone',
      description: '直播录播视频，支持最新与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
  xxbrits: {
    base: 'https://www.xxbrits.com',
    name: 'XXBrits',
    category: 'adult',
    color: '#C2185B',
    description: '英国成人视频，支持首页与搜索',
    domains: ['xxbrits.com'],
    detailPath: '^/videos/\\d+/[^/]+/$',
    idPattern: '^/videos/\\d+/[^/]+/$',
    linkPatterns: ['xxbrits\\.com/(/videos/\\d+/[^/]+/)'],
    // 该站只有首页和搜索可用，/latest-updates/ 与 /popular/ 都是 404。
    feeds: [{ key: 'latest', label: '最新', path: '/', singlePage: true }],
    defaultFeed: 'latest',
    searchHint: '用标题关键词搜索',
    zh: {
      name: 'XXBrits',
      description: '英国成人视频，支持首页与搜索',
      searchHint: '用标题关键词搜索',
      errors: { list: '视频列表解析失败', id: '视频编号无效', page: '视频页面解析失败', media: '此视频没有可用的媒体地址' },
    },
  },
};

// 七个语言里只填必填项；没有译文的键会回退到简体中文原文。
const LOCALES = ['zh-Hant', 'ja', 'ko', 'en', 'es', 'ru', 'ar'];

function buildI18n(site) {
  const messages = [site.description, site.searchHint,
    site.zh.errors.list, site.zh.errors.id, site.zh.errors.page, site.zh.errors.media];
  const i18n = {};
  for (const locale of LOCALES) {
    // 站点名与错误文案在各语言下保持原文，避免误译造成排查困难。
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
    language: 'en',
    description: site.description,
    base: site.base,
    domains: site.domains,
    detailPath: site.detailPath,
    idPattern: site.idPattern,
    linkPatterns: site.linkPatterns,
    feeds: site.feeds,
    defaultFeed: site.defaultFeed,
    searchHint: site.searchHint,
    ...(site.searchPath ? { searchPath: site.searchPath } : {}),
    i18n: buildI18n(site),
  };
  // 用回调替换，避免 JSON 里的 $ 被当成替换模式。
  const serialized = JSON.stringify(config, null, 2);
  return template.replace('__CONFIG__', () => serialized);
}

for (const [key, site] of Object.entries(SITES)) {
  const code = render(key, site);
  await writeFile(path.join(root, 'assets', 'sources', key + '.js'), code, 'utf8');
  console.log('已生成 assets/sources/' + key + '.js');
}
console.log('共生成', Object.keys(SITES).length, '个 KVS 站点插件');
