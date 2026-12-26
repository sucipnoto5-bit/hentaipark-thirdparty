(function(){
  'use strict';
  const meta={
    "key": "remanga",
    "name": "ReManga",
    "version": "0.0.7",
    "minAppVersion": "0.13.6",
    "apiVersion": 2,
    "type": "comic",
    "category": "doujin",
    "description": "Манга и манхва",
    "color": "#3582C8"
};
  const displayHome='https://реманга.орг';
  const home='https://xn--80aaig9ahr.xn--c1avg';
  const lib=false;
  const dict={"genres": [["3", "Боевые искусства"], ["5", "Гарем"], ["6", "Гендерная интрига"], ["7", "Героическое фэнтези"], ["8", "Детектив"], ["9", "Дзёсэй"], ["10", "Додзинси"], ["11", "Драма"], ["13", "История"], ["14", "Киберпанк"], ["15", "Кодомо"], ["50", "Комедия"], ["17", "Махо-сёдзё"], ["18", "Меха"], ["19", "Мистика"], ["51", "Мурим"], ["20", "Научная фантастика"], ["21", "Повседневность"], ["22", "Постапокалиптика"], ["23", "Приключения"], ["24", "Психология"], ["25", "Романтика"], ["27", "Сверхъестественное"], ["28", "Сёдзё"], ["29", "Сёдзё-ай"], ["30", "Сёнэн"], ["31", "Сёнэн-ай"], ["32", "Спорт"], ["242", "Студенты"], ["33", "Сэйнэн"], ["34", "Трагедия"], ["35", "Триллер"], ["36", "Ужасы"], ["37", "Фантастика"], ["38", "Фэнтези"], ["39", "Школьники"], ["2", "Экшен"], ["16", "Элементы юмора"], ["adultGenre", "Эротика"], ["40", "Этти"], ["41", "Юри"], ["43", "Яой"]], "categories": [["47", "Алхимия"], ["121", "Амнезия"], ["48", "Ангелы"], ["127", "Аниме"], ["26", "Антигерой"], ["49", "Антиутопия"], ["50", "Апокалипсис"], ["117", "Аристократия"], ["51", "Армия"], ["52", "Артефакты"], ["45", "Боги"], ["122", "Бои на мечах"], ["54", "Борьба за власть"], ["55", "Будущее"], ["6", "В цвете"], ["5", "Веб"], ["56", "Вестерн"], ["35", "Видеоигры"], ["57", "Владыка демонов"], ["59", "Волшебные существа"], ["60", "Воспоминания из другого мира"], ["41", "Выживание"], ["63", "ГГ женщина"], ["110", "ГГ имба"], ["64", "ГГ мужчина"], ["123", "ГГ не человек"], ["61", "Геймеры"], ["62", "Гильдии"], ["23", "Горничные"], ["125", "Грузовик-сан"], ["28", "Гяру"], ["15", "Демоны"], ["67", "Дружба"], ["8", "Ёнкома"], ["69", "Жестокий мир"], ["70", "Животные компаньоны"], ["19", "Зверолюди"], ["14", "Зомби"], ["73", "Игровые элементы"], ["115", "Исекай"], ["76", "Космос"], ["36", "Криминал"], ["16", "Кулинария"], ["18", "Культивация"], ["108", "Лоли"], ["78", "Магическая академия"], ["22", "Магия"], ["17", "Медицина"], ["79", "Месть"], ["38", "Монстры"], ["39", "Музыка"], ["80", "Навыки"], ["81", "Наёмники"], ["82", "Насилие / жестокость"], ["824", "Научпоп"], ["83", "Нежить"], ["30", "Ниндзя"], ["40", "Обратный Гарем"], ["31", "Офисные работники"], ["85", "Пародия"], ["86", "Подземелья"], ["87", "Политика"], ["32", "Полиция"], ["43", "Путешествия во времени"], ["88", "Разумные расы"], ["68", "Ранги силы"], ["13", "Реинкарнация"], ["89", "Роботы"], ["90", "Рыцари"], ["33", "Самураи"], ["10", "Сборник"], ["11", "Сингл"], ["91", "Система"], ["93", "Скрытие личности"], ["94", "Спасение мира"], ["25", "Средневековье"], ["92", "Стимпанк"], ["95", "Супер герои"], ["34", "Традиционные игры"], ["109", "Тупой ГГ"], ["111", "Умный ГГ"], ["124", "Упоротость"], ["114", "Управление территорией"], ["126", "Учебное заведение"], ["96", "Учитель / ученик"], ["adultCat", "Хентай"], ["21", "Хикикомори"], ["99", "Шантаж"]], "status": [["5", "Анонс"], ["1", "Закончен"], ["3", "Заморожен"], ["6", "Лицензировано"], ["2", "Продолжается"]]};
  const enc=encodeURIComponent;
  const pageOf=req=>Math.max(1,Math.floor(Number(req?.page)||1));
  function fail(msg,code='PARSE'){throw Park.error(code,meta.name+' — '+msg)}
  function valid(id){
    if(!/^[\w-]+$/.test(String(id||''))) fail('Некорректный идентификатор.');
    return String(id);
  }
  function https(path,base=home+'/'){
    if(!path || typeof path!=='string')return '';
    try{
      const u=new URL(path.trim(),base);
      if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.includes('.'))return u.href;
    }catch(_){}
    return '';
  }
  const plain=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  async function get(ctx,url,headers){
    const res=await ctx.http.get(url,headers?{headers,followRedirects:false}:{document:true});
    if(!res?.ok)fail('HTTP '+(res?.status||0),res?.status===401?'LOGIN_REQUIRED':res?.status===404?'NOT_FOUND':'HTTP');
    if(!headers)return Park.html.parse(res.body);
    try{return typeof res.body==='string'?JSON.parse(res.body):res.body}
    catch(_){fail('Вместо JSON пришла веб-страница. Проверьте доступ к сайту.')}
  }
  const base={...meta,homepage:home,network:{mode:'auto',origin:home},imageHeaders:{Referer:home+'/'},
    defaultFeed:'latest',feeds:[{key:'latest',label:'Обновления'}]};
  const chromeUA='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36';
  const headers={Accept:'application/json',Referer:home+'/',Origin:home,'User-Agent':chromeUA,'Accept-Language':'ru-RU,ru;q=0.9,en;q=0.7',...(lib?{'Site-Id':'4'}:{'x-client-name':'web'})};
  const api=lib?'https://api.cdnlibs.org/api':'https://api.remanga.org/api/v2';
  const homeApi='https://api.remanga.org/api';
  const cdn=lib?'https://img2h.hentaicdn.org/':home+'/';
  const imageHeaders={Referer:home+'/',Accept:'image/avif,image/webp,image/*,*/*;q=0.8','User-Agent':chromeUA};
  const mirrorHost='xn--80aaig9ahr.xn--c1avg';
  const payload=j=>j?.content??j?.data??j;
  const keys=lib?['auth','auth_token','access_token','token']:[];
  const authUrl=api+(lib?'/auth/me':'/users/current/');
  function sessionFrom(values){
    for(const k of ['session',...keys]){
      let v=values?.[k];
      if(typeof v==='string'&&k==='session'&&v.includes('%')){
        try{v=decodeURIComponent(v.trim())}catch(_){continue}
      }
      if(typeof v==='string' && /^[{"\[]/.test(v.trim()))try{v=JSON.parse(v)}catch(_){continue}
      if(v&&typeof v==='object')v=v.token?.access_token||v.auth?.token?.access_token||v.data?.token?.access_token||v.access_token||v.accessToken||v.data?.access_token||v.tokens?.access||v.token;
      if(typeof v!=='string')continue;
      v=v.trim().replace(/^Bearer\s+/i,'');
      if(v.length>=12&&v.length<=8192&&/^[A-Za-z0-9._~+/=-]+$/.test(v))return v;
    }
    return '';
  }
  // Android syncs WebView cookies before account.status when storage keys are empty.
  async function currentSession(ctx){
    const manual=ctx.store?.get('session','');
    if(manual)return manual;
    if(ctx.cookies?.get){
      const jar=await ctx.cookies.get(home+'/');
      let value=jar?.['auth:token']||jar?.['auth%3Atoken']||jar?.['auth%3atoken'];
      if(value){
        try{value=decodeURIComponent(value)}catch(_){return ''}
        return sessionFrom({session:value});
      }
    }
    return '';
  }
  function authHeaders(token){
    return token?{...headers,Authorization:'Bearer '+token}:headers;
  }
  // Only retry read requests on the site's own HTTPS API. Never follow redirects
  // carrying the session, and never retry a rejected credential.
  async function apiGet(ctx,url,token,profile=false){
    const opts={headers:authHeaders(token),followRedirects:false,mode:'native',timeout:profile?6500:12000};
    const fallback=!lib&&url.startsWith('https://api.remanga.org/api/v2/');
    let res;
    try{
      res=await ctx.http.get(url,opts);
    }catch(e){
      if(!fallback||['CANCELLED','BLOCKED','CONFIG','LOGIN_REQUIRED'].includes(e?.code))throw e;
    }
    if(fallback&&(!res||[0,408,500,502,503,504].includes(res.status)||
       (res.ok&&typeof res.body==='string'&&/^\s*</.test(res.body)))){
      res=await ctx.http.get(home+url.slice('https://api.remanga.org'.length),opts);
    }
    if(!res?.ok){
      const status=res?.status||0;
      if(profile&&[401,302].includes(status))return null;
      if(profile&&status===403)fail('Сайт отказал в доступе.','BLOCKED');
      fail('HTTP '+status,status===401?'LOGIN_REQUIRED':status===404?'NOT_FOUND':'HTTP');
    }
    try{return typeof res.body==='string'?JSON.parse(res.body):res.body}
    catch(_){fail('Вместо JSON пришла веб-страница. Проверьте доступ к сайту.')}
  }
  async function verify(ctx,token){
    if(!token)return null;
    const obj=await apiGet(ctx,authUrl,token,true);
    if(!obj)return null;
    const data=payload(obj),user=data?.user?.id?data.user:data?.id?data:data?.profile||data;
    if(!user?.id&&!user?.user_id)return null;
    return {name:String(user.username||user.nickname||user.name||user.login||meta.name)};
  }
  const account={
    type:'session',required:true,title:'Вход в '+meta.name,
    hint:'Вставьте только действующий токен своей сессии. Пароль не вводите. Для смены активного аккаунта сначала выйдите из него.',
    loginDomains:lib?['auth.hentaicdn.org','auth.lib.social']:[],
    loginUrl:home+(lib?'/ru/front/auth':'/'),cookieUrl:home+'/',localStorageKeys:keys,
    fields:[{key:'session',label:'Токен доступа своей сессии',secret:true}],
    async login(values){
      const token=sessionFrom(values);
      const user=await verify(this,token);
      if(!user)fail('Сайт не подтвердил вход. Повторите авторизацию.','LOGIN_REQUIRED');
      this.store.set('session',token);await this.store.flush();
      return user;
    },
    async status(){
      const token=await currentSession(this);
      const user=await verify(this,token);
      return {loggedIn:!!user,configured:!!token,name:user?.name||''};
    },
    async logout(){
      this.store.set('session',null);await this.store.flush();
      await this.cookies.clear(home+'/');
      await this.cookies.clear(api+'/');
    }
  };
  async function request(ctx,path,legacy=false){
    const token=await currentSession(ctx);
    try{return await apiGet(ctx,(legacy&&!lib?homeApi:api)+path,token)}
    catch(e){
      if(e.code==='LOGIN_REQUIRED'||(lib&&!token&&path.includes('/chapter?')&&e.code==='NOT_FOUND'))
        fail('Откройте «Аккаунт сайта», войдите и повторите действие.','LOGIN_REQUIRED');
      throw e;
    }
  }
  function list(j){
    const a=payload(j);
    const arr=Array.isArray(a)?a:a?.titles??a?.results??a?.items??a?.chapters;
    if(!Array.isArray(arr))fail('Неизвестный формат списка.');
    return arr;
  }
  function more(j,page,length,size){
    const m=j.meta||j.props||j;
    if(m.last_page||m.total_pages)return page<Number(m.last_page||m.total_pages);
    if(j.links && 'next' in j.links)return !!j.links.next;
    if('next' in m)return !!m.next;
    if('has_next_page' in m)return !!m.has_next_page;
    if('has_next' in m)return !!m.has_next;
    return length>=size;
  }
  function slug(value){
    const id=String(value||'').trim();
    if(!id||id==='.'||id==='..'||/[\/?#\\%\x00-\x1f]/.test(id))fail('Некорректный идентификатор тайтла.');
    return id;
  }
  function card(o){
    const id=slug(lib?(o.slug_url||o.slug||o.id):o.dir);
    const title=plain(o.rus_name||o.main_name||o.name||o.eng_name);
    if(!title)fail('Отсутствует название произведения.');
    const img=o.cover||o.img;
    return {id,title,mediaKind:'comic',url:home+(lib?'/ru/manga/':'/manga/')+enc(id)+(lib?'':'/main'),
      cover:https(typeof img==='string'?img:img?.default||img?.high||img?.mid||img?.thumbnail||img?.low,lib?'https://cover.cdnlibs.org/':home+'/')};
  }
  const labels={genres:'Жанры',categories:'Категории',tags:'Теги',country:'Страна',types:'Тип',format:'Формат выпуска',status:'Статус тайтла',scanlate_status:'Статус перевода',extra_release_status:'Дополнительные главы'};
  const options=[];
  const multi=(key,label,rows)=>options.push({key,label,type:'multi',default:[],values:rows.map(([value,label])=>({value,label}))});
  const toggle=(key,label,initial=false)=>options.push({key,label,type:'switch',default:initial});
  const second=lib?'tags':'categories';
  for(const key of Object.keys(labels))if(dict[key])multi(key,labels[key],dict[key]);
  for(const key of ['genres',second]){
    toggle(key+'Strict',labels[key]+' · нужны все выбранные',true);
    multi('omit_'+key,'Исключить · '+labels[key],dict[key]);
  }
  const flags={long_no_translation:'Нет иммунитета',has_droppable_cards:'Есть карты',has_voice:'Есть озвучка'};
  const ranges={chap_count:'Глав',year:'Год релиза',rating:'Оценка',rate:'Количество оценок'};
  if(lib){
    for(const [key,label] of Object.entries(ranges))for(const bound of ['min','max'])
      options.push({key:key+'_'+bound,label:label+(bound==='min'?' от':' до'),type:'text',default:''});
    for(const key of Object.keys(flags))toggle(key,flags[key]);
    options.push({key:'folder',label:'Мои списки · после входа',type:'select',dynamic:true,values:[],default:''});
  }
  async function folders(ctx){
    const token=await currentSession(ctx);
    if(!token)return [];
    const data=payload(await request(ctx,'/auth/me'));
    const user=data?.user||data?.profile||data;
    const uid=valid(user?.id||user?.user_id);
    const rows=list(await request(ctx,'/bookmarks/folder/'+uid));
    return rows.filter(x=>x.site_ids?.includes(4)&&x.name&&/^\d+$/.test(String(x.id)))
      .map(x=>({value:String(x.id),label:plain(x.name).slice(0,256)}));
  }
  const enabled=v=>v===true||v===1||v==='true'||v==='1';
  async function queryFilters(ctx,f){
    const out=[];
    const add=(k,v)=>out.push('&'+k+'='+enc(String(v)));
    let forms;
    for(const key of Object.keys(dict)){
      const used=new Set();
      for(const omit of [false,true]){
        if(omit&&key!=='genres'&&key!==second)continue;
        const values=f[(omit?'omit_':'')+key]||[];
        if(!Array.isArray(values))fail('Проверьте фильтр «'+labels[key]+'».');
        for(const v of new Set(values.map(String))){
          const row=dict[key].find(x=>x[0]===v);
          if(!row)fail('Неизвестное значение фильтра «'+labels[key]+'».');
          if(used.has(v))fail('Пункт «'+row[1]+'» одновременно выбран и исключён.');
          used.add(v);
          let id=v;
          if(!lib&&v.startsWith('adult')){
            if(!forms)forms=payload(await request(ctx,'/forms/titles/?get=genres&get=categories',true));
            id=forms?.[key]?.find(x=>x.name===row[1])?.id;
            if(!/^\d+$/.test(String(id)))fail('ReManga не вернула «'+row[1]+'» для текущего аккаунта. Снимите этот фильтр.','UNSUPPORTED');
          }
          add(lib?key+(omit?'_exclude':'')+'[]':(omit?'exclude_':'')+key,id);
        }
      }
      if((key==='genres'||key===second)&&f[key]?.length>1&&!enabled(f[key+'Strict']??true)){
        if(lib)add(key+'_soft_search',1);
        else add('unstrict_search_fields',key);
      }
    }
    if(lib){
      for(const key of Object.keys(ranges)){
        let min;
        for(const bound of ['min','max']){
          const k=key+'_'+bound,s=String(f[k]??'').trim().replace(',','.');
          if(!s)continue;
          const n=Number(s);
          if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)||(key==='rating'?n>10:!Number.isInteger(n))||(key==='year'&&(n<1||n>9999)))fail('Некорректное значение «'+ranges[key]+'».');
          if(bound==='min')min=n;
          else if(min!==undefined&&min>n)fail('Проверьте границы «'+ranges[key]+'».');
          add(k,n);
        }
      }
      for(const key of Object.keys(flags))if(enabled(f[key]))add(key,1);
      if(f.folder){
        if(!(await folders(ctx)).some(x=>x.value===String(f.folder)))fail('Выберите свой список заново.');
        add('bookmarks[]',f.folder);
      }
    }
    return out.join('');
  }
  async function catalog(ctx,req,sort){
    const page=pageOf(req),q=String(req?.keyword||'').trim();
    const filters=await queryFilters(ctx,req?.filters||req?.options||{});
    const path=lib?'/manga?site_id[]=4&page='+page+(q?'&q='+enc(q):'&sort_by='+(sort==='popular'?'views':'last_chapter_at')+'&sort_type=desc'):
      (q&&!filters?'/search/?field=titles&query='+enc(q):'/search/catalog/?content=manga'+(q?'&search='+enc(q):'&ordering='+(sort==='popular'?'-views':'-chapter_date')))+'&count=30&page='+page;
    const j=await request(ctx,path+filters),rows=list(j);
    const items=rows.filter(o=>!lib||Number(o.site_id??o.site??4)===4).map(card);
    return {items,page,hasNext:rows.length>0&&more(j,page,rows.length,lib?60:30)};
  }
  const unlocked=c=>(!c.is_paid||c.is_bought===true||c.free_access===true)&&!c.is_locked&&!c.is_unavailable;
  const label=c=>[c.volume!=null?'Том '+c.volume:'','Глава '+(c.chapter??c.number??c.index??c.id),plain(c.name)].filter(Boolean).join(' · ');
  async function chapters(ctx,id,info){
    const result=new Map();
    if(lib){
      for(const c of list(await request(ctx,'/manga/'+enc(id)+'/chapters'))){
        if(!unlocked(c)||c.number==null)continue;
        const branch=(c.branches_count??c.branches?.length)>1?c.branches?.find(unlocked)?.branch_id:null;
        const k=String(c.volume??1)+'_'+String(c.number)+(branch?'_'+branch:'');
        if(/^\d+(?:\.\d+)?_\d+(?:\.\d+)?(?:_\d+)?$/.test(k))result.set(k,{id:k,title:label(c),order:Number(c.volume||0),n:Number(c.number)});
      }
    }else{
      const branch=info.branches?.[0]?.id??info.branch_id;
      if(!branch)fail('Нет доступной ветки перевода.');
      const seen=new Set();
      for(let p=1;p<=100;p++){
        const j=await request(ctx,'/titles/chapters/?branch_id='+valid(branch)+'&ordering=-index&count=50&page='+p);
        const rows=list(j);
        if(!rows.length)break;
        if(seen.has(rows[0].id))fail('Сайт повторил страницу глав.');
        seen.add(rows[0].id);
        for(const c of rows)if(unlocked(c)){
          const k=valid(c.id);
          result.set(k,{id:k,title:label(c),order:Number(c.index??c.volume??0),n:Number(c.chapter??c.number??0)});
        }
        if(!more(j,p,rows.length,50))break;
        if(p===100)fail('Слишком много страниц глав.');
      }
    }
    if(!result.size&&!(await currentSession(ctx)))fail('Войдите в аккаунт сайта для проверки доступных глав.','LOGIN_REQUIRED');
    if(!result.size)fail('Нет доступных открытых глав.','UNSUPPORTED');
    return [...result.values()].sort((a,b)=>a.order-b.order||a.n-b.n).map(({id,title})=>({id,title}));
  }
  Park.register({...base,account,imageHeaders,homepage:lib?home:displayHome,domains:lib?['hentailib.me','cdnlibs.org']:[mirrorHost,'api.remanga.org'],
    feeds:[...base.feeds,{key:'popular',label:'Популярное'}].map(feed=>({...feed,options})),
    searchFilters:options,
    ...(lib?{filterOptions(){return folders(this)}}:{}),
    feed(key,req){return catalog(this,req,key)},
    search(req){return catalog(this,req,'latest')},
    async detail(value){
      const id=slug(value),info=payload(await request(this,lib?'/manga/'+enc(id)+'?fields[]=summary':'/titles/'+enc(id)+'/'));
      return {...card(info),id,description:plain(info.summary||info.description),chapters:await chapters(this,id,info)};
    },
    async chapter(value,key){
      const id=slug(value);
      let path;
      if(lib){
        const m=/^(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)(?:_(\d+))?$/.exec(key);
        if(!m)fail('Некорректный номер главы.');
        path='/manga/'+enc(id)+'/chapter?number='+m[2]+'&volume='+m[1]+(m[3]?'&branch_id='+m[3]:'');
      }else path='/titles/chapters/'+valid(key)+'/';
      const data=payload(await request(this,path));
      if(!unlocked(data))fail('Глава закрыта.','UNSUPPORTED');
      if(!Array.isArray(data.pages)||!data.pages.length)fail('Сайт не вернул страницы.');
      const rows=data.pages.flat(2).filter(Boolean);
      if(!lib&&rows.every(x=>Number.isSafeInteger(x.id)))rows.sort((a,b)=>a.id-b.id);
      if(!rows.length)fail('Пустая глава.');
      if(rows.every(x=>x?.slug!=null&&Number.isFinite(Number(x.slug))))rows.sort((a,b)=>a.slug-b.slug);
      return {pages:rows.map(x=>{
        const raw=typeof x==='string'?x:x.url||x.link||x.image?.url||x.image||x.src;
        const servers=lib?['https://img2h.hentaicdn.org/','https://img3h.hentaicdn.org/']:
          [data.server?.link,data.server?.fallback_link].map(x=>https(x)).filter(x=>x&&/^https:\/\/(?:[a-z0-9-]+\.)*reimg2?\.org\/$/.test(x));
        const url=https(raw,servers[0]||cdn);
        if(!url)fail('Не удалось прочитать адрес страницы.');
        const page={url,headers:imageHeaders},u=new URL(url);
        // Only mirror public file paths between the hosts paired by the API.
        if(!u.search&&!u.hash&&servers.includes(u.origin+'/')){
          const mirrors=[...new Set(servers.map(base=>https(u.pathname,base)))].filter(x=>x&&x!==url&&servers.includes(new URL(x).origin+'/'));
          if(mirrors.length){
            // ReManga sometimes returns fallback_link in pages even when the main host works.
            if(!lib&&servers.length===2&&u.origin+'/'===servers[1]){
              page.url=mirrors[0];
              page.fallbacks=[url];
            }else page.fallbacks=mirrors;
          }
        }
        return page;
      })};
    }
  });
})();
