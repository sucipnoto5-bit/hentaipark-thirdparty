/*
 * WordPress 图集站通用模板。
 *
 * 这个文件不是可直接安装的插件，而是 tools/build_wp_sources.mjs 的输入模板。
 * 生成时把下面的 CONFIG 占位符替换成实际站点配置，产出一个独立的 <key>.js。
 *
 * 走 WP REST API：/wp-json/wp/v2/posts，不经过站点 HTML，也不受 Cloudflare 影响。
 * 一个帖子就是一个图集作品，正文里的 <img> 按顺序作为章节页面。
 */
(function () {
'use strict';

const CONFIG = {
  "key": "thepornlist",
  "name": "ThePornList",
  "version": "0.0.1",
  "category": "gallery",
  "color": "#455A64",
  "language": "en",
  "description": "欧美图集与站点评测，走官方 REST 接口",
  "base": "https://thepornlist.net",
  "domains": [
    "thepornlist.net"
  ],
  "searchHint": "用标题关键词搜索",
  "i18n": {
    "zh-Hant": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    },
    "ja": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    },
    "ko": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    },
    "en": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    },
    "es": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    },
    "ru": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    },
    "ar": {
      "欧美图集与站点评测，走官方 REST 接口": "欧美图集与站点评测，走官方 REST 接口",
      "用标题关键词搜索": "用标题关键词搜索",
      "作品编号无效": "作品编号无效",
      "站点返回的数据无效": "站点返回的数据无效",
      "未知列表": "未知列表",
      "此作品没有可读的图片": "此作品没有可读的图片",
      "标签": "标签"
    }
  }
};
const BASE = CONFIG.base;
const API = BASE + '/wp-json/wp/v2';
const pageOf = value => Math.max(1, Math.floor(Number(value) || 1));

function idOf(value) {
  const id = String(value == null ? '' : value);
  if (!/^[1-9]\d{0,11}$/.test(id)) throw Park.error('NOT_FOUND', '作品编号无效');
  return id;
}

// 图片来自站点自身或 CDN，只校验公网 HTTPS。
function imageUrl(value, base) {
  try {
    const url = new URL(String(value || '').trim(), base);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return '';
    return Park.url.parse(url.href, base, [url.hostname])?.href || '';
  } catch (_) { return ''; }
}

const stripTags = value => Park.html.unescape(String(value || '').replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ').trim();

// WP 的 title/description 是 HTML 片段，需要去掉标签和实体。
function titleOf(post) {
  return stripTags(post?.title?.rendered || post?.title || '');
}

function imagesOf(post) {
  const content = String(post?.content?.rendered || '');
  const out = [], seen = new Set();
  for (const match of content.matchAll(/<img[^>]+src="([^"]+)"/g)) {
    const url = imageUrl(match[1], BASE);
    if (!url || seen.has(url)) continue;
    // 过滤主题图标、emoji、头像等非内容图。
    if (/\/(?:emoji|avatar|icon|logo|spinner|blank)\./i.test(url)) continue;
    if (/\/wp-(?:includes|admin)\//i.test(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

function itemOf(post) {
  if (!post || !Number.isSafeInteger(post.id)) throw Park.error('PARSE', '站点返回的数据无效');
  const title = titleOf(post);
  if (!title) return null;
  const images = imagesOf(post);
  // 没有图片的帖子不是图集，跳过。
  if (!images.length) return null;
  return {
    id: String(post.id),
    title,
    cover: images[0],
    // 原站部分图片文件可能已缺失，其余图片作为封面候选。
    coverImages: images.slice(1, 4),
    url: String(post.link || BASE),
    coverAspect: null,
    uploaded: String(post.date || ''),
    subtitle: stripTags(post.excerpt?.rendered || '').slice(0, 120),
    mediaKind: 'comic',
    pages: images.length,
    tags: [],
    authors: [],
  };
}

Park.register({
  i18n: CONFIG.i18n,
  key: CONFIG.key, name: CONFIG.name, version: CONFIG.version, minAppVersion: '0.13.6',
  type: 'comic', category: CONFIG.category, language: CONFIG.language || 'en', color: CONFIG.color,
  homepage: BASE + '/',
  description: CONFIG.description,
  domains: CONFIG.domains,
  network: {mode: 'native', vpnHint: true},
  imageHeaders: {Referer: BASE + '/'},
  idPattern: '^(\\d{1,12})$',
  defaultFeed: 'latest',
  feeds: [{key: 'latest', label: '最新'}],
  searchHint: CONFIG.searchHint,
  browseLayout: 'grid',

  async api(path, params) {
    const data = await this.http.json(API + path, {params, timeout: 30000});
    if (!Array.isArray(data)) throw Park.error('PARSE', '站点返回的数据无效');
    return data;
  },
  async listing(params, page) {
    const rows = await this.api('/posts', {...params, per_page: 20, page: pageOf(page)});
    const items = [];
    for (const post of rows) {
      const row = itemOf(post);
      if (row) items.push(row);
    }
    // 列表不逐条探测图片，封面缺失由详情页补正。
    return {items, page: pageOf(page), hasNext: rows.length >= 20};
  },
  async feed(key, req) {
    if (key !== 'latest') throw Park.error('CONFIG', '未知列表');
    return this.listing({orderby: 'date', order: 'desc'}, req.page);
  },
  async search(req) {
    const keyword = String(req.keyword || '').trim();
    if (!keyword) return {items: [], page: 1, hasNext: false};
    return this.listing({search: keyword.slice(0, 100), orderby: 'relevance'}, req.page);
  },
  async detail(value) {
    const id = idOf(value);
    const post = await this.http.json(API + '/posts/' + id, {timeout: 30000});
    if (!post || String(post.id) !== id) throw Park.error('NOT_FOUND', '作品编号无效');
    const row = itemOf(post);
    if (!row) throw Park.error('UNSUPPORTED', '此作品没有可读的图片');
    // 首图可能 404，挑第一张真正可访问的作为封面。
    row.cover = await this.firstUsable(imagesOf(post));
    const tags = [];
    for (const term of post._embedded?.['wp:term'] || []) {
      for (const entry of term || []) {
        if (entry && typeof entry.name === 'string' && entry.name.trim()) {
          tags.push({name: entry.name.trim(), keyword: entry.name.trim()});
        }
      }
    }
    return {
      ...row,
      description: stripTags(post.content?.rendered || '').slice(0, 4000),
      tags: tags.length ? [{namespace: 'tags', label: '标签', tags}] : [],
      chapters: null,
    };
  },
  async chapter(value, chapterId) {
    if (chapterId && chapterId !== '_') throw Park.error('NOT_FOUND', '作品编号无效');
    const id = idOf(value);
    const post = await this.http.json(API + '/posts/' + id, {timeout: 30000});
    if (!post || String(post.id) !== id) throw Park.error('NOT_FOUND', '作品编号无效');
    const images = imagesOf(post);
    if (!images.length) throw Park.error('UNSUPPORTED', '此作品没有可读的图片');
    return {pages: images.map(url => ({url, headers: {Referer: BASE + '/'}}))};
  },
  // 原站可能有图片文件缺失，封面挑第一张真正可访问的。
  async firstUsable(images) {
    for (const url of images.slice(0, 5)) {
      try {
        const response = await this.http.get(url, {
          timeout: 15000,
          headers: {Referer: BASE + '/'},
          allowStatus: [200, 206],
        });
        if (response.ok) return url;
      } catch (_) { /* 换下一张 */ }
    }
    return images[0];
  },
});
})();
