// The URL always opens the public editor. Drafts and uploaded images never go to this endpoint.
function engagement(){
 const $=id=>document.getElementById(id);
 const mirror=location.hostname==='tingjian-albums.netlify.app';
 const link=mirror?'https://tingjian-albums.netlify.app/':'https://54621213.github.io/annual-music/';
 const local=!mirror&&location.hostname!=='54621213.github.io';
 const endpoint='https://tingjian-albums.netlify.app/api/stats';
 const key='tingjian:visitor:v1';
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
 let visitor='',liked=false,used=false,savingUse=false,version=-1,lastCheck=0;
 try{visitor=localStorage.getItem(key)||''}catch{}
 if(!/^[a-f0-9]{32}$/.test(visitor))visitor='';
 function identify(){
  if(!visitor){
   try{
    const saved=localStorage.getItem(key);
    if(/^[a-f0-9]{32}$/.test(saved))visitor=saved
   }catch{}
  }
  if(!visitor){
   visitor=token();
   try{localStorage.setItem(key,visitor)}catch{}
  }
  return visitor
 }
 function paint(state,personal){
  if(state.version<version)return;
  version=state.version;
  if(personal){liked=state.liked;used=state.used}
  $('like').setAttribute('aria-pressed',String(liked));
  $('likeLabel').textContent=liked?'已点赞':'点赞';
  for(const name of ['likes','shares'])$(name).textContent=state[name].toLocaleString('zh-CN')
 }
 async function request(action,extra={}){
  const id=action==='read'?visitor:identify();
  const init={referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(12000)};
  if(id)Object.assign(init,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({visitor:id,action,...extra}),keepalive:true});
  let res;
  try{
   res=await fetch(endpoint,{...init,signal:AbortSignal.timeout?.(5500)});
   if(res.status>=500)throw Error('proxy unavailable')
  }catch{
   // The same visitor and event make retries idempotent.
   res=await fetch('https://tingjian-search.vercel.app/api/stats',init)
  }
  if(!res.ok)throw Error('service unavailable');
  paint(await res.json(),!!id);
  lastCheck=Date.now();
 }
 const message=text=>$('socialMessage').textContent=text;
 async function refresh(){
  if(local||document.hidden||Date.now()-lastCheck<15000)return;
  try{await request('read')}catch{}
 }
 $('like').onclick=async()=>{
  if(local){message('请在正式站点点赞。');return}
  $('like').disabled=true;
  try{await request('like',{value:!liked});message('')}
  catch{message('点赞未能确认，请稍后重试。')}
  finally{$('like').disabled=false}
 };
 const panel=$('linkPanel'),field=$('copyLink'),manual=$('manualCaption');
 const caption='今年有哪些专辑值得一听？用「听见」做一张年度音乐海报，分享喜欢的歌。\n'+link;
 const payload={title:'听见 · 年度音乐选辑',url:link};
 const status=text=>$('linkStatus').textContent=text;
 let pending=false;
 async function shared(){
  if(local)return;
  const event=token();
  try{await request('share',{event})}
  catch{try{await request('share',{event})}catch{}}
 }
 function select(input){
  input.focus();input.select();input.setSelectionRange(0,input.value.length)
 }
 field.onclick=()=>select(field);
 manual.onclick=()=>select(manual);
 $('closeLink').onclick=()=>panel.close();
 $('forward').onclick=()=>{
  field.value=link;manual.value=caption;manual.hidden=true;
  message('');status('');
  $('nativeShare').hidden=typeof navigator.share!=='function'||
    (typeof navigator.canShare==='function'&&!navigator.canShare(payload));
  panel.showModal()
 };
 function busy(value){
  pending=value;
  for(const id of ['copyUrl','copyCaption','nativeShare'])$(id).disabled=value
 }
 async function copy(withCaption){
  if(pending)return;
  busy(true);
  status('');manual.hidden=true;
  const input=withCaption?manual:field;
  try{
   await navigator.clipboard.writeText(input.value);
  }catch{
   busy(false);
   input.hidden=false;select(input);
   status('已选中'+(withCaption?'文案和链接':'网址')+'，请长按复制或按 Ctrl / ⌘ + C。');
   return
  }
  busy(false);
  status(withCaption?'文案和链接已复制，可粘贴到抖音。':'链接已复制，可粘贴到微信、QQ 或抖音。');
  return shared()
 }
 $('copyUrl').onclick=()=>copy(false);
 $('copyCaption').onclick=()=>copy(true);
 for(const input of [field,manual]){
  input.oncopy=e=>{
   if(pending||!e.isTrusted||input.selectionStart!==0||input.selectionEnd!==input.value.length)return;
   status('已复制，可粘贴到聊天窗口。');
   shared()
  }
 }
 $('nativeShare').onclick=async()=>{
  if(pending)return;
  busy(true);status('');manual.hidden=true;
  try{
   await navigator.share(payload)
  }catch(e){
   status(e.name==='AbortError'?'已取消，可直接复制链接。':'无法打开分享菜单，请复制链接。');
   return
  }finally{busy(false)}
  status('如未看到目标应用，请复制链接后粘贴。');
  return shared()
 };
 if(!local){
  refresh();
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,60000)
 }
 return async function markUse(){
  if(local||used||savingUse)return;
  savingUse=true;
  try{await request('use')}catch{}finally{savingUse=false}
 }
}
