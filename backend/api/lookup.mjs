// Public metadata only. This function never requests media, lyrics, cookies or account data.
const site = 'https://54621213.github.io';
const base = 'https://music.163.com';
const inFlight = new Map();
const cache = new Map();
const numeric = id => /^[1-9]\d{0,14}$/.test(String(id));
const names = list => (list || []).map(a => a.name).filter(Boolean).join(' / ');
const singleLine = text => String(text || '').replace(/\s+/g,' ').trim();

function coverUrl(raw){
  try{
    const u = new URL(raw,base);
    if (/^p\d+\.music\.126\.net$/.test(u.hostname))
      return 'https://' + u.hostname + u.pathname + '?param=800y800';
  }catch{}
  return '';
}

function brief(a){
  const date = Number(a.publishTime);
  return {
    title: singleLine(a.name),
    artist: names(a.artists) || singleLine(a.artist?.name),
    albumUrl: base + '/#/album?id=' + a.id,
    releaseDate: date > 0 ? new Date(date + 8*3600000).toISOString().slice(0,10) : '',
    coverUrl: coverUrl(a.picUrl),
    count: Number(a.size) || undefined,
    tracks: []
  };
}

async function netease(path){
  const response = await fetch(base + '/api/' + path, {
    redirect:'error',
    signal:AbortSignal.timeout(6500),
    headers:{'Accept':'application/json','Referer':base+'/', 'User-Agent':'Mozilla/5.0 (compatible; AlbumNotes/1.0)'}
  });
  if(!response.ok)throw Error('upstream unavailable');
  const data = await response.json();
  if(data.code !== 200)throw Error('catalog unavailable');
  return data;
}

async function lookup(query,id){
  if(id){
    const {album,songs} = await netease('v1/album/'+id);
    if(String(album?.id)!==id || !Array.isArray(songs))throw Error('wrong album');
    const entry = brief(album);
    entry.tracks = songs.filter(t=>numeric(t.id)&&t.name&&(!t.al?.id||String(t.al.id)===id)).map(t=>({
      id:String(t.id),title:singleLine(t.name),by:names(t.ar),ms:Number(t.dt)||0,number:Number(t.no)||undefined
    }));
    if(!entry.tracks.length)throw Error('missing tracks');
    entry.count=entry.tracks.length;
    return [entry];
  }
  const params = new URLSearchParams({s:query,type:'10',offset:'0',limit:'36'});
  let {result} = await netease('search/get?'+params);
  if(!result?.albums?.length){
    const hints=await netease('search/suggest/web?'+new URLSearchParams({s:query}));
    result=hints.result||result;
  }
  if(!result)throw Error('no catalog response');
  return (result.albums||[]).filter(a=>numeric(a.id)&&a.name).slice(0,36)
    .map(brief).filter(a=>a.artist);
}

function cached(query,id){
  const key=id?'album:'+id:'search:'+query;
  const record=cache.get(key);
  if(record?.until>Date.now())return record.value;
  if(inFlight.has(key))return inFlight.get(key);
  const task=lookup(query,id).then(value=>{
    if(value.length){
      if(cache.size>=96)cache.delete(cache.keys().next().value);
      cache.set(key,{value,until:Date.now()+(id?3600000:300000)});
    }
    return value;
  }).finally(()=>inFlight.delete(key));
  inFlight.set(key,task);
  return task;
}

export default async function handler(req,res){
  const origin=req.headers.origin;
  res.setHeader('Vary','Origin');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-store');
  const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))};
  if(origin && origin!==site && origin!=='https://tingjian-albums.netlify.app' && !/^http:\/\/(?:localhost|127\.0\.0\.1):\d{1,5}$/.test(origin))
    return send(403,{error:'origin'});
  res.setHeader('Access-Control-Allow-Origin',origin||site);
  if(req.method==='OPTIONS'){
    res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
    res.statusCode=204;res.end();return;
  }
  if(req.method!=='GET')return send(405,{error:'method'});
  const params=new URL(req.url,site).searchParams;
  const id=params.get('id');
  const q=singleLine(params.get('q'));
  if(id!==null ? (!numeric(id)||params.has('q')) : (!q||q.length>160||/https?:\/\//i.test(q)))
    return send(400,{error:'input'});
  try{
    const entries=await cached(q,id);
    if(entries.length){
      res.setHeader('Cache-Control','public, max-age=60');
      res.setHeader('Vercel-CDN-Cache-Control',id?'max-age=3600, stale-while-revalidate=86400':'max-age=300, stale-while-revalidate=600');
    }
    return send(200,entries);
  }catch{
    return send(502,{error:'catalog_unavailable'});
  }
}
