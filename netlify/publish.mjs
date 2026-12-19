import {mkdir,copyFile,writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
await mkdir('public',{recursive:true});
const read=file=>readFile(file,'utf8');
const html=await read('index.html');
const css=await read('styles.css');
const scripts=/<script defer src="([a-z]+\.js)\?[^"]+"><\/script>/g;
const files=Array.from(html.matchAll(scripts),m=>m[1]);
if(!files.includes('search.js')||files.at(-1)!=='app.js')throw Error('Missing editor scripts');
const bundle=(await Promise.all(files.map(read))).join('\n;\n');
const name='editor-'+createHash('sha256').update(bundle).digest('hex').slice(0,16)+'.js';
const page=html.replace(scripts,'').replace(/<link rel="stylesheet" href="styles\.css[^"]*">/,
  ()=>'<style>'+css+'</style>\n<script defer src="'+name+'"></script>');
await writeFile('public/index.html',page);
await writeFile('public/'+name,bundle);
await copyFile('netlify/editor-qr.png','public/editor-qr.png');
await writeFile('public/_headers','/'+name+'\n  Cache-Control: public, max-age=31536000, immutable\n');
await writeFile('public/_redirects','/api/stats https://tingjian-search.vercel.app/api/stats 200!\n');
