const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
class Tag{
 constructor(tag){this.tag=tag;this.children=[];this.style={setProperty(){}};this.value=''}
 append(...es){this.children.push(...es)}
 prepend(e){this.children.unshift(e)}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this[k]=v}
 getContext(){return {measureText:line=>({width:line.length*34})}}
 getAttribute(k){return this[k]}
 closest(sel){if(sel==='dialog')return this.modal;return this['data-song']?this:null}
 querySelector(){return this.slot}
 focus(){}
 showModal(){this.open=true}
 close(){this.open=false}
 select(){this.setSelectionRange(0,this.value.length)}
 setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end}
 remove(){this.removed=true}
 click(){if(this.onclick)this.onclick(); if(this["data-song"]) handleClick({target:this})}
 get outerHTML(){return '<'+this.tag+'>'+(this.textContent||'')+this.children.map(e=>e.outerHTML).join('')+'</'+this.tag+'>'}
}
let handleClick,context;
const saved=new Map(),exported=[];
function boot(href="https://54621213.github.io/annual-music/"){
 const ids=Object.fromEntries([...read('index.html').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Tag('div')]));
 const ctx={document:{querySelectorAll:()=>[],head:new Tag('head'),addEventListener(k,fn){if(k==='click')handleClick=fn},body:new Tag('body'),getElementById:k=>ids[k],createElement:t=>new Tag(t)},window:{},location:{hostname:'local',href},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},confirm:()=>true,URL,AbortController,clearTimeout,Blob:class extends Blob{constructor(parts,o){super(parts,o);exported.push(parts.join(''))}},setTimeout:fn=>fn()};
 for(const file of ['catalog.js','albums.js','player.js','search.js','poster.js','engage.js','app.js'])vm.runInNewContext(read(file),ctx);
 context=ctx;
 return ids
}
const e=boot(),ev={preventDefault(){}};
assert.equal(e.welcome.hidden,false);
assert.equal(e.share.hidden,true);
assert.equal(e.uses,undefined);
assert.equal(e.suggestions,undefined);
assert.equal(saved.size,0);
e.firstAlbum.click();
assert.equal(e.choices.children.length,0);
const catalog=context.window.CATALOG;
function selectAlbum(ui,album){
 ui.query.value=album.albumUrl;
 ui.search.onsubmit(ev);
 assert.equal(ui.choices.children.length,1);
 ui.choices.children[0].click()
}
selectAlbum(e,catalog[0]);
e.details.onsubmit(ev);
assert.equal(e.welcome.hidden,true);
assert.equal(e.share.hidden,false);
e.add.click();
selectAlbum(e,catalog[1]);
e.songs.children[3].children[0].children[0].onchange();
const picked=e.trackTitle.value;
e.details.onsubmit(ev);
const u=boot();
assert.equal(u.rows.children.length,3);
u.rows.children[1].children[3].children[0].click();
assert.equal(u.trackTitle.value,picked);
u.songs.children[0].children[0].children[0].onchange();
u.details.onsubmit(ev);
u.rows.children[1].children[3].children[1].click();
assert.match(u.feature.outerHTML,/安泊猜想/);
u.asHtml.click();u.downloadShare.click();
assert.match(exported[0],/粗糙/);
u.rows.children[0].children[3].children[3].click();
u.backup.click();
const c={window:{INITIAL_ALBUMS:JSON.parse(exported[1]).albums}};
assert.equal(c.window.INITIAL_ALBUMS.length,1);
assert.equal(c.window.INITIAL_ALBUMS[0].trackTitle,'在流水平静之前');
console.log('OK select, save, reload, edit, move, export, remove and backup')

const player=context.createPlayer(),v=boot(),body=context.document.body;
assert.equal(player.songId('https://music.163.com/#/album?id=123'),'');
assert.equal(player.songId('https://other.example/song?id=123'),'');
assert.equal(player.songId('https://music.163.com/song?id=123&userid=56'),'123');
assert.equal(player.songId('https://y.music.163.com/m/song?id=123'),'123');
assert.equal(player.songId('https://music.163.com/outchain/player?type=2&id=123'),'123');
assert.equal(body.children.length,0);
v.feature.children[1].children[4].click();
const first=body.children.at(-1);
assert.equal(first.children[1].src,'https://music.163.com/outchain/player?type=2&id=3454919966&auto=1&height=66');
v.rows.children[0].children[2].children[2].click();
assert.ok(first.removed);
const second=body.children.at(-1);
v.rows.children[0].children[3].children[0].click();
assert.ok(second.removed);
const sample=v.songs.children[0].children[1];
v.edit.slot=v.inlinePlayer;sample.modal=v.edit;
sample.click();
const panel=v.inlinePlayer.children.at(-1);
assert.match(panel.children[1].src,/id=3456816317&auto=1/);
panel.children[0].children[2].click();
assert.ok(panel.removed);
v.preview.children[0].click();
v.edit.onclose();
assert.ok(body.children.at(-1).removed);
assert.match(exported[0],/outchain\/player\?type=2/);
new vm.Script(exported[0].split('<script>')[1].split('</script>')[0]);
console.log('OK inline player, URL parsing, switching, stopping, preview and share page');

const firstAlbum=context.window.CATALOG[0];
assert.ok(context.window.CATALOG.length>=400);
assert.equal(context.window.CATALOG.length,new Set(context.window.CATALOG.map(a=>a.albumUrl)).size);
assert.ok(context.window.CATALOG.every(a=>a.tracks.length&&a.tracks.every(t=>t.title&&/^\d+$/.test(t.id))));
assert.equal(new Set(context.window.CATALOG.map(a=>a.coverUrl)).size,context.window.CATALOG.length);
for(const a of context.window.CATALOG){
 assert.match(a.coverUrl,/^https:\/\/p\d+\.music\.126\.net\//);
 assert.ok(!a.genre&&!a.category);
}
const legacy={...firstAlbum,coverUrl:'',genre:'独立流行'};
const key='tingjian:2026:editor:2';
saved.set(key,JSON.stringify([legacy]));
const updated=boot();
assert.ok(!updated.feature.outerHTML.includes(legacy.genre));
assert.equal(updated.feature.children[0].children[0].src,firstAlbum.coverUrl);
assert.equal(updated.rows.children[0].children[1].children[0].src,firstAlbum.coverUrl);
updated.add.click();
assert.equal(updated.choices.children.length,0);
for(const a of [catalog[0],catalog.at(-1)]){
 updated.query.value=a.albumUrl;updated.search.onsubmit(ev);
 assert.equal(updated.choices.children[0].children[0].children[0].src,a.coverUrl.replace('param=800y800','param=140y140'));
 assert.equal(a.note,'');
}
updated.query.value='CigarHan';
updated.search.onsubmit(ev);
assert.equal(updated.choices.children.length,1);
updated.choices.children[0].click();
assert.equal(updated.editArt.children[0].children[0].src,firstAlbum.coverUrl);
assert.equal(updated.genre.value,'');
updated.genre.value='手动填写';
updated.details.onsubmit(ev);
const revised=boot();
assert.match(revised.feature.outerHTML,/手动填写/);
revised.asHtml.click();revised.downloadShare.click();
assert.match(exported.at(-1),/<img/);
assert.doesNotMatch(exported.at(-1),/linear-gradient/);
console.log('OK official covers, search, editing, old drafts, custom labels and sharing');

const headline=revised.feature.children[1].children[0].children[0];
const reason=revised.feature.children[1].children[3].children[0];
headline.value='年度私藏';headline.oninput();
reason.value='自定义推荐语';reason.oninput();
const again=boot();
assert.equal(again.feature.children[1].children[0].children[0].value,'年度私藏');
assert.equal(again.feature.children[1].children[3].children[0].value,'自定义推荐语');
again.asHtml.click();again.downloadShare.click();
assert.match(exported.at(-1),/年度私藏/);
assert.match(exported.at(-1),/自定义推荐语/);
const poster=context.albumPosters();
assert.equal(poster.themes.length,12);
assert.equal(new Set(poster.themes.map(t=>t.name)).size,12);
for(const count of [1,2,3,4,5,6,7,8,9,10,16,40]){
 const items=Array.from({length:count},(_,i)=>({...firstAlbum,title:'示例'+i,note:'示例推荐理由'.repeat(i%5*12)}));
 const pages=poster.layout(items,'首推',[]);
 assert.deepEqual(Array.from(pages).flatMap(p=>Array.from(p.rows).flatMap(row=>Array.from(row.cells,cell=>cell.album.title))),items.map(a=>a.title));
 for(const page of pages)for(const row of page.rows)for(const cell of row.cells){
  assert.ok(row.top+cell.height<page.height);
  assert.ok(cell.cx>=cell.size/2&&cell.cx+cell.size/2<=1200);
 }
}
console.log('OK custom heading, notes, persistence, HTML sharing and adaptive poster layout');
function checkAlbum(){
 const original=saved.get(key);
 const album=catalog[1],pick=boot();
 pick.add.click();
 for(const q of [album.title,album.artist,album.artist+' '+album.title,
   album.artist+album.releaseDate.slice(0,4)+'年的专辑《'+album.title+'》',album.tracks[0].title,album.albumUrl]){
  pick.query.value=q;pick.search.onsubmit(ev);
  assert.ok(pick.choices.outerHTML.includes(album.title),q)
 }
 const id=album.albumUrl.split('id=')[1];
 const direct=boot('https://example.org/?album='+id);
 assert.equal(direct.artist.value,album.artist);
 assert.equal(direct.releaseDate.value,album.releaseDate);
 assert.equal(direct.genre.value,'');
 assert.equal(direct.songs.children.length,album.tracks.length);
 assert.equal(saved.get(key),original);
 direct.songs.children[3].children[0].children[0].onchange();
 assert.equal(direct.trackTitle.value,album.tracks[3].title);
 assert.equal(direct.trackUrl.value,'https://music.163.com/#/song?id='+album.tracks[3].id);
 console.log('OK NetEase title, track, year, direct link and sample selection');
}
async function verifyLookup(){
 const fixtures=[
  {collectionName:'远山',artistName:'某歌手',collectionId:12,collectionViewUrl:'https://music.apple.com/tw/album/test/12',artworkUrl100:'https://example.com/100x100bb.jpg'},
  {kind:'song',collectionId:12,trackId:123,trackName:'开场',trackViewUrl:'https://music.apple.com/tw/album/test/12?i=123',previewUrl:'https://audio-ssl.itunes.apple.com/test.m4a'}
 ];
 context.fetch=async url=>({ok:true,json:async()=>({results:[fixtures[url.includes('lookup')?1:0]]})});
 const search=context.musicSearch(false);
 const [album]=await search.albums('某歌手','apple');
 const full=await search.full(album);
 assert.equal(full.trackTitle,'开场');
 assert.equal(full.trackUrl,fixtures[1].trackViewUrl);
 assert.equal(full.tracks[0].preview,fixtures[1].previewUrl);
 assert.equal(full.genre,undefined);
 again.backup.click();
 const data=JSON.parse(exported.at(-1));
 data.albums.push(full);
 await again.file.onchange({target:{files:[{text:async()=>JSON.stringify(data)}]}});
 const restored=boot();
 assert.equal(restored.rows.children[1].children[2].children[2]['data-preview'],fixtures[1].previewUrl);
 context.setTimeout=setTimeout;
 const netSearch=context.musicSearch(false);
 const netAlbum={title:'云端选辑',artist:'某歌手',albumUrl:'https://music.163.com/#/album?id=98765',tracks:[]};
 const calls=[];
 context.fetch=async u=>{
  calls.push(u);
  const tracks=u.includes('id=98765')?[{title:'第二首',id:'987654'}]:[];
  return {ok:true,json:async()=>[{...netAlbum,tracks}]};
 };
 const first=await netSearch.albums('云端选辑');
 assert.equal(first[0].title,'云端选辑');
 assert.equal((await netSearch.full(first[0])).tracks[0].id,'987654');
 assert.ok(calls.every(u=>u.includes('/api/lookup?')));
 const cached=context.musicSearch(false);
 assert.equal((await cached.full(first[0])).tracks[0].title,'第二首');
 assert.equal(calls.length,2);
 const offline=boot();
 offline.add.click();
 offline.netSrc.click();
 offline.query.value='云端选辑';offline.search.onsubmit(ev);
 offline.choices.children[0].click();
 assert.equal(offline.trackTitle.value,'第二首');
 assert.equal(offline.trackUrl.value,'https://music.163.com/#/song?id=987654');
 console.log('OK stored tracks selectable after reload without network');
 const offlineSearch=context.musicSearch(false);
 context.fetch=async u=>({ok:true,json:async()=>u.includes('itunes.apple.com')?{results:fixtures.slice(0,1)}:[]});
 assert.equal((await offlineSearch.albums('独立搜索','netease')).length,0);
 assert.equal((await offlineSearch.albums('独立搜索'))[0].appleId,12);
 assert.ok(offlineSearch.fallback);
 let resolveSlow,early=[];
 context.fetch=async u=>u.includes('itunes.apple.com')?
   {ok:true,json:async()=>({results:fixtures.slice(0,1)})}:
   new Promise(resolve=>{resolveSlow=resolve});
 const pending=offlineSearch.albums('慢速搜索','auto',items=>{early=items});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(early[0].appleId,12);
 resolveSlow({ok:true,json:async()=>[netAlbum]});
 assert.equal((await pending)[0].title,netAlbum.title);
 const only=[];
 context.fetch=async u=>{only.push(u);throw Error('offline')};
 await assert.rejects(offlineSearch.albums('断网搜索','netease',()=>assert.fail()));
 assert.equal(only.length,2);
 assert.equal(new Set(only.map(u=>new URL(u).hostname)).size,2);
 assert.ok(only.every(u=>!u.includes('itunes.apple.com')));
 console.log('OK NetEase priority, provider selection, track IDs, Apple Music fallback and restoration');
}
verifyLookup().then(checkAlbum).catch(e=>{console.error(e);process.exitCode=1});

function checkDesign(){
 const original=saved.get(key);
 const design={label:'听雨 / NOTES',year:'一月',title:'窗边',ink:'#84392e'};
 saved.set(key,JSON.stringify({albums:[firstAlbum],design}));
 const custom=boot();
 assert.equal(custom.brandText.textContent,'听雨');
 assert.equal(custom.introText.textContent,'一月　 /　 窗边');
 custom.asHtml.click();custom.downloadShare.click();
 assert.match(exported.at(-1),/听雨 \/ NOTES/);
 assert.match(exported.at(-1),/一月 \/ 窗边/);
 assert.match(exported.at(-1),/color:#84392e/);
 custom.backup.click();
 assert.deepEqual(JSON.parse(exported.at(-1)).design,design);
 saved.set(key,JSON.stringify({albums:[firstAlbum],design:{...design,title:'',ink:'unknown'}}));
 const empty=boot();
 assert.equal(empty.introText.textContent,'一月');
 empty.asHtml.click();
 assert.match(empty.pageDemo.srcdoc,/color:#153f38/);
 saved.set(key,original);
 for(const ratio of [.2,9/16,.75,1,4/3,16/9,4]){
  for(const count of [1,2,3,4,5,9,12,30]){
   const albums=Array.from({length:count},(_,i)=>({...firstAlbum,title:String(i),note:'乐'.repeat((i%5)*78)}));
   const pages=poster.customLayout(albums,'首推',[],ratio);
   const ordered=[];
   for(const p of pages){
    assert.ok(Math.abs(p.width/p.height-ratio)<.001);
    let bottom=p.start;
    for(const row of p.rows){
     assert.ok(row.top>=bottom-.001);
     bottom=row.top+row.height*row.scale;
     assert.ok(bottom<=p.height-72+.001);
     for(const cell of row.cells){
      assert.ok(cell.cx-cell.size/2>=0&&cell.cx+cell.size/2<=p.width);
      ordered.push(cell.album.title)
     }
    }
   }
   assert.deepEqual(ordered,albums.map(a=>a.title))
  }
 }
 for(const [width,height] of [[1600,900],[720,1280],[2400,400],[300,3600]]){
  for(const fit of ['cover','contain'])for(const x of [0,.5,1]){
   const r=poster.placement(1200,1600,{image:{width,height},fit,zoom:fit==='cover'?1.25:1,x,y:1-x});
   assert.ok(Math.abs(r.width/r.height-width/height)<1e-8);
   assert.ok(fit==='contain'?r.width<=1200.01&&r.height<=1600.01:r.width>=1200&&r.height>=1600)
  }
 }
 console.log('OK text, ink, backups, aspect ratio, fit, scaling and pagination');
}
checkDesign();
async function checkSocial(site){
 const ui={},calls=[],visitor=new Map();
 const ctx={location:{hostname:new URL(site).hostname},crypto:require('node:crypto').webcrypto,AbortSignal,
  document:{getElementById:id=>ui[id]??=new Tag('div'),addEventListener(){}},setInterval(){},
  navigator:{share:async()=>{throw {name:'AbortError'}}},
  localStorage:{getItem:k=>visitor.get(k),setItem:(k,v)=>visitor.set(k,v)}};
 const counters={version:0,likes:0,uses:0,shares:0,liked:false,used:false};
 ctx.fetch=async(url,init)=>{
  const input=JSON.parse(init.body||'{"action":"read"}');
  calls.push(input);
  if(input.action==='like'){counters.liked=input.value;counters.likes=+input.value}
  if(input.action==='share')counters.shares++;
  if(input.action==='use'){counters.used=true;counters.uses++}
  counters.version++;
  return {ok:true,json:async()=>({...counters})}
 };
 const use=vm.runInNewContext(read('engage.js')+'\nengagement()',ctx);
 await ui.like.onclick();
 assert.equal(ui.likes.textContent,'1');
 await ui.like.onclick();
 assert.equal(ui.likes.textContent,'0');
 ui.forward.click();
 assert.equal(ui.linkPanel.open,true);
 assert.equal(ui.copyLink.value,site);
 assert.equal(ui.nativeShare.hidden,false);
 assert.equal(counters.shares,0);
 await ui.nativeShare.onclick();
 assert.match(ui.linkStatus.textContent,/取消/);
 assert.equal(counters.shares,0);
 ui.closeLink.click();
 assert.equal(ui.linkPanel.open,false);
 delete ctx.navigator.share;
 ui.forward.click();
 assert.equal(ui.nativeShare.hidden,true);
 let copied='';
 ctx.navigator.clipboard={writeText:async text=>{copied=text}};
 await ui.copyUrl.onclick();
 assert.equal(copied,site);
 assert.equal(ui.shares.textContent,'1');
 await ui.copyCaption.onclick();
 assert.ok(copied.endsWith(site)&&copied.length>site.length);
 assert.equal(ui.shares.textContent,'2');
 ctx.navigator.clipboard.writeText=async()=>{throw Error('permission')};
 await ui.copyUrl.onclick();
 assert.equal(ui.copyLink.selectionEnd,site.length);
 assert.match(ui.linkStatus.textContent,/选中/);
 await ui.copyCaption.onclick();
 assert.equal(ui.manualCaption.hidden,false);
 assert.equal(ui.manualCaption.selectionEnd,copied.length);
 assert.equal(counters.shares,2);
 ctx.navigator.share=async payload=>assert.equal(payload.url,site);
 ui.forward.click();
 await ui.nativeShare.onclick();
 assert.equal(counters.shares,3);
 assert.equal(ui.copyLink.value,site);
 assert.equal(ui.manualCaption.hidden,true);
 await Promise.all([use(),use()]);await use();
 assert.equal(counters.uses,1);
 assert.equal(ui.uses,undefined);
 assert.equal(visitor.size,1);
 assert.ok(calls.slice(1).every(i=>i.visitor===calls[1].visitor));
 console.log('OK like, unlike, share cancellation, clipboard and unique use with mocked network')
}
Promise.all(['https://54621213.github.io/annual-music/','https://tingjian-albums.netlify.app/'].map(checkSocial)).catch(e=>{console.error(e);process.exitCode=1});

async function checkRoutes(){
 const album={title:'测试专辑',artist:'测试歌手',albumUrl:'https://music.163.com/#/album?id=1234',tracks:[]};
 const ok=data=>({ok:true,json:async()=>data});
 const calls=[];
 const ctx={URL,AbortController,setTimeout,clearTimeout,fetch:async url=>{
  calls.push(url);
  if(calls.length===1)return {ok:false};
  if(!url.includes('id='))return ok([album]);
  return ok([{...album,tracks:url.includes('netlify.app')?[{id:'123',title:'曲目'}]:[]}]);
 }};
 const search=vm.runInNewContext(read('search.js')+'\nmusicSearch(false)',ctx);
 const [result]=await search.albums('测试专辑','netease');
 assert.equal(result.title,album.title);
 assert.equal(calls.length,2);
 assert.match(calls[0],/netlify\.app/);
 assert.match(calls[1],/vercel\.app/);
 await search.albums('测试专辑','netease');
 assert.equal(calls.length,2);
 assert.equal((await search.full(result)).tracks[0].id,'123');
 assert.match(calls[2],/vercel\.app/);
 assert.match(calls[3],/netlify\.app/);
 let aborted=0;
 const pending=signal=>new Promise((resolve,reject)=>{
  signal.addEventListener('abort',()=>{aborted++;reject(Error('aborted'))},{once:true})
 });
 ctx.fetch=async(url,{signal})=>url.includes('netlify.app')?pending(signal):ok([album]);
 const slow=await search.albums('慢速线路','netease');
 assert.equal(slow[0].title,album.title);
 assert.equal(aborted,1);
 let started=0;
 ctx.fetch=async(url,{signal})=>{started++;return pending(signal)};
 const next=search.albums('输入更改','netease');
 search.cancel();
 await assert.rejects(next);
 assert.equal(started,1);
 assert.equal(aborted,2);
 let tries=0;
 ctx.fetch=async url=>{
  if(url.includes('vercel.app'))throw Error('unreachable');
  if(++tries===1)throw TypeError('connection reset');
  return ok([album]);
 };
 assert.equal((await search.albums('连接恢复','netease'))[0].title,album.title);
 assert.equal(tries,2);
 ctx.fetch=async()=>ok({error:'unexpected'});
 await assert.rejects(search.albums('格式错误','netease'));
 console.log('OK search and track failover, cached hits, slow route, cancellation and invalid responses');
}
checkRoutes().catch(e=>{console.error(e);process.exitCode=1});
