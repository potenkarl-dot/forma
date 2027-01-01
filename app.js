'use strict';
const KEY = 'forma.local.v1';
const $ = s => document.querySelector(s);
const main = $('#main');
const iso = (d=new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today = () => iso();
const dateObj = s => new Date(s+'T12:00:00');
const shift = (s,n) => {const d=dateObj(s);d.setDate(d.getDate()+n);return iso(d)};
const dateLabel = s => dateObj(s).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});
const shortDate = s => dateObj(s).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
const fmt = (n,d=1) => Number(n).toLocaleString('ru-RU',{minimumFractionDigits:0,maximumFractionDigits:d});
const signed = n => (n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blank = () => ({version:1,profile:{height:null,start:null,goal:null,medDay:3,medDose:null,medTime:'09:00',cleared:false,stage:0,gymSchedule:'135'},diary:[],workouts:[],meds:[]});
const num = (v,min,max) => v===''||v===null||v===undefined?null:(Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null);
const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(dateObj(s).getTime()) && iso(dateObj(s))===s;
const textVal = (v,max=4000) => typeof v==='string'?v.slice(0,max):'';
const id = () => globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const byDate = (a,b) => a.date.localeCompare(b.date);
const DAYS = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const DAYS_FULL = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const GYM_SCHEDULES = [['135','Пн / Ср / Пт'],['246','Вт / Чт / Сб'],['146','Пн / Чт / Сб']];
const gymDays = p => (GYM_SCHEDULES.some(([v])=>v===p.gymSchedule)?p.gymSchedule:'135').split('').map(Number);
const typeName = t => t==='C'?'Лёгкая активность':'Силовая '+t;
const PLANS = [
  {name:'Адаптация',desc:'2 короткие силовые после разрешения специалиста + 1 лёгкая активность. Освой разрешённые движения с большим запасом.',sets:'1–2 подхода × 8–12 комфортных повторов',effort:'Легко; оставляй большой запас.',walk:'5–10 мин спокойной ходьбы, если переносится.'},
  {name:'Ритм',desc:'2 силовые + 1 лёгкий день. Сохрани лёгкую нагрузку и добавь подход только там, где всё комфортно.',sets:'2 подхода × 8–12 повторов',effort:'Легко; не до отказа.',walk:'10–15 мин комфортной ходьбы, если переносится.'},
  {name:'Объём',desc:'2 силовые + 1 лёгкий день. При хорошем восстановлении можно начать с небольшого увеличения числа повторов.',sets:'2 подхода × 10–12 повторов',effort:'Легко или умеренно, без боли.',walk:'10–20 мин комфортной ходьбы, если переносится.'},
  {name:'Стабильность',desc:'Третья силовая только после согласования со специалистом и хорошего восстановления. Иначе оставь лёгкий день. Меняй один параметр за раз.',sets:'2–3 подхода × 8–12 повторов',effort:'Умеренно, с запасом нескольких повторений.',walk:'Комфортная ходьба; длительность выбирай по самочувствию.'}
];
const EX = {
 A:[['press','Жим в тренажёре сидя','С опорой спины; только если разрешён.'],['row','Тяга с опорой груди','Без наклонов корпуса и рывков.'],['legcurl','Сгибание ног в тренажёре','Комфортное положение и амплитуда.'],['calf','Подъём на носки сидя','Без напряжения поясницы.']],
 B:[['pulldown','Тяга верхнего блока сидя','Без прогиба или раскачивания.'],['chest','Разведение рук в тренажёре','Спина с опорой, лёгкое сопротивление.'],['legext','Разгибание ног сидя','Только в безболезненной амплитуде.'],['arms','Сгибание рук сидя с опорой','Лёгкое сопротивление, без рывков.']],
 C:[]
};
function normalize(raw){
  if(!raw||raw.version!==1||!raw.profile||!Array.isArray(raw.diary)||!Array.isArray(raw.workouts)||!Array.isArray(raw.meds))throw Error('Это не резервная копия Формы версии 1.');
  const p=raw.profile,b=blank();
  b.profile={height:num(p.height,50,250),start:num(p.start,20,500),goal:num(p.goal,20,500),medDay:Number.isInteger(p.medDay)&&p.medDay>=0&&p.medDay<=6?p.medDay:3,medDose:num(p.medDose,0.01,1000),medTime:typeof p.medTime==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.medTime)?p.medTime:'09:00',cleared:p.cleared===true,stage:Number.isInteger(p.stage)&&p.stage>=0&&p.stage<4?p.stage:0,gymSchedule:GYM_SCHEDULES.some(([v])=>v===p.gymSchedule)?p.gymSchedule:'135'};
  const seen=new Map();
  for(const x of raw.diary.slice(0,20000)){
    if(!x||!validDate(x.date))continue;
    seen.set(x.date,{date:x.date,weight:num(x.weight,20,500),waist:num(x.waist,20,300),calories:num(x.calories,0,20000),protein:num(x.protein,0,1000),steps:num(x.steps,0,200000),sleep:num(x.sleep,0,24),energy:num(x.energy,1,5),appetite:num(x.appetite,1,5),back:num(x.back,0,10),discomfort:textVal(x.discomfort,300),note:textVal(x.note)});
  }
  b.diary=[...seen.values()].sort(byDate);
  b.workouts=raw.workouts.filter(x=>x&&validDate(x.date)&&['A','B','C'].includes(x.type)).slice(0,20000).map(x=>({id:textVal(x.id,100)||id(),date:x.date,type:x.type,stage:Number.isInteger(x.stage)&&x.stage>=0&&x.stage<4?x.stage:0,walk:num(x.walk,0,600),effort:['easy','moderate','hard'].includes(x.effort)?x.effort:'hard',pain:['no','yes','unknown'].includes(x.pain)?x.pain:'unknown',note:textVal(x.note),exercises:Array.isArray(x.exercises)?x.exercises.filter(y=>y&&EX[x.type].some(e=>e[0]===y.key)&&num(y.sets,1,30)!==null&&num(y.reps,1,100)!==null).slice(0,4).map(y=>({key:y.key,sets:num(y.sets,1,30),reps:num(y.reps,1,100),kg:num(y.kg,0,500)})):[] })).sort(byDate);
  b.meds=raw.meds.filter(x=>x&&validDate(x.date)&&num(x.dose,0.01,1000)!==null).slice(0,20000).map(x=>({id:textVal(x.id,100)||id(),date:x.date,dose:num(x.dose,0.01,1000),note:textVal(x.note)})).sort(byDate);
  return b;
}
let state=blank(), storageIssue='';
try{const raw=localStorage.getItem(KEY);if(raw)state=normalize(JSON.parse(raw));}catch(e){storageIssue='Не удалось прочитать локальные данные. Если они были, восстанови резервную копию.'}
let route='home',range=30,diaryDate=today(),trainingType=null,editingMed=null,toastTimer,installPrompt=null;
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3500)}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));storageIssue='';return true;}
  catch(e){storageIssue='Не удалось сохранить данные на устройстве. Скачай резервную копию, прежде чем закрывать страницу.';toast(storageIssue);return false;}
}
function done(msg){if(save())toast(msg);render();}
function go(r){if(location.hash==='#'+r){render();window.scrollTo(0,0)}else location.hash=r}
const head=(title,sub,kicker='Личный трекер')=>`<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p class="sub">${sub}</p></div></div>`;
const tag=(s)=>`<span>${esc(s)}</span>`;
const btn=(label,action,style='secondary',more='')=>`<button type="button" class="button ${style}" data-action="${action}" ${more}>${label}</button>`;
const numberField=(name,label,value,min,max,step='1',required=false)=>`<label>${label}<input type="number" inputmode="decimal" name="${name}" value="${esc(value)}" min="${min}" max="${max}" step="${step}" ${required?'required':''} placeholder="—"></label>`;
const dateField=(name,value)=>`<label>Дата<input type="date" name="${name}" value="${esc(value)}" max="${today()}" required></label>`;
const selectField=(name,label,opts,value)=>`<label>${label}<select name="${name}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(value??'')?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const noteField=(name,label,value,placeholder='')=>`<label>${label}<textarea name="${name}" maxlength="4000" placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`;
const weights=()=>state.diary.filter(x=>x.weight!=null&&x.date<=today()).sort(byDate);
const avg=(xs)=>xs.length?xs.reduce((a,x)=>a+x.weight,0)/xs.length:null;
const between=(xs,from,to)=>xs.filter(x=>x.date>=from&&x.date<=to);
function stats(){
  const ws=weights(),last=ws.at(-1),start=state.profile.start,goal=state.profile.goal;
  const a=between(ws,shift(today(),-6),today()),b=between(ws,shift(today(),-13),shift(today(),-7));
  return {ws,last,start,goal,mean:avg(a),meanN:a.length,change:a.length>=3&&b.length>=3?avg(a)-avg(b):null,loss:last&&start!=null?start-last.weight:null,progress:last&&start!=null&&goal!=null&&goal<start?Math.max(0,Math.min(100,(start-last.weight)/(start-goal)*100)):null};
}
const metric=(label,value,hint)=>`<div class="metric"><div class="label">${label}</div><div class="value">${value}</div><div class="hint">${hint}</div></div>`;
function dueDate(){
  let d=today();while(dateObj(d).getDay()!==state.profile.medDay)d=shift(d,1);
  if(state.meds.some(x=>x.date===d)) d=shift(d,7);
  return d;
}
function targetCard(s){
  if(s.progress===null)return '';
  const step=Math.max(5,Math.ceil((s.start-s.goal)/50)*5);
  const marks=[];
  for(let m=Math.ceil(s.start/step)*step-step;m>s.goal;m-=step)marks.push(m);
  marks.push(s.goal);
  const remaining=Math.max(0,s.last.weight-s.goal);
  return `<section class="section card"><div class="section-head"><h2>Путь к цели</h2><span class="chip">${fmt(remaining)} кг до цели</span></div><div class="milestones">${marks.map((m,i)=>`<div class="milestone ${s.last.weight<=m?'reached':''}"><span>${s.last.weight<=m?'✓':'○'}</span><b>${fmt(m)}</b><small>${i===marks.length-1?'цель':'кг'}</small></div>`).join('')}</div><p class="sub">Отметки отражают последнее измерение, а не скорость снижения. У цели нет обязательного срока.</p></section>`;
}
function home(){
  const s=stats(),ready=state.profile.start!=null&&s.last;
  const lastWorkout=state.workouts.at(-1);
  const waist=state.diary.filter(x=>x.waist!=null).at(-1);
  return head('Твой прогресс',new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}),'Сегодня')+
    (!ready?`<section class="card hero"><div class="hero-main"><div><div class="eyebrow">Начнём с фактов</div><div class="big">Твоя<br>форма.</div><p class="sub">Введи начальные показатели и выбери цель. Данные не отправляются на сервер.</p></div><span class="chip">offline</span></div><div class="actions"><a href="#settings" class="button secondary">Настроить профиль →</a></div></section>`:
    `<section class="card hero"><div class="hero-main"><div><div class="eyebrow">Последний вес · ${shortDate(s.last.date)}</div><div class="big">${fmt(s.last.weight)} <span class="unit">кг</span></div><p class="sub">${s.loss>=0?'Снижение от старта: ':'Изменение от старта: '}${signed(-s.loss)} кг</p></div><span class="chip">${fmt((s.loss/s.start)*100)}% от старта</span></div>
    ${s.progress!==null?`<div class="progress" role="progressbar" aria-label="Прогресс к цели" aria-valuenow="${Math.round(s.progress)}"><div style="width:${s.progress}%"></div></div><div class="progress-label"><span>Старт ${fmt(s.start)}</span><span>${Math.round(s.progress)}%</span><span>Цель ${fmt(s.goal)}</span></div>`:'<p class="sub">Цель можно указать в профиле.</p>'}
    </section>`)+
    `<div class="actions"><button type="button" class="button" data-action="today-diary">＋ Запись дня</button><a class="button secondary" href="#workout">В тренировку ↗</a></div>
    <div class="metrics">
    ${metric('Средний вес, 7 дней',s.mean===null?'—':fmt(s.mean)+' кг',s.meanN+' замеров за неделю')}
    ${metric('Неделя к неделе',s.change===null?'—':signed(s.change)+' кг',s.change===null?'Нужно ≥3 замеров в каждой неделе':'Сравнение средних')}
    ${metric('Талия',waist?fmt(waist.waist)+' см':'—',waist?shortDate(waist.date):'Необязательно')}
    </div>
    <section class="section"><div class="card"><div class="section-head"><h2>Динамика веса</h2><div class="segments" aria-label="Период графика">${[[30,'30 д'],[90,'90 д'],[0,'Всё']].map(([n,t])=>`<button type="button" data-action="range" data-value="${n}" class="${range===n?'active':''}" aria-pressed="${range===n}">${t}</button>`).join('')}</div></div>
    <div class="chart-wrap">${s.ws.length?'<canvas id="weight-chart" role="img" aria-label="График измерений веса и скользящей средней"></canvas>':'<div class="chart-empty">График появится после первой записи веса.</div>'}</div><div class="legend"><span>Вес</span><span>Среднее за 7 дней</span></div><p class="sub">Отдельные замеры могут меняться из-за жидкости и других факторов. Ориентируйся на тенденцию, не на один день.</p></div></section>
    ${targetCard(s)}
    <section class="section split"><div class="card"><div class="inline"><div class="iconbox">↗</div><div class="grow"><h3>Движение</h3><p class="sub">${lastWorkout?'Последняя: '+shortDate(lastWorkout.date):'Пока без тренировок'} · ${PLANS[state.profile.stage].name}</p></div></div><a href="#workout" class="button secondary block" style="margin-top:14px">Программа</a></div>
    <div class="card"><div class="inline"><div class="iconbox">⊕</div><div class="grow"><h3>Препарат</h3><p class="sub">День по плану: ${shortDate(dueDate())}${state.profile.medDose!=null?' · '+fmt(state.profile.medDose)+' мг':''}</p></div></div><a href="#med" class="button secondary block" style="margin-top:14px">Журнал приёма</a></div></section>
    <section class="section notice"><strong>Если вес остановился.</strong> Сохраняй регулярные привычки, следи за средним весом, талией и самочувствием. Не урезай питание и не увеличивай дозу автоматически. Обсуди плато и переносимость с врачом.</section>`;
}
function drawChart(){
  const c=$('#weight-chart');if(!c)return;
  const bounds=c.getBoundingClientRect();const w=bounds.width,h=bounds.height,dpr=devicePixelRatio||1;
  if(!w||!h)return;c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
  const ctx=c.getContext('2d');ctx.scale(dpr,dpr);
  const ws=weights(),visible=range?between(ws,shift(today(),1-range),today()):ws;
  const p={l:42,r:12,t:13,b:30};ctx.font='11px system-ui';ctx.textBaseline='middle';
  if(!visible.length){ctx.fillStyle='#a9b8ad';ctx.textAlign='center';ctx.fillText('Нет замеров за выбранный период',w/2,h/2);return}
  const vals=visible.map(o=>o.weight);const av=visible.map(o=>avg(between(ws,shift(o.date,-6),o.date)));
  let lo=Math.floor(Math.min(...vals,...av)-0.5),hi=Math.ceil(Math.max(...vals,...av)+0.5);if(hi-lo<2)hi=lo+2;
  const start=dateObj(visible[0].date).getTime(),end=dateObj(visible.at(-1).date).getTime();
  const x=s=>start===end?(p.l+(w-p.r))/2:p.l+(dateObj(s).getTime()-start)/(end-start)*(w-p.l-p.r);
  const y=v=>p.t+(hi-v)/(hi-lo)*(h-p.t-p.b);
  for(let i=0;i<5;i++){const value=lo+(hi-lo)*i/4,yy=y(value);ctx.strokeStyle='#35443b';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.l,yy);ctx.lineTo(w-p.r,yy);ctx.stroke();ctx.fillStyle='#a9b8ad';ctx.textAlign='right';ctx.fillText(fmt(value),p.l-6,yy);}
  const line=(vs,color,width,dashed)=>{ctx.beginPath();ctx.lineWidth=width;ctx.lineJoin='round';ctx.strokeStyle=color;ctx.setLineDash(dashed?[5,4]:[]);vs.forEach((v,i)=>{const xx=x(visible[i].date),yy=y(v);i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)});ctx.stroke();ctx.setLineDash([])};
  line(vals,'#c6f47b',2.5,false);line(av,'#83d6be',1.8,true);ctx.fillStyle='#c6f47b';visible.forEach(o=>{ctx.beginPath();ctx.arc(x(o.date),y(o.weight),visible.length>40?2:3.3,0,2*Math.PI);ctx.fill()});
  ctx.fillStyle='#a9b8ad';ctx.textAlign='left';ctx.fillText(shortDate(visible[0].date),p.l,h-12);ctx.textAlign='right';if(visible.length>1)ctx.fillText(shortDate(visible.at(-1).date),w-p.r,h-12);
  c.setAttribute('aria-label','Вес: '+visible.map(x=>shortDate(x.date)+' '+fmt(x.weight)+' кг').join('; '));
}
function diary(){
  const d=state.diary.find(x=>x.date===diaryDate)||{},rating=[['','—'],[1,'1 · низко'],[2,'2'],[3,'3 · средне'],[4,'4'],[5,'5 · высоко']];
  return head('Дневник','Фиксируй то, что полезно именно тебе. Все поля, кроме даты, необязательны.')+
  `<section class="card"><div class="section-head"><h2>Запись дня</h2><span class="chip">${d.date?'Сохранена':'Новая'}</span></div><form class="form" id="diary-form">
  ${dateField('date',diaryDate)}
  <div class="fields">${numberField('weight','Вес, кг',d.weight,20,500,'0.1')}${numberField('waist','Талия, см',d.waist,20,300,'0.1')}${numberField('steps','Шаги',d.steps,0,200000)}${numberField('sleep','Сон, ч',d.sleep,0,24,'0.25')}</div>
  <div class="fields">${numberField('calories','Калории (факт)',d.calories,0,20000)}${numberField('protein','Белок, г (факт)',d.protein,0,1000)}</div>
  <div class="fields">${selectField('energy','Энергия',rating,d.energy)}${selectField('appetite','Аппетит',rating,d.appetite)}${numberField('back','Поясница, 0–10',d.back,0,10)}</div>
  <label>Дискомфорт: место, характер, после чего<input name="discomfort" type="text" maxlength="300" value="${esc(d.discomfort)}" placeholder="Например, бедро после долгого сидения"></label>
  ${noteField('note','Заметки',d.note,'Самочувствие, питание, сон, симптомы…')}
  <button class="button block" type="submit">Сохранить запись</button></form></section>
  <section class="section"><div class="section-head"><h2>История</h2><span class="muted small">${state.diary.length} записей</span></div>
  ${state.diary.length?[...state.diary].reverse().map(x=>`<div class="card history-card"><div class="history-top"><div><h3>${dateLabel(x.date)}</h3></div><div class="actions">${btn('Изм.','edit-diary','ghost small','data-id="'+x.date+'"')}${btn('×','delete-diary','ghost small','data-id="'+x.date+'" aria-label="Удалить запись"')}</div></div>
  <div class="data-tags">${[['Вес',x.weight,'кг'],['Талия',x.waist,'см'],['Шаги',x.steps,''],['Сон',x.sleep,'ч'],['Калории',x.calories,'ккал'],['Белок',x.protein,'г'],['Энергия',x.energy,'/5'],['Аппетит',x.appetite,'/5'],['Поясница',x.back,'/10']].filter(a=>a[1]!=null).map(a=>tag(a[0]+': '+fmt(a[1])+' '+a[2])).join('')}</div>${x.discomfort?`<p class="note-text">Дискомфорт: ${esc(x.discomfort)}</p>`:''}${x.note?`<p class="note-text">${esc(x.note)}</p>`:''}</div>`).join(''):'<div class="card empty">Записей пока нет.</div>'}</section>`;
}
function eligible(){
  const logs=state.workouts.filter(x=>x.stage===state.profile.stage&&x.date<=today()&&x.type!=='C'&&x.exercises.length);
  const latest=logs.slice(-2);
  return state.profile.cleared&&state.profile.stage<3&&latest.length>=2&&logs[0].date<=shift(today(),-7)&&latest[1].date<today()&&latest.every(x=>x.pain==='no'&&x.effort!=='hard')&&latest[1].date>=shift(latest[0].date,2)&&!state.workouts.some(x=>x.date>=latest[0].date&&x.pain==='yes');
}
function workout(){
  const p=state.profile,plan=PLANS[p.stage],days=gymDays(p),start=shift(today(),-((dateObj(today()).getDay()+6)%7)),last=state.workouts.filter(x=>x.type!=='C').at(-1);
  const type=p.cleared?(trainingType||(dateObj(today()).getDay()===days[1]?'C':last?.type==='A'?'B':'A')):'C';
  const weekLogs=state.workouts.filter(x=>x.date>=start&&x.date<=today());
  const recent=new Set(weekLogs.map(x=>x.date)).size;
  const strength=new Set(weekLogs.filter(x=>x.type!=='C').map(x=>x.date)).size;
  const exerciseRows=EX[type].map(([key,name,hint])=>{
    const prev=[...state.workouts].reverse().flatMap(x=>x.exercises).find(x=>x.key===key);
    return `<div class="exercise"><h3>${name}</h3><p class="sub">${hint}</p><p class="small muted">${prev?'Прошлый раз: '+fmt(prev.sets)+' × '+fmt(prev.reps)+(prev.kg==null?'':' · '+fmt(prev.kg)+' кг'):'Впиши только фактически выполненное.'}</p><div class="fields">${numberField(key+'_sets','Подходы',null,1,30)}${numberField(key+'_reps','Повторы',null,1,100)}${numberField(key+'_kg','Кг',null,0,500,'0.1')}</div></div>`
  }).join('');
  return head('Тренировки','Возвращение в зал без спешки. Прогресс — по восстановлению, а не по календарю.')+
  `<div class="notice"><strong>Поясница прежде всего.</strong> Если боль сохраняется или возвращается, обсуди нагрузки с врачом или физиотерапевтом. Это шаблон, не лечебная программа. Не выполняй упражнения, которые усиливают боль. При онемении промежности, слабости/онемении обеих ног или нарушении мочеиспускания/стула — срочная медицинская помощь.</div>
  <section class="section card"><div class="section-head"><h2>На этой неделе</h2><span class="chip">${recent} / 3 дней</span></div><div class="schedule">${days.map((day,i)=>{const d=shift(start,(day+6)%7);const logs=weekLogs.filter(x=>x.date===d);return `<div class="schedule-day ${d===today()?'today':''}"><div><span class="eyebrow">${DAYS[day]} · ${shortDate(d)}</span><h3>${logs.length?[...new Set(logs.map(x=>typeName(x.type)))].join(' · '):!p.cleared||i===1?'Лёгкая активность':'Силовая A/B по очереди'}</h3></div><span class="schedule-mark ${logs.length?'complete':''}">${logs.length?'✓':'○'}</span></div>`}).join('')}</div><p class="sub">Силовые дни: ${strength} · Активные дни: ${recent}. Расписание можно менять в профиле. Дни отдыха и пропуски — в порядке вещей.</p></section>
  <section class="section card"><div class="section-head"><h2>${plan.name}</h2><span class="chip">Этап ${p.stage+1}/4</span></div><div class="stage-grid">${PLANS.map((x,i)=>`<div class="stage ${i===p.stage?'active':i<p.stage?'done':''}"><b>${i+1}</b>${x.name}</div>`).join('')}</div><p class="stage-info">${plan.desc}</p><div class="rowline"><span class="muted small">Ориентир</span><span class="value small">${plan.sets}</span></div><div class="rowline"><span class="muted small">Интенсивность</span><span class="value small">${plan.effort}</span></div>
  <div class="actions">${btn('Назад этап','stage-back','ghost',p.stage===0?'disabled':'')}${btn('Следующий этап','stage-next','',eligible()?'':'disabled')}</div><p class="sub">Не раньше недели с первой силовой на этапе. Нужны две комфортные силовые с интервалом хотя бы 2 дня и отсутствие ухудшения на следующий день. Подтверди восстановление перед переходом.</p></section>
  ${!p.cleared?`<section class="section card"><h2>Перед началом</h2><p class="sub">Согласуй силовые упражнения и допустимый диапазон нагрузок со специалистом. Пока можно фиксировать фактическую комфортную ходьбу, если она не усиливает симптомы.</p><a class="button secondary block" href="#settings" style="margin-top:14px">Настройки допуска</a></section>`:''}
  <section class="section card"><div class="section-head"><h2>${typeName(type)}</h2><div class="segments">${(p.cleared?['A','B','C']:['C']).map(t=>`<button type="button" data-action="training-type" data-value="${t}" class="${type===t?'active':''}" aria-pressed="${type===t}">${t==='C'?'Легко':t}</button>`).join('')}</div></div>
  <p class="sub">${type==='C'?'Спокойная ходьба в удобном темпе, если переносится. Длительность по самочувствию, без цели сжечь калории.':plan.walk+' Пропусти любое не разрешённое или болезненное движение. Подходы — пример, не обязательная норма.'}</p>
  <form class="form" id="workout-form" data-type="${type}" style="margin-top:14px">${dateField('date',today())}
  <div>${exerciseRows}</div>
  ${numberField('walk','Ходьба, минут (факт)',null,0,600)}
  ${selectField('effort','Общая нагрузка',[['','Выбери'],['easy','Легко'],['moderate','Умеренно'],['hard','Тяжело']],'')}
  ${selectField('pain','Усилилась боль во время или после?',[['unknown','Не знаю / не оценил'],['no','Нет'],['yes','Да']],'unknown')}
  ${noteField('note','Заметки',null,'Самочувствие во время и после занятия…')}
  <button type="submit" class="button block">Сохранить тренировку</button></form></section>
  <section class="section"><div class="section-head"><h2>Журнал тренировок</h2><span class="muted small">${state.workouts.length} занятий</span></div>
  ${state.workouts.length?[...state.workouts].reverse().map(x=>`<div class="card history-card"><div class="history-top"><div><h3>${dateLabel(x.date)} · ${typeName(x.type)}</h3><p class="sub">${x.type==='C'?'Лёгкий день':'Этап '+(x.stage+1)} · ${x.pain==='no'?'без усиления боли':x.pain==='yes'?'боль усилилась':'боль не оценена'} · ${{easy:'легко',moderate:'умеренно',hard:'тяжело'}[x.effort]}</p></div>${btn('×','delete-workout','ghost small','data-id="'+esc(x.id)+'" aria-label="Удалить тренировку"')}</div>${x.exercises.map(y=>`<div class="rowline small"><span>${EX[x.type].find(a=>a[0]===y.key)?.[1]||''}</span><span class="value">${fmt(y.sets)} × ${fmt(y.reps)}${y.kg==null?'':' · '+fmt(y.kg)+' кг'}</span></div>`).join('')}${x.walk!=null?`<p class="sub">Ходьба: ${fmt(x.walk)} мин</p>`:''}${x.note?`<p class="note-text">${esc(x.note)}</p>`:''}</div>`).join(''):'<div class="card empty">Первая тренировка ещё впереди.</div>'}</section>`;
}
function med(){
  const p=state.profile,edit=state.meds.find(x=>x.id===editingMed),last=state.meds.at(-1),start=shift(today(),-((dateObj(today()).getDay()+6)%7));
  return head('Препарат','Личный журнал назначений и фактического применения.')+
  `<section class="card hero"><div class="hero-main"><div><div class="eyebrow">Следующая дата по плану</div><div class="big" style="font-size:clamp(34px,9vw,50px)">${shortDate(dueDate())}</div><p class="sub">${p.medDose!==null?'Записанная доза: '+fmt(p.medDose)+' мг':'Доза не указана в профиле'}</p></div><span class="chip">${DAYS[p.medDay]}</span></div></section>
  <div class="calendar">${Array.from({length:7},(_,i)=>{const d=shift(start,i);return `<div class="day ${dateObj(d).getDay()===p.medDay?'planned':''} ${d===today()?'today':''}">${DAYS[dateObj(d).getDay()]}<b>${dateObj(d).getDate()}</b>${state.meds.some(x=>x.date===d)?'✓':'&nbsp;'}</div>`}).join('')}</div>
  <div class="card"><div class="rowline"><span class="muted small">Последняя запись</span><span class="value">${last?shortDate(last.date)+' · '+fmt(last.dose)+' мг':'—'}</span></div><div class="rowline"><span class="muted small">День по назначению</span><span class="value">${DAYS_FULL[p.medDay]}</span></div><div class="actions"><a href="#settings" class="button secondary">Настройки</a>${btn('Календарь ↓','calendar','secondary')}</div><p class="sub">Файл календаря содержит еженедельное событие. Импортируй его в календарь телефона и настрой уведомления. Само PWA в фоне не гарантирует напоминаний.</p></div>
  <section class="section notice"><strong>Не меняй дозу самостоятельно.</strong> Дата в календаре информационная и не учитывает пропуски или переносы. При пропуске, побочных эффектах или сомнениях обратись к врачу/фармацевту. <a href="https://tirzetta.com/instruction/" target="_blank" rel="noopener noreferrer">Инструкция Тирзетты</a>.</section>
  <section class="section card"><div class="section-head"><h2>${edit?'Изменить запись':'Записать применение'}</h2>${edit?btn('Отмена','cancel-med','ghost small'):''}</div><form id="med-form" class="form">
  <div class="fields">${dateField('date',edit?.date||today())}${numberField('dose','Фактическая доза, мг',edit?.dose??p.medDose,0.01,1000,'0.01',true)}</div>
  ${noteField('note','Самочувствие / заметки',edit?.note,'Например, аппетит, тошнота, вопросы врачу…')}
  <button type="submit" class="button block">Сохранить запись</button></form></section>
  <section class="section"><div class="section-head"><h2>История</h2><span class="muted small">${state.meds.length} записей</span></div>
  ${state.meds.length?[...state.meds].reverse().map(x=>`<div class="card history-card"><div class="history-top"><div><h3>${dateLabel(x.date)}</h3><span class="chip" style="margin-top:7px">${fmt(x.dose)} мг</span></div><div class="actions">${btn('Изм.','edit-med','ghost small','data-id="'+esc(x.id)+'"')}${btn('×','delete-med','ghost small','data-id="'+esc(x.id)+'" aria-label="Удалить запись о препарате"')}</div></div>${x.note?`<p class="note-text">${esc(x.note)}</p>`:''}</div>`).join(''):'<div class="card empty">Записей пока нет.</div>'}</section>`;
}
function settings(){
  const p=state.profile,s=stats();
  return head('Твои настройки','Цель и исходные данные можно изменить в любой момент.')+
  `<section class="card"><h2>Показатели и цель</h2><p class="sub" style="margin-bottom:15px">Начальный вес — до начала того периода, который ты хочешь отслеживать. Укажи цель, согласованную с врачом; срок достижения не обязателен.</p>
  <form class="form" id="profile-form"><div class="fields">${numberField('height','Рост, см',p.height,50,250,'0.1')}${numberField('start','Начальный вес, кг',p.start,20,500,'0.1',true)}${numberField('goal','Целевой вес, кг',p.goal,20,500,'0.1')}${numberField('current','Вес сегодня, кг (опц.)',state.diary.find(x=>x.date===today())?.weight,20,500,'0.1')}</div>
  <h2 style="margin-top:5px">График препарата</h2><div class="fields">${selectField('medDay','День недели',DAYS_FULL.map((x,i)=>[i,x]),p.medDay)}${numberField('medDose','Назначенная доза, мг',p.medDose,0.01,1000,'0.01')}<label>Время события<input type="time" name="medTime" value="${esc(p.medTime)}" required></label></div>
  <h2 style="margin-top:5px">Тренировки</h2>${selectField('gymSchedule','3 дня в неделю',GYM_SCHEDULES,p.gymSchedule)}<label class="check"><input type="checkbox" name="cleared" ${p.cleared?'checked':''}>Специалист разрешил мне вернуться к силовым упражнениям с учётом поясницы.</label>
  <button class="button block" type="submit">Сохранить настройки</button></form></section>
  <section class="section card"><h2>Личные данные</h2><p class="sub">Данные хранятся в браузере на этом устройстве (localStorage). Они не шифруются приложением и не синхронизируются. При очистке данных сайта или смене телефона записи могут потеряться. Делай резервные копии и не публикуй их на GitHub.</p><div class="actions">${btn('Экспорт JSON ↓','export','secondary')}${btn('Импорт JSON ↑','import','secondary')}</div><input type="file" id="import-file" accept=".json,application/json" hidden><div class="actions">${btn('Удалить все данные','reset','danger')}</div></section>
  <section class="section card"><h2>Установка на телефон</h2><p class="sub">Открой сайт в Chrome на Android, выбери меню ⋮ → «Установить приложение» или «Добавить на главный экран». После первого открытия приложение кешируется для работы без сети.</p><div class="actions">${btn('Установить PWA','install','secondary')}</div><p class="sub">Версия 1.1 · без аккаунта и аналитики</p></section>
  <section class="section source"><p>Трекер не заменяет врача. Материалы: <a href="https://tirzetta.com/instruction/" target="_blank" rel="noopener noreferrer">инструкция Тирзетты</a> · <a href="https://www.mayoclinic.org/healthy-lifestyle/weight-loss/in-depth/weight-loss-plateau/art-20044615" target="_blank" rel="noopener noreferrer">Mayo Clinic о плато</a> · <a href="https://www.nhs.uk/conditions/back-pain/" target="_blank" rel="noopener noreferrer">NHS о боли в спине</a>.</p></section>`;
}
const pages={home,workout,diary,med,settings};
function render(){
  route=location.hash.slice(1);if(!pages[route])route='home';
  document.querySelectorAll('[data-tab]').forEach(a=>a.dataset.tab===route?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  main.innerHTML=(storageIssue?`<div class="notice" style="margin-bottom:15px">${esc(storageIssue)}</div>`:'')+pages[route]();
  if(route==='home')requestAnimationFrame(drawChart);
}
function bind(){
  main.addEventListener('change',e=>{
    if(e.target.matches('#diary-form [name=date]')&&validDate(e.target.value)&&e.target.value<=today()){diaryDate=e.target.value;render();}
    if(e.target.id==='import-file'&&e.target.files?.[0])importData(e.target.files[0]);
  });
  main.addEventListener('submit',e=>{
    e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),n=(k,min,max)=>num(d[k],min,max);
    if(f.id==='profile-form'){
      const start=n('start',20,500),goal=n('goal',20,500);
      if(goal!==null&&goal>=start){toast('Для снижения веса цель должна быть ниже начального веса. Можно оставить её пустой.');return;}
      const prev=state.profile;
      state.profile={...prev,height:n('height',50,250),start,goal,medDay:Number(d.medDay),medDose:n('medDose',0.01,1000),medTime:d.medTime,cleared:d.cleared==='on',gymSchedule:GYM_SCHEDULES.some(([v])=>v===d.gymSchedule)?d.gymSchedule:'135'};
      const current=n('current',20,500);
      if(current!==null){const old=state.diary.find(x=>x.date===today())||{date:today()};upsertDiary({...old,weight:current})}
      done('Настройки сохранены');go('home');
    }else if(f.id==='diary-form'){
      if(!validDate(d.date)||d.date>today())return toast('Проверь дату.');
      const entry={date:d.date,weight:n('weight',20,500),waist:n('waist',20,300),calories:n('calories',0,20000),protein:n('protein',0,1000),steps:n('steps',0,200000),sleep:n('sleep',0,24),energy:n('energy',1,5),appetite:n('appetite',1,5),back:n('back',0,10),discomfort:textVal(d.discomfort,300),note:textVal(d.note)};
      if(Object.entries(entry).every(([k,v])=>k==='date'||v===null||v===''))return toast('Добавь хотя бы один показатель или заметку.');
      upsertDiary(entry);diaryDate=d.date;done('Запись сохранена');
    }else if(f.id==='workout-form'){
      if(!state.profile.cleared&&f.dataset.type!=='C')return toast('Сначала согласуй возвращение в зал со специалистом.');
      if(!validDate(d.date)||d.date>today()||!['easy','moderate','hard'].includes(d.effort))return toast('Укажи дату и общую нагрузку.');
      const exercises=[];
      for(const [key,name] of EX[f.dataset.type]){
        const sets=n(key+'_sets',1,30),reps=n(key+'_reps',1,100),kg=n(key+'_kg',0,500);
        if(sets!==null||reps!==null||kg!==null){
          if(sets===null||reps===null)return toast('Укажи подходы и повторы: '+name);
          exercises.push({key,sets,reps,kg});
        }
      }
      const walk=n('walk',0,600);
      if(!exercises.length&&!(walk>0))return toast('Запиши хотя бы одно выполненное движение или ходьбу.');
      state.workouts.push({id:id(),date:d.date,type:f.dataset.type,stage:state.profile.stage,walk,effort:d.effort,pain:d.pain,note:textVal(d.note),exercises});state.workouts.sort(byDate);trainingType=null;
      done(d.pain==='yes'?'Записано. При усилении боли не повышай нагрузку — обсуди её со специалистом.':'Тренировка сохранена');
    }else if(f.id==='med-form'){
      if(!validDate(d.date)||d.date>today()||n('dose',0.01,1000)===null)return toast('Проверь дату и фактическую дозу.');
      if(state.meds.some(x=>x.date===d.date&&x.id!==editingMed)&&!confirm('На эту дату уже есть запись. Сохранить ещё одну фактическую запись? Это не рекомендация к повторному применению.'))return;
      const entry={id:editingMed||id(),date:d.date,dose:n('dose',0.01,1000),note:textVal(d.note)};
      state.meds=state.meds.filter(x=>x.id!==entry.id);state.meds.push(entry);state.meds.sort(byDate);editingMed=null;done('Запись сохранена');
    }
  });
  main.addEventListener('click',e=>{
    const b=e.target.closest('[data-action]');if(!b)return;
    const a=b.dataset.action,entryId=b.dataset.id;
    switch(a){
      case 'today-diary':diaryDate=today();go('diary');break;
      case 'range':range=Number(b.dataset.value);render();break;
      case 'training-type':trainingType=b.dataset.value;render();break;
      case 'edit-diary':diaryDate=entryId;render();window.scrollTo(0,0);break;
      case 'delete-diary':if(confirm('Удалить запись за '+dateLabel(entryId)+'?')){state.diary=state.diary.filter(x=>x.date!==entryId);done('Запись удалена')}break;
      case 'stage-back':if(state.profile.stage>0){state.profile.stage--;done('Этап изменён')}break;
      case 'stage-next':if(eligible()&&confirm('Подтверждаешь, что после двух последних занятий не было усиления боли, восстановление хорошее и врач не ограничил переход?')){state.profile.stage++;done('Следующий этап открыт')}break;
      case 'delete-workout':if(confirm('Удалить тренировку?')){state.workouts=state.workouts.filter(x=>x.id!==entryId);done('Тренировка удалена')}break;
      case 'edit-med':editingMed=entryId;render();$('#med-form').scrollIntoView({block:'center'});break;
      case 'cancel-med':editingMed=null;render();break;
      case 'delete-med':if(confirm('Удалить запись о препарате?')){state.meds=state.meds.filter(x=>x.id!==entryId);editingMed=null;done('Запись удалена')}break;
      case 'calendar':calendarExport();break;
      case 'export':download(JSON.stringify(state,null,2),'forma-backup-'+today()+'.json','application/json');toast('Резервная копия подготовлена');break;
      case 'import':$('#import-file').click();break;
      case 'reset':if(confirm('Удалить все данные с этого устройства? Восстановление возможно только из резервной копии.')){state=blank();diaryDate=today();editingMed=null;trainingType=null;done('Данные удалены');go('home')}break;
      case 'install':installApp();break;
    }
  });
}
function upsertDiary(entry){state.diary=state.diary.filter(x=>x.date!==entry.date);state.diary.push(entry);state.diary.sort(byDate)}
function download(content,filename,type){
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function importData(file){
  try{
    if(file.size>15*1024*1024)throw Error('Файл слишком большой.');
    const parsed=normalize(JSON.parse(await file.text()));
    if(confirm('Заменить текущие данные? В копии '+parsed.diary.length+' записей дневника, '+parsed.workouts.length+' тренировок и '+parsed.meds.length+' записей препарата.')){state=parsed;diaryDate=today();editingMed=null;trainingType=null;done('Копия восстановлена');go('home');}
  }catch(e){toast('Импорт не выполнен: '+e.message)}
}
function calendarExport(){
  const p=state.profile,day=dueDate().replaceAll('-',''),tm=p.medTime.replace(':','')+'00';
  const dt=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Forma//Personal Calendar//RU','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:forma-weekly-'+id()+'@local','DTSTAMP:'+dt,'DTSTART:'+day+'T'+tm,'DURATION:PT10M','RRULE:FREQ=WEEKLY','SUMMARY:Проверить назначение препарата','DESCRIPTION:Сверь назначение врача. Не меняй дозу самостоятельно.','BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:Проверить назначение препарата','END:VALARM','END:VEVENT','END:VCALENDAR',''];
  download(lines.join('\r\n'),'forma-calendar.ics','text/calendar;charset=utf-8');
}
async function installApp(){
  if(window.matchMedia('(display-mode: standalone)').matches){toast('Приложение уже установлено.');return;}
  if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt();await p.userChoice;$('#install-label').textContent='PWA';}
  else{toast('В Chrome: меню ⋮ → «Установить приложение» / «Добавить на главный экран».')}
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install-label').textContent='Установить'});
window.addEventListener('appinstalled',()=>{$('#install-label').textContent='PWA';installPrompt=null;toast('Установлено')});
$('#install').addEventListener('click',installApp);
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
window.addEventListener('resize',()=>{if(route==='home')drawChart()});
bind();render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline cache unavailable',e));
