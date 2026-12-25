(function () {
  const CFG = {
    key: 'hentaihub',
    name: 'HentaiHub',
    language: 'ru',
    color: '#9B59B6',
    homepage: 'https://v4.hentai-hub.net',
    description: 'Hentai (субтитры)',
    domains: ['v4.hentai-hub.net', 'hentai-hub.net', 'cdn2.hentaigo.me'],
    BASE: 'https://v4.hentai-hub.net',
    CDN: 'https://cdn2.hentaigo.me',
    imageHeaders: {
      Referer: 'https://v4.hentai-hub.net/'
    },
    media: {
      mode: 'native',
      origin: 'https://v4.hentai-hub.net',
      scope: 'session', domains: ['v4.hentai-hub.net','hentai-hub.net','cdn2.hentaigo.me']
    }
  };

  function absUrl(base, raw) {
    const value = String(raw || '').trim();
    if (!value || /^data:/i.test(value)) return '';
    try {
      return new URL(value.replace(/^\/\//, 'https://'), base).href;
    } catch (_) {
      return '';
    }
  }

  function parseHtml(html) {
    if (typeof Park !== 'undefined' && Park.html && typeof Park.html.parse === 'function') {
      return Park.html.parse(html);
    }
    if (typeof DOMParser !== 'undefined') {
      return new DOMParser().parseFromString(String(html || ''), 'text/html');
    }
    return null;
  }

  function textOf(el) {
    if (!el) return '';
    if (typeof Park !== 'undefined' && Park.html && typeof Park.html.text === 'function') {
      return String(Park.html.text(el) || '').trim();
    }
    return String(el.textContent || '').trim();
  }

  const studios = '37c-Binetsu|@ OZ|Almond Collective|Amour|Antechinus|Animac|Arms|Blue Eyes|Bootleg|BOMB! CUTE! BOMB!|BreakBottle|BugBug|Bunnywalker|Celeb|Central Park Media|ChiChinoya|ChuChu|Circle Tribute|Comic Media|CoCoans|Collaboration Works|Cosmos|Cranberry|Crimson|D3|Daiei|demodemon|Digital Works|Discovery|EBIMARU-DO|Echo|ECOLONUN|Edge|Erozuki|evee|FINAL FUCK 7|Five Ways|fruit|GOLD BEAR|gomasioken|Green Bunny|Hoods Entertainment|Hot Bear|Hykobo|Jellyfish|Jumondo|kate_sai|KENZsoft|King Bee|Knack|Kuril|L.|Lemon Heart|Lilix|Lune Pictures|Magic Bus|Magin Label|Marigold|Mary Jane|Media Blasters|MediaBank|Moon Rock|Moonstone Cherry|MS Pictures|Mousou Senka|Metro notes|Majin Petit|Milky|Nihikime no Dozeu|NuTech Digital|nur|Pashmina|Pink Pineapple|Pinkbell|Pixy Soft|Pocomo Premium|PoRO|Project No.9|Queen Bee|Rabbit Gate|sakamotoJ|SANDWICHWORKS|Schoolzone|seismic|SELFISH|Seven|Shadow Prod. Co.|Shinyusha|Showten|Suiseisha|Soft on Demand|STARGATE3D|Studio 9 Maiami|Studio Deen|Studio Fantasia|Studio FOW|studio GGB|Studio Zealot|Suzuki Mirano|SYLD|T-Rex|TOHO|Toranoana|TYS Work|Umemaro-3D|Union Cho|Valkyria|Vanilla|White Bear|X City|Y.O.U.C.|yosino|ZIZ'.split('|');
  const basicTags = 'HD|X-ray|Русская озвучка|3D Хентай|AI-Upscale|Без цензуры|С цензурой|В цвете|Фэнтези|Исекай|Комедия|Классика|Романтика|Ужасы'.split('|');
  const quickTags = [...new Set([...basicTags,...'Юри|Махо-сёдзё|Белые волосы|Блондинка|Брюнетка|Красные волосы|Короткие волосы|Конский хвост|Двойной хвост|Розовые волосы|Рыжеволосая|Синие волосы|Шатенка|В очках|В юбке|В шортиках|Косплей|Купальник|Спортивная одежда|Чулки|Униформа|Горячие источники|Пляж|Офис|Коллега|Пара|От первого лица|С сюжетом'.split('|')])];
  const normalize = value => String(value).trim().replace(/\s+/g, ' ');
  function categoryNames(selected, free) {
    if (!Array.isArray(selected)) throw new Error('Сбросьте старые фильтры HentaiHub.');
    const names = [...new Set([...selected,...String(free||'').split(',')].map(normalize).filter(Boolean))];
    return names.map(name => {
      if (name.length>256 || /[,/\\?#=\x00-\x1f]/.test(name) || /^(tags?|brands?|studios?):/i.test(name))
        throw new Error('HentaiHub: сбросьте старые фильтры и проверьте названия.');
      return encodeURIComponent(name.replace(/ /g,'\u00a0'));
    }).join(',');
  }
  const options = [
    {key:'sorting', label:'Сортировка', type:'select', default:'feed', values:[
      {value:'feed',label:'Как во вкладке'},
      ...[['date','По дате добавления'],['views','По просмотрам'],['rating','По рейтингу'],
          ['updated','По дате обновления'],['release','По дате выхода'],['duration','По длительности'],
          ['title','По названию']].flatMap(([key,label])=>['desc','asc'].map(order=>({
            value:key+'-'+order,label:label+' '+(key==='title'?(order==='asc'?'A–Z':'Z–A'):(order==='asc'?'↑':'↓'))
          })))
    ]},
    {key:'quickTags',label:'Теги',type:'multi',values:quickTags.map(label=>({label,value:label})),default:[]},
    {key:'tags',label:'Теги с сайта',type:'multi',dynamic:true,values:[],default:[]},
    {key:'extraTags',label:'Другие теги через запятую',type:'text',default:''},
    {key:'studioMode',label:'Выбранные студии',type:'select',default:'include',values:[
      {value:'include',label:'Показывать только их'},{value:'exclude',label:'Исключить'}]},
    {key:'studios',label:'Студии и бренды',type:'multi',values:studios.map(label=>({label,value:label})),default:[]},
    {key:'extraStudio',label:'Другие студии через запятую',type:'text',default:''},
    {key:'preset',label:'Ссылка qqfilter с сайта (заменяет выбор выше)',type:'text',default:''}
  ];

  Park.register(Object.assign({}, CFG, {
    version: '0.0.21',
    settings: [{key:'sitePlayer',type:'switch',label:'Открывать плеер сайта',default:false}],
    account: {
      type: 'password',
      title: 'Вход в HentaiHub',
      hint: 'Логин или e-mail и пароль аккаунта HentaiHub. Пароль не сохраняется отдельно: приложение сохраняет только входные Cookie сессии.',
      loginUrl: 'https://v2.hentai-hub.net/index.php?do=login',
      cookieUrl: 'https://v2.hentai-hub.net/',
      requiredCookies: ['dle_user_id', 'dle_password'],
      fields: [
        {key:'login',label:'Логин или e-mail'},
        {key:'password',label:'Пароль',secret:true}
      ],

      async login(values) {
        const login = String(values?.login || '').trim();
        const password = String(values?.password || '').trim();
        if (!login || !password) throw Park.error('LOGIN_REQUIRED', 'Введите логин и пароль.');

        const accountBase = 'https://v2.hentai-hub.net';
        const loginUrl = accountBase + '/index.php?do=login';
        let res;
        try {
          res = await this.http.post(loginUrl, {
            mode: 'native',
            readOnly: true,
            followRedirects: true,
            headers: {
              Referer: loginUrl,
              Origin: accountBase,
              'X-Requested-With': 'XMLHttpRequest'
            },
            form: {login_name: login, login_password: password, login: 'submit'}
          });
        } catch (e) {
          if (e?.code === 'CONFIRM_REQUIRED') throw e;
          throw Park.error('NETWORK', 'Не удалось отправить данные входа.');
        }

        if (res?.status && (res.status >= 500)) {
          throw Park.error('NETWORK', 'Сервис входа временно недоступен.');
        }

        const body = typeof res?.body === 'string' ? res.body : '';
        this.checkAccess(res, loginUrl);
        if (/Введен неправильный логин или пароль|неправильный логин|Неверный логин|login_err/i.test(body)) {
          throw Park.error('LOGIN_REQUIRED', 'Неверный логин или пароль.');
        }

        const cookies = await this.cookies.get(accountBase + '/');
        if (!cookies.dle_user_id || !cookies.dle_password) {
          throw Park.error('LOGIN_REQUIRED', 'Вход не подтверждён сайтом. Проверьте логин и пароль.');
        }

        const name = login;
        this.store.set('account', {name});
        await this.store.flush();
        return {name};
      },

      async status() {
        const accountBase = 'https://v2.hentai-hub.net';
        const cookies = await this.cookies.get(accountBase + '/');
        const configured = !!(cookies.dle_user_id || cookies.dle_password);
        if (!cookies.dle_user_id || !cookies.dle_password) {
          this.store.set('account', null);
          await this.store.flush();
          return {loggedIn:false, configured:false, name:''};
        }

        let res;
        try {
          res = await this.http.get(accountBase + '/', {headers:{Referer:accountBase+'/'}});
        } catch (e) {
          if (e?.code === 'CONFIRM_REQUIRED') throw e;
          this.store.set('account', null);
          await this.store.flush();
          return {loggedIn:false, configured:true, name:''};
        }

        this.checkAccess(res, accountBase + '/');
        if (!res?.ok || typeof res.body !== 'string') {
          this.store.set('account', null);
          await this.store.flush();
          return {loggedIn:false, configured:true, name:''};
        }

        const doc = parseHtml(res.body);
        const body = textOf(doc?.querySelector('body')).replace(/\s+/g, ' ');
        const loggedIn = /\b(?:action=logout|\?action=logout|do=profile|\?do=profile)\b/i.test(res.body) ||
          /<[^>]+class=["'][^"']*header_sign[^"']*["'][^>]*>[\s\S]*?Выход/i.test(res.body) ||
          /Профиль|Личный кабинет|Выход из аккаунта/i.test(body);

        if (!loggedIn) {
          this.store.set('account', null);
          await this.store.flush();
          return {loggedIn:false, configured:true, name:''};
        }

        const account = this.store.get('account') || {};
        const name = String(account.name || 'Аккаунт HentaiHub').trim();
        this.store.set('account', {name});
        await this.store.flush();
        return {loggedIn:true, configured:true, name};
      },

      async logout() {
        const accountBase = 'https://v2.hentai-hub.net';
        try {
          await this.http.get(accountBase + '/index.php?action=logout', {
            headers:{Referer:accountBase+'/'}, followRedirects:true
          });
        } catch (_) {}
        await this.cookies.clear(accountBase + '/');
        this.store.set('account', null);
        await this.store.flush();
      }
    },
    minAppVersion: '0.13.6',
    type: 'video',
    category: 'anime',
    network: {
      mode: 'auto', origin: CFG.BASE, vpnHint: false,
      confirmation: {
        selector: '#age-gate, .age-gate, #age_gate, [id*="age-verif" i], [class*="age-verif" i], #canvasCaptcha, #patternCaptcha, .captcha-container, .captcha-image',
        readySelector: '#dle-content, .main-container, .card-poster, .recent_up_main'
      }
    },

    checkAccess(res, url) {
      if (typeof res?.body !== 'string' || !/^\s*</.test(res.body)) return;
      const doc = parseHtml(res.body);
      const title = textOf(doc?.querySelector('title')).replace(/\s+/g, ' ');
      const text = textOf(doc?.querySelector('body')).replace(/\s+/g, ' ');
      if (/подтвердите возраст|подтверждение возраста|age verification/i.test(title) ||
          (/мне исполнилось 18 лет/i.test(text) && /закрашенные точки|сайт для взрослых/i.test(text))) {
        throw Park.error('CONFIRM_REQUIRED', '请在站点页面完成年龄确认后重试', { url: res.url || url });
      }
    },
    defaultFeed: 'home',
    feeds: [
      { key: 'latest', label: 'Новые', options },
      { key: 'popular', label: 'По просмотрам', options },
      { key: 'trending', label: 'Популярное', options: [
        {key:'period',label:'Период популярности',type:'select',default:'site',values:[
          {value:'site',label:'Как на сайте'},
          {value:'day',label:'За день'}, {value:'week',label:'За неделю'},
          {value:'month',label:'За месяц'}, {value:'four',label:'За 4 месяца'},
          {value:'half',label:'За полгода'}, {value:'year',label:'За год'}
        ]}
      ] },
      { key: 'recommended', label: 'Рекомендации' },
      { key: 'rating', label: 'Рейтинг', options },
      { key: 'home', label: 'Главная', options }
    ],

    searchFilters: options,
    async filterOptions({filter}) {
      if (filter!=='tags') return [];
      const names = new Set(basicTags);
      const url = this.BASE+'/';
      const res = await this.http.get(url);
      this.checkAccess(res,url);
      if (res?.ok && typeof res.body==='string') {
        const doc = parseHtml(res.body);
        const labels = new Map([...doc.querySelectorAll('label[for]')].map(l=>[l.getAttribute('for'),l]));
        for (const el of doc.querySelectorAll('input[type="checkbox"], [data-tag], [data-tag-id]')) {
          const label=el.closest('label') || labels.get(el.id);
          const hint=['name','id','class','data-type'].map(k=>el.getAttribute(k)||'').join(' ');
          if (!/tag/i.test(hint) && !el.closest('[data-tag],[data-tag-id],[data-filter="hentai_tags"],.hentai-tags')) continue;
          const name=normalize(textOf(label) || el.getAttribute('data-tag') || el.getAttribute('aria-label') || el.getAttribute('value') || '');
          if (name && name.length<=128 && !/^(?:on|\d+)$|[,/\\?#=]/.test(name)) names.add(name);
        }
      }
      return [...names].slice(0,500).map(label=>({label,value:label}));
    },

    filterUrl(page, sort, order, f={}) {
      const p = Math.max(1, Math.floor(Number(page) || 1));
      const pagePart = p > 1 ? 'page/'+p+'/' : '';
      const base = this.BASE+'/hentai/qqfilter/';
      const preset=String(f.preset || '').trim();
      if (preset) {
        const u=new URL(preset,this.BASE);
        if (u.origin!==this.BASE || u.username || u.password || u.search || u.hash ||
            !u.pathname.startsWith('/hentai/qqfilter/') || /[\\]|%2f|%5c|%2e/i.test(u.pathname))
          throw new Error('Нужна ссылка каталога HentaiHub с /hentai/qqfilter/ без параметров входа.');
        const path=u.pathname.replace(/\/page\/\d+\/?$/,'/').replace(/\/+$/,'');
        if (!/^\/hentai\/qqfilter\/(?:!?[\w-]+=[^/]+\/)*!?[\w-]+=[^/]+$/.test(path))
          throw new Error('HentaiHub: не удалось прочитать ссылку фильтра.');
        return this.BASE+path+'/'+pagePart;
      }
      if (f.sorting && f.sorting!=='feed') {
        if (!options[0].values.some(x=>x.value===f.sorting)) throw new Error('Неизвестная сортировка');
        [sort,order]=f.sorting.split('-');
      }
      const parts=[];
      const studioNames=categoryNames(f.studios||[],f.extraStudio);
      const list=v=>Array.isArray(v)?v:v?[v]:[];
      const tagNames=categoryNames([...list(f.quickTags),...list(f.tags)],f.extraTags);
      if (studioNames) parts.push((f.studioMode==='exclude'?'!studios=':'studios=')+studioNames);
      if (tagNames) parts.push('hentai_tags='+tagNames);
      return base+[...parts,'sort='+sort,'order='+order].join('/')+'/'+pagePart;
    },

    abs(value) { return absUrl(this.BASE, value); },

    slug(value) {
      const raw=String(value || '').trim();
      if (/^[\w%-]+$/.test(raw)) return raw;
      try {
        const u=new URL(raw,this.BASE);
        if (![this.BASE,'https://hentai-hub.net'].includes(u.origin) || u.username || u.password) return '';
        return /^\/hentai\/([\w%-]+)\.html$/i.exec(u.pathname)?.[1] || '';
      } catch (_) { return ''; }
    },

    workUrl(value, hint) {
      let slug=this.slug(value);
      if (!slug) throw Park.error('PARSE','HentaiHub: не удалось прочитать ссылку тайтла.');
      const longer=this.slug(hint);
      if (/^\d+$/.test(slug) && longer.startsWith(slug+'-')) slug=longer;
      return this.BASE+'/hentai/'+slug+'.html';
    },

    coverOf(el) {
      const img = el.querySelector('.card-poster img, img');
      return this.abs(img?.getAttribute('data-src') || img?.getAttribute('data-original') ||
        img?.getAttribute('data-lazy-src') || img?.getAttribute('src'));
    },

    cardOf(card, link) {
      const href=link?.getAttribute('href');
      const actual=href && this.slug(this.abs(href));
      const id=actual || this.slug(card.getAttribute('data-id'));
      const title = textOf(card.querySelector('.card-title, .short-title, h2, h3')) ||
        String(card.querySelector('img')?.getAttribute('alt') || link?.getAttribute('title') || '').trim() ||
        textOf(link);
      if (!id || !title) return null;
      const views = textOf(card.querySelector('.card-views-overlay span')).replace(/\s+/g, '');
      const rating = textOf(card.querySelector('.rating-label'));
      const subtitle = [views && views + ' просм.', rating && '★ ' + rating].filter(Boolean).join(' · ');
      return {id, title, subtitle: subtitle || undefined, cover: this.coverOf(card),
        coverAspect: 2 / 3, url: this.workUrl(id)};
    },

    cardsLegacy(root) {
      return [...root.querySelectorAll('[data-id]')]
        .filter(el => el.querySelector('a.card-link, .card-title, .card-poster, a[href*="/hentai/"]'))
        .map(el => this.cardOf(el, [el,...el.querySelectorAll('a[href]')].find(a=>a.getAttribute('href') && this.slug(this.abs(a.getAttribute('href'))))));
    },

    cardsGeneric(root) {
      return [...root.querySelectorAll('a[href*=".html"]')].map(link => {
        const card = link.closest('[data-id], .card, .shortstory, article') || link;
        if (!card.querySelector('img') || !/\/hentai\/[\w%-]+\.html(?:[?#]|$)/i.test(this.abs(link.getAttribute('href')))) return null;
        return this.cardOf(card, link);
      });
    },

    cards(doc) {
      const root = doc.querySelector('#dle-content') || doc;
      const items = [], ids = new Set(), urls = new Set();
      for (const item of [...this.cardsLegacy(root), ...this.cardsGeneric(root), ...(root!==doc && !root.querySelector('a[href*=".html"]') ? this.cardsGeneric(doc):[])]) {
        if (!item || ids.has(item.id) || urls.has(item.url)) continue;
        items.push(item);
        ids.add(item.id);
        urls.add(item.url);
      }
      return items;
    },

    parseCards(html) {
      const doc = parseHtml(html);
      if (!doc) throw new Error('HentaiHub: отсутствует HTML-парсер.');
      const items = this.cards(doc);
      const pageLinks = [...doc.querySelectorAll('.pagination [data-page], .pagination a[href], .navigation a[href]')];
      const maxPage = pageLinks.reduce((acc, el) => {
        const n = Number(el.getAttribute('data-page') || /\/page\/(\d+)/.exec(el.getAttribute('href') || '')?.[1]) || 0;
        return Math.max(acc, n);
      }, 1);

      return { items, maxPage };
    },

    async listing(req, sort, order, section) {
      const page = Math.max(1, Math.floor(Number(req?.page) || 1));
      const url = section ? this.BASE + section + (page>1 ? 'page/'+page+'/' : '') :
        this.filterUrl(page, sort || 'date', order || 'desc', req?.options || req?.filters || {});

      const res = section === '/' ? await this.http.get(url, {document:true}) : await this.http.get(url, {
        headers: {
          Referer: `${this.BASE}/`,
          ...(section ? {} : {'X-Requested-With': 'XMLHttpRequest'})
        }
      });

      this.checkAccess(res, url);
      if (!res || !res.ok) {
        const status = res?.status || 0;
        throw Park.error ? Park.error('HTTP', `HTTP ${status}`) : new Error(`HTTP ${status}`);
      }

      let payload = res.body;
      if (typeof payload === 'string') {
        payload = payload.trim();
        if (!payload) throw new Error('HentaiHub: пустой ответ каталога.');
        if (!payload.startsWith('<')) {
          try { payload = JSON.parse(payload); }
          catch (_) { throw new Error('HentaiHub: неизвестный формат ответа каталога.'); }
        }
      }
      if (payload?.success === false) throw new Error('HentaiHub: сервер отклонил запрос каталога.');
      const html = typeof payload === 'string' ? payload :
        (payload?.data?.html ?? payload?.data ?? payload?.html);
      if (typeof html !== 'string') throw new Error('HentaiHub: в ответе нет разметки каталога.');
      const { items, maxPage } = this.parseCards(html);
      if (section==='/recommended/' && !items.length && page===1) {
        throw Park.error('PARSE','HentaiHub: в ответе нет рекомендаций. Проверьте раздел на сайте без входа. Возможно, нужен аккаунт или список загружается отдельно.');
      }
      if (!items.length && page === 1) {
        const title = textOf(parseHtml(html)?.querySelector('title')).slice(0, 90);
        throw new Error('HentaiHub: карточки не найдены. HTTP ' + res.status +
          (title ? ' — ' + title : ' — проверьте доступ к сайту и разметку каталога.'));
      }
      return {
        items,
        page,
        hasNext: page < maxPage && items.length > 0
      };
    },

    periodDays(period, html, doc) {
      const known = {day:1, week:7, month:31};
      if (Object.hasOwn(known,period)) return known[period];
      const labels = new Map([['four',/^(?:за )?4 мес(?:яца|\.)?$/i],
        ['half',/^(?:за )?(?:полгода|6 месяцев)$/i], ['year',/^(?:за )?год$/i]]);
      const label=labels.get(period);
      if (!label) throw new Error('Выберите период популярности заново.');
      const range={four:[110,130],half:[170,190],year:[360,366]}[period];
      const valid=n=>n>=range[0] && n<=range[1];
      for (const el of doc.querySelectorAll('button,a,label,li,span,div,[data-order],[data-days]')) {
        if (!label.test(textOf(el).replace(/\s+/g,' '))) continue;
        for (const node of [el,el.parentElement]) {
          if (!node || !label.test(textOf(node).replace(/\s+/g,' '))) continue;
          for (const attr of [...node.attributes]) {
            const n=Number(/views_top_(\d+)\b/.exec(attr.value)?.[1] ||
              (/^(?:data-(?:value|days|period|order)|value)$/.test(attr.name) ? attr.value : ''));
            if (valid(n)) return n;
          }
        }
      }
      const hits=[...new Set(Array.from(html.matchAll(/\bviews_top_(\d+)\b/g),m=>Number(m[1])).filter(valid))];
      if (hits.length===1) return hits[0];
      throw new Error('HentaiHub: код периода не найден. Выберите день, неделю или месяц.');
    },

    async trending(req,period) {
      if (Number(req?.page)>1) return {items:[],page:Number(req.page),hasNext:false};
      const url=this.BASE+'/browse/trending/';
      const page=await this.http.get(url);
      this.checkAccess(page,url);
      if (!page?.ok || typeof page.body!=='string' || new URL(page.url || url,url).origin!==this.BASE)
        throw new Error('HentaiHub: не удалось открыть страницу популярного.');
      const doc=parseHtml(page.body);
      const days=this.periodDays(period,page.body,doc);
      const hash=doc.querySelector('input[name="user_hash"]')?.getAttribute('value') ||
        /\b(?:dle_login_hash|user_hash|dle_user_hash)\b["']?\s*[:=]\s*["']([a-zA-Z0-9_-]{16,128})["']/.exec(page.body)?.[1];
      if (!/^[a-zA-Z0-9_-]{16,128}$/.test(hash || ''))
        throw new Error('HentaiHub: не найден параметр сеанса. Откройте «Как на сайте» и проверьте доступ.');
      const params="limit='100' template='modules/trending' navigation='no' from='0' cache='10m' order='views_top_"+days+"' category='13,14,16'";
      const res=await this.http.post(this.BASE+'/engine/ajax/controller.php?mod=custom_filter',{
        headers:{Referer:url,'X-Requested-With':'XMLHttpRequest'},
        form:{params,user_hash:hash},followRedirects:false
      });
      if (!res?.ok || typeof res.body!=='string') throw new Error('HentaiHub: ошибка рейтинга HTTP '+res?.status);
      const {items}=this.parseCards(res.body);
      if (!items.length) throw new Error('HentaiHub: рейтинг пуст. Проверьте доступ через «Как на сайте».');
      return {items:items.slice(0,100),page:1,hasNext:false};
    },

    async feed(key, req) {
      if (key === 'home') {
        // With no user filters, keep the original document navigation for manual verification.
        const f=req?.options || {};
        const filtered=(f.sorting && f.sorting!=='feed') ||
          ['quickTags','tags','studios','extraStudio','extraTags','preset'].some(k=>
            Array.isArray(f[k]) ? f[k].length>0 : !!String(f[k] || '').trim());
        if (filtered) return this.listing(req,'date','desc');
        if (Number(req?.page)>1) return {items:[],page:Number(req.page),hasNext:false};
        const home = await this.listing({page:1},null,null,'/');
        return {...home,hasNext:false};
      }
      if (key === 'trending') {
        const period=req?.options?.period || 'site';
        return period==='site' ? this.listing(req,null,null,'/browse/trending/') : this.trending(req,period);
      }
      if (key === 'recommended') return this.listing(req,null,null,'/recommended/');
      if (key === 'popular') return this.listing(req, 'views', 'desc');
      if (key === 'rating') return this.listing(req, 'rating', 'desc');
      return this.listing(req, 'date', 'desc');
    },

    async search(req) {
      const keyword = String(req?.keyword || '').trim().toLowerCase();
      if (!keyword) return { items: [], page: 1, hasNext: false };
      const pageData = await this.listing({...req,options:req?.filters || {}}, 'date', 'desc');
      const items = pageData.items.filter((item) =>
        item.title.toLowerCase().includes(keyword)
      );
      return { items, page: pageData.page, hasNext: pageData.hasNext };
    },

    async readTitle(url) {
      const res=await this.http.get(url,{headers:{Referer:this.BASE+'/'}});
      this.checkAccess(res,url);
      if (!res?.ok) throw Park.error(res?.status===404?'NOT_FOUND':'HTTP','HentaiHub: тайтл, HTTP '+(res?.status || 0));
      return {doc:parseHtml(res.body),html:String(res.body||'')};
    },

    async detail(value,preview) {
      const id=String(value);
      const old=String(preview?.id)===id ? preview : null;
      const url=this.workUrl(id,old?.url);
      const {doc}=await this.readTitle(url);
      const meta=k=>doc.querySelector('meta[property="'+k+'"],meta[name="'+k+'"]')?.getAttribute('content');
      const title=textOf(doc.querySelector('h1')) || meta('og:title') || old?.title || textOf(doc.querySelector('title'));
      if (!title) throw Park.error('PARSE','HentaiHub: в ответе нет названия тайтла.');
      const episode=this.slug(url);
      return {id,title,url,mediaKind:'video',coverAspect:2/3,
        cover:this.abs(meta('og:image') || old?.cover || ''),
        description:meta('og:description') || meta('description') || '',
        chapters:[{id:episode,title:'Смотреть',count:1}],singleChapterId:episode};
    },

    async videos(value,episode) {
      const url=this.workUrl(value,episode);
      const fallback=()=>{throw Park.error('UNSUPPORTED','HentaiHub: используется веб-плеер сайта.');};
      if (this.config?.sitePlayer === true) return fallback();
      const expected=/^(\d+)(?:-|$)/.exec(this.slug(url))?.[1];
      if (!expected) return fallback();
      // Сайт хранит прямые MP4-файлы эпизода по номеру тайтла.
      const direct=[];
      for (const quality of [1080,720,480,360,240]) {
        direct.push({url:this.CDN+'//videos/'+expected+'/'+expected+'_video_subs_'+quality+'.mp4',quality,label:'Субтитры · '+quality+'p',format:'mp4',headers:{Referer:url}});
        direct.push({url:this.CDN+'/videos/'+expected+'/'+expected+'_subs_'+quality+'.mp4',quality,label:'Субтитры · '+quality+'p',format:'mp4',headers:{Referer:url}});
      }
      if (direct.length) return direct.sort((a,b)=>b.quality-a.quality);
      const {doc}=await this.readTitle(url);
      const streams=new Map();
      const collect=(raw)=>{
        if (!raw) return;
        let u;
        try { u=new URL(raw,url); } catch (_) { return; }
        if (u.protocol!=='https:' || u.username || u.password || u.port || !this.domains.includes(u.hostname)) return;
        // Используем только прямые файлы эпизодов. Общий video-тег может быть рекламой или загрузчиком.
        const match=
          /^\/videos\/(\d+)\/\1_(subs|rus|raw)_(2160|1440|1080|720|480|360|240)p?\.(mp4|m3u8)$/i.exec(u.pathname) ||
          /^\/(\d+)_(subs|rus|raw)_(2160|1440|1080|720|480|360|240)p?\.(mp4|m3u8)$/i.exec(u.pathname) ||
          /^\/([^/]*\/)?(\d+)_video_(raw|subs|rus)_(2160|1440|1080|720|480|360|240)p?\.(mp4|m3u8)$/i.exec(u.pathname);
        if (!match) return;
        let group, track, height, ext;
        if (/^\/videos\//i.test(u.pathname)) {
          [,group,track,height,ext]=match;
        } else if (/^\/[^/]+_(subs|rus|raw)_/i.test(u.pathname) && u.pathname.indexOf('_video_')<0) {
          [,group,track,height,ext]=match;
        } else {
          [, ,group,track,height,ext]=match;
        }
        const quality=Number(height);
        const name=track.toLowerCase()==='subs'?'Субтитры':track.toLowerCase()==='rus'?'Озвучка':'Без дорожки';
        streams.set(u.href,{group,url:u.href,quality,label:name+' · '+quality+'p',
          format:ext.toLowerCase()==='m3u8'?'hls':'mp4',headers:{Referer:url}});
      };
      for (const el of doc.querySelectorAll('video,source,[data-file],[data-video],meta[property^="og:video"]')) {
        if (el.closest('[data-preview],.preview,.trailer,.advertisement,.related')) continue;
        for (const attr of ['src','data-src','data-file','data-video','content']) collect(el.getAttribute(attr));
      }
      const scan=text=>{
        const data=String(text).replace(/\\\//g,'/').replace(/\\u002f/gi,'/').replace(/\\u0026/gi,'&').replace(/&amp;/g,'&');
        for (const m of data.matchAll(/(?:^|["'\s=\]])((?:https?:)?\/\/[^"'\s<>\\,]+|\/[^"'\s<>\\,]*_video_(?:raw|subs|rus)_\d+(?:p)?\.(?:mp4|m3u8)|\/videos\/[^"'\s<>\\,]+)/gi)) collect(m[1]);
      };
      for (const el of doc.querySelectorAll('script,[data-setup],[data-playlist],[data-player],[data-file]')) {
        if (el.closest('.preview,.trailer,.advertisement,.related')) continue;
        if (el.tagName==='SCRIPT') scan(el.textContent);
        for (const k of ['data-setup','data-playlist','data-player','data-file']) if (el.hasAttribute(k)) scan(el.getAttribute(k));
      }
      let selected=[...streams.values()].filter(item=>item.group===expected);
      if (!selected.length) {
        // Подтверждаем варианты с указанными в браузере raw/subs форматами без загрузки полного ролика.
        const candidates=[];
        for (const quality of [1080,720,480,360]) {
          candidates.push(this.CDN+'/'+expected+'_video_raw_'+quality+'.mp4');
          candidates.push(this.CDN+'/videos/'+expected+'/'+expected+'_subs_'+quality+'.mp4');
          candidates.push(this.CDN+'/'+expected+'_subs_'+quality+'.mp4');
          candidates.push(this.CDN+'/videos/'+expected+'/'+expected+'_rus_'+quality+'.mp4');
        }
        for (const candidate of candidates) {
          try {
            const head=await this.http.request({url:candidate,method:'HEAD',mode:'native',
              headers:{Referer:url},followRedirects:false,timeout:3000});
            const headers=Object.fromEntries(Object.entries(head.headers||{}).map(([k,v])=>[k.toLowerCase(),v]));
            const length=Number(headers['content-length']);
            const isVideo=/^video\/mp4\b/i.test(headers['content-type']||'');
            if (head.ok && isVideo && (!Number.isFinite(length) || length>=2097152)) collect(candidate);
          } catch (_) {}
          if ([...streams.values()].some(item=>item.group===expected)) break;
        }
        selected=[...streams.values()].filter(item=>item.group===expected);
      }
      if (!selected.length) return fallback();
      return selected.sort((a,b)=>b.quality-a.quality || Number(b.url.includes('_subs_'))-Number(a.url.includes('_subs_'))).map(({group,...item})=>item);
    },

    async webVideo(value,episode) {
      return {url:this.workUrl(value,episode),navigationDomains:['v4.hentai-hub.net','hentai-hub.net'],
        frameDomains:['cdn2.hentaigo.me']};
    }
  }));
})();
