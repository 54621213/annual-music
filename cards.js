// Vertical playlist strips: one horizontal card per album, stacked from top to bottom.
// The same painter drives the on-screen preview and the downloaded PNG.
function albumCards(){
 const W=1200,PAD=64,GAP=20,FIRST=304,ROW=248,HEAD=210,HEAD_MORE=132,FOOT=88,MAX=6900;
 // Ten patterned backdrops. Each one has a base colour, an accent used by its
 // hand-drawn motif, and a tiling texture so tall exports stay decorated.
 const palettes=[
  {name:'暮色橘',bg:'#f6e3cf',ink:'#4a2a24',dim:'#8a5a49',rule:'#4a2a2426',accent:'#e0784a',art:'sunset',grain:9},
  {name:'海雾青',bg:'#dceae8',ink:'#163f3c',dim:'#4a736d',rule:'#163f3c26',accent:'#3a9b8f',art:'waves',grain:9},
  {name:'夜幕星',bg:'#131c31',ink:'#f4f1e6',dim:'#b9c1dc',rule:'#ffffff24',accent:'#8f9fe8',art:'stars',grain:11},
  {name:'复古格',bg:'#f3ecd8',ink:'#3b3a2c',dim:'#7c7355',rule:'#3b3a2c26',accent:'#b46b3e',art:'grid',grain:9},
  {name:'黑胶纹',bg:'#221d1c',ink:'#f6e9d4',dim:'#c9ae94',rule:'#ffffff22',accent:'#d9a15c',art:'rings',grain:11},
  {name:'樱粉信',bg:'#fbe9ec',ink:'#5a2c40',dim:'#985f72',rule:'#5a2c4026',accent:'#d56a8c',art:'petals',grain:9},
  {name:'远山黛',bg:'#e4e9e2',ink:'#243c37',dim:'#5c746b',rule:'#243c3726',accent:'#5c8b7b',art:'ridge',grain:9},
  {name:'拼贴簿',bg:'#efe9dc',ink:'#2c3350',dim:'#616786',rule:'#2c335026',accent:'#4a6fa5',art:'collage',grain:9},
  {name:'极光夜',bg:'#0d2430',ink:'#eafaf2',dim:'#9fd0c6',rule:'#ffffff22',accent:'#63d7ab',art:'aurora',grain:11},
  {name:'糖果点',bg:'#fdf1e0',ink:'#443044',dim:'#836580',rule:'#44304426',accent:'#e06a6a',art:'confetti',grain:9}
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
 const tint=(hex,a)=>{
  const n=parseInt(String(hex).slice(1),16);
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
 };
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
 // All motifs are drawn in a 1200-wide logical space and scaled to the canvas,
 // so the 288px swatch and the full-size export show exactly the same style.
 function backdrop(c,w,h,p){
  const k=w/1200,H=h/k,A=p.accent,ink=p.ink;
  let seed=20261227;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  const line=(x,y,X,Y,col,s)=>{c.strokeStyle=col;c.lineWidth=s||1;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
  const wave=(y,amp,phase,col,s)=>{
   c.strokeStyle=col;c.lineWidth=s||2;c.beginPath();
   for(let x=0;x<=1200;x+=6){
    const yy=y+amp*Math.sin(x/120+phase)+amp*.28*Math.sin(x/47+phase*1.7);
    if(x)c.lineTo(x,yy);else c.moveTo(x,yy)
   }
   c.stroke();
  };
  c.save();c.scale(k,k);
  c.fillStyle=p.bg;c.fillRect(0,0,1200,H);
  const wash=c.createLinearGradient(0,0,1200*.4,H);
  wash.addColorStop(0,tint(A,.22));wash.addColorStop(.3,tint(p.bg,0));
  wash.addColorStop(.68,tint(p.bg,0));wash.addColorStop(1,tint(A,.26));
  c.fillStyle=wash;c.fillRect(0,0,1200,H);
  // Repeated texture keeps very tall sheets decorated from top to bottom.
  const tile=560;
  for(let base=-120;base<H+tile;base+=tile){
   for(let j=0;j<7;j++){
    const x=90+j*172+(rnd()-.5)*90,y=base+rnd()*tile;
    if(p.art==='sunset'){
     wave(y,13,j*.8,tint(A,.10),1.5);
     line(x-26,y+30,x+34,y+30,tint(A,.10),1);
    }else if(p.art==='waves'){
     for(let q=0;q<3;q++)wave(y+q*19,16+j, j+q,tint(A,.10),1.6);
    }else if(p.art==='stars'){
     dot(x,y,1.1+rnd()*2.1,tint(ink,.30));
     if(rnd()>.86){line(x-7,y,x+7,y,tint(A,.42),1.2);line(x,y-7,x,y+7,tint(A,.42),1.2)}
    }else if(p.art==='grid'){
     line(x-60,y,x+60,y,tint(A,.09),1);line(x,y-60,x,y+60,tint(A,.09),1);
     dot(x,y,2.4,tint(A,.16));
    }else if(p.art==='rings'){
     c.strokeStyle=tint(A,.10);c.lineWidth=1.4;
     for(let q=1;q<=3;q++){c.beginPath();c.arc(x,y,q*17,0,Math.PI*2);c.stroke()}
    }else if(p.art==='petals'){
     for(let q=0;q<5;q++){
      const a=q*Math.PI*2/5;
      dot(x+Math.cos(a)*10,y+Math.sin(a)*10,6,tint(A,.10))
     }
     dot(x,y,3.4,tint(A,.16));
    }else if(p.art==='ridge'){
     wave(y,22,j,tint(A,.09),1.4);wave(y+24,17,j+1,tint(A,.07),1.2);
    }else if(p.art==='collage'){
     line(x-70,y+40,x+70,y-40,tint(A,.10),1.3);
     c.fillStyle=tint(A,.10);c.fillRect(x+18,y+18,13,13);
    }else if(p.art==='aurora'){
     c.fillStyle=tint(A,.07);c.fillRect(x,y-90,7+rnd()*16,180+rnd()*160);
    }else{
     dot(x,y,3+rnd()*6,tint(A,.13));
     line(x+14,y-9,x+30,y+3,tint(A,.16),2.2);
    }
   }
  }
  // One or two large focal motifs anchor the composition.
  function focus(y,flip){
   c.save();
   if(flip){c.translate(1200,0);c.scale(-1,1)}
   if(p.art==='sunset'){
    dot(945,y+120,116,tint(A,.22));
    c.strokeStyle=tint(A,.24);c.lineWidth=2;
    for(let q=0;q<4;q++){c.beginPath();c.arc(945,y+120,138+q*22,-.5,1.6);c.stroke()}
    for(let q=0;q<13;q++)line(820,y+40+q*15,1090,y+40+q*15,tint(A,.14),1+q*.35);
   }else if(p.art==='waves'){
    for(let q=0;q<6;q++){
     c.fillStyle=tint(A,.055+q*.012);c.beginPath();c.moveTo(0,y+250+q*30);
     for(let x=0;x<=1200;x+=6)c.lineTo(x,y+250+q*30+26*Math.sin(x/150+q*.7)+9*Math.sin(x/55+q));
     c.lineTo(1200,y+520);c.lineTo(0,y+520);c.closePath();c.fill()
    }
   }else if(p.art==='stars'){
    dot(965,y+115,74,tint(A,.13));
    c.strokeStyle=tint(A,.30);c.lineWidth=1.6;
    c.beginPath();c.ellipse(965,y+115,190,58,-.42,0,Math.PI*2);c.stroke();
    for(let q=0;q<5;q++){const x=740+q*54,dy=y+40+(q%2)*70;
     line(x-13,dy,x+13,dy,tint(A,.40),1.4);line(x,dy-13,x,dy+13,tint(A,.40),1.4)}
   }else if(p.art==='grid'){
    c.fillStyle=tint(A,.13);c.fillRect(0,y,238,238);
    c.strokeStyle=tint(A,.20);c.lineWidth=1;
    for(let q=0;q<9;q++){line(0,y+q*27,238,y+q*27,tint(p.bg,.5),1);line(q*27,y,q*27,y+238,tint(p.bg,.5),1)}
    for(let q=0;q<7;q++)line(900+q*40,y+30,1040+q*40,y+190,tint(A,.13),2);
   }else if(p.art==='rings'){
    c.strokeStyle=tint(A,.13);
    for(let q=1;q<=9;q++){c.lineWidth=q%3?1.5:3;c.beginPath();c.arc(1035,y+70,q*38,0,Math.PI*2);c.stroke()}
    dot(1035,y+70,18,tint(A,.24));
    for(let q=0;q<10;q++){
     const a=q*Math.PI/5;
     line(1035+Math.cos(a)*350,y+70+Math.sin(a)*350,1035+Math.cos(a)*400,y+70+Math.sin(a)*400,tint(A,.10),2)
    }
   }else if(p.art==='petals'){
    for(let i=0;i<7;i++){
     const x=160+i*155,yy=y+90+(i%3)*72,s=1+(i%3)*.3;
     for(let q=0;q<5;q++){
      const a=q*Math.PI*2/5+i*.3;
      c.save();c.translate(x+Math.cos(a)*26*s,yy+Math.sin(a)*26*s);c.rotate(a);
      c.fillStyle=tint(A,.12);c.beginPath();c.ellipse(0,0,26*s,13*s,0,0,Math.PI*2);c.fill();c.restore()
     }
     dot(x,yy,7,tint(A,.20));
    }
   }else if(p.art==='ridge'){
    for(let q=0;q<4;q++){
     c.fillStyle=tint(A,.05+q*.018);c.beginPath();c.moveTo(0,y+420);
     for(let x=0;x<=1200;x+=5){
      const yy=y+180+q*46+52*Math.sin(x/190+q*1.3)+18*Math.sin(x/71+q);
      c.lineTo(x,yy)
     }
     c.lineTo(1200,y+420);c.closePath();c.fill()
    }
   }else if(p.art==='collage'){
    c.save();c.translate(960,y+130);c.rotate(-.19);
    c.fillStyle=tint(A,.15);c.fillRect(-150,-130,300,260);
    c.fillStyle=tint(ink,.07);c.fillRect(-118,-100,236,48);
    c.restore();
    c.save();c.translate(120,y+300);c.rotate(.12);
    c.fillStyle=tint(A,.10);c.fillRect(-90,-70,180,140);c.restore();
    for(let q=0;q<6;q++)line(0,y+q*44,1200,y+q*44-160,tint(A,.07),1);
   }else if(p.art==='aurora'){
    for(let q=0;q<7;q++){
     const x=110+q*160;
     const g=c.createLinearGradient(x,y-120,x,y+460);
     g.addColorStop(0,tint(A,0));g.addColorStop(.45,tint(A,.13));g.addColorStop(1,tint(A,0));
     c.fillStyle=g;c.fillRect(x-46,y-120,92,580)
    }
   }else{
    for(let i=0;i<16;i++){
     const x=90+i*70,yy=y+70+(i%4)*58;
     dot(x,yy,9+(i%3)*7,tint(A,.12));
     line(x+18,yy-22,x+42,yy-6,tint(A,.18),3)
    }
   }
   c.restore();
  }
  focus(40,false);
  if(H>900)focus(H-560,true);
  c.restore();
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
  const tx=x+s+(first?48:44),limit=w-s-(first?140:130);
  c.textAlign='left';c.textBaseline='middle';
  const tag=String(index+1).padStart(2,'0')+(first&&o.caption?'   /   '+o.caption:'');
  fitted(c,tag,tx,y+(first?40:36),first?19:18,limit,f.family,600,'#ffffffb8');
  const nameY=y+h*(first?.46:.44);
  fitted(c,row.title,tx,nameY,first?44:38,limit,f.family,f.weight,'#ffffff');
  fitted(c,row.artist,tx,nameY+(first?54:48),first?27:25,limit,f.family,400,'#ffffffcc');
  play(c,x+w-(first?80:72),y+h/2,first?22:20);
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
  backdrop(c,sheet.width,sheet.height,p);
  grain(c,sheet.width,sheet.height,p);
  header(c,sheet,p,f,o);
  for(const row of sheet.rows)strip(c,row,p,f,o);
  footer(c,sheet,p,f,o);
 }
 function swatch(canvas,i){
  canvas.width=288;canvas.height=112;
  const c=canvas.getContext('2d'),p=palettes[i];
  backdrop(c,288,112,p);
  const cols=[[122,104,92],[86,112,124],[158,106,84]];
  for(let k=0;k<3;k++){
   const y=12+k*33;
   c.fillStyle=rgb(cols[k]);
   c.save();path(c,10,y,268,27,5);c.fill();c.restore();
   c.fillStyle='#00000030';c.fillRect(10,y,84,27);
   c.fillStyle='#ffffffd0';c.fillRect(104,y+8,86,7);
   c.fillStyle='#ffffff70';c.fillRect(104,y+17,58,5);
  }
  c.strokeStyle=tint(p.accent,.6);c.lineWidth=2;
  c.beginPath();c.rect(1,1,286,110);c.stroke();
 }
 return {palettes,fonts,layout,paint,swatch,dominant};
}
