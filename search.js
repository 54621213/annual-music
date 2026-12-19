// Public album search for the static site. Keep the two providers' song IDs separate.
function musicSearch(localServer) {
  const cache = new Map();
  const endpoint = 'https://itunes.apple.com/';
  const api='https://tingjian-search.vercel.app/api/lookup';
  let fallback='';
  let current;
  function cancel(){ current?.abort(); }
  async function json(url, signal) {
    if (signal.aborted) throw Error('cancelled');
    if (cache.get(url)?.until>Date.now())return cache.get(url).value;
    const timeout = new AbortController();
    const abort = () => timeout.abort();
    const timer = setTimeout(abort, 11000);
    signal.addEventListener('abort', abort, {once:true});
    try {
      if (signal.aborted) throw Error('cancelled');
      const res = await fetch(url, {signal:timeout.signal,referrerPolicy:'no-referrer'});
      if (!res.ok) throw Error('unavailable');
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
      let u=new URL(text);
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
  async function netease(q,signal){
    const id=neteaseId(q);
    if(/https?:\/\//i.test(q)&&!id)throw Error('invalid album URL');
    let results;
    if(localServer){
      results=await json('/lookup?q='+encodeURIComponent(id?'https://music.163.com/#/album?id='+id:normalizeQuery(q)),signal);
    }else{
      if(!api)throw Error('offline');
      const params=id?'id='+id:'q='+encodeURIComponent(normalizeQuery(q));
      results=await json(api+'?'+params,signal);
    }
    if(!Array.isArray(results))throw Error('invalid response');
    const year=q.match(/(?:19|20)\d{2}/)?.[0];
    const albums=results.filter(a=>a&&a.artist&&a.title&&neteaseId(a.albumUrl)&&Array.isArray(a.tracks));
    if(year)albums.sort((a,b)=>Number(b.releaseDate?.startsWith(year)||false)-Number(a.releaseDate?.startsWith(year)||false));
    return albums;
  }
  async function albums(q,provider='auto'){
    const signal=request();
    fallback='';
    if(provider!=='apple'){
      try{
        const data=await netease(q,signal);
        if(data.length||provider==='netease'||/^https?:/i.test(q))return data;
        fallback='网易云没有匹配结果';
      }catch(e){
        if(signal.aborted||provider==='netease'||/^https?:/i.test(q))throw e;
        fallback='网易云搜索暂不可用';
      }
    }
    if(/https?:\/\//i.test(q))return [];

    for(const country of ['tw','us']){
      const uri=endpoint+'search?term='+encodeURIComponent(q)+'&country='+country+'&media=music&entity=album&limit=32';
      const {results}=await json(uri,signal);
      const found=results.filter(r=>r.collectionId && r.artistName && r.collectionName && r.collectionViewUrl);
      if(found.length)return found.map(r=>({
        title:r.collectionName,artist:r.artistName,albumUrl:r.collectionViewUrl,
        appleId:r.collectionId,store:country,releaseDate:(r.releaseDate||'').slice(0,10),
        coverUrl:(r.artworkUrl100||'').replace('100x100bb','800x800bb'),
        count:r.trackCount,tracks:[]
      }));
    }
    return [];
  }
  async function full(a){
    const signal=request();
    if(!a.appleId){
      const [item]=await netease(a.albumUrl,signal);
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
  return {albums,full,cancel,get fallback(){return fallback}};
}
