(function(){
  'use strict';
  const meta={
    "key": "hentailib",
    "name": "HentaiLib",
    "version": "0.0.2",
    "minAppVersion": "0.13.6",
    "apiVersion": 2,
    "type": "comic",
    "category": "doujin",
    "description": "Додзинси и манга",
    "color": "#8059BF"
};
  const home='https://hentailib.me';
  const lib=true;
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
  const headers={Accept:'application/json',Referer:home+'/',...(lib?{'Site-Id':'4'}:{})};
  const api=lib?'https://api.cdnlibs.org/api':'https://api.remanga.org/api/v2';
  const cdn=lib?'https://img3.hentaicdn.org/':home+'/';
  const payload=j=>j?.content??j?.data??j;
  const keys=lib?['auth','auth_token','access_token','token']:[];
  const authUrl=api+(lib?'/auth/me':'/users/current/');
  function sessionFrom(values){
    for(const k of ['session',...keys]){
      let v=values?.[k];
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
    if(!lib&&ctx.cookies?.get){
      const jar=await ctx.cookies.get(home+'/');
      let value=jar?.['auth:token']||jar?.['auth%3Atoken']||jar?.['auth%3atoken'];
      if(value){
        try{value=decodeURIComponent(value)}catch(_){return ''}
        return sessionFrom({session:value});
      }
    }
    return ctx.store?.get('session','')||'';
  }
  function authHeaders(token){
    return token?{...headers,Authorization:'Bearer '+token}:headers;
  }
  async function verify(ctx,token){
    if(!token)return null;
    const res=await ctx.http.get(authUrl,{headers:authHeaders(token),followRedirects:false,mode:'native'});
    if([401,403,302].includes(res?.status))return null;
    if(!res?.ok)fail('Не удалось проверить вход. HTTP '+(res?.status||0),'HTTP');
    let obj;
    try{obj=typeof res.body==='string'?JSON.parse(res.body):res.body}catch(_){fail('Сервис профиля не вернул JSON.')}
    const data=payload(obj),user=data?.user||data?.profile||data;
    if(!user?.id&&!user?.user_id)return null;
    return {name:String(user.username||user.nickname||user.name||user.login||meta.name)};
  }
  const account={
    type:'session',required:true,title:'Вход в '+meta.name,
    hint:'Выберите «Войти через сайт». После входа вернитесь на главную сайта и нажмите «Готово». В ручное поле пароль не вводите.',
    loginDomains:lib?['auth.hentaicdn.org']:[],
    loginUrl:home+(lib?'/ru':'/'),cookieUrl:home+'/',localStorageKeys:keys,
    fields:[{key:'session',label:'Токен доступа своей сессии',secret:true}],
    async login(values){
      const token=sessionFrom(values);
      const user=await verify(this,token);
      if(!user)fail('Сайт не подтвердил вход. Повторите авторизацию.','LOGIN_REQUIRED');
      if(!lib)await this.cookies.clear(home+'/');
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
  async function request(ctx,path){
    const token=await currentSession(ctx);
    try{return await get(ctx,api+path,authHeaders(token))}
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
  async function catalog(ctx,req,sort){
    const page=pageOf(req), q=String(req?.keyword||'').trim();
    const path=lib?'/manga?site_id[]=4&page='+page+(q?'&q='+enc(q):'&sort_by='+(sort==='popular'?'views':'last_chapter_at')+'&sort_type=desc'):
      (q?'/search/?field=titles&query='+enc(q):'/search/catalog/?content=manga&ordering='+(sort==='popular'?'-views':'-chapter_date'))+'&count=30&page='+page;
    const j=await request(ctx,path),rows=list(j);
    const items=rows.filter(o=>!lib||!o.site_id||Number(o.site_id)===4).map(card);
    return {items,page,hasNext:rows.length>0&&more(j,page,rows.length,lib?60:30)};
  }
  const unlocked=c=>(!c.is_paid||c.is_bought===true||c.free_access===true)&&!c.is_locked&&!c.is_unavailable;
  const label=c=>[c.volume!=null?'Том '+c.volume:'','Глава '+(c.chapter??c.number??c.index??c.id),plain(c.name)].filter(Boolean).join(' · ');
  async function chapters(ctx,id,info){
    const result=new Map();
    if(lib){
      for(const c of list(await request(ctx,'/manga/'+enc(id)+'/chapters'))){
        if(!unlocked(c)||c.number==null)continue;
        const branch=c.branches?.find(unlocked)?.branch_id;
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
    if(!result.size&&!ctx.store?.get('session',''))fail('Войдите в аккаунт сайта для проверки доступных глав.','LOGIN_REQUIRED');
    if(!result.size)fail('Нет доступных открытых глав.','UNSUPPORTED');
    return [...result.values()].sort((a,b)=>a.order-b.order||a.n-b.n).map(({id,title})=>({id,title}));
  }
  Park.register({...base,account,domains:lib?['hentailib.me','cdnlibs.org']:['remanga.org'],
    feeds:[...base.feeds,{key:'popular',label:'Популярное'}],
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
      const rows=data.pages.flat(2);
      if(!rows.length)fail('Пустая глава.');
      if(rows.every(x=>x?.slug!=null&&Number.isFinite(Number(x.slug))))rows.sort((a,b)=>a.slug-b.slug);
      return {pages:rows.map(x=>{
        const raw=typeof x==='string'?x:x.url||x.link||x.image?.url||x.image||x.src;
        const url=https(raw,cdn);
        if(!url)fail('Не удалось прочитать адрес страницы.');
        const page={url,headers:{Referer:home+'/'}};
        if(lib&&/^\/(?!\/)/.test(raw))page.fallbacks=['https://img3.cdnlibs.org','https://img3.cdnrulib.link'].map(host=>host+raw);
        return page;
      })};
    }
  });
})();
