import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import {createHash} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';

const site='https://54621213.github.io';
const path='annual-music/engagement-v1.json';
const key=value=>createHash('sha256').update(value).digest('hex').slice(0,32);
const valid=value=>typeof value==='string'&&/^[0-9a-f]{32}$/.test(value);

async function read(){
  const file=await get(path,{access:'private',useCache:false});
  if(!file)return {data:{likes:{},uses:{},shares:0,recent:[],version:0}};
  const data=await new Response(file.stream).json();
  if(!file.blob.etag||!Number.isSafeInteger(data.version))throw Error('invalid data');
  return {data,etag:file.blob.etag};
}

export function apply(data,{action,value,event},id){
  if(action==='like'){
    if(Boolean(data.likes[id])===value)return false;
    if(value)data.likes[id]=1;
    else delete data.likes[id];
  }else if(action==='use'){
    if(data.uses[id])return false;
    data.uses[id]=1;
  }else if(action==='share'){
    const ref=key(id+':'+event);
    if(data.recent.includes(ref))return false;
    data.recent.push(ref);
    if(data.recent.length>512)data.recent.shift();
    data.shares++;
  }else return false;
  data.version++;
  return true;
}

function totals(data,id){
  return {likes:Object.keys(data.likes).length,uses:Object.keys(data.uses).length,shares:data.shares,
    liked:Boolean(data.likes[id]),used:Boolean(data.uses[id]),version:data.version};
}

async function update(input){
  const id=input.visitor?key(input.visitor):'';
  for(let i=0;i<6;i++){
    const {data,etag}=await read();
    if(!apply(data,input,id))return totals(data,id);
    try{
      const options={access:'private',contentType:'application/json',addRandomSuffix:false,
        ...(etag?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})};
      await put(path,JSON.stringify(data),options);
      return totals(data,id);
    }catch(e){
      // Another writer may have created the initial file or updated its ETag.
      if(etag && !(e instanceof BlobPreconditionFailedError))throw e;
      await pause(35*(1+i)+Math.random()*60);
    }
  }
  throw Error('busy');
}

export default async function handler(req,res){
  const origin=req.headers.origin;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Vary','Origin');
  res.setHeader('Cache-Control','private, no-store');
  const send=(code,obj)=>{res.statusCode=code;res.end(JSON.stringify(obj))};
  if((origin||req.method==='POST')&&origin!==site&&origin!=='https://tingjian-albums.netlify.app')return send(403,{error:'origin'});
  res.setHeader('Access-Control-Allow-Origin',origin||site);
  if(req.method==='OPTIONS'){
    res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type');
    res.setHeader('Access-Control-Max-Age','3600');
    res.statusCode=204;res.end();return;
  }
  if(!['GET','POST'].includes(req.method))return send(405,{error:'method'});
  let input={action:'read'};
  if(req.method==='POST'){
    if(!req.headers['content-type']?.startsWith('application/json')||Number(req.headers['content-length'])>512)
      return send(400,{error:'format'});
    try{input=req.body}catch{return send(400,{error:'json'})}
    if(!valid(input?.visitor)||!['like','share','read','use'].includes(input.action)||
      (input.action==='like'&&typeof input.value!=='boolean')||
      (input.action==='share'&&!valid(input.event)))return send(400,{error:'input'});
  }
  try{
    send(200,await update(input));
  }catch(e){
    console.error('engagement storage',e.name);
    send(503,{error:'unavailable'});
  }
}
