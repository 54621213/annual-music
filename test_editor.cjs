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
 showModal(){}
 close(){}
 remove(){this.removed=true}
 click(){if(this.onclick)this.onclick(); if(this["data-song"]) handleClick({target:this})}
 get outerHTML(){return '<'+this.tag+'>'+(this.textContent||'')+this.children.map(e=>e.outerHTML).join('')+'</'+this.tag+'>'}
}
let handleClick,context;
const saved=new Map(),exported=[];
function boot(href="https://54621213.github.io/annual-music/"){
 const ids=Object.fromEntries([...read('index.html').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Tag('div')]));
 const ctx={document:{head:new Tag('head'),addEventListener(k,fn){if(k==='click')handleClick=fn},body:new Tag('body'),getElementById:k=>ids[k],createElement:t=>new Tag(t)},window:{},location:{hostname:'local',href},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},confirm:()=>true,URL,AbortController,clearTimeout,Blob:class extends Blob{constructor(parts,o){super(parts,o);exported.push(parts.join(''))}},setTimeout:fn=>fn()};
 for(const file of ['catalog.js','albums.js','player.js','search.js','poster.js','app.js'])vm.runInNewContext(read(file),ctx);
 context=ctx;
 return ids
}
const e=boot(),ev={preventDefault(){}};
e.add.click();
assert.equal(e.choices.children.length,context.window.CATALOG.length);
e.choices.children[1].click();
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
assert.equal(context.window.CATALOG.length,11);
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
updated.choices.children.forEach((item,i)=>{
 assert.equal(item.children[0].children[0].src,context.window.CATALOG[i].coverUrl);
});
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
assert.equal(poster.themes.length,4);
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
 const pick=boot();
 pick.add.click();
 for(const q of ['商业与玩法','卡力老虎','周乘羽','卡力老虎 商业与玩法','卡力老虎2026年的专辑《商业与玩法》','我不是爷叔','卡力老虎商业与玩法','https://music.163.com/album?id=400112541']){
  pick.query.value=q;pick.search.onsubmit(ev);
  assert.equal(pick.choices.children.length,1,q);
  assert.match(pick.choices.outerHTML,/商业与玩法/);
 }
 const direct=boot('https://54621213.github.io/annual-music/?album=400112541');
 assert.equal(direct.artist.value,'卡力老虎 / 周乘羽');
 assert.equal(direct.releaseDate.value,'2026-09-26');
 assert.equal(direct.genre.value,'');
 assert.equal(direct.songs.children.length,12);
 assert.equal(saved.get(key),original);
 direct.songs.children[3].children[0].children[0].onchange();
 assert.equal(direct.trackTitle.value,'球总会进的');
 assert.equal(direct.trackUrl.value,'https://music.163.com/#/song?id=3440172364');
 console.log('OK NetEase joint artist, title, track, year, direct link and sample selection');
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
 context.fetch=async u=>({ok:true,json:async()=>u.includes('itunes.apple.com')?{results:fixtures.slice(0,1)}:[]});
 assert.equal((await netSearch.albums('独立搜索','netease')).length,0);
 assert.equal((await netSearch.albums('独立搜索'))[0].appleId,12);
 assert.ok(netSearch.fallback);
 console.log('OK NetEase priority, provider selection, track IDs, Apple Music fallback and restoration');
}
verifyLookup().then(checkAlbum).catch(e=>{console.error(e);process.exitCode=1});
