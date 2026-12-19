// The URL always opens the public editor. Drafts and uploaded images never go to this endpoint.
function engagement(){
 const $=id=>document.getElementById(id);
 const endpoint='https://tingjian-search.vercel.app/api/stats';
 const link='https://54621213.github.io/annual-music/';
 const local=location.hostname!=='54621213.github.io';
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
  for(const name of ['likes','shares','uses'])$(name).textContent=state[name].toLocaleString('zh-CN')
 }
 async function request(action,extra={}){
  const id=action==='read'?visitor:identify();
  const init={referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(12000)};
  if(id)Object.assign(init,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({visitor:id,action,...extra}),keepalive:true});
  const res=await fetch(endpoint,init);
  if(!res.ok)throw Error('service unavailable');
  paint(await res.json(),!!id);
  lastCheck=Date.now();
 }
 const message=text=>$('socialMessage').textContent=text;
 async function refresh(){
  if(local||document.hidden||Date.now()-lastCheck<15000)return;
  try{await request('read');if($('socialMessage').textContent.startsWith('统计暂'))message('')}
  catch{if(version<0)message('统计暂时无法加载，稍后将自动重试。')}
 }
 $('like').onclick=async()=>{
  if(local){message('点赞统计在正式站点可用。');return}
  $('like').disabled=true;
  try{await request('like',{value:!liked});message('')}
  catch{message('点赞未能确认，请稍后重试。')}
  finally{$('like').disabled=false}
 };
 async function shared(text){
  message(text);
  if(local)return;
  const event=token();
  try{await request('share',{event})}
  catch{
   try{await request('share',{event})}catch{message(text+' 统计未能同步。')}
  }
 }
 $('forward').onclick=async()=>{
  const b=$('forward');
  b.disabled=true;$('copyLink').hidden=true;message('');
  try{
   if(navigator.share){
    try{
     await navigator.share({title:'听见 · 年度选辑',text:'挑选喜欢的专辑，制作自己的年度音乐榜单。',url:link});
     await shared('已通过系统分享网站链接。');return
    }catch(e){if(e.name==='AbortError')return}
   }
   try{
    await navigator.clipboard.writeText(link);
    await shared('网站链接已复制，可粘贴给朋友。')
   }catch{
    const field=$('copyLink');
    field.value=link;field.hidden=false;field.select();
    message('请选择并复制网站链接。');
    field.oncopy=()=>{field.oncopy=null;shared('已复制网站链接。')}
   }
  }finally{b.disabled=false}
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
