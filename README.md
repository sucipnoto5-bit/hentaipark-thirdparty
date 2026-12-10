# HentaiPark 第三方源

给 [HentaiPark](https://github.com/twobirdsfly/Hentai-Park) 用的第三方站点插件仓库。插件按官方插件协议编写，安装方式和官方源一样：在应用里粘贴一个 HTTPS 地址。

## 支持的站点

共 26 个站点，按官方分类归组。全部通过真实请求验证（164 项检查全部通过）。

### 成人视频（adult，13 个）

| key | 站点 | 能力 |
| --- | --- | --- |
| `anyshemale` | AnyShemale | 最新、搜索、多清晰度 MP4 |
| `bemyhole` | BeMyHole | 热门、搜索、多清晰度 MP4 |
| `femdomvc` | FemdomVC | 最新、搜索、MP4 |
| `hardsexvids` | HardSexVids | 最新、搜索、多清晰度 MP4 |
| `pornhat` | PornHat | 最新/热门/趋势、搜索、HLS 多清晰度 |
| `punishbang` | PunishBang | 最新、搜索、MP4 |
| `ruleporn` | RulePorn | 最新、搜索、多清晰度 MP4 |
| `shemale6` | Shemale6 | 最新、搜索、多清晰度 MP4 |
| `sunporno` | SunPorno | 首页、搜索、多清晰度 MP4 |
| `theyarehuge` | TheyAreHuge | 最新、热门、搜索、多清晰度 MP4 |
| `thothub` | ThotHub | 最新、搜索、MP4 |
| `watchporn` | WatchPorn | 最新、搜索、MP4 |
| `xxbrits` | XXBrits | 首页、搜索、多清晰度 MP4 |

### 三次元美图（gallery，5 个）

| key | 站点 | 能力 |
| --- | --- | --- |
| `adultovip` | Adulto VIP | 最新、搜索、整套原图（WP REST） |
| `bodgirls` | BodGirls | 最新、搜索、整套原图（WP REST） |
| `nudostar` | NudoStar | 最新、搜索、整套原图（WP REST） |
| `reachporn` | ReachPorn | 最新、搜索、整套原图（WP REST） |
| `thepornlist` | ThePornList | 最新、搜索、整套原图（WP REST） |

### 录播（recording，3 个）

| key | 站点 | 能力 |
| --- | --- | --- |
| `camstreams` | CamStreams | 最新、热门、搜索、多清晰度 MP4 |
| `cloudbate` | CloudBate | 最新、搜索、MP4 |
| `xhomealone` | XHomeAlone | 最新、搜索、MP4 |

### 本子 / 漫画（doujin，3 个）

| key | 站点 | 能力 |
| --- | --- | --- |
| `hentaiera` | HentaiEra | 4 个分类、搜索、整套原图阅读 |
| `hentai4free` | Hentai4Free | 最新、搜索、整套原图（WP REST） |
| `multporn` | Multporn | 最近更新、搜索、整套原图阅读 |

### 二次元美图（illustration，1 个）

| key | 站点 | 能力 |
| --- | --- | --- |
| `e621` | e621 | 官方 API、标签语法、分级筛选、标签联想 |

### JAV（jav，1 个）

| key | 站点 | 能力 |
| --- | --- | --- |
| `kissjav` | KissJAV | 最新、搜索、MP4 |

这些站点的 key 与官方 101 个站点完全不重合，安装后与官方站点并存，不会覆盖任何官方条目。

### 站点来源

全部站点来自 `xxx.xxx` 站点目录的实测筛选：该站 sitemap 共 1611 个页面，爬出 512 个唯一外链域名，逐个探测后 312 个可访问。其中 23 个是 KVS 架构（批量接入 12 个）、59 个有 WordPress REST API（挑出 6 个有图集内容的接入）。

### 两条接入路线

| 路线 | 适用站点 | 原理 |
| --- | --- | --- |
| KVS 模板 | `tools/source-templates/kvs.js` | 详情页 HTML 里的 `video_url` 变量直接给 MP4 地址 |
| WordPress REST | `tools/source-templates/wp-gallery.js` | `/wp-json/wp/v2/posts` 返回 JSON，正文 `<img>` 就是图集 |

两条路线都不需要过 Cloudflare 挑战，这是能稳定验证的前提。

## 安装

1. 在应用「我的 → 站点 → 添加站点」里粘贴发布清单地址：

   ```
   https://raw.githubusercontent.com/<owner>/<repo>/sources/index.json
   ```

2. 弹窗会列出本仓库的全部站点，逐个点开预览，确认后安装。

`<owner>/<repo>` 换成实际仓库地址。首次使用需要先把本仓库推送到 GitHub，并让发布工作流生成 `sources` 分支（见下文）。

安装后站点显示为「第三方站点」。更新方式是回到站点管理里点「从原地址更新」，第三方源没有后台自动检查更新。

## 目录结构

```
assets/sources/
  index.json               插件清单：key / name / version / minAppVersion / type / category / file / description
  <key>.js                 一个站点一个文件，文件名必须等于 key
tools/
  build_index.mjs          生成发布清单：raw 绝对地址 + sha256
  build_kvs_sources.mjs    从模板批量生成 KVS 系站点插件
  source-templates/kvs.js  KernelVideoSharing 系站点模板（不是可安装插件）
test/
  verify.mjs               真实请求验证脚本
  probe_all.py             批量探测站点可达性与平台特征
  probe_detail.py          探测详情页的媒体提取方式
  runner/                  官方 Node 宿主的本地副本（加上了测试用代理支持）
```

## 本地开发

验证脚本复用官方仓库的运行时，只读，不修改官方仓库：

```bash
# 需要先克隆官方仓库到同级目录
git clone https://github.com/twobirdsfly/Hentai-Park.git ../Hentai-Park
npm ci --prefix ../Hentai-Park/tools/source-runner

# 需要代理时（Clash 等），设置 CONNECT 代理
export PARK_TEST_PROXY=http://127.0.0.1:7897

# 全部站点
node test/verify.mjs
# 单个站点
node test/verify.mjs pornhat
```

验证覆盖：首页、第二页、搜索、详情、封面解码、章节页图片或视频媒体。封面与章节图必须真正解码成图片，不能只看 HTTP 200。

### 批量新增 KVS 系站点

`camstreams`、`kissjav`、`theyarehuge`、`xxbrits` 由模板生成。新增同类站点时，在 `tools/build_kvs_sources.mjs` 的 `SITES` 表里加一项，然后：

```bash
node tools/build_kvs_sources.mjs
```

## 发布

```bash
node tools/build_index.mjs \
  --repo <owner>/<repo> \
  --commit "$(git rev-parse HEAD)" \
  --output dist/index.json
```

`build_index.mjs` 会逐条检查 key、版本、分类、文件名，计算脚本 sha256，把 `file` 换成 `https://raw.githubusercontent.com/<owner>/<repo>/<commit>/assets/sources/<key>.js`。可选 `--previous <旧清单>` 用于禁止降版和同版本改内容。

推送 `main` 后，`.github/workflows/publish.yml` 会自动跑一次校验，并把生成结果提交到 `sources` 分支。用户端只需要 `sources` 分支上的 `index.json`。

## 写插件时必须遵守的约束

- `key` 只允许 `[A-Za-z0-9_-]`，1–100 位，不能是 `_app`；不能与官方站点重名。
- `apiVersion` 必须等于应用运行时的 `Park.API_VERSION`（当前 2）。
- `minAppVersion` 不能高于用户安装的应用版本，否则应用拒绝安装。
- 脚本不超过 4 MiB。
- 所有请求走公网 HTTPS，保留 TLS 校验；`domains` 只写站点自身可注册域名，图片 CDN 放 `imageHeaders`/`imageNetwork`，视频放 `media`。
- 界面文案用简体中文原文，并在 `i18n` 里补齐 `zh-Hant`、`ja`、`ko`、`en`、`es`、`ru`、`ar` 七种。
- 修改脚本必须同时提高脚本内的 `version` 和 `index.json` 中的 `version`。

协议全文见官方仓库的 `docs/SOURCE_API.md`。

## 未接入的站点

Semrush 全球成人榜（80 个域名）已全部实测，以下站点在 Node 端拿不到可用内容，暂不接入。

### Cloudflare 站点：实测结论

官方有 23 个插件用 `network.mode: 'browser'`，所以 Cloudflare 本身不是障碍。我用本机真实 Chrome 逐个打开实测，并对每站尝试了 4 种绕行方式（WP REST API、RSS、sitemap、AMP），结果分三类：

**能过挑战的（普通 JS 挑战）**

`missav.ai`、`hentaihaven.xxx`、`javgg.net` 在 Chrome 里能加载出真实页面。前两个官方已有插件，`javgg.net` 每次导航都重新触发挑战、无法稳定拿到内容，均不接入。

**过不了挑战的（Turnstile 托管挑战）**

`hqporner.com`、`spankbang.party`、`allporncomic.com`、`hentairead.com` 在 Chrome 里始终停在「请稍候…」验证页，等 20–40 秒、刷新多次都不放行。它们的 WP REST API、RSS、sitemap、AMP 入口同样全部 403。这类站点是站点侧策略，插件层无解。

**需要交互验证的**

`rule34.xxx` 是 CAPTCHA 页，`javgg.net` 是 `_cf_chl` 挑战，都需要人工交互。

### 媒体由前端脚本注入

`beeg.porn`、`pornzog.com`、`superporn.com`、`sexvid.xxx`、`hentaimama.io`、`hentaila.tv`、`upskirt.tv`、`xxxbp.tv`、`xxxbule.com`、`javtiful.com`、`twpornstars.com`

详情页 HTML 里没有可直接使用的媒体地址，需要执行站点 JS 才能拿到，插件层无法稳定解析。

### 直链不可访问

`xxxbule.com` 的 CDN（`mjedge.net`）在本机不可达；`upskirt.tv`、`xxxbp.tv` 的 MP4 直链返回 403，需要站点签名或 Cookie。

### 地域限制

`porntrex.com` 返回 “Service Unavailable in the UK”，`f95zone.to`、`colliderporn.com`、`thothd.com`、`rule34.world` 返回 451（法律原因不可用）。

### 其他

`onlyfans.com`、`fetlife.com`、`superchatlive.com` 需要登录或为直播平台；`dlsite.com` 是正版商店；`rutube.ru`、`livedoor.biz`、`candy.ai` 不是成人内容站；`donmai.us` 是 Danbooru 的域名（已在官方源中）；`xnxx.tv`、`xnxx2.com`、`xvideos3.com` 是主站的镜像域名；`wnacg.com`、`nhentai.to` 已在官方源中。

### `xxx.xxx`

`https://www.xxx.xxx/` 能访问，但它是**站点导航与评测站**，本身不托管内容：首页 268 个外链都指向别家站点。做成插件只能列出它推荐的站点再跳转，用户点进去仍要离开应用，不符合本站「内容源」的定位，因此不做。

## 免责

本仓库只包含站点解析脚本，不托管任何内容。内容与访问权限由原站决定，仅限成年人在当地法律允许的范围内使用。
