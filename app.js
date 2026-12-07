'use strict';
const $=id=>document.getElementById(id), canvas=$('canvas'), ctx=canvas.getContext('2d');
const themes={forest:{bg:'#f4effa',ink:'#4b286c',accent:'#8658aa',light:'#e2d4ef'},sand:{bg:'#faf4fc',ink:'#613468',accent:'#a26b9e',light:'#edd8eb'},night:{bg:'#2e1c47',ink:'#f6effc',accent:'#c5a5e5',light:'#4f356a'}};
let mode='recuerdo',ticket='scheduled',photo=null,overlay=null,ready=false,phraseBag=[],lastPhrase=-1,photoRequest=0,overlayRequest=0,urls=[];
const state=()=>({...Object.fromEntries(['client','date','time','location','advisor','phone','phrase','terms','benefit','amount','discount-type','zoom','position','horizontal','fit'].map(id=>[id,$(id).value])),memoryDate:$('date-on-photo').checked?$('memory-date').value:'',event:eventState()});
function randomPhrase(){if(!phraseBag.length){phraseBag=window.MORADA_PHRASES.map((_,i)=>i);for(let i=phraseBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[phraseBag[i],phraseBag[j]]=[phraseBag[j],phraseBag[i]];}if(phraseBag.at(-1)===lastPhrase)[phraseBag[0],phraseBag[phraseBag.length-1]]=[phraseBag.at(-1),phraseBag[0]];}lastPhrase=phraseBag.pop();$('phrase').value=window.MORADA_PHRASES[lastPhrase];}
function text(value,x,y,max,font,color,align='center'){ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;let size=parseFloat(font.match(/\d+/)[0]);while(ctx.measureText(value).width>max&&size>15){size--;ctx.font=font.replace(/\d+px/,size+'px');}ctx.fillText(value,x,y);}
function wrap(value,x,y,max,line,font,color,maxLines=4){ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';const words=value.split(/\s+/),lines=[];let lineText='';for(const word of words){if(ctx.measureText((lineText+' '+word).trim()).width>max&&lineText){lines.push(lineText);lineText=word;}else lineText=(lineText+' '+word).trim();}if(lineText)lines.push(lineText);if(lines.length>maxLines){let f=parseInt(font.match(/\d+/)[0]);if(f>18)return wrap(value,x,y,max,line-2,font.replace(/\d+px/,(f-2)+'px'),color,maxLines);}lines.slice(0,maxLines).forEach((l,i)=>text(l,x,y+i*line,max,font,color));return Math.min(lines.length,maxLines)*line;}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function brand(t){ctx.strokeStyle=t.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(494,89);ctx.lineTo(540,55);ctx.lineTo(586,89);ctx.moveTo(505,83);ctx.lineTo(505,116);ctx.lineTo(575,116);ctx.lineTo(575,83);ctx.stroke();text('la morada',540,170,850,'48px Georgia',t.ink);text('Un lugar para vivir lo que importa',540,202,850,'19px Arial',t.accent);}
function landscape(x,y,w,h,t){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();rect(x,y,w,h,t.light);ctx.fillStyle=t.accent;ctx.globalAlpha=.16;ctx.beginPath();ctx.arc(x+w*.78,y+h*.25,75,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle=t.accent;ctx.beginPath();ctx.moveTo(x,y+h*.8);ctx.quadraticCurveTo(x+w*.3,y+h*.1,x+w*.65,y+h*.8);ctx.lineTo(x+w,y+h*.6);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.fill();ctx.fillStyle=t.ink;ctx.beginPath();ctx.moveTo(x,y+h);ctx.quadraticCurveTo(x+w*.65,y+h*.3,x+w,y+h*.9);ctx.lineTo(x+w,y+h);ctx.fill();text('Tu foto, un nuevo recuerdo',x+w/2,y+h*.37,w-50,'32px Georgia',t.ink);text('Sube una imagen para comenzar',x+w/2,y+h*.45,w-50,'20px Arial',t.ink);ctx.restore();}
function photoSize(s){const fit=s.fit==='contain'?Math.min:Math.max;const scale=fit(PHOTO.w/photo.width,PHOTO.h/photo.height)*Number(s.zoom);return {w:photo.width*scale,h:photo.height*scale};}
function paintPhoto(s,t){const {x,y,w:fw,h:fh}=PHOTO;if(!photo){landscape(x,y,fw,fh,t);return;}const {w,h}=photoSize(s);ctx.save();ctx.beginPath();ctx.rect(x,y,fw,fh);ctx.clip();rect(x,y,fw,fh,t.light);ctx.drawImage(photo,x-(w-fw)*Number(s.horizontal)/100,y-(h-fh)*Number(s.position)/100,w,h);ctx.restore();}
function dateLabel(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s.date))return 'Fecha de tu visita';const [y,m,d]=s.date.split('-').map(Number);return new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d))).replaceAll(' de ',' ');}
function timeLabel(s){if(!s.time)return 'Hora por confirmar';const [h,m]=s.time.split(':');return `${Number(h)%12||12}:${m} ${Number(h)>=12?'p. m.':'a. m.'}`;}
function discount(s){switch(s['discount-type']){case 'percent':return `${Number(s.amount)||0}% de descuento`;case 'soles':return `S/ ${Number(s.amount||0).toLocaleString('es-PE',{maximumFractionDigits:2})} de descuento`;case 'dollars':return `US$ ${Number(s.amount||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2})} de descuento`;case 'custom':return s.benefit;default:return '';}}
function render(){
  const s=state();ctx.clearRect(0,0,1080,1350);
  if(!designAssetsReady||(mode==='evento'&&!eventAssetsReady)){rect(0,0,1080,1350,'#f3edfc');text('Cargando los diseños de La Morada…',540,650,900,'32px Arial','#542c78');return;}
  if(mode==='recuerdo'){drawMemory(s);if(overlay)ctx.drawImage(overlay,0,0,1080,1350);}else if(mode==='evento')drawEvent(s,ticket);else drawVisit(s,ticket);
  const description=mode==='evento'?`Evento: ${ticket==='tomorrow'?'Nos vemos mañana':'Asistencia confirmada'} para ${s.client||'cliente de ejemplo'}. 13 de diciembre de 2026, ${s.event.time?timeLabel({time:s.event.time}):'hora por elegir'}. ${s.event.place}. ${s.event.companions} acompañantes. ${s.advisor} ${s.phone}`:`${mode==='recuerdo'?'Recuerdo fotográfico':ticket==='tomorrow'?'Ticket: Nos vemos mañana':'Ticket: Visita programada'} para ${s.client||'cliente de ejemplo'}. ${mode==='visita'?dateLabel(s)+' '+timeLabel(s)+' '+s.location+' '+s.advisor+' '+s.phone:s.phrase}`;
  canvas.setAttribute('aria-label',description);
}
function invalidate(){ready=false;$('download').disabled=true;$('download-both').disabled=true;$('preview-caption').textContent='Vista previa · Crea tu diseño para descargar';$('status').textContent='';render();syncCrop();}
function syncCrop(){if(!photo||mode!=='recuerdo')return;$('crop-canvas').getContext('2d').drawImage(canvas,PHOTO.x,PHOTO.y,PHOTO.w,PHOTO.h,0,0,PHOTO.w,PHOTO.h);$('zoom-value').value=Math.round(Number($('zoom').value)*100)+'%';}
function resetCrop(fit='contain'){$('fit').value=fit;$('zoom').value=1;$('horizontal').value=50;$('position').value=50;invalidate();}
$('fit-all').onclick=()=>resetCrop('contain');
$('reset-crop').onclick=()=>resetCrop();
$('fit').addEventListener('change',()=>resetCrop($('fit').value));
let drag=null;
const cropCanvas=$('crop-canvas');
cropCanvas.addEventListener('pointerdown',e=>{if(!photo||drag||e.button!==0)return;const bounds=cropCanvas.getBoundingClientRect();const {w,h}=photoSize(state());drag={id:e.pointerId,x:e.clientX,y:e.clientY,horizontal:Number($('horizontal').value),vertical:Number($('position').value),w,h,scaleX:PHOTO.w/bounds.width,scaleY:PHOTO.h/bounds.height};cropCanvas.setPointerCapture(e.pointerId);cropCanvas.classList.add('dragging');});
cropCanvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const clamp=v=>Math.max(0,Math.min(100,v));if(Math.abs(drag.w-PHOTO.w)>.01)$('horizontal').value=clamp(drag.horizontal-(e.clientX-drag.x)*drag.scaleX/(drag.w-PHOTO.w)*100);if(Math.abs(drag.h-PHOTO.h)>.01)$('position').value=clamp(drag.vertical-(e.clientY-drag.y)*drag.scaleY/(drag.h-PHOTO.h)*100);invalidate();});
function endDrag(){drag=null;cropCanvas.classList.remove('dragging');}
cropCanvas.addEventListener('pointerup',endDrag);cropCanvas.addEventListener('pointercancel',endDrag);cropCanvas.addEventListener('lostpointercapture',endDrag);
function selectMode(next){
  mode=next;
  for(const panel of ['recuerdo','visita','evento']){
    $(panel).hidden=mode!==panel;
    for(const el of $(panel).querySelectorAll('input,select,textarea'))el.disabled=mode!==panel;
  }
  for(const b of document.querySelectorAll('[data-tab]')){b.setAttribute('aria-selected',String(b.dataset.tab===mode));b.tabIndex=b.dataset.tab===mode?0:-1;}
  const headings={recuerdo:['Un recuerdo de su visita','Sube la foto, ajusta el encuadre y dale tu toque.'],visita:['Prepara su próxima visita','Un día, una hora y dos invitaciones listas para compartir.'],evento:['Evento Morada Dorada','Confirmación de asistencia y recordatorio del 13 de diciembre.']};
  $('editor-title').textContent=headings[mode][0];$('editor-subtitle').textContent=headings[mode][1];
  const hasTickets=mode!=='recuerdo';
  $('advisor-fields').hidden=!hasTickets;
  for(const id of ['advisor','phone']){$(id).disabled=!hasTickets;$(id).required=hasTickets;}
  $('overlay-settings').hidden=hasTickets;$('preview-tabs').hidden=!hasTickets;$('download-both').hidden=!hasTickets;
  $('generate').textContent=mode==='recuerdo'?'Crear mi recuerdo':mode==='visita'?'Crear mis dos tickets':'Crear tickets del evento';
  document.querySelector('[data-ticket="scheduled"]').textContent=mode==='evento'?'Asistencia confirmada':'Visita programada';
  $('download-both').textContent=mode==='evento'?'Descargar los dos tickets del evento':'Descargar los dos tickets';
  for(const id of ['date','time','meeting-point'])$(id).required=mode==='visita';
  $('location').required=mode==='visita'&&$('meeting-point').value==='other';
  for(const id of ['event-location','event-companions'])$(id).required=mode==='evento';
  $('memory-date').required=mode==='recuerdo'&&$('date-on-photo').checked;
  $('amount').required=mode==='recuerdo'&&['percent','soles','dollars'].includes($('discount-type').value);
  $('benefit').required=mode==='recuerdo'&&$('discount-type').value==='custom';
  invalidate();
}
document.querySelectorAll('[data-tab]').forEach(b=>{
  b.addEventListener('click',()=>selectMode(b.dataset.tab));
  b.addEventListener('keydown',e=>{
    const modes=['recuerdo','visita','evento'],index=modes.indexOf(mode);let target;
    if(e.key==='ArrowRight')target=modes[(index+1)%modes.length];
    else if(e.key==='ArrowLeft')target=modes[(index+2)%modes.length];
    else if(e.key==='Home')target=modes[0];else if(e.key==='End')target=modes[2];else return;
    e.preventDefault();selectMode(target);$('tab-'+target).focus();
  });
});
document.querySelectorAll('[data-ticket]').forEach(b=>b.addEventListener('click',()=>{ticket=b.dataset.ticket;document.querySelectorAll('[data-ticket]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));render();}));
$('form').addEventListener('input',e=>{if(e.target.type!=='file')invalidate();});$('shuffle').onclick=()=>{randomPhrase();invalidate();};
$('discount-type').addEventListener('change',()=>{const type=$('discount-type').value;$('amount-wrap').hidden=!['percent','soles','dollars'].includes(type);$('benefit-wrap').hidden=type!=='custom';$('amount').max=type==='percent'?'100':'100000000';$('amount').required=['percent','soles','dollars'].includes(type);$('benefit').required=type==='custom';invalidate();});
async function loadFile(input,maxSize,allowed){const file=input.files[0];if(!file)return null;if(!allowed.includes(file.type))throw Error('Elige una imagen JPG, PNG o WebP. Para el marco, usa PNG.');if(file.size>maxSize*1024*1024)throw Error(`El archivo supera ${maxSize} MB. Usa una imagen más pequeña.`);const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();if(img.width*img.height>50000000)throw Error('La imagen es demasiado grande. Redúcela a menos de 50 megapíxeles.');return img;}finally{URL.revokeObjectURL(url);}}
$('photo').onchange=async()=>{const request=++photoRequest;photo=null;invalidate();$('photo-label').textContent='Cargando foto…';try{const img=await loadFile($('photo'),15,['image/jpeg','image/png','image/webp']);if(request!==photoRequest)return;photo=img;$('photo-label').textContent=img?'Foto lista · Toca para cambiar':'Selecciona una foto';$('crop').hidden=!img;resetCrop();}catch(e){if(request!==photoRequest)return;$('photo-label').textContent='Selecciona otra foto';$('photo').value='';$('crop').hidden=true;$('status').textContent=e.message;}};
$('overlay').onchange=async()=>{const request=++overlayRequest;overlay=null;invalidate();try{const img=await loadFile($('overlay'),10,['image/png']);if(request!==overlayRequest)return;if(img&&(img.width!==1080||img.height!==1350))throw Error('El marco debe medir exactamente 1080 × 1350 px.');overlay=img;$('remove-overlay').hidden=!img;invalidate();}catch(e){$('overlay').value='';$('status').textContent=e.message;}};
$('remove-overlay').onclick=()=>{++overlayRequest;overlay=null;$('overlay').value='';$('remove-overlay').hidden=true;invalidate();};
$('form').onsubmit=e=>{e.preventDefault();const s=state();if(!s.client.trim()){$('status').textContent='Escribe el nombre del cliente.';$('client').focus();return;}if(mode==='recuerdo'&&!photo){$('status').textContent='Sube la foto de la visita para crear el recuerdo.';$('photo').focus();return;}if(mode==='recuerdo'&&!s.phrase.trim()){$('status').textContent='Escribe una frase o elige otra al azar.';$('phrase').focus();return;}if(mode==='recuerdo'&&s['discount-type']==='custom'&&!s.benefit.trim()){$('status').textContent='Describe el beneficio que recibirá el cliente.';return;}if(mode!=='recuerdo'&&(!s.advisor.trim()||!s.phone.trim())){$('status').textContent='Completa el nombre y el teléfono del asesor.';return;}if(mode==='visita'&&!s.location.trim()){$('status').textContent='Indica el punto de encuentro.';$('location').focus();return;}if(mode==='evento'&&(!s.event.place||!Number.isInteger(s.event.companions)||s.event.companions<0||s.event.companions>99)){$('status').textContent='Selecciona el lugar e indica entre 0 y 99 acompañantes.';return;}ready=true;render();$('download').disabled=false;$('download-both').disabled=false;$('status').textContent='';$('preview-caption').textContent=mode==='recuerdo'?'Tu recuerdo está listo para compartir':mode==='evento'?'Confirmación y recordatorio del evento listos':'Tus dos tickets están listos para compartir';};
function savePNG(kind){return new Promise((resolve,reject)=>{canvas.toBlob(blob=>{if(!blob){reject(Error('No se pudo crear la imagen. Vuelve a intentarlo.'));return;}const url=URL.createObjectURL(blob);urls.push(url);const a=document.createElement('a');a.href=url;const name=$('client').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').slice(0,60);const exportKind=mode==='evento'?(kind==='tomorrow'?'evento-nos-vemos-manana':'evento-asistencia-confirmada'):kind;a.download=`la-morada-${name}-${exportKind}.png`;document.body.append(a);a.click();a.remove();resolve();},'image/png');});}
$('download').onclick=async()=>{if(!ready)return;try{await savePNG(mode==='recuerdo'?'recuerdo':ticket);}catch(e){$('status').textContent=e.message;}};
$('download-both').onclick=async()=>{if(!ready)return;const previous=ticket;try{ticket='scheduled';render();await savePNG(ticket);ticket='tomorrow';render();await savePNG(ticket);$('preview-caption').textContent='Si el navegador bloquea varias descargas, descárgalas por separado.';}catch(e){$('status').textContent=e.message;}finally{ticket=previous;render();}};
window.addEventListener('pagehide',()=>urls.forEach(url=>URL.revokeObjectURL(url)));
randomPhrase();selectMode(mode);
Promise.all([designReady,eventReady]).then(()=>{$('generate').disabled=false;invalidate();}).catch(()=>{$('status').textContent='No se pudieron cargar los diseños. Recarga la página para intentarlo de nuevo.';});

$('date-on-photo').addEventListener('change',()=>{
  const enabled=$('date-on-photo').checked;
  $('memory-date-wrap').hidden=!enabled;$('memory-date').required=enabled&&mode==='recuerdo';
  if(enabled&&!$('memory-date').value)$('memory-date').value=todayISO;
  invalidate();
});
