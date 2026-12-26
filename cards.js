// Vertical playlist strips: one horizontal card per album, stacked from top to bottom.
// The same painter drives the on-screen preview and the downloaded PNG.
function albumCards(){
 const W=1200,PAD=64,GAP=20,FIRST=420,ROW=248,HEAD=210,HEAD_MORE=132,FOOT=88,MAX=6900;
 const palettes=[
  {name:'夜幕',bg:'#11171a',ink:'#f5f7f4',dim:'#ffffff82',rule:'#ffffff1c',grain:11},
  {name:'纸白',bg:'#f2f0e8',ink:'#1b2422',dim:'#1b242280',rule:'#1b24221c',grain:9},
  {name:'松烟',bg:'#15231e',ink:'#f2f7ee',dim:'#f2f7ee82',rule:'#ffffff1c',grain:11},
  {name:'雾蓝',bg:'#e8edf0',ink:'#16242c',dim:'#16242c80',rule:'#16242c1c',grain:9}
 ];
 const fonts=[
  {name:'现代黑体',family:'"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',weight:700},
  {name:'细体雅致',family:'"Segoe UI Light","PingFang SC","Microsoft YaHei",sans-serif',weight:300},
  {name:'编辑等宽',family:'"SFMono-Regular",Consolas,"Microsoft YaHei",monospace',weight:600}
 ];
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const rgb=a=>'rgb('+a.map(v=>Math.round(clamp(v,0,255))).join(',')+')';
 const tone=(a,k)=>a.map(v=>v*k);
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function path(c,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  c.beginPath();c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
 }
 function coverDraw(c,img,x,y,w,h){
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  if(!iw||!ih)return;
  const k=Math.max(w/iw,h/ih),dw=iw*k,dh=ih*k;
  c.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
 }
 // Average the mid-tone pixels of a thumbnail, then darken until white text stays legible.
 function dominant(image){
  try{
   const c=document.createElement('canvas');c.width=c.height=28;
   const x=c.getContext('2d',{willReadFrequently:true});
   x.drawImage(image,0,0,28,28);
   const d=x.getImageData(0,0,28,28).data;
   let r=0,g=0,b=0,n=0;
   for(let i=0;i<d.length;i+=4){
    if(d[i+3]<140)continue;
    const R=d[i],G=d[i+1],B=d[i+2];
    const hi=Math.max(R,G,B);
    if(hi>246||hi<22)continue;
    r+=R;g+=G;b+=B;n++;
   }
   if(n<8)return [110,101,92];
   let out=[r/n,g/n,b/n];
   const lum=.299*out[0]+.587*out[1]+.114*out[2];
   out=tone(out,Math.min(1,142/Math.max(lum,1)));
   const avg=(out[0]+out[1]+out[2])/3;
   return out.map(v=>clamp(avg+(v-avg)*1.22,18,205));
  }catch{return [110,101,92]}
 }
 function fitted(c,text,x,y,px,limit,family,weight,color){
  const str=String(text||'');
  if(!str)return 0;
  c.font=weight+' '+px+'px '+family;
  const k=Math.min(1,limit/Math.max(1,c.measureText(str).width));
  c.font=weight+' '+(px*k)+'px '+family;
  c.fillStyle=color;c.textBaseline='middle';
  c.fillText(str,x,y);
  return px*k;
 }
 function play(c,cx,cy,size){
  c.save();c.fillStyle='#ffffff';c.strokeStyle='#ffffff';
  c.lineJoin='round';c.lineWidth=size*.16;
  c.beginPath();
  c.moveTo(cx-size*.4,cy-size*.58);c.lineTo(cx-size*.4,cy+size*.58);c.lineTo(cx+size*.6,cy);
  c.closePath();c.fill();c.stroke();c.restore();
 }
 function grain(c,w,h,p){
  const t=document.createElement('canvas');t.width=t.height=120;
  const x=t.getContext('2d'),im=x.createImageData(120,120);
  let seed=917;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<im.data.length;i+=4){
   const v=rnd()>.5?255:0;
   im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=rnd()*p.grain;
  }
  x.putImageData(im,0,0);
  c.save();c.fillStyle=c.createPattern(t,'repeat');c.fillRect(0,0,w,h);c.restore();
 }
 function layout(albums,caption,images,o={}){
  const list=albums.map((a,i)=>({
   title:a.title||'',artist:a.artist||'',image:images[i]||null,
   index:i,first:i===0,color:images[i]?dominant(images[i]):[110,101,92],
   h:i===0?FIRST:ROW
  }));
  const sheets=[];let page=null,cursor=0;
  function open(first){
   page={width:W,height:0,rows:[],head:first?HEAD:HEAD_MORE,index:sheets.length};
   sheets.push(page);cursor=page.head+(first?26:18);
  }
  open(true);
  for(const row of list){
   if(cursor+row.h+FOOT>MAX)open(false);
   row.x=PAD;row.y=cursor;row.w=W-PAD*2;
   page.rows.push(row);cursor+=row.h+GAP;
  }
  for(const s of sheets){
   const last=s.rows[s.rows.length-1];
   s.height=(last?last.y+last.h:HEAD)+FOOT;
  }
  return sheets;
 }
 function header(c,s,p,f,o){
  const x=PAD,first=s.head===HEAD,y=first?68:54;
  c.textAlign='left';
  fitted(c,o.label??'听见 / ALBUM NOTES',x,y,22,W-PAD*2-260,f.family,600,p.dim);
  const title=[o.year,o.title].filter(Boolean).join(' / ')||'音乐选辑';
  fitted(c,title,x,y+(first?72:50),first?64:40,W-PAD*2-220,f.family,f.weight,p.ink);
  c.textAlign='right';
  fitted(c,'共 '+(o.total??0)+' 张专辑',W-PAD,y+(first?72:50),24,200,f.family,500,p.dim);
  c.textAlign='left';
  c.fillStyle=p.rule;c.fillRect(x,s.head-24,W-PAD*2,1);
 }
 function strip(c,row,p,f,o){
  const {x,y,w,h,image,color,first,index}=row,s=h;
  c.save();path(c,x,y,w,h,18);c.clip();
  const g=c.createLinearGradient(x,0,x+w,0);
  g.addColorStop(0,rgb(tone(color,.72)));
  g.addColorStop(.42,rgb(color));
  g.addColorStop(1,rgb(mix(color,[255,255,255],.06)));
  c.fillStyle=g;c.fillRect(x,y,w,h);
  if(image)coverDraw(c,image,x,y,s,s);
  else{
   c.fillStyle='#00000038';c.fillRect(x,y,s,s);
   c.fillStyle='#ffffffa8';c.font='500 22px '+f.family;
   c.textAlign='center';c.textBaseline='middle';c.fillText('暂无封面',x+s/2,y+s/2);
   c.textAlign='left';
  }
  const edge=c.createLinearGradient(x+s-30,0,x+s+30,0);
  edge.addColorStop(0,'#00000000');edge.addColorStop(.4,'#00000022');edge.addColorStop(1,'#00000000');
  c.fillStyle=edge;c.fillRect(x+s-30,y,60,h);
  c.restore();
  const tx=x+s+(first?58:44),limit=w-s-(first?158:130);
  c.textAlign='left';c.textBaseline='middle';
  const tag=String(index+1).padStart(2,'0')+(first&&o.caption?'   /   '+o.caption:'');
  fitted(c,tag,tx,y+(first?52:36),first?22:18,limit,f.family,600,'#ffffffb8');
  const nameY=y+h*(first?.46:.44);
  fitted(c,row.title,tx,nameY,first?60:38,limit,f.family,f.weight,'#ffffff');
  fitted(c,row.artist,tx,nameY+(first?68:48),first?32:25,limit,f.family,400,'#ffffffcc');
  play(c,x+w-(first?96:72),y+h/2,first?26:20);
 }
 function footer(c,s,p,f,o){
  c.fillStyle=p.rule;c.fillRect(PAD,s.height-FOOT+26,W-PAD*2,1);
  c.textAlign='left';
  fitted(c,o.label??'听见 / ALBUM NOTES',PAD,s.height-FOOT+56,20,500,f.family,500,p.dim);
  c.textAlign='right';
  fitted(c,(s.index+1)+' / '+(o.pages??1),W-PAD,s.height-FOOT+56,20,120,f.family,500,p.dim);
  c.textAlign='left';
 }
 function paint(canvas,sheet,o={}){
  const p=palettes[o.palette||0]||palettes[0],f=fonts[o.font||0]||fonts[0];
  canvas.width=sheet.width;canvas.height=sheet.height;
  const c=canvas.getContext('2d');
  c.fillStyle=p.bg;c.fillRect(0,0,sheet.width,sheet.height);
  grain(c,sheet.width,sheet.height,p);
  header(c,sheet,p,f,o);
  for(const row of sheet.rows)strip(c,row,p,f,o);
  footer(c,sheet,p,f,o);
 }
 function swatch(canvas,i){
  canvas.width=288;canvas.height=112;
  const c=canvas.getContext('2d'),p=palettes[i];
  c.fillStyle=p.bg;c.fillRect(0,0,288,112);
  const cols=[[122,104,92],[86,112,124],[158,106,84]];
  for(let k=0;k<3;k++){
   const y=12+k*33;
   c.fillStyle=rgb(cols[k]);
   c.save();path(c,10,y,268,27,5);c.fill();c.restore();
   c.fillStyle='#00000030';c.fillRect(10,y,84,27);
   c.fillStyle='#ffffffd0';c.fillRect(104,y+8,86,7);
   c.fillStyle='#ffffff70';c.fillRect(104,y+17,58,5);
  }
 }
 return {palettes,fonts,layout,paint,swatch,dominant};
}
