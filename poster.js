// The preview and download share the same canvas and layout coordinates.
function albumPosters(){
 const themes=[
  {name:'青山薄雾',paper:'#f4f3e7',sky:'#bdd8cb',ink:'#153f38',muted:'#365f55',accent:'#ab4830',land:['#b7cfc0','#79aaa0','#397976','#175453']},
  {name:'橘子海',paper:'#fff2dc',sky:'#f6baa2',ink:'#632f2c',muted:'#815342',accent:'#a44029',land:['#efb48b','#e5825b','#c86147','#8e3f39']},
  {name:'午夜蓝调',paper:'#172941',sky:'#0a142b',ink:'#fff5df',muted:'#c8d7e2',accent:'#eec788',land:['#34516b','#213956','#152743','#0c192e']},
  {name:'草木手札',paper:'#f7efd9',sky:'#efe0bd',ink:'#393f25',muted:'#5c613f',accent:'#904724',land:['#b3b483','#8a995f','#546941','#344f36']}
 ];
 const serif='Georgia, "Songti SC", SimSun, "Noto Serif CJK SC", serif';
 const sans='"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
 const cache=new Map();
 function cover(src){
  if(!src)return Promise.resolve(null);
  if(cache.has(src))return cache.get(src);
  const task=new Promise(resolve=>{
   const im=new Image();
   im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';
   const timer=setTimeout(()=>finish(null),12000);
   function finish(value){clearTimeout(timer);im.onload=im.onerror=null;resolve(value)}
   im.onload=()=>finish(im);im.onerror=()=>finish(null);im.src=src
  });
  if(cache.size>40)cache.delete(cache.keys().next().value);
  cache.set(src,task);task.then(img=>{if(!img)cache.delete(src)});
  return task
 }
 function background(c,index,h){
  const t=themes[index],w=1200;
  let seed=431;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function dot(x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function line(x,y,X,Y,color,size=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=size;c.stroke()
  }
  c.save();
  const wash=c.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,t.sky);wash.addColorStop(Math.min(.38,480/h),t.paper);
  wash.addColorStop(Math.max(.62,1-430/h),t.paper);wash.addColorStop(1,t.sky);
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  function ridge(y,amplitude,i,corner){
   c.beginPath();c.moveTo(0,h);
   let drift=0;
   for(let x=0;x<=w;x+=3){
    drift=.91*drift+rand()*5-2.5;
    const scale=corner?Math.max(0,(x-540)/660):1;
    const profile=amplitude*(.51*Math.sin(x/93+i*2.1)+.29*Math.sin(x/43+i)+.1*Math.sin(x/15))+drift;
    c.lineTo(x,y+(corner?185*(1-scale):0)+profile*scale)
   }
   c.lineTo(w,h);c.closePath();
   const g=c.createLinearGradient(0,y-amplitude,0,corner?y+112:y+160);
   g.addColorStop(0,t.land[i]);g.addColorStop(1,corner?t.paper+'00':t.land[i]);
   c.fillStyle=g;c.fill()
  }
  function birds(x,y){
   c.lineWidth=2.5;c.strokeStyle=t.ink;
   for(const [dx,dy,k] of [[0,0,1],[56,-30,.72],[-38,31,.56]]){
    c.beginPath();c.moveTo(x+dx-23*k,y+dy-10*k);c.quadraticCurveTo(x+dx-7*k,y+dy-9*k,x+dx,y+dy);
    c.quadraticCurveTo(x+dx+8*k,y+dy-13*k,x+dx+26*k,y+dy-13*k);c.stroke()
   }
  }
  if(index===0){
   dot(947,141,78,'#d4664e');
   for(let i=0;i<3;i++)ridge(166+i*38,90-i*9,i,true);
   birds(750,121);
   for(let i=0;i<4;i++)ridge(h-174+i*55,67-i*7,i,false)
  }else if(index===1){
   dot(958,165,107,'#f47240');
   for(let j=0;j<12;j++)line(830,177+j*9,1080,177+j*9,t.paper,1+j*.61);
   birds(735,100);
   for(let i=0;i<5;i++){
    c.fillStyle=t.land[Math.min(i,3)];c.globalAlpha=.78;
    c.beginPath();c.moveTo(0,h);
    const y=h-186+i*39;
    for(let x=0;x<=1200;x+=2)c.lineTo(x,y+19*Math.sin(x/109+i*2)+7*Math.sin(x/45+i));
    c.lineTo(1200,h);c.fill()
   }
   c.globalAlpha=1;
   for(let j=0;j<130;j++){
    const x=900+(rand()-.5)*390,y=h-rand()*158;
    line(x,y,x+rand()*44,y,'#fff4c5a6',rand()*3)
   }
  }else if(index===2){
   for(let j=0;j<Math.floor(h*.35);j++){
    const x=rand()*1200,y=rand()*h,r=rand();
    dot(x,y,r*2.1,'#fff6dd96');
    if(r>.97){line(x-6,y,x+6,y,'#fce0ae');line(x,y-9,x,y+9,'#fce0ae')}
   }
   c.fillStyle='#ffdf9b';c.beginPath();c.arc(976,155,94,-Math.PI*.5,Math.PI*.5);
   c.bezierCurveTo(978,233,1074,160,976,61);c.fill();
   c.strokeStyle='#eed19688';c.lineWidth=1.5;c.beginPath();c.ellipse(978,147,202,67,-.46,0,2*Math.PI);c.stroke();
   dot(812,190,8,t.accent);
   for(let i=0;i<4;i++)ridge(h-163+i*49,68-i*8,i,false)
  }else{
   function sprig(x,y,angle,length){
    c.save();c.translate(x,y);c.rotate(angle);
    c.lineWidth=3;c.strokeStyle=t.land[2];c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(length*.5,-100,length,-12);c.stroke();
    for(let i=1;i<12;i++){
     let u=i/12,dx=length*u,dy=-200*u*(1-u)-12*u*u;
     c.save();c.translate(dx,dy);c.rotate((i%2?1:-1)*(.44+rand()*.86));
     let L=65+rand()*70;
     c.fillStyle=t.land[i%4]+'dc';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(L*.32,-52,L,0);
     c.quadraticCurveTo(L*.34,32,0,0);c.fill();line(0,0,L*.83,-4,'#ffefd992',1.5);c.restore()
    }
    for(let j=0;j<7;j++)dot(length-45+rand()*75,rand()*42-42,6+rand()*6,'#b25835');
    c.restore()
   }
   sprig(1240,18,2.63,439);sprig(1210,295,3.35,248);
   sprig(-32,h-30,-.14,465);sprig(1260,h-78,3.4,440);
   sprig(1150,h+60,3.59,243)
  }
  // Fine, deterministic paper grain, tiled rather than allocating another full poster.
  const tile=document.createElement('canvas');tile.width=tile.height=180;
  const tc=tile.getContext('2d'),noise=tc.createImageData(180,180);
  for(let j=0;j<noise.data.length;j+=4){
   const tone=rand()>.5?255:0;
   noise.data[j]=noise.data[j+1]=noise.data[j+2]=tone;noise.data[j+3]=rand()*14
  }
  tc.putImageData(noise,0,0);c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,w,h);
  c.restore()
 }
 function thumb(canvas,i){
  canvas.width=288;canvas.height=128;
  const c=canvas.getContext('2d');c.scale(.52,.52);c.translate(-646,-18);
  background(c,i,1100)
 }
 function wrap(c,text,width,font){
  if(!text)return [];
  c.font=font;
  const lines=[];
  for(const paragraph of text.trim().replace(/\n{3,}/g,'\n\n').split('\n')){
   let line='';
   for(const ch of Array.from(paragraph)){
    if(line&&c.measureText(line+ch).width>width){
     lines.push(line);line='';
    }
    line+=ch
   }
   lines.push(line)
  }
  return lines
 }
 function layout(albums,caption,images){
  const c=document.createElement('canvas').getContext('2d');
  const n=albums.length;
  const columns=n===1?1:n<=4?2:3;
  const groups=[],pages=[];
  let start=0;
  while(start<n){
   const count=start===0?(n%columns||columns):columns;
   const size=count===1?(n===1?704:530):count===2?485:312;
   const gap=count===2?62:46;
   const cells=[];
   for(let j=0;j<count;j++){
    const i=start+j,a=albums[i],single=count===1;
    const width=single?998:size;
    const cx=600+(j-(count-1)/2)*(size+gap);
    const label=String(i+1).padStart(2,'0')+(i===0&&caption.trim()?'   /   '+caption.trim():'');
    const blocks=[];
    let y=size+27;
    function block(text,font,lineHeight,color,after){
     if(!text.trim())return;
     const lines=wrap(c,text,width,font);
     blocks.push({lines,y,font,lineHeight,color});y+=lines.length*lineHeight+after
    }
    block(label,'600 '+(single?25:22)+'px '+sans,single?37:33,'accent',6);
    block(a.title,'bold '+(single?58:count===2?40:34)+'px '+serif,single?76:count===2?56:48,'ink',5);
    block(a.artist,(single?35:27)+'px '+sans,single?50:41,'muted',12);
    block(a.note,(single?33:26)+'px '+serif,single?54:42,'ink',0);
    cells.push({cx,size,blocks,height:y,image:images[i],album:a})
   }
   groups.push({cells,height:Math.max(...cells.map(cell=>cell.height))});start+=count
  }
  let page;
  for(const row of groups){
   if(!page||page.height+row.height+300>7300){
    page={rows:[],height:315};pages.push(page)
   }
   row.top=page.height;page.rows.push(row);page.height+=row.height+68
  }
  for(const sheet of pages)sheet.height+=218;
  return pages
 }
 // For a fixed aspect ratio, paginate when a row would become too small to read.
 function customLayout(albums,caption,images,ratio){
  if(!ratio)return layout(albums,caption,images);
  const c=document.createElement('canvas').getContext('2d');
  const landscape=ratio>1.12;
  const width=landscape?Math.round(1200*ratio):1200;
  const height=landscape?1200:Math.round(width/ratio);
  const start=landscape?232:286,limit=height-start-72;
  const portrait=ratio<=.8;
  const columns=landscape?Math.max(2,Math.min(5,Math.round(width/555))):
    portrait&&albums.length<=4?(albums.length===2&&ratio<.66?1:2):3;
  const single=albums.length===1;
  const pages=[];
  let next=0;
  while(next<albums.length){
   const count=portrait&&!next?(albums.length%columns||columns):Math.min(columns,albums.length-next);
   const cols=single?1:count;
   const margin=width*.067,gap=46;
   const cardWidth=(width-margin*2-gap*(cols-1))/cols;
   const horizontal=landscape&&count===1;
   const stacked=portrait&&albums.length>1&&albums.length<=4;
   const maxSize=stacked?(count===1?Math.min(590,limit*.36):Math.min(500,limit*.31)):720;
   const size=horizontal?Math.min(limit*.86,width*.4):Math.min(maxSize,cardWidth,limit*.59);
   const cells=[];
   let rowHeight=0;
   for(let j=0;j<count;j++){
    const i=next+j,a=albums[i],blocks=[];
    const textWidth=horizontal?width-size-2*margin-80:cardWidth;
    let y=horizontal?0:size+22;
    const fontScale=single||cols===1?1.15:1;
    function block(str,px,color,bold=false,space=8){
     if(!str.trim())return;
     const font=(bold?'bold ':'')+Math.round(px*fontScale)+'px '+(color==='muted'||color==='accent'?sans:serif);
     const lines=wrap(c,str,textWidth,font),lineHeight=Math.round(px*1.5*fontScale);
     blocks.push({lines,y,font,lineHeight,color});y+=lines.length*lineHeight+space
    }
    block(String(i+1).padStart(2,'0')+(i===0&&caption?'   /   '+caption:''),23,'accent');
    block(a.title,single?50:36,'ink',true);
    block(a.artist,28,'muted');
    block(a.note,single?31:26,'ink',false,0);
    const cx=margin+(cardWidth+gap)*j+(horizontal?size:cardWidth)/2;
    const h=horizontal?Math.max(size,y):y;
    const textX=horizontal?width-margin-textWidth/2:cx;
    if(horizontal)blocks.forEach(b=>b.y+=(h-y)/2);
    cells.push({cx,textX,size,blocks,height:h,offset:horizontal?(h-size)/2:0,image:images[i],album:a});
    rowHeight=Math.max(rowHeight,h)
   }
   const last=pages.at(-1);
   const row={cells,height:rowHeight};
   if(!last||last.total+rowHeight+50>limit*1.25){
    pages.push({width,height,total:rowHeight,rows:[row],start,limit})
   }else{last.rows.push(row);last.total+=rowHeight+50}
   next+=count
  }
  for(const page of pages){
   const scale=Math.min(1,limit/page.total);
   let top=start+Math.max(0,(limit-page.total*scale)/2);
   for(const row of page.rows){
    row.scale=scale;
    row.top=top;top+=(row.height+50)*scale
   }
  }
  return pages
 }
 function placement(w,h,o){
  const im=o.image;
  const ih=im.height,iw=im.ratio?im.ratio*ih:im.width;
  const scale=(o.fit==='contain'?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih))*o.zoom;
  const width=iw*scale,height=ih*scale;
  return {x:(w-width)*o.x,y:(h-height)*o.y,width,height}
 }
 function darkText(color){
  const v=color.slice(1).match(/../g).map(n=>parseInt(n,16));
  return v[0]*.299+v[1]*.587+v[2]*.114<150
 }
 function paint(canvas,page,index,o={}){
  const w=page.width||1200,h=page.height,preset=themes[index]||themes[0];
  const t=o.ink?{...preset,ink:o.ink,muted:o.ink,accent:o.ink}:preset;
  const scale=Math.min(1,8000/Math.max(w,h),Math.sqrt(12500000/(h*w)));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');c.scale(scale,scale);
  if(o.image){
   const r=placement(w,h,o);
   const dark=darkText(t.ink);
   c.fillStyle=dark?'#f5f1e8':'#1c2930';c.fillRect(0,0,w,h);
   c.drawImage(o.image,r.x,r.y,r.width,r.height);
   c.globalAlpha=o.veil;c.fillStyle=dark?'#fffaf1':'#101a21';c.fillRect(0,0,w,h);c.globalAlpha=1
  }else{
   background(c,index,h);
   if(o.ink&&darkText(o.ink)!==darkText(preset.ink)){
    c.fillStyle=darkText(o.ink)?'#fffaf1a6':'#101a21a6';c.fillRect(0,0,w,h)
   }
  }
  function fitted(text,x,y,px,family,limit,bold){
   c.font=bold+' '+px+'px '+family;
   const shrink=Math.min(1,limit/Math.max(1,c.measureText(text).width));
   c.font=bold+' '+(px*shrink)+'px '+family;
   c.fillText(text,x,y)
  }
  const ratioH=page.start?page.start/315:1;
  c.textBaseline='middle';c.textAlign='left';c.fillStyle=t.ink;
  const label=o.label??'听见 / ALBUM NOTES',title=o.title??'年度选辑',year=o.year??'2026';
  const tx=w*.072,tw=o.image?w-tx*2:650;
  fitted(label,tx,85*ratioH,29,sans,tw,'600');
  c.font='italic 68px Georgia, serif';
  const yearWidth=year?Math.min(tw*.37,c.measureText(year).width):0;
  const maxTitle=tw-yearWidth-(year?34:0);
  fitted(title,tx,186*ratioH,84*ratioH,serif,maxTitle,'bold');
  const titleWidth=c.measureText(title).width;
  if(year)fitted(year,tx+titleWidth+(title?34:0),191*ratioH,68*ratioH,serif,yearWidth,'italic');
  c.fillStyle=t.ink+'65';c.fillRect(tx,267*ratioH,w-tx*2,2);
  c.textAlign='center';
  for(const row of page.rows){
   c.save();
   const factor=row.scale||1;
   c.translate(w*(1-factor)/2,row.top);c.scale(factor,factor);
   for(const cell of row.cells){
    const {cx,size,image,blocks}=cell;
    const x=cx-size/2,y=cell.offset||0;
    c.save();c.shadowColor='#0c1b2536';c.shadowBlur=26;c.shadowOffsetY=12;
    c.fillStyle=t.paper;c.fillRect(x-6,y-6,size+12,size+12);c.restore();
    if(image){
     const ratio=size/Math.max(image.naturalWidth,image.naturalHeight);
     const iw=image.naturalWidth*ratio,ih=image.naturalHeight*ratio;
     c.drawImage(image,cx-iw/2,y+(size-ih)/2,iw,ih)
    }else{
     c.fillStyle=preset.muted;c.font='26px '+sans;c.fillText('暂无封面',cx,y+size/2)
    }
    for(const b of blocks){
     c.font=b.font;c.fillStyle=t[b.color];
     b.lines.forEach((line,i)=>c.fillText(line,cell.textX||cx,b.y+(i+.5)*b.lineHeight))
    }
   }
   c.restore()
  }
 }
 return {themes,thumb,cover,layout,paint,customLayout,placement,darkText,background}
}
