(()=>{
'use strict';
const $=id=>document.getElementById(id), lib=window.CATALOG;
const key='tingjian:2026:editor:2',online=['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8769';
const fields=['title','artist','trackTitle','albumUrl','trackUrl','genre','note','coverUrl','releaseDate'];
let picks, idx=-1, draft={}, epoch=0;
const el=(tag,txt='',cl='')=>{const e=document.createElement(tag);e.className=cl;e.textContent=txt;return e};
const button=(label,fn,cl='')=>{const b=el('button',label,cl);b.type='button';b.onclick=fn;return b};
function url(v){try{const u=new URL((String(v).match(/https:\/\/[^\s，。》）]+/)||[])[0]);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function song(id){return 'https://music.163.com/#/song?id='+id}
function link(label,target,cl=''){const a=el('a',label,cl);a.href=url(target);a.target='_blank';a.rel='noopener noreferrer';return a}
const player=createPlayer(),directory=musicSearch(online);
function sampleFor(a,target=a.trackUrl){
 const t=(a.tracks||[]).find(t=>t.page && url(t.page)===url(target));
 return player.sample(t?.preview)
}
function listen(label,target,title,cl='listen',clip=''){
 const href=url(target);
 if(!clip&&!player.songId(href))return link(label?label.replace('▶　','')+' ↗':'',href,cl);
 const b=button(label,null,cl);
 b.setAttribute('data-song',href);
 if(clip)b.setAttribute('data-preview',clip);
 b.setAttribute('data-title',title);
 b.setAttribute('aria-label','页内试听 '+title);
 return b
}
// Only discard a legacy default when both the album and the old label match.
const oldDefaults = {
  "407503214": "独立流行",
  "381824526": "华语流行",
  "383188535": "民谣",
  "413315222": "独立摇滚",
  "410394994": "民谣 / 唱作",
  "413468783": "华语流行",
  "412373047": "独立摇滚",
  "413475420": "民谣 / 流行",
  "411998905": "唱作 / 独立",
  "412861810": "独立摇滚"
};
function albumId(value){
 try{
  let u=new URL(url(value));
  if(!['music.163.com','y.music.163.com','m.music.163.com'].includes(u.hostname))return '';
  if(u.hash.startsWith('#/'))u=new URL(u.hash.slice(1),u);
  if(!/^\/(?:m\/)?album\/?$/.test(u.pathname))return '';
  return u.searchParams.get('id')||''
 }catch{return ''}
}
const originals=new Map(lib.map(a=>[albumId(a.albumUrl),a.coverUrl]));
function normalize(a){
 const entry=Object.fromEntries(fields.map(k=>[k,String(a[k]||'')]));
 const id=albumId(entry.albumUrl);
 if(!a.genreEdited && oldDefaults[id]===entry.genre)entry.genre='';
 entry.genreEdited=!!entry.genre;
 entry.coverUrl=url(entry.coverUrl)||originals.get(id)||'';
 entry.tracks=(a.tracks||[]).map(t=>({id:String(t.id),title:t.title,ms:Number(t.ms)||0,number:Number(t.number)||undefined,by:String(t.by||''),page:url(t.page),preview:player.sample(t.preview)}));
 return entry
}
function validate(arr){
 if(!Array.isArray(arr)||arr.some(a=>!a||!['title','artist','trackTitle'].every(k=>typeof a[k]==='string'&&a[k].trim())||!url(a.albumUrl)||!url(a.trackUrl)||a.tracks&&(!Array.isArray(a.tracks)||!a.tracks.every(t=>t&&/^\d+$/.test(t.id)&&typeof t.title==='string'))))throw Error('请使用本页导出的 JSON 清单');
 return arr.map(normalize)
}
let caption='本期首推';
const defaults={label:'听见 / ALBUM NOTES',year:'2026',title:'年度选辑',ink:''};
let design={...defaults};
const markUse=engagement();
function heading(){
 const [name,...sub]=design.label.split('/');
 $('brandText').textContent=name.trim();
 $('brandSub').textContent=sub.join('/').trim();
 $('introText').textContent=[design.year,design.title].filter(Boolean).join('　 /　 ')||'编辑标题'
}
picks=window.INITIAL_ALBUMS.map(normalize);
function restore(data,ask){
 const albums=validate(Array.isArray(data)?data:data.albums);
 if(ask&&!confirm('用备份中的 '+albums.length+' 张专辑替换当前清单？'))return;
 picks=albums;
 caption=typeof data.caption==='string'?data.caption.slice(0,36):'本期首推';
 design={...defaults};
 for(const [k,max] of Object.entries({label:40,year:10,title:28})){
  if(typeof data.design?.[k]==='string')design[k]=data.design[k].slice(0,max)
 }
 if(typeof data.design?.ink==='string'&&/^#[\da-f]{6}$/i.test(data.design.ink))design.ink=data.design.ink;
 if(ask)save()
}
function snapshot(){return {caption,design,albums:picks}}
try{const saved=localStorage.getItem(key);if(saved)restore(JSON.parse(saved),false)}catch{$('status').textContent='暂时无法读取本机草稿，可导入备份。'}
function persist(){
 markUse();
 try{localStorage.setItem(key,JSON.stringify(snapshot()));$('status').textContent=''}
 catch{$('status').textContent='无法保存到本机，请下载清单备份。'}
}
function save(){
 player.stop();persist();$('filter').value='';render()
}
function editable(label,value,limit,update){
 const wrap=el('label','',limit===36?'editable eyebrow':'editable reason');
 const input=el(limit===36?'input':'textarea');
 input.value=value;input.maxLength=limit;
 input.placeholder=limit===36?'填写首推标题':'写下推荐理由…';
 input.setAttribute('aria-label',label);
 if(limit!==36)input.rows=2;
 function resize(){
  if(limit===36)return;
  input.style.height='auto';input.style.height=input.scrollHeight+2+'px'
 }
 input.oninput=()=>{resize();update(input.value);persist()};
 if(limit===36)input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)input.blur()};
 const icon=el('span','✎','pen');icon.setAttribute('aria-hidden','true');
 wrap.append(input,icon);
 return wrap
}
function art(a,thumbnail=false){
 const box=el('div','','art');
 const src=url(a.coverUrl)||originals.get(albumId(a.albumUrl));
 if(!src){box.textContent='暂无封面';return box}
 const img=el('img');
 img.alt='《'+a.title+'》专辑封面';
 img.referrerPolicy='no-referrer';
 img.onerror=()=>{img.remove();box.textContent='封面暂不可用'};
 if(thumbnail)img.loading='lazy';
 img.src=thumbnail&&/^https:\/\/p\d+\.music\.126\.net\//.test(src)?src.replace('param=800y800','param=140y140'):src;
 box.append(img);
 return box
}
function render(){
 heading();
 const a=picks[0], feature=$('feature');feature.replaceChildren();feature.hidden=!a;
 $('welcome').hidden=!!a;
 $('shelf').hidden=$('rows').hidden=$('share').hidden=!a;
 $('editHeading').disabled=!a;
 $('editHeading').title=a?'修改署名、年份和标题':'';
 if(a){
  const copy=el('article'),play=listen('',a.trackUrl,a.trackTitle,'play',sampleFor(a)),s=el('span',a.trackTitle);
  const embedded=player.songId(url(a.trackUrl))||sampleFor(a);
  s.prepend(el('small',embedded?'本张试听曲　/　'+(sampleFor(a)?'Apple Music':'网易云')+' 试听':'本张试听曲　/　打开音乐平台'));play.append(el('b',embedded?'▶':'↗'),s);
  copy.append(editable('首推标题',caption,36,v=>caption=v),el('h1',a.title),el('strong',[a.artist,a.releaseDate,a.genre].filter(Boolean).join('　·　')),editable('推荐理由',a.note,320,v=>a.note=v),play,link('打开整张专辑 ↗',a.albumUrl,'more'));
  feature.append(art(a),copy)
 }
 const q=$('filter').value.trim().toLowerCase(),rows=$('rows');rows.replaceChildren();
 picks.forEach((a,i)=>{
  if(![a.artist,a.title,a.trackTitle,a.genre].join(' ').toLowerCase().includes(q))return;
  const r=el('div','','row'),m=el('div','','meta'),act=el('div','','actions');
  m.append(el('strong',a.title),el('small',a.artist),listen('▶　'+a.trackTitle,a.trackUrl,a.trackTitle,'listen',sampleFor(a)));
  act.append(button('编辑 / 换歌',()=>{idx=i;details(a);$('edit').showModal()}));
  for(const d of [-1,1]){
   const b=button(d<0?'↑':'↓',()=>{[picks[i],picks[i+d]]=[picks[i+d],picks[i]];save()});
   b.disabled=!picks[i+d];b.setAttribute('aria-label',(d<0?'上移':'下移')+a.title);act.append(b)
  }
  act.append(button('移除',()=>{if(confirm('从清单中移除《'+a.title+'》？')){picks.splice(i,1);save()}}));
  r.append(el('span',String(i+1).padStart(2,'0'),'number'),art(a),m,act);rows.append(r)
 });
 if(!rows.children.length&&q)rows.append(el('p','没有符合条件的专辑。'));
 rows.append(button('＋ 添加下一张专辑',start))
}
let delay,composing=false;
function cancelSearch(){
 clearTimeout(delay);
 directory.cancel();
 epoch++;
}
function start(){idx=-1;picker();$('edit').showModal();$('query').focus()}
function picker(){
 player.stop();cancelSearch();
 $('edit').scrollTop=0;
 $('editArt').replaceChildren();$('heading').textContent=idx<0?'挑一张专辑':'更换专辑';
 $('details').hidden=true;$('pick').hidden=false;$('query').value='';
 suggest('');
}
function provider(a){
 return a.appleId||url(a.albumUrl).startsWith('https://music.apple.com/')?'Apple Music':'网易云'
}
function identity(a){
 return albumId(a.albumUrl)||(provider(a)==='Apple Music'?url(a.albumUrl).split('?')[0]:url(a.albumUrl));
}
function choices(arr){
 $('choices').replaceChildren();
 arr.forEach(a=>{
  const j=picks.findIndex(p=>identity(p)===identity(a));
  const b=button('',async()=>{
   cancelSearch();
   if(j>=0&&j!==idx){
    if(idx>=0){$('info').textContent='这张已在清单中，请另选一张。';return}
    idx=j;details(picks[j]);return
   }
   if(a.tracks?.length){
    const first=a.tracks[0];
    details({...a,trackTitle:a.trackTitle||first.title,trackUrl:a.trackUrl||first.page||song(first.id)});
    return
   }
   const stamp=epoch;
   $('info').textContent='正在读取《'+a.title+'》的曲目…';
   b.setAttribute('aria-busy','true');
   try{
    const full=await directory.full(a);
    if(epoch===stamp&&full?.tracks?.length){
     const first=full.tracks[0];
     details({...full,coverUrl:full.coverUrl||a.coverUrl,trackTitle:full.trackTitle||first.title,
              trackUrl:full.trackUrl||first.page||song(first.id)});
     return
    }
   }catch{}finally{b.setAttribute('aria-busy','false')}
   if(epoch===stamp){$('info').textContent='曲目加载失败，请重新点选，或换一个网络再试。'}
  },'choice');
  const desc=el('span',a.title);
  desc.append(el('small',[a.artist,a.releaseDate?.slice(0,4)].filter(Boolean).join(' · ')),
    el('small',[provider(a),(a.count||a.tracks?.length)?(a.count||a.tracks.length)+' 首':'',j>=0?'已选':''].filter(Boolean).join(' · '),'source'));
  const cover=art(a,true);
  b.append(cover,desc);$('choices').append(b)
 })
}
const words=s=>s.normalize('NFKC').toLowerCase().replace(/[\s《》〈〉“”‘’·/，,、。:：\-]+/g,'');
const searchText=new WeakMap();
function indexAlbum(a){
 if(searchText.has(a))return searchText.get(a);
 const title=words(a.title),artist=words(a.artist);
 const names=artist+title+' '+title+artist+' '+a.artist.split('/').map(n=>words(n)+title+' '+title+words(n)).join(' ');
 const year=a.releaseDate?.slice(0,4)||'';
 const text=names+' '+year+'年 '+a.tracks.map(t=>words(t.title)).join(' ');
 const entry={title,artist,text};
 searchText.set(a,entry);
 return entry
}
const byAlbumId=new Map(lib.map(a=>[albumId(a.albumUrl),a]));
function matchCatalog(q){
 const id=albumId(q);
 const known=new Map(byAlbumId);
 for(const a of [...directory.recent,...picks]){
  const key=albumId(a.albumUrl);
  if(!key||(!a.tracks?.length&&known.get(key)?.tracks.length))continue;
  known.set(key,a)
 }
 if(id)return known.has(id)?[known.get(id)]:[];
 const pool=Array.from(known.values());
 const terms=q.replace(/(\d{4})年(?:的)?(?:专辑)?/g,' $1 ').replace(/的专辑/g,' ').split(/[\s《》〈〉“”‘’·/，,、。:：\-]+/).map(words).filter(Boolean);
 if(!terms.length)return [];
 const rank=a=>{
  const {title,artist}=indexAlbum(a);
  const exact=terms.includes(title)||terms.includes(artist);
  return (exact?4:0)+(a.tracks.length?2:0)+(title.startsWith(terms[0])||artist.startsWith(terms[0])?1:0)
 };
 return pool.filter(a=>terms.every(term=>indexAlbum(a).text.includes(term)))
   .sort((a,b)=>rank(b)-rank(a)).slice(0,36)
}
let source='auto';
const sourceButtons={auto:'autoSrc',netease:'netSrc',apple:'appleSrc'};
for(const [value,id] of Object.entries(sourceButtons)){
 $(id).onclick=()=>{
  source=value;
  for(const [v,b] of Object.entries(sourceButtons))$(b).setAttribute('aria-pressed',String(v===value));
  suggest($('query').value,true)
 }
}
function suggest(raw,now=false){
 cancelSearch();
 const q=raw.trim(),stamp=epoch;
 const matched=!q||source==='apple'?[]:matchCatalog(q);
 choices(matched);
 if(!q){
  $('info').textContent=source==='apple'?'输入歌手或专辑名查找 Apple Music 试听片段。':'输入歌手或专辑名，搜索网易云。可播放范围以网易云授权为准。';
  return
 }
 if(albumId(q)&&matched[0]?.tracks.length){
  $('info').textContent='已匹配网易云专辑，点选后可换试听曲。';return
 }
 $('info').textContent=matched.length?'已找到 '+matched.length+' 张候选专辑，可直接点选。正在查找更多结果…':'正在搜索「'+q+'」…';
 async function run(){
  try{
   const more=await directory.albums(q,source,early=>{
    if(epoch!==stamp)return;
    choices(early);
    $('info').textContent='正在连接网易云，先显示 Apple Music 试听结果。'
   },matched.some(a=>a.tracks?.length));
   if(epoch!==stamp)return;
   const ready=matched.filter(a=>a.tracks.length);
   const byId=new Map(ready.slice(0,6).map(a=>[identity(a),a]));
   for(const item of [...more,...matched])if(!byId.has(identity(item))||item.tracks.length)byId.set(identity(item),item);
   const all=Array.from(byId.values());
   if(!more.length&&ready.length===matched.length&&ready.length){
    $('info').textContent='找到 '+ready.length+' 张网易云专辑，可直接点选。';return
   }
   choices(all);
   const reason=directory.fallback&&more.length?directory.fallback+'，已补充 Apple Music。':'';
   $('info').textContent=reason+(all.length?'找到 '+all.length+' 张专辑，点选后可换试听曲。':'没有找到专辑，试试更短的关键词或切换搜索来源。')
  }catch{
   if(epoch!==stamp)return;
   const offline=matched.filter(a=>a.tracks.length);
   if(offline.length){
    choices(offline);$('info').textContent='在线查询未完成，已有 '+offline.length+' 张网易云专辑可直接选曲。';
   }else{
    choices([]);
    $('info').textContent=source==='netease'?'网易云连接超时，请重试或切换到网易云优先。':
      source==='apple'?'Apple Music 连接超时，请重试或切换来源。':'当前网络无法完成查询，请重试或手动添加专辑。'
   }
  }
 }
 if(now)run();else delay=setTimeout(run,260)
}
$('firstAlbum').onclick=start;
$('query').oncompositionstart=()=>{composing=true;cancelSearch()};
$('query').oncompositionend=()=>{composing=false;suggest($('query').value)};
$('query').oninput=e=>{if(!composing&&!e.isComposing)suggest($('query').value)};
$('query').onkeydown=e=>{
 if(e.key==='ArrowDown'&&!composing){e.preventDefault();$('choices').querySelector('button')?.focus()}
};
$('choices').onkeydown=e=>{
 if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 const buttons=Array.from($('choices').children),i=buttons.indexOf(e.target);
 const cols=buttons.length>1&&buttons[1].offsetTop===buttons[0].offsetTop?2:1;
 const next=i+({ArrowDown:cols,ArrowUp:-cols,ArrowLeft:-1,ArrowRight:1})[e.key];
 if(next<0)$('query').focus();else buttons[next]?.focus();
};
$('search').onsubmit=e=>{e.preventDefault();if(!composing)suggest($('query').value,true)};
function preview(){
 const v=url($('trackUrl').value);$('preview').hidden=!v;
 $('preview').replaceChildren();
 if(v)$('preview').append(listen('试听所选歌曲',v,$('trackTitle').value||'所选歌曲','listen',sampleFor(draft,v)))
}

function updateCover(){
 const box=$('editArt');
 box.replaceChildren();
 const albumUrl=$('albumUrl').value,coverUrl=$('coverUrl').value;
 if(url(coverUrl)||originals.has(albumId(albumUrl)))box.append(art({title:$('title').value,albumUrl,coverUrl}))
}
$('coverUrl').oninput=updateCover;
$('albumUrl').oninput=()=>{
 if($('coverUrl').value===draft.coverUrl && albumId($('albumUrl').value)!==albumId(draft.albumUrl))$('coverUrl').value='';
 updateCover()
};
function details(a){
 player.stop();
 cancelSearch();draft={...a};$('pick').hidden=true;$('details').hidden=false;$('heading').textContent=a.title||'手动添加';
 $('err').textContent='';$('submit').textContent=idx<0?'加入推荐':'保存修改';
 fields.forEach(k=>$(k).value=a[k]||'');updateCover();preview();$('songs').replaceChildren();
 (a.tracks||[]).forEach((t,i)=>{
  const r=el('div','','song'),l=el('label'),radio=el('input'),caption=el('span',String(t.number||i+1).padStart(2,'0')+'　'+t.title);
  radio.type='radio';radio.name='sample';radio.checked=a.trackUrl===(t.page||song(t.id));
  radio.onchange=()=>{$('trackTitle').value=t.title;$('trackUrl').value=t.page||song(t.id);preview()};
  l.append(radio,caption);r.append(l,listen('▶ 试听',t.page||song(t.id),t.title,'listen',player.sample(t.preview)));$('songs').append(r)
 });
 $('edit').scrollTop=0;$('songs').scrollTop=0
}
$('details').onsubmit=e=>{
 e.preventDefault();const a={...draft};fields.forEach(k=>a[k]=$(k).value.trim());
 for(const k of ['albumUrl','trackUrl','coverUrl'])if(a[k]){a[k]=url(a[k]);if(!a[k]){$('err').textContent='请检查专辑、试听或封面的 HTTPS 链接。';return}}
 if(picks.some((p,i)=>i!==idx&&identity(p)===identity(a))){$('err').textContent='这张专辑已在清单中。';return}
 if(draft.albumUrl!==a.albumUrl)a.tracks=[];
 a.genreEdited=!!a.genre;
 try{const [entry]=validate([a]);picks[idx<0?picks.length:idx]=entry}catch{$('err').textContent='请补全专辑、歌手、试听曲和链接。';return}
 save();$('edit').close()
};
$('trackTitle').oninput=preview;
$('trackUrl').oninput=()=>{document.querySelectorAll('#songs input').forEach(r=>r.checked=false);preview()};
$('filter').oninput=render;$('back').onclick=picker;$('manual').onclick=()=>details({});
$('close').onclick=()=>$('edit').close();$('edit').onclose=()=>{cancelSearch();player.stop()};$('add').onclick=start;
function download(name,text,type){
 const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('backup').onclick=()=>download('听见-2026.json',JSON.stringify(snapshot(),null,2),'application/json');
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{restore(JSON.parse(await f.text()),true)}
 catch{$('status').textContent='文件格式有误，当前清单已保留。'}finally{e.target.value=''}
};
function htmlPage(){
 const main=el('main'),title=[design.year,design.title].filter(Boolean).join(' / ');
 const pageTitle=el('title',[design.label,title].filter(Boolean).join(' · ')||'音乐选辑');
 const t=posters.themes[theme],color=ink();
 const paper=posters.darkText(color)===posters.darkText(t.ink)?t.paper:(posters.darkText(color)?'#fffaf1':'#101a21');
 main.append(el('small',design.label),el('h1',title));
 picks.forEach((a,i)=>{
  const row=el('article','','row'),m=el('div','','meta');m.append(el('small',String(i+1).padStart(2,'0')+'　'+(i===0&&caption?caption+'　·　':'')+a.artist),el('h2',a.title),el('p',a.note),listen('▶　'+a.trackTitle,a.trackUrl,a.trackTitle,'listen',sampleFor(a)),link('打开专辑 ↗',a.albumUrl));row.append(art(a),m);main.append(row)
 });
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+pageTitle.outerHTML+'<style>body{max-width:780px;margin:auto;padding:36px 6%;background:'+paper+';color:'+color+';overflow-wrap:anywhere;font:16px/1.7 system-ui}.row{border-top:1px solid #bdcec2;padding:26px 0;overflow-wrap:anywhere;display:flow-root}h2{margin:5px 0 20px}.art{float:right;margin:0 0 10px 10px;display:grid;place-items:center;width:88px;height:88px;color:#415d53;background:#e5e9e1;border-radius:6px;font-size:12px;position:relative;overflow:hidden}.art img{position:absolute;width:100%;height:100%;object-fit:contain}button.listen{cursor:pointer;border:0;font:inherit}a,button.listen{display:inline-block;background:#17463a;color:white;padding:8px 13px;border-radius:8px;text-decoration:none;margin:4px 9px 0 0}a+a,button+a{color:inherit;background:transparent}p{white-space:pre-wrap}h1{font: bold 32px/1.4 Georgia,SimSun,serif;margin:.4em 0 1em}'+htmlBackground()+'</style></head><body>'+main.outerHTML+'<script>('+createPlayer.toString()+')();</script></body></html>'
}
const posters=albumPosters(),cards=albumCards();
let sheets=[],sheetIndex=0,theme=0,mode='png',cardPalette=0,cardFont=0,revision=0,missing=0;
function showSheet(){
 const ready=sheets.length>0,image=mode!=='html';
 $('downloadShare').disabled=loadingPhoto||(image&&!ready);
 $('downloadShare').textContent=!image?'下载网页':(sheets.length>1?'下载当前图片':'下载图片');
 $('paperSettings').hidden=!image;$('pageSettings').hidden=image;
 $('poster').hidden=!image||!ready;$('pageDemo').hidden=image;
 $('poster').className=photoActive&&mode==='png'?'movable':(image&&mode==='cards'?'cardSheet':'');
 $('stage').classList.toggle('scrollable',image&&mode==='cards');
 $('asPng').setAttribute('aria-pressed',String(mode==='png'));
 $('asCards').setAttribute('aria-pressed',String(mode==='cards'));
 $('asHtml').setAttribute('aria-pressed',String(mode==='html'));
 $('busy').hidden=!image||ready;
 $('exportError').textContent='';
 $('ratioField').hidden=mode!=='png';
 $('embedNote').hidden=!photoActive;
 document.querySelector('.backdropBox').hidden=mode==='cards';
 $('cardSettings').hidden=mode!=='cards';
 document.querySelector('.colorRow').hidden=mode==='cards';
 $('dragTip').textContent=mode==='png'?'放大或更换比例后可拖动取景':
   mode==='cards'?'首张更大，其余等大；底色取自每张封面':'切至图片预览可拖动取景';
 if(!image){$('pageDemo').srcdoc=htmlPage().split('<script>')[0]+'</body></html>';return}
 if(!ready)return;
 const extra={...design,caption,total:picks.length,palette:cardPalette,font:cardFont,pages:sheets.length};
 if(mode==='cards')cards.paint($('poster'),sheets[sheetIndex],extra);
 else posters.paint($('poster'),sheets[sheetIndex],theme,options());
 $('paging').hidden=sheets.length===1;
 $('prevSheet').disabled=sheetIndex===0;$('nextSheet').disabled=sheetIndex===sheets.length-1;
 $('sheet').textContent=(sheetIndex+1)+' / '+sheets.length;
 $('dimensions').textContent=$('poster').width+' × '+$('poster').height+' px'+(sheets.length>1?' · 请逐张下载':'');
 if(missing)$('exportError').textContent=missing+' 张封面无法导出，图片会留出占位。可关闭重试或更换图片链接。'
}
let photos=null,photoActive=false,loadingPhoto=false,photoVersion=0;
let zoom=1,veil=.38,cropX=.5,cropY=.5,fit='cover',shape='auto',drag=null;
let images=[],frame=0;
function ink(){
 return design.ink||(photoActive?'#fffaf0':posters.themes[theme].ink)
}
function options(){
 return {...design,ink:design.ink||(photoActive?'#fffaf0':''),image:photoActive?photos:null,
  fit,zoom,x:cropX,y:cropY,veil}
}
function reflow(){
 if(!images.length)return;
 if(mode==='cards'){
  sheets=cards.layout(picks,caption,images,{palette:cardPalette,font:cardFont});
 }else{
  let ratio=0;
  if(photoActive&&shape!=='auto')ratio=shape==='original'?photos.ratio:Number(shape);
  sheets=posters.customLayout(picks,caption,images,ratio);
 }
 sheetIndex=Math.min(sheetIndex,sheets.length-1)
}
function drawLater(){
 if(frame)return;
 frame=requestAnimationFrame(()=>{frame=0;showSheet()})
}
function refreshTabs(){
 $('autoInk').setAttribute('aria-pressed',String(!design.ink));
 $('fontInk').value=ink();
 for(const b of document.querySelectorAll('[data-ink]'))b.setAttribute('aria-pressed',String(b.dataset.ink===design.ink));
 $('usePhoto').hidden=!photos;
 $('usePhoto').setAttribute('aria-pressed',String(photoActive));
 $('framing').hidden=!photoActive;
 $('zoomRow').hidden=fit==='contain';
 $('poster').className=photoActive&&mode==='png'?'movable':'';
 $('choosePhoto').textContent=photos?'更换图片':'＋ 上传背景图片';
 Array.from($('papers').children).forEach((b,k)=>b.setAttribute('aria-pressed',String(!photoActive&&k===theme)));
 Array.from($('cardPapers').children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===cardPalette)));
 Array.from($('cardFonts').children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===cardFont)));
}
function textControls(){
 for(const [id,k] of [['byline','label'],['edition','year'],['collection','title']]){
  const field=$(id);
  field.value=design[k];
  field.oninput=()=>{design[k]=field.value;heading();persist();drawLater()}
 }
}
function chooseInk(color){
 design.ink=color;persist();refreshTabs();drawLater()
}
$('autoInk').onclick=()=>chooseInk('');
$('fontInk').oninput=e=>chooseInk(e.target.value);
for(const b of document.querySelectorAll('[data-ink]'))b.onclick=()=>chooseInk(b.dataset.ink);
function resetCrop(){
 cropX=cropY=.5;zoom=1;
 $('zoom').value='100';$('zoomValue').textContent='100%';
 drawLater()
}
function setPhoto(){
 if(!photos)return;
 photoActive=true;
 refreshTabs();reflow();drawLater()
}
$('usePhoto').onclick=setPhoto;
$('choosePhoto').onclick=()=>$('photoFile').click();
$('photoFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 const stamp=++photoVersion;
 loadingPhoto=false;
 $('photoError').textContent='';
 if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>25*1024*1024){
  $('photoError').textContent='请选择 25 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。';showSheet();return
 }
 const tmp=URL.createObjectURL(file);
 loadingPhoto=true;$('downloadShare').disabled=true;
 try{
  const img=new Image();img.src=tmp;await img.decode();
  if(stamp!==photoVersion)return;
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h)throw Error();
  const canvas=el('canvas'),scale=Math.min(1,4096/Math.max(w,h),Math.sqrt(9000000/(w*h)));
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  const mini=el('canvas');mini.width=80;mini.height=80;
  const side=Math.min(w,h);
  mini.getContext('2d').drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,80,80);
  $('miniPhoto').src=mini.toDataURL('image/jpeg',.8);
  lastPhoto={};photos=canvas;
  photos.ratio=w/h;
  $('photoInfo').textContent=w+' × '+h+' px · 仅本机处理，关闭页面后需重新选择';
  $('ratio').querySelector('[value=original]').disabled=w/h>4||w/h<.2;
  shape='original';$('ratio').value=shape;fit='cover';$('fit').value=fit;
  if(w/h>4||w/h<.2){
   $('photoInfo').textContent+='。超长图已等比完整显示，可另选画幅。';
   shape='auto';$('ratio').value='auto';fit='contain';$('fit').value=fit
  }
  resetCrop();setPhoto()
 }catch{
  if(stamp===photoVersion)$('photoError').textContent='无法读取图片，请尝试另一张 JPG 或 PNG。'
 }finally{
  URL.revokeObjectURL(tmp);
  if(stamp===photoVersion){loadingPhoto=false;drawLater()}
 }
};
$('fit').onchange=e=>{fit=e.target.value;refreshTabs();resetCrop()};
$('ratio').onchange=e=>{shape=e.target.value;resetCrop();reflow()};
$('zoom').oninput=e=>{zoom=Number(e.target.value)/100;$('zoomValue').textContent=e.target.value+'%';drawLater()};
$('veil').oninput=e=>{veil=Number(e.target.value)/100;$('veilValue').textContent=e.target.value+'%';drawLater()};
$('resetCrop').onclick=resetCrop;
const surface=$('poster');
surface.onpointerdown=e=>{
 if(!photoActive||mode!=='png'||!sheets.length||e.button!==0)return;
 const page=sheets[sheetIndex],w=page.width||1200,h=page.height;
 const r=posters.placement(w,h,options());
 const rect=surface.getBoundingClientRect();
 drag={id:e.pointerId,px:e.clientX,py:e.clientY,x:cropX,y:cropY,dx:(w-r.width)*rect.width/w,dy:(h-r.height)*rect.height/h};
 surface.setPointerCapture(e.pointerId)
};
surface.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const clamp=v=>Math.min(1,Math.max(0,v));
 if(Math.abs(drag.dx)>1)cropX=clamp(drag.x+(e.clientX-drag.px)/drag.dx);
 if(Math.abs(drag.dy)>1)cropY=clamp(drag.y+(e.clientY-drag.py)/drag.dy);
 drawLater()
};
surface.onlostpointercapture=()=>{drag=null};
const backgrounds=new Map();
let lastPhoto={};
function htmlBackground(){
 const dark=posters.darkText(ink());
 const base='body::before{content:"";position:fixed;inset:0;z-index:-1;';
 if(!photoActive){
  if(!backgrounds.has(theme)){
   const canvas=el('canvas');
   if(!canvas.toDataURL)return '';
   canvas.width=900;canvas.height=1125;
   const ctx=canvas.getContext('2d');ctx.scale(.75,.75);
   posters.background(ctx,theme,1500);
   backgrounds.set(theme,canvas.toDataURL('image/jpeg',.86))
  }
  const opacity=dark===posters.darkText(posters.themes[theme].ink) ? .58 : .25;
  return base+'background:url('+backgrounds.get(theme)+') right top / cover no-repeat;opacity:'+opacity+'}'
 }
 const style=src=>base+'background:'+(dark?'#fffaf1':'#101a21')+' url('+src+') '+(cropX*100)+'% '+(cropY*100)+'% / '+fit+' no-repeat;transform-origin:'+(cropX*100)+'% '+(cropY*100)+'%;transform:scale('+zoom+')}';
 if(lastPhoto.image===photos&&lastPhoto.dark===dark&&lastPhoto.veil===veil)return style(lastPhoto.src);
 // Embed a downsampled, flattened copy, without the original file's metadata.
 const reduced=el('canvas'),factor=Math.min(1,1800/Math.max(photos.width,photos.height));
 reduced.width=Math.max(1,Math.round(photos.width*factor));
 reduced.height=Math.max(1,Math.round(photos.height*factor));
 const c=reduced.getContext('2d');
 c.fillStyle=dark?'#fffaf1':'#101a21';c.fillRect(0,0,reduced.width,reduced.height);
 c.globalAlpha=1-veil;c.drawImage(photos,0,0,reduced.width,reduced.height);
 const src=reduced.toDataURL('image/jpeg',.88);
 lastPhoto={image:photos,veil,dark,src};
 return style(src)
}
function setTheme(i){
 theme=i;photoActive=false;photoVersion++;loadingPhoto=false;
 refreshTabs();reflow();showSheet()
}
function swatches(){
 if($('papers').children.length)return;
 posters.themes.forEach((t,i)=>{
  const b=button('',()=>setTheme(i)),canvas=el('canvas');
  b.setAttribute('aria-pressed',String(i===theme));
  posters.thumb(canvas,i);b.append(canvas,el('span',t.name));$('papers').append(b)
 })
}
function cardSwatches(){
 if($('cardPapers').children.length)return;
 cards.palettes.forEach((p,i)=>{
  const b=button('',()=>{cardPalette=i;refreshTabs();drawLater()}),canvas=el('canvas');
  b.setAttribute('aria-pressed',String(i===cardPalette));
  cards.swatch(canvas,i);b.append(canvas,el('span',p.name));$('cardPapers').append(b)
 });
 cards.fonts.forEach((f,i)=>{
  const b=button(f.name,()=>{cardFont=i;refreshTabs();drawLater()});
  b.style.fontFamily=f.family;b.style.fontWeight=f.weight;
  b.setAttribute('aria-pressed',String(i===cardFont));$('cardFonts').append(b)
 });
}
function setMode(next){
 mode=next;sheetIndex=0;
 refreshTabs();reflow();drawLater();
}
$('asPng').onclick=()=>setMode('png');
$('asCards').onclick=()=>setMode('cards');
$('asHtml').onclick=()=>setMode('html');
$('prevSheet').onclick=()=>{if(sheetIndex>0){sheetIndex--;showSheet()}};
$('nextSheet').onclick=()=>{if(sheetIndex<sheets.length-1){sheetIndex++;showSheet()}};
$('exitExport').onclick=()=>$('export').close();
$('export').onclose=()=>{revision++;photoVersion++;loadingPhoto=false;images=[];sheets=[];cancelAnimationFrame(frame);frame=0;$('pageDemo').srcdoc='';$('poster').width=1};
$('share').onclick=async()=>{
 if(!picks.length){start();return}
 player.stop();
 const stamp=++revision;
 sheets=[];sheetIndex=0;missing=0;mode='png';
 $('dimensions').textContent='';$('paging').hidden=true;
 images=[];$('export').showModal();$('export').scrollTop=0;$('settings').scrollTop=0;
 textControls();swatches();cardSwatches();refreshTabs();showSheet();
 try{
  const loaded=await Promise.all(picks.map(a=>posters.cover(a.coverUrl)));
  if(stamp!==revision)return;
  images=loaded;
  missing=images.filter(i=>!i).length;
  reflow();showSheet()
 }catch{
  if(stamp===revision&&mode!=='html'){$('busy').hidden=true;$('exportError').textContent='图片生成失败，请重新打开分享窗口或选择网页。'}
 }
};
$('editHeading').onclick=()=>{
 $('share').click();
 if(picks.length)$('byline').focus()
};
$('downloadShare').onclick=()=>{
 if(frame){cancelAnimationFrame(frame);frame=0;showSheet()}
 if(mode==='html'){download('听见-年度推荐.html',htmlPage(),'text/html');markUse();return}
 const suffix=sheets.length>1?'-'+(sheetIndex+1):'';
 const stamp=revision;
 const fail=()=>{$('exportError').textContent='图片导出失败，请重试或选择网页。'};
 try{
  $('poster').toBlob(blob=>{
   if(stamp!==revision)return;
   if(blob){download((mode==='cards'?'听见-纵列歌单':'听见-年度选辑')+suffix+'.png',blob,'image/png');markUse()}else fail()
  },'image/png')
 }catch{fail()}
};

render();
// A link can open the album picker without changing the visitor's saved list.
if(location.href){
 const requested=new URL(location.href).searchParams.get('album');
 const selected=requested&&(picks.find(a=>albumId(a.albumUrl)===requested)||byAlbumId.get(requested));
 if(selected){
  idx=picks.findIndex(a=>albumId(a.albumUrl)===requested);
  details(idx<0?selected:picks[idx]);$('edit').showModal()
 }else if(/^[1-9]\d{0,14}$/.test(requested)){
  start();
  $('query').value='https://music.163.com/album?id='+requested;
  suggest($('query').value,true)
 }
}
})();
