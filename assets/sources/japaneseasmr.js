(function(){
  'use strict';
  const meta={
    "key": "japaneseasmr",
    "name": "JapaneseASMR",
    "version": "0.0.4",
    "minAppVersion": "0.13.6",
    "apiVersion": 2,
    "type": "voice",
    "category": "asmr",
    "description": "ASMR и аудио",
    "color": "#B55C82"
};
  const home='https://japaneseasmr.com';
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
  const attr=(el,k)=>el?.getAttribute(k)||'';
  const text=el=>el?plain(Park.html.text(el)):'';
  const poster=el=>https(attr(el,'data-src')||attr(el,'data-lazy-src')||attr(el,'src'));
  function work(id){
    if(!/^\d+$/.test(id))fail('Ожидался номер записи.');
    return home+'/'+id+'/';
  }
  const select=(key,label,rows)=>({key,label,type:'select',default:rows[0][0],values:rows.map(([value,label])=>({value,label}))});
  const ratings=[
    ['sfw','SFW / 全年齢'],['r15','R-15'],['nsfw','NSFW / R18'],['otome','Otome / 女性向け'],
    ['boyslove','Boys’ Love / ボーイズラブ'],['yuri','Yuri / Girls love / 百合'],
    ['otokonoko','Otoko no ko / 男の娘'],['futanari','Futanari / フタナリ'],['r18g','R-18G / グロ']
  ];
  const sorts=[['recent','Сначала новые'],['dateoldest','Сначала старые'],['title','По названию'],['popular','Популярные'],['comments','По комментариям']];
  const periods=[['recent','Недавние'],['month','Популярные за месяц'],['year','Популярные за год'],['alltime','Популярные за всё время'],['random','Случайные']];
  const directories=[['tags','Теги'],['cv','CV · Актёры озвучки'],['circles','Circles · Студии']];
  const dynamic=(key,label,dependsOn=[])=>({key,label,type:'select',dynamic:true,values:[],default:'',dependsOn});
  const feeds=[
    {key:'latest',label:'Все записи',options:[select('sort','Сортировка',sorts)]},
    {key:'rating',label:'Рейтинг',options:[select('rating','Категория',ratings),select('period','Сортировка',periods)]},
    ...directories.map(([key,label])=>({key,label,options:[dynamic('group','Группа · без выбора показаны новые записи'),dynamic('tag',label,['group']),select('period','Сортировка',periods)]}))
  ];
  const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
  function local(a,base){
    const raw=attr(a,'href').trim();
    if(!raw||raw.startsWith('#'))return '';
    const url=https(raw,base);
    return url&&new URL(url).origin===home?url.split('#')[0]:'';
  }
  function link(doc,key,base){
    for(const a of doc.querySelectorAll('a[href]')){
      const name=normalize(text(a).split('/')[0]);
      if(name!==key&&!(key==='dateoldest'&&name==='oldest'))continue;
      const url=local(a,base);
      if(url)return url;
    }
    fail('На сайте не найдена ссылка «'+key+'».');
  }
  async function directory(ctx,key){
    if(!directories.some(x=>x[0]===key))fail('Неизвестный справочник.');
    const url=key==='tags'?home+'/tags/':link(await get(ctx,home+'/'),key,home+'/');
    const doc=await get(ctx,url),root=doc.querySelector('.entry-content,.tagcloud,main,#content')||doc;
    const tags=new Map();
    for(const a of root.querySelectorAll('a[href]')){
      const href=local(a,url),label=text(a);
      if(!href||!label||href===url||a.closest?.('nav,aside,.sidebar,footer'))continue;
      const u=new URL(href);
      if(!/^\/(?:tag|tags|category|cv|voice[-_]?actors?|circles?|artists?|studios?|author|seiyuu)\/.+/i.test(u.pathname)&&!/[?&](tag|cat|cv|circle)=/.test(u.search)&&!a.closest?.('.tagcloud,.wp-block-tag-cloud')&&!attr(a,'rel').includes('tag'))continue;
      tags.set(href,{value:href,label:label.slice(0,256)});
    }
    if(!tags.size)fail('Список тегов не найден.');
    return [...tags.values()].sort((a,b)=>a.label<b.label?-1:a.label>b.label?1:0);
  }
  function groups(tags){
    const rows=[];
    for(let i=0;i<tags.length;i+=400){
      const last=Math.min(i+399,tags.length-1);
      rows.push({value:String(i),label:tags[i].label.slice(0,32)+' … '+tags[last].label.slice(0,32)});
    }
    return rows;
  }
  function part(tags,group){
    if(!groups(tags).some(g=>g.value===String(group)))fail('Выберите группу заново.');
    return tags.slice(Number(group),Number(group)+400);
  }
  function choice(rows,v){
    v=v||rows[0][0];
    if(!rows.some(x=>x[0]===v))fail('Неизвестный фильтр.');
    return v;
  }
  async function listing(ctx,key,o,page,q){
    let url=home+'/';
    if(key==='latest'){
      const sort=choice(sorts,o.sort);
      if(sort!=='recent')url=link(await get(ctx,url),sort,url);
    }else{
      if(key==='rating')url=link(await get(ctx,url),choice(ratings,o.rating),url);
      else{
        if(!o.tag)return get(ctx,home+(page===1?'/':'/page/'+page+'/'));
        const tags=await directory(ctx,key);
        const row=part(tags,o.group).find(t=>t.value===o.tag);
        if(!row)fail('Выберите тег заново.');
        url=row.value;
      }
      const period=choice(periods,o.period);
      const archive=await get(ctx,url);
      if(period==='recent'){
        const recent=Array.from(archive.querySelectorAll('a[href]')).find(a=>normalize(text(a))==='recent');
        const target=recent&&local(recent,url);
        if(!target||target===url){if(page===1)return archive}
        else url=target;
      }else url=link(archive,period,url);
    }
    if(q)url=home+'/?s='+enc(q);
    if(page>1){
      const [path,query]=url.split('?');
      url=path.replace(/\/?$/,'/')+'page/'+page+'/'+(query?'?'+query:'');
    }
    return get(ctx,url);
  }
  async function catalog(ctx,req,key="latest"){
    const page=pageOf(req),q=String(req?.keyword||'').trim();
    const doc=await listing(ctx,key,req?.options||{},page,q);
    const items=new Map();
    for(const a of doc.querySelectorAll('a[href]')){
      if(a.closest?.('aside,.sidebar,.widget,footer'))continue;
      const url=https(attr(a,'href'));
      if(!url||new URL(url).origin!==home)continue;
      const id=/^\/(\d+)\/?$/.exec(new URL(url).pathname)?.[1];
      if(!id)continue;
      const root=a.closest?.('article,.post,.episode,.podcast-item,li')||a;
      const img=root.querySelector('img');
      const title=text(root.querySelector('.entry-title,h2,h3'))||text(a)||attr(a,'title')||attr(img,'alt');
      const prev=items.get(id);
      if(!title&&!prev)continue;
      items.set(id,{id,title:prev?.title||title,cover:prev?.cover||poster(img),url:work(id),mediaKind:'voice'});
    }
    if(!items.size&&!q&&page===1)fail('Не найдены карточки аудио. Проверьте доступ к сайту.');
    return {page,items:[...items.values()],hasNext:!!doc.querySelector('a.next,a[rel="next"],.nav-previous a,a[href*="/page/'+(page+1)+'/"]')};
  }
  async function post(ctx,id){
    const url=work(id),doc=await get(ctx,url);
    const root=doc.querySelector('article,.entry-content,main')||doc;
    const tracks=new Map(),players=new Map(),seen=new Map();
    const mimeFormats={'video/mp4':'mp4','video/webm':'webm','audio/mp4':'m4a','audio/mpeg':'mp3','application/vnd.apple.mpegurl':'m3u8','application/x-mpegurl':'m3u8'};
    function add(value,el){
      const src=https(value,url);
      if(!src)return;
      const u=new URL(src),mime=attr(el,'type').toLowerCase().split(';')[0];
      const fmt=/\.(mp3|m4a|aac|wav|flac|ogg|opus|m3u8|mp4|webm)$/i.exec(u.pathname)?.[1]?.toLowerCase()||mimeFormats[mime];
      if(!fmt||typeof fmt!=='string')return;
      const player=el?.closest?.('video,audio');
      const name=attr(player,'title')||attr(el,'data-title')||attr(el,'title');
      const key=u.origin+u.pathname;
      const video=mime.startsWith('video/')||(!mime.startsWith('audio/')&&(['mp4','webm'].includes(fmt)||(fmt==='m3u8'&&player?.tagName==='VIDEO')));
      let filename=u.pathname.split('/').pop();
      try{filename=decodeURIComponent(filename)}catch(_){}
      // Keep mirrors and alternate codecs together, without merging numbered parts.
      const stem=filename.replace(/\.[^.]+$/,'').toLowerCase();
      const group=/^rj\d+$/i.test(stem)?stem:key;
      let t=seen.get(key)||players.get(player)||tracks.get(group);
      if(!t){
        let code=2166136261;
        for(let i=0;i<group.length;i++)code=Math.imul(code^group.charCodeAt(i),16777619);
        t={id:'track-'+(code>>>0).toString(36),name:name||filename||'Запись',type:'audio',lines:[]};
        tracks.set(group,t);
      }
      if(player)players.set(player,t);
      if(video)t.type='video';
      if(seen.has(key))return;
      seen.set(key,t);
      t.lines.push({url:src,format:fmt==='m3u8'?'hls':fmt,video});
    }
    function scan(v){
      const s=String(v||'').replace(/\\\//g,'/').replace(/\\u0026|&amp;/gi,'&').replace(/\\u002f/gi,'/');
      for(const m of s.matchAll(/["']((?:https:\/\/|\/)[^"'<>\\]+?\.(?:mp3|m4a|aac|wav|flac|ogg|opus|m3u8|mp4|webm)(?:\?[^"'<>\\]*)?)["']/gi))add(m[1]);
    }
    function parseElements(selector){
      for(const el of root.querySelectorAll(selector)){
        if(el.closest?.('.related,.advertisement,.comments-area,aside,.sidebar'))continue;
        for(const k of ['src','data-audio','data-src','data-file','data-url','data-playlist','data-mp3','data-hls','data-video','href']){
          const v=attr(el,k);
          if(!v)continue;
          if(/^[\[{]/.test(v))scan(v);
          else add(v,el);
        }
      }
    }
    parseElements('video, video source, audio, audio source');
    if(!tracks.size)parseElements('a[href],[data-audio],[data-src],[data-file],[data-url],[data-playlist],[data-mp3],[data-hls],[data-video]');
    if(!tracks.size)for(const el of doc.querySelectorAll('script:not([src])'))scan(el.textContent);
    for(const t of tracks.values()){
      const rank=l=>l.format==='mp4'?0:l.format==='hls'?2:1;
      t.lines.sort((a,b)=>rank(a)-rank(b));
    }
    const title=text(doc.querySelector('h1'))||attr(doc.querySelector('meta[property="og:title"]'),'content')||text(doc.querySelector('title'));
    if(!title)fail('Не удалось открыть запись.');
    const cover=https(attr(doc.querySelector('meta[property="og:image"]'),'content'))||poster(root.querySelector('img'));
    return {title,cover,url,tracks:[...tracks.values()]};
  }
  async function resource(ctx,id,node){
    const {tracks}=await post(ctx,id);
    const t=tracks.find(t=>t.id===node)||((!node||node==='_')&&tracks.length===1?tracks[0]:null);
    if(!t)fail('Нет открытой ссылки на эту дорожку.','UNSUPPORTED');
    return t;
  }
  Park.register({...base,domains:['japaneseasmr.com'],media:{mode:'native',origin:home,scope:'session'},
    feeds,
    async filterOptions({feed,filter,values}){
      const tags=await directory(this,feed);
      return filter==='group'?groups(tags):part(tags,values.group);
    },
    feed(k,req){return catalog(this,req,k)},
    search(req){return catalog(this,req)},
    async detail(id){
      const {title,cover,url,tracks}=await post(this,id);
      const item={id,title,cover,url,mediaKind:'voice'};
      if(!tracks.length)return {...item,description:'В HTML нет ссылки на запись. Откройте оригинал через меню сайта.'};
      if(tracks.length===1){
        const type=tracks[0].type;
        return {...item,voiceMediaForm:type+'Only',voiceNodeType:type,voiceRoot:{id:'_',type,name:title}};
      }
      return {...item,chapters:tracks.map(t=>({id:t.id,title:t.name})),
        voiceTrackKinds:Object.fromEntries(tracks.map(t=>[t.id,t.type])),
        voiceMediaForm:new Set(tracks.map(t=>t.type)).size>1?'mixed':tracks[0].type+'Only'};
    },
    async voiceDirectory(id,dir,req){
      const {tracks}=await post(this,id);
      if(!tracks.length)fail('Нет открытых дорожек в HTML. Возможно, нужен динамический плеер.','UNSUPPORTED');
      const off=(pageOf(req)-1)*1000;
      return {items:tracks.slice(off,off+1000).map(({id,name,type})=>({id,name,type})),hasNext:tracks.length>off+1000};
    },
    async voiceResource(id,node){
      const {url,format}=(await resource(this,id,node)).lines[0];
      return {url,format};
    },
    async videos(id,node){
      const {lines}=await resource(this,id,node);
      return lines.map(({url,format},i)=>({url,format,label:'Источник '+(i+1)+' · '+format.toUpperCase(),
        preferred:i===0,headers:{Referer:home+'/'}}));
    }
  });
})();
