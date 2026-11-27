'use strict';
// All scheduling dates follow Peru even on devices in another time zone.
const limaParts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const limaPart=type=>limaParts.find(p=>p.type===type).value;
const todayISO=`${limaPart('year')}-${limaPart('month')}-${limaPart('day')}`;
const utcDate=iso=>new Date(iso+'T12:00:00Z');
const isoDate=date=>date.toISOString().slice(0,10);
const addDays=(iso,count)=>{const d=utcDate(iso);d.setUTCDate(d.getUTCDate()+count);return isoDate(d);};
const nextSaturday=addDays(todayISO,((6-utcDate(todayISO).getUTCDay()+7)%7)||7);
const quickDates={today:todayISO,tomorrow:addDays(todayISO,1),saturday:nextSaturday};
let monthView=new Date(Date.UTC(Number(limaPart('year')),Number(limaPart('month'))-1,1,12));
const monthText=new Intl.DateTimeFormat('es-PE',{month:'long',year:'numeric',timeZone:'UTC'});
const accessibleDay=new Intl.DateTimeFormat('es-PE',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
$('date').min=todayISO;
function updateScheduleSummary(){
  document.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(quickDates[b.dataset.day]===$('date').value)));
  document.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.time===$('time').value)));
  const date=$('date').value,time=$('time').value;
  $('schedule-summary').textContent=date&&time?`${accessibleDay.format(utcDate(date))} · ${timeLabel({time})} (Perú)`:date?`${accessibleDay.format(utcDate(date))} · Elige la hora.`:'Elige un día y una hora para tu visita.';
  $('schedule-summary').classList.toggle('complete',Boolean(date&&time));
}
function calendarDays(focusDate){
  const year=monthView.getUTCFullYear(),month=monthView.getUTCMonth();
  const current=isoDate(monthView).slice(0,7);
  const heading=monthText.format(monthView);$('calendar-month').textContent=heading.charAt(0).toUpperCase()+heading.slice(1);
  $('calendar-days').setAttribute('aria-label','Días de '+monthText.format(monthView));
  $('prev-month').disabled=current<=todayISO.slice(0,7);
  const fragment=document.createDocumentFragment();
  const lead=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  for(let i=0;i<lead;i++){const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');fragment.append(blank);}
  const count=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const preferred=focusDate||($('date').value.startsWith(current)?$('date').value:todayISO.startsWith(current)?todayISO:current+'-01');
  for(let day=1;day<=count;day++){
    const iso=`${current}-${String(day).padStart(2,'0')}`;
    const b=document.createElement('button');b.type='button';b.textContent=day;b.dataset.date=iso;
    b.setAttribute('aria-label',accessibleDay.format(utcDate(iso)));
    b.setAttribute('aria-pressed',String(iso===$('date').value));
    if(iso===todayISO)b.setAttribute('aria-current','date');
    b.disabled=iso<todayISO;b.tabIndex=iso===preferred?0:-1;fragment.append(b);
  }
  $('calendar-days').replaceChildren(fragment);
  if(focusDate)$('calendar-days').querySelector(`[data-date="${focusDate}"]`)?.focus({preventScroll:true});
  updateScheduleSummary();
}
function chooseDate(iso,focus=false){
  $('date').value=iso;const d=utcDate(iso);monthView=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,12));
  calendarDays(focus?iso:undefined);invalidate();
}
document.querySelectorAll('[data-day]').forEach(b=>b.addEventListener('click',()=>chooseDate(quickDates[b.dataset.day])));
document.querySelectorAll('[data-time]').forEach(b=>b.addEventListener('click',()=>{$('time').value=b.dataset.time;updateScheduleSummary();invalidate();}));
$('date').addEventListener('input',()=>{if($('date').value)chooseDate($('date').value);else{calendarDays();invalidate();}});
$('time').addEventListener('input',updateScheduleSummary);
$('calendar-days').addEventListener('click',e=>{const b=e.target.closest('[data-date]');if(b&&!b.disabled)chooseDate(b.dataset.date,true);});
$('calendar-days').addEventListener('keydown',e=>{
  const b=e.target.closest('[data-date]');if(!b)return;
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};let target;
  if(e.key in delta)target=addDays(b.dataset.date,delta[e.key]);
  else if(e.key==='Home')target=addDays(b.dataset.date,-((utcDate(b.dataset.date).getUTCDay()+6)%7));
  else if(e.key==='End')target=addDays(b.dataset.date,6-((utcDate(b.dataset.date).getUTCDay()+6)%7));
  else return;
  e.preventDefault();if(target<todayISO)target=todayISO;
  const d=utcDate(target);monthView=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,12));calendarDays(target);
});
for(const [id,delta] of [['prev-month',-1],['next-month',1]])$(id).addEventListener('click',()=>{monthView.setUTCMonth(monthView.getUTCMonth()+delta);calendarDays();});
calendarDays();

const meetingPlaces={nasya:'Edificio Nasya II, frente a la comisaría de Yanahuara',condor:'Óvalo del Cóndor'};
let customMeetingPlace='';
$('location').addEventListener('input',()=>{if($('meeting-point').value==='other')customMeetingPlace=$('location').value;});
$('meeting-point').addEventListener('change',()=>{
  const value=$('meeting-point').value,custom=value==='other';
  $('custom-location-wrap').hidden=!custom;$('location').required=custom&&mode==='visita';
  $('location').value=custom?customMeetingPlace:(meetingPlaces[value]||'');
  $('meeting-point-detail').hidden=!meetingPlaces[value];$('meeting-point-detail').textContent=meetingPlaces[value]||'';
  invalidate();if(custom)$('location').focus();
});
