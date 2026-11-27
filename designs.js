'use strict';
// Coordinates shared by the final photo and its crop editor.
const PHOTO = Object.freeze({x:106,y:332,w:866,h:642,r:36});
const DESIGN = {ink:'#30124e',purple:'#6520cf',muted:'#73657f',line:'#e4daef'};
let designAssetsReady=false;
const brandLogo=new Image(), frameArtwork=new Image();
brandLogo.src='assets/logo-morada.png';
frameArtwork.src='assets/marco-curvo.png';
const designFonts=[
  new FontFace('Morada Sans','url(assets/fonts/InstrumentSans-Regular.ttf)',{weight:'400'}),
  new FontFace('Morada Sans','url(assets/fonts/InstrumentSans-Bold.ttf)',{weight:'700'}),
  new FontFace('Morada Phrase','url(assets/fonts/Lora-Regular.ttf)')
];
const designReady=Promise.all([brandLogo.decode(),frameArtwork.decode(),...designFonts.map(async f=>document.fonts.add(await f.load()))]).then(()=>{designAssetsReady=true;});

function roundBox(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function fitText(value,x,y,w,size=40,weight='400',color=DESIGN.ink,align='left',family='Morada Sans'){
  ctx.textBaseline='top';ctx.textAlign=align;ctx.fillStyle=color;
  do{ctx.font=`${weight} ${size}px "${family}"`;if(ctx.measureText(value).width<=w||size<=18)break;size--;}while(true);
  ctx.fillText(value,x,y);
}
function fitLines(value,x,y,w,h,size=36,weight='400',color=DESIGN.ink,family='Morada Sans',minSize=18){
  if(!value.trim())return;
  let lines,lineHeight;
  for(;size>=minSize;size--){
    ctx.font=`${weight} ${size}px "${family}"`;lineHeight=size*1.23;lines=[];let current='';
    for(const word of value.trim().split(/\s+/)){const next=current?current+' '+word:word;if(current&&ctx.measureText(next).width>w){lines.push(current);current=word;}else current=next;}
    if(current)lines.push(current);
    if(lines.length*lineHeight<=h)break;
  }
  lines.forEach((l,i)=>fitText(l,x,y+i*lineHeight,w,size,weight,color,'left',family));
}
function drawBrand(x,y,w,h){ctx.drawImage(brandLogo,x,y,w,h);}
function drawMemory(s){
  // Keep the approved artwork, then rebuild its card to avoid baked-in sample data.
  ctx.drawImage(frameArtwork,0,0,1080,1350);
  roundBox(73,78,930,1202,65,'#ffffff');
  drawBrand(429,104,222,193);
  ctx.save();ctx.beginPath();ctx.roundRect(PHOTO.x,PHOTO.y,PHOTO.w,PHOTO.h,PHOTO.r);ctx.clip();
  paintPhoto(s,{light:'#f3edfc',accent:'#a68bbf',ink:DESIGN.ink});ctx.restore();
  fitText(s.client.trim()||'Tu familia, tu historia',126,1015,830,46,'700');
  fitLines(s.phrase,126,1082,830,102,36,'400',DESIGN.ink,'Morada Phrase');
  const benefit=discount(s);
  if(benefit){
    ctx.font='700 30px "Morada Sans"';const width=Math.min(830,ctx.measureText(benefit).width+48);
    roundBox(126,1193,width,57,29,'#ead7fc');fitText(benefit,150,1205,width-48,30,'700',DESIGN.purple);
    if(s.terms.trim())fitLines(s.terms,126,1253,s.memoryDate?470:830,32,18,'400',DESIGN.muted,'Morada Sans',12);
  }
  if(s.memoryDate)fitText(dateLabel({date:s.memoryDate}),956,1257,330,21,'400',DESIGN.muted,'right');
}
function drawVisit(s,kind){
  rect(0,0,1080,1350,'#ffffff');rect(0,0,12,1350,DESIGN.purple);
  ctx.fillStyle='#f3edfc';ctx.beginPath();ctx.moveTo(850,0);ctx.lineTo(1080,0);ctx.lineTo(1080,230);ctx.closePath();ctx.fill();
  ctx.strokeStyle=DESIGN.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(851,0);ctx.lineTo(1080,229);ctx.stroke();
  drawBrand(80,63,236,205);
  const title=kind==='tomorrow'?['Nos vemos','mañana.']:['Visita','programada.'];
  title.forEach((v,i)=>fitText(v,80,326+i*92,920,88,'700',DESIGN.purple));
  fitText(s.client.trim()||'Nombre del cliente',84,554,912,46);
  rect(84,649,912,2,DESIGN.line);
  fitText('Fecha',84,694,530,25,'400',DESIGN.muted);fitText('Hora',663,694,333,25,'400',DESIGN.muted);
  fitText(dateLabel(s),84,742,530,42,'700');fitText(timeLabel(s),663,742,333,42,'700');
  fitText('Punto de encuentro',84,855,912,25,'400',DESIGN.muted);
  fitLines(s.location.trim()||'Punto de encuentro',84,906,912,150,41);
  rect(0,1112,1080,238,DESIGN.purple);
  fitText('Tu asesor',84,1158,912,25,'400','#e7d8fc');
  fitText(s.advisor.trim()||'Nombre del asesor',84,1204,912,39,'700','#ffffff');
  fitText(s.phone.trim()||'Teléfono del asesor',996,1261,912,42,'700','#ffffff','right');
}
