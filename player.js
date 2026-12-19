// Also embedded verbatim in the exported, single-file playlist.
function createPlayer() {
  let active = null;
  function songId(value) {
    try {
      let u = new URL(value);
      if (u.protocol !== 'https:' || !['music.163.com','y.music.163.com','m.music.163.com'].includes(u.hostname)) return '';
      if (u.hash.startsWith('#/')) u = new URL(u.hash.slice(1), 'https://music.163.com');
      const path = u.pathname.replace(/\/$/, '');
      const direct = path.match(/^\/(?:m\/)?song\/(\d+)$/);
      if (direct) return direct[1];
      if (!/^\/(?:(?:m|mobile)\/)?song$/.test(path) &&
          !(path === '/outchain/player' && u.searchParams.get('type') === '2')) return '';
      const id = u.searchParams.get('id');
      return /^[1-9]\d*$/.test(id) ? id : '';
    } catch { return ''; }
  }
  function sample(src){
    try{
      const u=new URL(src);
      if(u.protocol==='https:' && !u.username && !u.password &&
          /\.(itunes\.apple\.com|mzstatic\.com)$/.test(u.hostname))return u.href;
    }catch{}
    return '';
  }
  function stop() {
    if (!active) return;
    active.querySelector('audio')?.pause();
    active.remove();
    active = null;
  }
  function play(trigger) {
    const id = songId(trigger.getAttribute('data-song'));
    const clip = sample(trigger.getAttribute('data-preview'));
    if (!id && !clip) return;
    stop();
    const slot = trigger.closest('dialog')?.querySelector('#inlinePlayer');
    const panel = document.createElement('aside');
    panel.className = 'listening';
    panel.setAttribute('aria-label',clip?'Apple Music 试听':'网易云音乐播放器');
    const bar = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = trigger.getAttribute('data-title') || '网易云音乐';
    const original = document.createElement('a');
    original.href = clip ? trigger.getAttribute('data-song') : 'https://music.163.com/#/song?id=' + id;
    original.target = '_blank';
    original.rel = 'noopener noreferrer';
    original.textContent = clip ? 'Apple Music ↗' : '打开原曲 ↗';
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label','停止播放并关闭');
    close.textContent = '✕';
    close.onclick = () => { stop(); if (trigger.isConnected) trigger.focus({preventScroll:true}); };
    bar.append(title, original, close);
    const frame = document.createElement(clip?'audio':'iframe');
    if(clip){
      frame.controls=true;
      frame.src=clip;
      frame.style.width='100%';
    }else{
    frame.title = '网易云音乐 · ' + title.textContent;
    frame.allow = 'autoplay';
    frame.src = 'https://music.163.com/outchain/player?type=2&id=' + id + '&auto=1&height=66';
    frame.setAttribute('scrolling','no');
    }
    const hint = document.createElement('small');
    hint.textContent = clip?'Apple Music 提供试听片段。':'未自动播放时请点播放器内的 ▶。部分歌曲受版权限制。';
    panel.append(bar, frame, hint);
    (slot || document.body).append(panel);
    active = panel;
    if(clip){
      frame.onerror=()=>{hint.textContent='暂时无法试听，请用上方链接打开原曲。'};
      frame.play().catch(()=>{if(!frame.error)hint.textContent='点击播放键收听 Apple Music 片段。'});
    }
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest('button[data-song]');
    if (trigger) play(trigger);
  });
  const style = document.createElement('style');
  style.textContent = [
    '.listening{box-sizing:border-box;position:fixed;z-index:10;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(500px,96vw);background:#fffef9;color:#153e36;border:1px solid #bccfc2;border-radius:15px;padding:6px 7px 11px;box-shadow:0 7px 42px #08281e38;font:14px/1.5 system-ui}',
    '.listening>div{display:flex;align-items:center;gap:10px;padding-left:11px}',
    '.listening strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.listening a,.listening button{background:transparent;color:#29594c;border:0;font:inherit;margin:0;padding:6px;white-space:nowrap;cursor:pointer}',
    '.listening a{font-size:12px;text-decoration:underline}',
    '.listening button{padding:6px 10px}',
    '.listening iframe{width:100%;height:86px;border:0;display:block}',
    '.listening small{display:block;color:#50685e;font-size:12px;padding:0 10px}',
    'body:has(>.listening){padding-bottom:200px}',
    '#inlinePlayer .listening{position:static;transform:none;width:100%;box-shadow:none;margin:0 0 6px}',
    '@media(max-height:550px){#inlinePlayer .listening small{display:none}}'
  ].join('\n');
  document.head.append(style);
  return {songId, sample, stop};
}
