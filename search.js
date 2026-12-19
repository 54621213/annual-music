// Public album search for the static site. Keep the two providers' song IDs separate.
function musicSearch(localServer) {
  const cache = new Map();
  const endpoint = 'https://itunes.apple.com/';
  const routes=['https://tingjian-albums.netlify.app/api/lookup?', 'https://tingjian-search.vercel.app/api/lookup?'];
  let preferred=0;
  let fallback='';
  let current;
  function cancel(){ current?.abort(); }
  async function json(url, signal, wait=5800) {
    if (signal.aborted) throw Error('cancelled');
    if (cache.get(url)?.until>Date.now())return cache.get(url).value;
    const timeout = new AbortController();
    const abort = () => timeout.abort();
    const timer = setTimeout(abort, wait);
    signal.addEventListener('abort', abort, {once:true});
    try {
      if (signal.aborted) throw Error('cancelled');
      const res = await fetch(url, {signal:timeout.signal,referrerPolicy:'no-referrer'});
      if (!res.ok) throw Object.assign(Error('unavailable'),{status:res.status});
      const obj = await res.json();
      if (cache.size >= 80) cache.delete(cache.keys().next().value);
      if (!Array.isArray(obj)||obj.length)cache.set(url,{value:obj,until:Date.now()+300000});
      return obj;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort',abort);
    }
  }
  function request(){
    cancel();
    current = new AbortController();
    return current.signal;
  }
  function neteaseId(text){
    try{
      const match=String(text).match(/https:\/\/(?:[ym]\.)?music\.163\.com\/(?:#\/)?(?:m\/)?album\?[^\s，。》）]+/i);
      if(!match)return '';
      let u=new URL(match[0]);
      if(!['music.163.com','y.music.163.com','m.music.163.com'].includes(u.hostname))return '';
      if(u.hash.startsWith('#/'))u=new URL(u.hash.slice(1),u);
      const id=u.searchParams.get('id');
      return /^\/(?:m\/)?album\/?$/.test(u.pathname)&&/^[1-9]\d{0,14}$/.test(id)?id:'';
    }catch{return ''}
  }
  function normalizeQuery(text){
    // A release year helps rank albums but is usually not part of a title.
    const stripped=text.replace(/(19|20)\d{2}年(?:的)?(?:专辑)?/g,' ')
      .replace(/(?:^|\s)(?:19|20)\d{2}(?=\s|$)/g,' ')
      .replace(/[《》]/g,' ').replace(/的专辑/g,' ').replace(/\s+/g,' ').trim();
    return stripped || text;
  }
  // Start a second route only on a slow or failed first request. Both serve NetEase.
  async function lookup(params,id,signal){
    const first=preferred, group=new AbortController();
    const cancelGroup=()=>group.abort();
    if(signal.aborted)throw Error('cancelled');
    signal.addEventListener('abort',cancelGroup,{once:true});
    async function attempt(index,wait){
      const url=routes[index]+params;
      const items=await json(url,group.signal,wait);
      if(group.signal.aborted)throw Error('cancelled');
      const valid=Array.isArray(items)&&items.every(a=>a?.artist&&a.title&&
        neteaseId(a.albumUrl)&&Array.isArray(a.tracks));
      if(!valid||(id&&(items.length!==1||neteaseId(items[0].albumUrl)!==id||!items[0].tracks.length))){
        cache.delete(url);
        throw Error('invalid response');
      }
      return {items,index};
    }
    // Retry a broken connection once while the other route is still running.
    async function run(index){
      try{
        return await attempt(index,index===0?4800:5800);
      }catch(e){
        release();
        const transient=['TypeError','AbortError'].includes(e.name)||[502,503,504].includes(e.status);
        if(index!==0||group.signal.aborted||!transient)throw e;
        await new Promise(resolve=>{
          const retry=setTimeout(resolve,450);
          group.signal.addEventListener('abort',()=>{clearTimeout(retry);resolve()},{once:true});
        });
        return attempt(index,3200);
      }
    }
    let timer,release;
    const delay=new Promise(resolve=>{release=resolve;timer=setTimeout(resolve,1000)});
    group.signal.addEventListener('abort',release,{once:true});
    try{
      const primary=run(first);
      const backup=delay.then(()=>run(1-first));
      const {items,index}=await Promise.any([primary,backup]);
      if(signal.aborted)throw Error('cancelled');
      preferred=index;
      return items;
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',cancelGroup);
      cancelGroup();
    }
  }
  async function netease(q,signal){
    const id=neteaseId(q);
    if(/https?:\/\//i.test(q)&&!id)throw Error('invalid album URL');
    let results;
    if(localServer){
      results=await json('/lookup?q='+encodeURIComponent(id?'https://music.163.com/#/album?id='+id:normalizeQuery(q)),signal);
    }else{
      const params=id?'id='+id:'q='+encodeURIComponent(normalizeQuery(q));
      results=await lookup(params,id,signal);
    }
    if(!Array.isArray(results))throw Error('invalid response');
    const year=q.match(/(?:19|20)\d{2}/)?.[0];
    const albums=results.filter(a=>a&&a.artist&&a.title&&neteaseId(a.albumUrl)&&Array.isArray(a.tracks));
    if(year)albums.sort((a,b)=>Number(b.releaseDate?.startsWith(year)||false)-Number(a.releaseDate?.startsWith(year)||false));
    return albums;
  }
  async function apple(q,signal){
    const term=encodeURIComponent(normalizeQuery(q));
    let available=false;
    async function region(country){
      const {results}=await json(endpoint+'search?term='+term+'&country='+country+'&media=music&entity=album&limit=32',signal,3600);
      available=true;
      const items=results.filter(r=>r.collectionId&&r.artistName&&r.collectionName&&r.collectionViewUrl).map(r=>({
          title:r.collectionName,artist:r.artistName,albumUrl:r.collectionViewUrl,
          appleId:r.collectionId,store:country,releaseDate:(r.releaseDate||'').slice(0,10),
          coverUrl:(r.artworkUrl100||'').replace('100x100bb','800x800bb'),
          count:r.trackCount,tracks:[]
        }));
      if(!items.length)throw Error('empty');
      return items
    }
    try{
      return await Promise.any(['tw','us'].map(region))
    }catch{
      if(!available||signal.aborted)throw Error('unavailable');
      return []
    }
  }
  // Keep only album metadata, not query strings, in the browser cache.
  const storeKey='tingjian:albums:v1';
  let recent=[];
  try{
    const data=JSON.parse(localStorage.getItem(storeKey)||'[]');
    if(Array.isArray(data))recent=data.filter(a=>a&&a.until>Date.now()&&neteaseId(a.albumUrl)&&
      typeof a.title==='string'&&typeof a.artist==='string'&&typeof a.releaseDate==='string'&&
      Array.isArray(a.tracks)&&a.tracks.every(t=>t&&typeof t.title==='string'&&/^\d+$/.test(t.id))).slice(0,100)
  }catch{}
  function remember(items){
    if(!items.length)return;
    const byId=new Map(recent.map(a=>[neteaseId(a.albumUrl),a]));
    for(const a of items.slice(0,24)){
      const id=neteaseId(a.albumUrl);
      if(!id||(!a.tracks.length&&byId.get(id)?.tracks.length))continue;
      byId.delete(id);
      byId.set(id,{...a,releaseDate:a.releaseDate||'',until:Date.now()+(a.tracks.length?604800000:86400000)})
    }
    const all=Array.from(byId.values()).reverse();
    recent=all.filter(a=>a.tracks.length).slice(0,30).concat(all.filter(a=>!a.tracks.length).slice(0,70)).reverse();
    try{
      const text=JSON.stringify(recent);
      if(text.length<=170000)localStorage.setItem(storeKey,text)
    }catch{}
  }
  async function albums(q,provider='auto',onEarly,haveLocal=false){
    const signal=request();
    fallback='';
    if(provider==='apple')return /https?:\/\//i.test(q)?[]:apple(q,signal);
    const allowApple=provider==='auto'&&!haveLocal&&!/https?:\/\//i.test(q);
    let supplement,timer,done=false;
    function startApple(){
      if(!supplement)supplement=apple(q,signal).catch(()=>null);
      return supplement
    }
    if(allowApple&&onEarly){
      timer=setTimeout(async()=>{
        if(done||signal.aborted)return;
        const items=await startApple();
        if(!done&&!signal.aborted&&items?.length)onEarly(items)
      },1250)
    }
    try{
      const data=await netease(q,signal);
      if(signal.aborted)throw Error('cancelled');
      remember(data);
      if(data.length||!allowApple)return data;
      fallback='网易云没有匹配结果'
    }catch(e){
      if(signal.aborted||!allowApple)throw e;
      fallback='网易云连接较慢'
    }finally{
      done=true;clearTimeout(timer)
    }
    const other=await startApple();
    if(!other||(!other.length&&fallback==='网易云连接较慢'))throw Error('unavailable');
    return other
  }
  async function full(a){
    const signal=request();
    if(!a.appleId){
      const saved=recent.find(item=>item.until>Date.now()&&item.tracks.length&&neteaseId(item.albumUrl)===neteaseId(a.albumUrl));
      if(saved)return saved;
      const [item]=await netease(a.albumUrl,signal);
      if(item?.tracks?.length&&!signal.aborted)remember([item]);
      return item;
    }
    const query='lookup?id='+a.appleId+'&country='+a.store+'&entity=song&limit=200';
    const {results}=await json(endpoint+query,signal);
    const tracks=results.filter(t=>t.kind==='song'&&t.collectionId===a.appleId&&t.trackId&&t.trackName)
      .map(t=>({id:String(t.trackId),title:t.trackName,by:t.artistName,ms:t.trackTimeMillis,
        page:t.trackViewUrl||a.albumUrl+'&i='+t.trackId,preview:t.previewUrl||''}));
    const first=tracks.find(t=>t.preview)||tracks[0];
    return {...a,tracks,trackTitle:first?.title||'',trackUrl:first?.page||''};
  }
  return {albums,full,cancel,get recent(){return recent.filter(item=>item.until>Date.now())},get fallback(){return fallback}};
}
