// Public album search for the static site. Keep the two providers' song IDs separate.
function musicSearch(localServer) {
  const cache = new Map();
  const endpoint = 'https://itunes.apple.com/';
  let current;
  function cancel(){ current?.abort(); }
  async function json(url, signal) {
    if (cache.has(url)) return cache.get(url);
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
      cache.set(url,obj);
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
  async function albums(q){
    const signal=request();
    if(localServer){
      try{
        const data=await json('/lookup?q='+encodeURIComponent(q),signal);
        if(data.length || /^https:/.test(q)) return data;
      }catch(e){ if(signal.aborted || /^https:/.test(q))throw e; }
    }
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
      const [item]=await json('/lookup?q='+encodeURIComponent(a.albumUrl),signal);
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
  return {albums,full,cancel};
}
