'use strict';
const EVENT_DATE='2026-12-13';
const EVENT_PLACES=Object.freeze({
  office:{label:'Edificio Nasya II',time:'08:30'},
  morada:{label:'La Morada, Uchumayo',time:'09:30'}
});
const eventImages={scheduled:new Image(),tomorrow:new Image()};
eventImages.scheduled.src='assets/evento/asistencia-confirmada.png';
eventImages.tomorrow.src='assets/evento/nos-vemos-manana.png';
let eventAssetsReady=false;
const eventFonts=[
  new FontFace('Event Poppins','url(assets/fonts/poppins/Poppins-Regular.ttf)',{weight:'400'}),
  new FontFace('Event Poppins','url(assets/fonts/poppins/Poppins-Bold.ttf)',{weight:'700'}),
  new FontFace('Event Poppins','url(assets/fonts/poppins/Poppins-Italic.ttf)',{style:'italic'})
];
const eventReady=Promise.all([
  ...Object.values(eventImages).map(image=>image.decode()),
  ...eventFonts.map(async f=>document.fonts.add(await f.load()))
]).then(()=>{eventAssetsReady=true;});

function eventState(){
  const place=EVENT_PLACES[$('event-location').value];
  return {date:EVENT_DATE,place:place?.label||'',time:place?.time||'',companions:Number($('event-companions').value)};
}
function eventText(value,x,y,width,size=48,weight='700'){
  ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle='#ffffff';
  do{ctx.font=`${weight} ${size}px "Event Poppins"`;if(ctx.measureText(value).width<=width||size<=14)break;size--;}while(true);
  ctx.fillText(value,x,y,width);
}
function drawEvent(s,kind){
  // The supplied artwork, including the original QR, is copied without resampling.
  ctx.drawImage(eventImages[kind],0,0);
  // The clean templates leave space for values; no masking of the artwork is needed.
  eventText(s.client.trim()||'Nombre del cliente',123,402,494,49);
  const count=s.event.companions;
  const companions=Number.isInteger(count)&&count>=0?`${String(count).padStart(2,'0')} ${count===1?'acompañante':'acompañantes'}`:'Acompañantes';
  eventText(companions,123,537,494,48);
  eventText(s.advisor.trim()||'Nombre del asesor',123,675,494,47);
  eventText(s.phone.trim()||'Teléfono del asesor',128,730,488,34,'italic');
  eventText(s.event.place||'Selecciona un lugar',123,838,409,47);
  // Use the free space below the original QR for date and automatic meeting time.
  eventText('Fecha',653,779,337,23,'italic');
  eventText('13 de diciembre',653,812,337,31);
  eventText('Hora',653,862,337,23,'italic');
  eventText(s.event.time?timeLabel({time:s.event.time}):'Por elegir',653,895,337,38);
}

function updateEventTime(){
  const place=EVENT_PLACES[$('event-location').value];
  $('event-hour').textContent=place?timeLabel({time:place.time}):'Selecciona un lugar';
  $('event-schedule-summary').textContent=place?`13 de diciembre de 2026 · ${timeLabel({time:place.time})} · ${place.label}`:'El lugar elegido determina la hora de encuentro.';
}
// This listener runs only after the DOM and app.js have been initialized.
document.addEventListener('DOMContentLoaded',()=>{
  $('event-location').addEventListener('change',()=>{updateEventTime();invalidate();});
  updateEventTime();
});
