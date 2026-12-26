(function(){
  'use strict';
  const meta={
    "key": "japaneseasmr",
    "name": "JapaneseASMR",
    "version": "0.0.1",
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
    const res=await ctx.http.get(url,headers?{headers}:{document:true});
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
  async function catalog(ctx,req){
    const page=pageOf(req),q=String(req?.keyword||'').trim();
    const doc=await get(ctx,home+(page===1?'/':'/page/'+page+'/')+(q?'?s='+enc(q):''));
    const items=new Map();
    for(const a of doc.querySelectorAll('a[href]')){
      const url=https(attr(a,'href'));
      if(!url||new URL(url).origin!==home)continue;
      const id=/^\/(\d+)\/?$/.exec(new URL(url).pathname)?.[1];
      if(!id)continue;
      const root=a.closest?.('article,.post,.episode,.podcast-item,li')||a;
      const img=root.querySelector('img');
      const title=text(root.querySelector('.entry-title,h2,h3'))||text(a)||attr(a,'title')||attr(img,'alt');
      const prev=items.get(id);
      if(!title&&!prev)continue;
      items.set(id,{id,title:prev?.title||title,cover:prev?.cover||poster(img),url:work(id),mediaKind:'voice',voiceNodeType:'directory'});
    }
    if(!items.size&&!q&&page===1)fail('Не найдены карточки аудио. Проверьте доступ к сайту.');
    return {page,items:[...items.values()],hasNext:!!doc.querySelector('a.next,a[rel="next"],.nav-previous a,a[href*="/page/'+(page+1)+'/"]')};
  }
  async function post(ctx,id){
    const url=work(id),doc=await get(ctx,url);
    const root=doc.querySelector('article,.entry-content,main')||doc;
    const tracks=new Map();
    function add(value,name){
      const src=https(value,url);
      if(!src)return;
      const u=new URL(src),fmt=/\.(mp3|m4a|aac|wav|flac|ogg|opus|m3u8)$/i.exec(u.pathname)?.[1]?.toLowerCase();
      if(!fmt)return;
      const key=u.origin+u.pathname;
      if(tracks.has(key))return;
      let filename=u.pathname.split('/').pop();
      try{filename=decodeURIComponent(filename)}catch(_){}
      let code=2166136261;
      for(let i=0;i<key.length;i++)code=Math.imul(code^key.charCodeAt(i),16777619);
      const nodeId='track-'+(code>>>0).toString(36);
      tracks.set(key,{id:nodeId,name:name||filename,type:'audio',url:src,format:fmt==='m3u8'?'hls':fmt});
    }
    function scan(v){
      const s=String(v||'').replace(/\\\//g,'/').replace(/\\u0026|&amp;/gi,'&').replace(/\\u002f/gi,'/');
      for(const m of s.matchAll(/["']((?:https:\/\/|\/)[^"'<>\s\\]+?\.(?:mp3|m4a|aac|wav|flac|ogg|opus|m3u8)(?:\?[^"'<>\\]*)?)["']/gi))add(m[1]);
    }
    for(const el of root.querySelectorAll('video, video source, audio, audio source, a[href], [data-audio], [data-src], [data-file], [data-url], [data-playlist], [data-mp3]')){
      if(el.closest?.('.related,.advertisement,.comments-area'))continue;
      for(const k of ['src','data-audio','data-src','data-file','data-url','data-playlist','data-mp3','href']){
        const v=attr(el,k);
        if(!v)continue;
        if(/^[\[{]/.test(v))scan(v);
        else add(v,attr(el,'data-title')||attr(el,'title'));
      }
    }
    if(!tracks.size)for(const el of doc.querySelectorAll('script:not([src])'))scan(el.textContent);
    const title=text(doc.querySelector('h1'))||attr(doc.querySelector('meta[property="og:title"]'),'content')||text(doc.querySelector('title'));
    if(!title)fail('Не удалось открыть запись.');
    const cover=https(attr(doc.querySelector('meta[property="og:image"]'),'content'))||poster(root.querySelector('img'));
    return {title,cover,url,tracks:[...tracks.values()]};
  }
  async function resource(ctx,id,node){
    const {tracks}=await post(ctx,id);
    const t=tracks.find(t=>t.id===node)||(node==='_'&&tracks.length===1?tracks[0]:null);
    if(!t)fail('Нет открытой ссылки на эту дорожку.','UNSUPPORTED');
    return t;
  }
  Park.register({...base,domains:['japaneseasmr.com'],media:{mode:'native',origin:home,scope:'session'},
    feeds:[{key:'latest',label:'Новые записи'}],
    feed(k,req){return catalog(this,req)},
    search(req){return catalog(this,req)},
    async detail(id){
      const {title,cover,url}=await post(this,id);
      return {id,title,cover,url,mediaKind:'voice',voiceNodeType:'directory',voiceRoot:{id:'root',type:'directory',name:title}};
    },
    async voiceDirectory(id,dir,req){
      const {tracks}=await post(this,id);
      if(!tracks.length)fail('Нет открытых дорожек в HTML. Возможно, нужен динамический плеер.','UNSUPPORTED');
      const off=(pageOf(req)-1)*1000;
      return {items:tracks.slice(off,off+1000).map(({id,name,type})=>({id,name,type})),hasNext:tracks.length>off+1000};
    },
    async voiceResource(id,node){
      const {url,format}=await resource(this,id,node);
      return {url,format};
    },
    async videos(id,node){
      const {url,format,name}=await resource(this,id,node);
      return [{url,format,label:name,preferred:true,headers:{Referer:home+'/'}}];
    }
  });
})();
