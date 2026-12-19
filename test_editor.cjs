const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
class Tag{
 constructor(tag){this.tag=tag;this.children=[];this.style={setProperty(){}};this.value=''}
 append(...es){this.children.push(...es)}
 prepend(e){this.children.unshift(e)}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this[k]=v}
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
function boot(){
 const ids=Object.fromEntries([...read('index.html').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Tag('div')]));
 const ctx={document:{head:new Tag('head'),addEventListener(k,fn){if(k==='click')handleClick=fn},body:new Tag('body'),getElementById:k=>ids[k],createElement:t=>new Tag(t)},window:{},location:{hostname:'local'},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},confirm:()=>true,URL,Blob:class extends Blob{constructor(parts,o){super(parts,o);exported.push(parts.join(''))}},setTimeout:fn=>fn()};
 for(const file of ['catalog.js','albums.js','player.js','app.js'])vm.runInNewContext(read(file),ctx);
 context=ctx;
 return ids
}
const e=boot(),ev={preventDefault(){}};
e.add.click();
assert.equal(e.choices.children.length,10);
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
u.share.click();
assert.match(exported[0],/粗糙/);
u.rows.children[0].children[3].children[3].click();
u.deploy.click();
const c={window:{}};
vm.runInNewContext(exported[1],c);
assert.equal(c.window.INITIAL_ALBUMS.length,1);
assert.equal(c.window.INITIAL_ALBUMS[0].trackTitle,'在流水平静之前');
console.log('OK select, save, reload, edit, move, export, remove and deploy')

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
