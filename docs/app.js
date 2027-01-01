import * as db from './db.js';
import {getSky,getAscendant,ENGINE_INFO} from './astro-engine.js';
import {buildDailyReport,calculateVimshottari,jhoraDashaAt,matchJHoraBirth} from './jyotish-engine.js';
const $=s=>document.querySelector(s);
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromKey=k=>new Date(k+'T12:00:00');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const say=t=>$('#msg').textContent=t;
const fail=e=>say('Something went wrong: '+(e?.message||e)+'. Your saved data was not changed by this step. Reload and try again.');
let date=key(new Date()),turn=0;
const TABS=['home','tasks','time','sadhana','life','astro'];
const LATER={time:['Time','Calendar, time logging, timers, analytics and goals','2'],sadhana:['Sadhana','Japa counter, mantras, sessions and meditation journal','3'],life:['Life','Fitness, nutrition and finance','4']};
const stamp=(old,data)=>({...old,...data,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()});
function bind(form,store,rec){let r=rec;form.querySelectorAll('[name]').forEach(el=>{el.value=r?.[el.name]??el.value;
 el.oninput=()=>{r=stamp(r||{id:form.dataset.id,date:form.dataset.date},Object.fromEntries([...form.querySelectorAll('[name]')].map(x=>[x.name,x.value])));
 db.put(store,r).then(()=>say('Saved')).catch(fail)}})}
const field=(n,l,type)=>`<label>${l}${type?`<input name="${n}" type="${type}">`:`<textarea name="${n}" rows="2"></textarea>`}</label>`;
async function home(n){const [rec,list]=await Promise.all([db.get('dailyJournal',date),db.all('dailyJournal')]);if(n!==turn)return;
 const past=list.filter(r=>r.id!==date&&r.intention?.trim()).sort((a,b)=>b.id.localeCompare(a.id)).slice(0,14);
 $('#view').innerHTML=`<div class="grid"><section><div class="row"><button id="prev" aria-label="Previous day">‹</button><input id="day" type="date" value="${date}" aria-label="Selected date"><button id="next" aria-label="Next day">›</button><button id="today">Today</button></div>
 <h2>${fromKey(date).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h2><div class="dial" id="dial"><div><span id="clock"></span><small>of today elapsed: <b id="pct"></b></small></div></div></section>
 <section><h2>Journal</h2><form data-id="${date}" data-date="${date}">${field('intention','Intention')}${field('reflection','Reflection')}${field('gratitude','Gratitude')}<h2>Evening check-in</h2>${field('done','What got done')}${field('blocked','What got in the way')}${field('mood','Mood, 1 to 5','number')}${field('energy','Energy, 1 to 5','number')}</form></section>
 <section><h2>Past intentions</h2>${past.map(r=>`<p><button data-go="${r.id}">${r.id}</button> ${esc(r.intention)}</p>`).join('')||'<p class="dim">Intentions from other days will appear here.</p>'}</section>
 <section><h2>Your data</h2><p class="dim">Stored only in this browser. Clearing site data erases it, so export often. Backup files are not encrypted.</p><div class="row"><button id="export">Export backup</button><button id="import">Restore backup</button><input id="file" type="file" accept=".json,application/json" hidden></div></section></div>`;
 const must=(await db.all('task')).filter(t=>t.priority==1&&shows(t,date)&&!isDone(t,date));if(n!==turn)return;
 $('.grid').insertAdjacentHTML('afterbegin',`<section><h2>Non-negotiables left: ${must.length}</h2>${must.map(t=>`<p>${esc(t.title)}</p>`).join('')}<a style="color:var(--gold)" href="#tasks">Open tasks</a></section>`);
 bind($('form'),'dailyJournal',rec);$('form').onsubmit=e=>e.preventDefault();
 const go=k=>{if(k){date=k;render()}},step=d=>{const x=fromKey(date);x.setDate(x.getDate()+d);go(key(x))};
 $('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#today').onclick=()=>go(key(new Date()));$('#day').onchange=e=>go(e.target.value);
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{go(b.dataset.go);scrollTo(0,0)});
 $('#export').onclick=()=>backup().catch(fail);$('#import').onclick=()=>$('#file').click();$('#file').onchange=e=>restore(e.target.files[0]).catch(fail);tick()}
function tick(){if(!$('#clock'))return;const d=new Date(),p=(d.getHours()*60+d.getMinutes())/14.4;
 $('#clock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('#pct').textContent=Math.floor(p)+'%';$('#dial').style.setProperty('--p',p+'%')}
async function backup(){const data={};for(const s of (await db.stores()).filter(s=>s!=='audio'))data[s]=await db.all(s);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'trinity',schema:db.VERSION,exportedAt:new Date().toISOString(),data},null,1)],{type:'application/json'}));
 a.download=`trinity-backup-${key(new Date())}-${Date.now()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);say('Backup sent to your downloads. Check that the file is there.')}
async function restore(file){if(!file)return;const j=JSON.parse(await file.text()),known=await db.stores();
 if(j.app!=='trinity'||!j.data||j.schema>db.VERSION)throw new Error('This is not a Trinity backup that this version can read');
 const add=[],clash=[];for(const [s,rows] of Object.entries(j.data)){if(!known.includes(s)||!Array.isArray(rows))throw new Error('Backup contains unreadable section '+s);
  for(const r of rows){if(typeof r?.id!=='string')throw new Error('Backup has a record without an ID');const old=await db.get(s,r.id);
   if(!old)add.push([s,r]);else if(JSON.stringify(old)!==JSON.stringify(r))clash.push([s,r])}}
 const replace=clash.length&&confirm(`${clash.length} records differ from what is on this phone. OK replaces them with the backup versions. Cancel keeps the phone versions. Export a backup first if unsure.`);
 await db.putMany(replace?add.concat(clash):add);await render();say(`Restored: ${add.length} added, ${replace?clash.length:0} replaced.`)}
async function render(){const n=++turn,tab=TABS.includes(location.hash.slice(1))?location.hash.slice(1):'home';say('');
 $('#nav').innerHTML=TABS.map(t=>`<a href="#${t}" ${t===tab?'aria-current="page"':''}>${t[0].toUpperCase()+t.slice(1)}</a>`).join('');
 try{if(tab==='home'){await home(n);if(n===turn)await review(n)}else if(tab==='time')await time(n);else if(tab==='tasks')await tasks(n);else if(tab==='sadhana'){await sadhana(n);if(n===turn)await media(n)}else if(tab==='life'){await life(n);if(n===turn)await nutrition(n);if(n===turn)await planButton(n)}else if(tab==='astro'){await astro(n);if(n===turn){cityPicker();await jsonImport(n);if(n===turn)await chat(n);if(n===turn)await horoscope(n)}}else{const [h,w,p]=LATER[tab];$('#view').innerHTML=`<div class="grid"><section><h2>${h}</h2><p>${w} arrive in phase ${p}. Nothing is recorded here yet.</p></section></div>`}}catch(e){fail(e)}}
const CATS=['Work','Learning','Sadhana','Meditation','Exercise','Sleep','Travel','Family','Entertainment','Personal','Other'];
const dur=m=>`${Math.floor(m/60)}h ${m%60}m`,hm=d=>d.toTimeString().slice(0,5),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const sum=a=>a.reduce((t,e)=>t+e.minutes,0);
const bars=rows=>{const max=Math.max(1,...rows.map(r=>r[1]));return rows.map(([l,m])=>`<div>${esc(l)} <span class="dim">${dur(m)}</span></div><div class="bar" style="width:${m/max*100}%"></div>`).join('')||'<p class="dim">No time logged yet.</p>'};
async function time(n){const [list,run,set]=await Promise.all([db.all('timeEntry'),db.get('appSettings','timer'),db.get('appSettings','time')]);if(n!==turn)return;
 const cfg=set||{id:'time',custom:[],goal:0},cats=CATS.concat(cfg.custom),day=list.filter(e=>e.date===date).sort((a,b)=>a.start.localeCompare(b.start));
 const total=k=>sum(list.filter(e=>e.date.startsWith(k)));
 const week=[...Array(7)].map((_,i)=>{const d=fromKey(date);d.setDate(d.getDate()-6+i);return [d.toLocaleDateString(undefined,{weekday:'short',day:'numeric'}),total(key(d))]});
 let streak=0;const d=new Date();if(!total(key(d)))d.setDate(d.getDate()-1);while(total(key(d))){streak++;d.setDate(d.getDate()-1)}
 const opts=cats.map(c=>`<option>${esc(c)}</option>`).join('');
 $('#view').innerHTML=`<div class="grid"><section><h2>Timer</h2>${run?.running?`<p>${esc(run.category)}, started ${new Date(run.startedAt).toLocaleString()}</p><p class="big" id="elapsed"></p><button id="stop">Stop and save</button>`:`<p class="dim">Tap a category to start.</p><div class="row">${cats.map(c=>`<button data-start="${esc(c)}">${esc(c)}</button>`).join('')}</div>`}<div class="row"><input id="newcat" placeholder="New category" aria-label="New category" maxlength="30"><button id="addcat">Add</button></div></section>
 <section><h2>Log for a date</h2><label>Date<input id="d" type="date" value="${date}"></label><label>Category<select id="c">${opts}</select></label><div class="row"><label>Start<input id="s" type="time"></label><label>End<input id="e" type="time"></label></div><label>Activity or note<input id="t"></label><label>Planned minutes<input id="p" type="number" min="0"></label><div class="row"><button id="save">Save entry</button><button id="clear">Clear</button></div></section>
 <section><h2>${date}: ${dur(sum(day))}</h2><label>Daily goal in minutes<input id="goal" type="number" min="0" value="${cfg.goal||''}"></label>${cfg.goal?`<p>${Math.round(sum(day)/cfg.goal*100)}% of goal</p>`:''}
 ${day.map(e=>`<p>${e.start} to ${e.end}, ${esc(e.category)} (${dur(e.minutes)}${e.planned?`, planned ${dur(e.planned)}`:''}) ${esc(e.note)}<br><button data-edit="${e.id}">Edit</button> <button data-del="${e.id}">Delete</button></p>`).join('')||'<p class="dim">No entries for this date.</p>'}</section>
 <section><h2>By category that day</h2>${bars(cats.map(c=>[c,sum(day.filter(e=>e.category===c))]).filter(r=>r[1]))}</section>
 <section><h2>Seven days</h2>${bars(week)}</section>
 <section><h2>Totals</h2><p>This month: ${dur(total(date.slice(0,7)))}</p><p>This year: ${dur(total(date.slice(0,4)))}</p><p>Current streak: ${streak} days</p></section></div>`;
 const redo=()=>render().catch(fail),on=(q,f)=>document.querySelectorAll(q).forEach(b=>b.onclick=()=>Promise.resolve(f(b)).catch(fail));let editing;
 on('[data-start]',async b=>{if((await db.get('appSettings','timer'))?.running)return redo();await db.put('appSettings',{id:'timer',running:true,entryId:uid(),category:b.dataset.start,startedAt:Date.now()});await redo()});
 on('#stop',async()=>{const a=new Date(run.startedAt),z=new Date(),minutes=Math.max(1,Math.round((z-a)/60000));
  await db.putMany([['timeEntry',stamp(null,{id:run.entryId,date:key(a),category:run.category,start:hm(a),end:hm(z),minutes,note:'',planned:0})],['appSettings',{id:'timer',running:false}]]);date=key(a);await redo();say('Entry saved. Check it if the timer ran longer than you meant.')});
 on('#addcat',async()=>{const v=$('#newcat').value.trim();if(!v||cats.includes(v))return say('Enter a new category name.');await db.put('appSettings',{...cfg,custom:[...cfg.custom,v]});await redo()});
 $('#d').onchange=e=>{if(e.target.value&&!editing){date=e.target.value;redo()}};
 $('#goal').onchange=e=>db.put('appSettings',{...cfg,goal:Math.max(0,Math.round(+e.target.value)||0)}).then(redo).catch(fail);
 on('#save',async()=>{const d=$('#d').value,s=$('#s').value,e=$('#e').value;if(!d||!s||!e||s===e)return say('Enter a date and two different times.');
  const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
  await db.put('timeEntry',stamp(editing,{id:editing?.id||uid(),date:d,category:$('#c').value,start:s,end:e,minutes:(mins(e)-mins(s)+1440)%1440,note:$('#t').value.trim(),planned:Math.max(0,Math.round(+$('#p').value)||0)}));date=d;await redo();say('Entry saved.')});
 on('#clear',redo);
 on('[data-edit]',b=>{editing=day.find(e=>e.id===b.dataset.edit);for(const [q,k] of [['#d','date'],['#c','category'],['#s','start'],['#e','end'],['#t','note'],['#p','planned']])$(q).value=editing[k]||'';$('#d').scrollIntoView({block:'center'});say('Editing. Save entry to keep changes.')});
 on('[data-del]',async b=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}await db.del('timeEntry',b.dataset.del);await redo()});
 tock()}
async function tock(){const el=$('#elapsed');if(!el)return;const r=await db.get('appSettings','timer');if(!r?.running)return;const s=Math.floor((Date.now()-r.startedAt)/1000);el.textContent=[s/3600,s/60%60,s%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':')}
setInterval(()=>tock().catch(fail),1000);
const LEVEL={1:'Non-negotiable',2:'Important',3:'If time allows'};
function monday(k){const d=fromKey(k);d.setDate(d.getDate()-(d.getDay()+6)%7);return key(d)}
const period=(t,k)=>t.repeat==='daily'?k:t.repeat==='weekly'?monday(k):'x';
const isDone=(t,k)=>!!t.done?.[period(t,k)];
const shows=(t,k)=>t.repeat==='once'?!t.done?.x||t.done.x===k:period(t,k)>=period(t,t.from);
function streakOf(t){const step=t.repeat==='weekly'?7:1,d=fromKey(key(new Date()));if(!isDone(t,key(d)))d.setDate(d.getDate()-step);let s=0;while(isDone(t,key(d))){s++;d.setDate(d.getDate()-step)}return s}
async function tasks(n){const list=await db.all('task');if(n!==turn)return;const today=key(new Date());
 const row=t=>{const done=isDone(t,date),late=t.repeat==='once'&&!done&&t.due&&t.due<today;
  const info=t.repeat==='once'?(t.due?`${late?'Overdue, was due':'Due'} ${t.due}`:'No deadline'):`${t.repeat==='daily'?'Daily':'Weekly, due Sunday'}, streak ${streakOf(t)}`;
  return `<p><b style="${done?'text-decoration:line-through':''}">${esc(t.title)}</b><br><span class="dim">${info}</span><br><button data-done="${t.id}" ${date>today?'disabled':''}>${done?'Undo':'Mark done'}</button> <button data-edit="${t.id}">Edit</button> <button data-del="${t.id}">Delete</button></p>`};
 const shown=list.filter(t=>shows(t,date)).sort((a,b)=>isDone(a,date)-isDone(b,date)||(a.due||'9999').localeCompare(b.due||'9999'));
 $('#view').innerHTML=`<div class="grid"><section><h2>Add or edit a task</h2><label>Task<input id="tt" maxlength="120"></label><label>Priority<select id="tp">${Object.entries(LEVEL).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label><label>Repeats<select id="tr"><option value="once">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label><label>Deadline (one-time tasks only)<input id="td" type="date"></label><div class="row"><button id="tsave">Save task</button><button id="tclear">Clear</button></div></section>
 <section><h2>Showing ${date}</h2><input id="tday" type="date" value="${date}" aria-label="Show tasks for date"><p>${shown.filter(t=>isDone(t,date)).length} of ${shown.length} done</p></section>
 ${[1,2,3].map(p=>`<section><h2>${LEVEL[p]}</h2>${shown.filter(t=>t.priority==p).map(row).join('')||'<p class="dim">Nothing here.</p>'}</section>`).join('')}</div>`;
 let editing;const redo=()=>render(),on=(q,f)=>document.querySelectorAll(q).forEach(b=>b.onclick=()=>Promise.resolve(f(b)).catch(fail)),find=id=>list.find(t=>t.id===id);
 $('#tday').onchange=e=>{if(e.target.value){date=e.target.value;redo()}};
 on('#tsave',async()=>{const title=$('#tt').value.trim();if(!title)return say('Write the task first.');
  await db.put('task',stamp(editing,{id:editing?.id||uid(),title,priority:+$('#tp').value,repeat:$('#tr').value,due:$('#tr').value==='once'?$('#td').value:'',from:editing?.from||date,done:editing?.done||{}}));await redo();say('Task saved.')});
 on('#tclear',redo);
 on('[data-done]',async b=>{const t=find(b.dataset.done),done={...t.done},k=period(t,date);if(done[k])delete done[k];else done[k]=date;await db.put('task',stamp(t,{done}));await redo()});
 on('[data-edit]',b=>{editing=find(b.dataset.edit);$('#tt').value=editing.title;$('#tp').value=editing.priority;$('#tr').value=editing.repeat;$('#td').value=editing.due;$('#tt').scrollIntoView({block:'center'});say('Editing. Save task to keep changes.')});
 on('[data-del]',async b=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}await db.del('task',b.dataset.del);await redo()})}
async function sadhana(n){const [list,med,set]=await Promise.all([db.all('japa'),db.all('meditation'),db.get('appSettings','sadhana')]);if(n!==turn)return;
 const cfg=set||{id:'sadhana',mantras:[{name:'My mantra',target:108}],current:0},m=cfg.mantras[cfg.current]||cfg.mantras[0],today=key(new Date());
 const mine=list.filter(r=>r.mantra===m.name);// An interrupted session from a previous day must not absorb today's counts.
 let s=mine.find(r=>r.open&&r.date===today);
 const dayTotal=k=>mine.filter(r=>r.date===k).reduce((a,r)=>a+r.count,0);
 let streak=0;const d=new Date();if(!dayTotal(key(d)))d.setDate(d.getDate()-1);while(dayTotal(key(d))){streak++;d.setDate(d.getDate()-1)}
 const other=dayTotal(today)-(s?.date===today?s.count:0);
 $('#view').innerHTML=`<div class="grid"><section><h2>Japa</h2><select id="m">${cfg.mantras.map((x,i)=>`<option value="${i}" ${x===m?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button id="tap" style="width:100%;height:190px;border-radius:50%;max-width:190px;display:block;margin:12px auto;font:3rem Georgia;border:3px solid var(--gold)"></button><p id="info"></p><div class="row"><button data-add="108">+108</button><button data-add="1008">+1008</button><input id="cu" type="number" placeholder="Custom (minus corrects)"><button id="addc">Add</button><button id="end">End session</button></div></section>
 <section><h2>Mantras and targets</h2><label>Name<input id="mn"></label><label>Daily target<input id="mt" type="number" value="108"></label><button id="ms">Add or update</button><h2>History</h2><p>Streak: ${streak} days</p>${mine.sort((a,b)=>b.startedAt-a.startedAt).slice(0,10).map(r=>`<p>${r.date}: ${r.count} in ${Math.round((r.endedAt-r.startedAt)/60000)} min</p>`).join('')||'<p class="dim">No sessions yet.</p>'}</section>
 <section><h2>Meditation journal</h2>${field('before','State before')}${field('after','State after')}${field('notes','Experiences and difficulties')}<button id="med">Save meditation</button>${med.sort((a,b)=>b.id.localeCompare(a.id)).slice(0,5).map(r=>`<p>${r.date}: ${esc(r.before)} → ${esc(r.after)}<br><span class="dim">${esc(r.notes)}</span></p>`).join('')}</section></div>`;
 const show=()=>{const c=s?.count||0,t=other+(s?.date===today?c:0);$('#tap').textContent=c;$('#info').textContent=`Today ${t} of ${m.target}. Session: ${Math.floor(c/108)} malas + ${c%108}.`};
 const add=k=>{if(!k)return;const now=Date.now();s||={id:uid(),date:today,mantra:m.name,count:0,startedAt:now,open:true};s={...s,count:Math.max(0,s.count+k),endedAt:now};show();db.put('japa',stamp(s,{})).catch(fail)};
 $('#tap').onclick=()=>add(1);document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>add(+b.dataset.add));$('#addc').onclick=()=>{add(Math.round(+$('#cu').value));$('#cu').value=''};
 const keep=(st,r)=>db.put(st,r).then(render).catch(fail);
 $('#end').onclick=()=>s&&keep('japa',stamp(s,{open:false}));$('#m').onchange=e=>keep('appSettings',{...cfg,current:+e.target.value});
 $('#ms').onclick=()=>{const name=$('#mn').value.trim(),target=Math.max(1,Math.round(+$('#mt').value)||108);if(!name)return say('Enter a mantra name.');const ms=cfg.mantras.filter(x=>x.name!==name).concat({name,target});keep('appSettings',{...cfg,mantras:ms,current:ms.length-1})};
 $('#med').onclick=()=>{const v=k=>$(`[name=${k}]`).value.trim();if(!v('before')&&!v('after')&&!v('notes'))return say('Write something first.');keep('meditation',stamp(null,{id:new Date().toISOString(),date:today,before:v('before'),after:v('after'),notes:v('notes')}))};show()}
async function review(n){const w=monday(date),end=fromKey(w);end.setDate(end.getDate()+6);const inW=k=>k>=w&&k<=key(end);
 const [rec,t,j,jr,tk]=await Promise.all([db.get('weeklyReview',w),db.all('timeEntry'),db.all('japa'),db.all('dailyJournal'),db.all('task')]);if(n!==turn)return;
 const moods=jr.filter(r=>inW(r.date)&&+r.mood).map(r=>+r.mood);
 $('.grid').insertAdjacentHTML('beforeend',`<section><h2>Week of ${w}</h2><p>Time logged: ${dur(sum(t.filter(e=>inW(e.date))))}<br>Japa: ${j.filter(r=>inW(r.date)).reduce((a,r)=>a+r.count,0)}<br>Tasks completed: ${tk.reduce((a,x)=>a+Object.values(x.done||{}).filter(inW).length,0)}<br>Average mood: ${moods.length?(moods.reduce((a,b)=>a+b)/moods.length).toFixed(1):'not recorded'}</p><form id="wk" data-id="${w}" data-date="${w}">${field('worked','What worked')}${field('slipped','What slipped')}${field('change','One change for next week')}</form></section>`);
 bind($('#wk'),'weeklyReview',rec);$('#wk').onsubmit=e=>e.preventDefault()}
const SIGNS='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const NAKS='Ashwini,Bharani,Krittika,Rohini,Mrigashira,Ardra,Punarvasu,Pushya,Ashlesha,Magha,Purva Phalguni,Uttara Phalguni,Hasta,Chitra,Swati,Vishakha,Anuradha,Jyeshtha,Mula,Purva Ashadha,Uttara Ashadha,Shravana,Dhanishta,Shatabhisha,Purva Bhadrapada,Uttara Bhadrapada,Revati'.split(',');
const LORDS=[['Ketu',7],['Venus',20],['Sun',6],['Moon',10],['Mars',7],['Rahu',18],['Jupiter',16],['Saturn',19],['Mercury',17]];
const HOUSE=['self and mood','money and family speech','effort and courage','home and comfort','study and creativity','work routine and health','partnership','change and caution','learning and faith','career','gains and friends','rest and expenses'];
const norm=x=>(x%360+360)%360;
function sky(at){return getSky(at,window.Astronomy)}
function lagna(at,lat,lon){return getAscendant(at,lat,lon,window.Astronomy)}
const place=x=>`${SIGNS[Math.floor(x/30)]} ${Math.floor(x%30)}°${String(Math.floor(x*60%60)).padStart(2,'0')}′`;
function periods(start,years,first,now){let t=start;for(let i=0;i<9;i++){const [name,y]=LORDS[(first+i)%9],len=years*y/120*31557600000;if(now<t+len)return {name,i:(first+i)%9,start:t,years:years*y/120,end:t+len};t+=len}}
async function astro(n){const [rec,jh]=await Promise.all([db.get('birthProfile','owner'),db.get('appSettings','jhjson')]);if(n!==turn)return;
 $('#view').innerHTML=`<div class="grid"><section><h2>Birth details</h2><form data-id="owner">${field('birthDate','Date of birth','date')}${field('birthTime','Time of birth','time')}${field('place','Place of birth','text')}${field('lat','Latitude (north positive)','number')}${field('lon','Longitude (east positive)','number')}${field('tz','Hours ahead of UTC (India 5.5)','number')}</form><button id="calc">Calculate</button></section><section id="out"><h2>Chart</h2><p class="dim">Fill in all details and tap Calculate.</p></section></div>`;
 bind($('form'),'birthProfile',rec);$('form').onsubmit=e=>e.preventDefault();
 const calc=()=>{const v=k=>$(`[name=${k}]`).value;if(['birthDate','birthTime','lat','lon','tz'].some(k=>v(k)===''))return say('Fill date, time, latitude, longitude and UTC hours.');
  if(!window.Astronomy)return say('The astronomy library did not load. Check your connection and reload.');
  const born=new Date(Date.parse(v('birthDate')+'T'+v('birthTime')+'Z')-v('tz')*3600000),now=new Date(),natal=sky(born).p,cur=sky(now).p,asc=lagna(born,+v('lat'),+v('lon'));
  const sign=x=>Math.floor(x/30),from=(x,base)=>(sign(x)-sign(base)+12)%12+1,moon=natal.Moon,ni=Math.floor(moon/(40/3)),frac=moon/(40/3)%1;
  const calcD=calculateVimshottari(+born,moon,+now),md=calcD.md,ad=calcD.ad,pd=calcD.pd;const profile={birthDate:v('birthDate'),birthTime:v('birthTime'),lat:+v('lat'),lon:+v('lon'),tz:+v('tz')};const refD=matchJHoraBirth(jh?.data?.birth_details,profile)?jhoraDashaAt(jh?.data?.horoscope?.graha_dashas?.vimsottari,+now,+rec.tz):null;const displayD=refD||{md:md?.name,ad:ad?.name,pd:pd?.name,source:'TRINITY calculated Vimshottari (365.25-day year)'};
  const mh=from(cur.Moon,moon),ok=[1,3,6,7,10,11].includes(mh),day=x=>new Date(x).toLocaleDateString(undefined,{dateStyle:'medium'});
  $('#out').innerHTML=`<h2>Calculated chart</h2><p>Ascendant: ${place(asc)}<br>Moon: ${SIGNS[sign(moon)]}, ${NAKS[ni]} pada ${Math.floor(frac*4)+1}</p>${Object.entries(natal).map(([k,x])=>`<p>${k}: ${place(x)}, house ${from(x,asc)}</p>`).join('')}
  <h2>Vimshottari now</h2>${[['Mahadasha',displayD.md],['Antardasha',displayD.ad],['Pratyantar',displayD.pd]].map(([l,d])=>d?`<p>${l}: ${esc(d)}</p>`:'').join('')+`<p class="dim">${esc(displayD.source)}${refD&&refD.nextStart?'; next transition '+new Date(refD.nextStart).toLocaleString():''}</p>`}
  <h2>Today (traditional reading)</h2><p>The Moon is in house ${mh} from your natal Moon, a theme of ${HOUSE[mh-1]}. Tradition treats this as ${ok?'a supportive day to act':'a day to go gently and finish what is pending'}.</p><p class="dim">Astrology is a traditional practice, not a proven prediction.</p>
  <h2>Transits now</h2>${Object.entries(cur).map(([k,x])=>`<p>${k}: ${place(x)}, house ${from(x,asc)} from ascendant</p>`).join('')}<p class="dim">Positions: ${ENGINE_INFO.label}; Rahu and Ketu are mean nodes. Whole-sign houses. Check against trusted software, especially near a sign boundary.</p>`;rich(born,natal,asc,md)};
 $('#calc').onclick=()=>{try{calc()}catch(e){fail(e)}};if(rec?.lat&&rec?.birthDate)$('#calc').click()}
const CITIES='Amravati,20.93,77.75|Akola,20.70,77.00|Nagpur,21.15,79.09|Yavatmal,20.39,78.12|Wardha,20.74,78.60|Mumbai,19.08,72.88|Pune,18.52,73.86|Nashik,20.00,73.79|Chhatrapati Sambhajinagar,19.88,75.34|Nanded,19.14,77.32|Solapur,17.66,75.91|Kolhapur,16.70,74.24|Delhi,28.61,77.21|Bengaluru,12.97,77.59|Hyderabad,17.39,78.49|Chennai,13.08,80.27|Kolkata,22.57,88.36|Ahmedabad,23.02,72.57|Surat,21.17,72.83|Jaipur,26.91,75.79|Lucknow,26.85,80.95|Varanasi,25.32,82.97|Indore,22.72,75.86|Bhopal,23.26,77.41|Ujjain,23.18,75.78|Patna,25.59,85.14|Chandigarh,30.73,76.78|Kochi,9.93,76.27'.split('|').map(x=>x.split(','));
function cityPicker(){const f=$('form');f.insertAdjacentHTML('afterbegin',`<label>City in India<select id="city"><option value="">Choose, or type details below</option>${CITIES.map((c,i)=>`<option value="${i}">${c[0]}</option>`).join('')}</select></label>`);
 $('#city').onchange=e=>{const c=CITIES[e.target.value];if(!c)return;const set=(k,v)=>f.querySelector(`[name=${k}]`).value=v;set('place',c[0]);set('lat',c[1]);set('lon',c[2]);set('tz','5.5');f.querySelector('[name=lat]').oninput();$('#out').innerHTML='<p class="dim">Place changed. Tap Calculate.</p>'}}
let urls=[];
async function media(n){const [files,set]=await Promise.all([db.all('audio'),db.get('appSettings','media')]);if(n!==turn)return;
 const links=set?.links||[];urls.forEach(URL.revokeObjectURL);urls=[];const name=$('#m').selectedOptions[0].textContent;
 $('.grid').insertAdjacentHTML('beforeend',`<section><h2>Chanting audio</h2><label>Add an audio file from your phone<input id="af" type="file" accept="audio/*"></label>${files.map(a=>{const u=URL.createObjectURL(a.blob);urls.push(u);return `<p>${esc(a.name)}<br><audio controls loop src="${u}" style="width:100%"></audio><button data-rma="${a.id}">Delete</button></p>`}).join('')}<p class="dim">Audio files are not included in backups. Keep your originals.</p></section>
 <section><h2>YouTube</h2><p><a style="color:var(--gold)" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(name+' japa 108')}">Search YouTube for ${esc(name)}</a></p><label>Title<input id="yt"></label><label>Video link<input id="yu" type="url"></label><button id="ya">Save link</button>${links.map((l,i)=>`<p><a style="color:var(--gold)" target="_blank" rel="noopener" href="${esc(l.url)}">${esc(l.title)}</a> <button data-rml="${i}">Remove</button></p>`).join('')}</section>`);
 const redo=()=>render(),save=l=>db.put('appSettings',{id:'media',links:l}).then(redo).catch(fail),twice=(b,f)=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete'}else f()};
 $('#af').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>30e6)return say('Choose a file under 30 MB.');db.put('audio',{id:uid(),name:f.name,blob:f}).then(redo).catch(fail)};
 document.querySelectorAll('[data-rma]').forEach(b=>b.onclick=()=>twice(b,()=>db.del('audio',b.dataset.rma).then(redo).catch(fail)));
 $('#ya').onclick=()=>{const url=$('#yu').value.trim(),title=$('#yt').value.trim()||url;if(!/^https:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//.test(url))return say('Paste a YouTube link starting with https://');save(links.concat({title,url}))};
 document.querySelectorAll('[data-rml]').forEach(b=>b.onclick=()=>twice(b,()=>save(links.filter((_,i)=>i!=b.dataset.rml))))}
const d9=x=>Math.floor(x*9/30)%12,d10=x=>{const s=Math.floor(x/30);return (s+(s%2?8:0)+Math.floor(x%30/3))%12};
const EXALT={Sun:0,Moon:1,Mars:9,Mercury:5,Jupiter:3,Venus:11,Saturn:6},OWN={Sun:[4],Moon:[3],Mars:[0,7],Mercury:[2,5],Jupiter:[8,11],Venus:[1,6],Saturn:[9,10]};
function rich(born,natal,asc,md){const next=sky(new Date(+born+86400000)).p;
 const varga=(title,f)=>`<h2>${title}</h2><p>Ascendant: ${SIGNS[f(asc)]}</p>${Object.entries(natal).map(([k,x])=>`<p>${k}: ${SIGNS[f(x)]}, house ${(f(x)-f(asc)+12)%12+1}</p>`).join('')}`;
 const state=Object.entries(natal).map(([k,x])=>{const s=Math.floor(x/30),t=[];if(s===EXALT[k])t.push('exalted');else if(k in EXALT&&s===(EXALT[k]+6)%12)t.push('debilitated');else if(OWN[k]?.includes(s))t.push('own sign');if(!['Rahu','Ketu'].includes(k)&&norm(next[k]-x+180)<180)t.push('retrograde');return t.length?`<p>${k}: ${t.join(', ')}</p>`:''}).join('');
 let at=md?.start,list='';if(md)for(let i=0;i<9;i++){const [name,y]=LORDS[(md.i+i)%9],end=at+md.years*y/120*31557600000;list+=`<p>${md.name} / ${name}: ${new Date(at).toLocaleDateString()} to ${new Date(end).toLocaleDateString()}</p>`;at=end}
 $('#out').insertAdjacentHTML('beforeend',`${varga('D9 Navamsa',d9)}${varga('D10 Dashamsa',d10)}<h2>Dignity and retrograde</h2>${state||'<p>None to note.</p>'}<h2>Antardashas in this Mahadasha</h2>${list}`)}
async function chat(n){const [j,c]=await Promise.all([db.get('appSettings','jhora'),db.get('appSettings','chat')]);if(n!==turn)return;
 const hosted=!!window.claude;let turns=c?.turns||[];
 $('.grid').insertAdjacentHTML('beforeend',`<section><h2>Chart notes from JHora</h2><label>Paste text copied from Jagannatha Hora<textarea id="jh" rows="5"></textarea></label></section>
 <section><h2>Ask about your chart</h2><p class="dim">Sending shares your birth details, the calculated chart and pasted notes with Claude.</p>${hosted?'':'<label>Anthropic API key<input id="key" type="password" autocomplete="off"></label><p class="dim">Kept on this device and left out of backups. Use a key with a low spending limit.</p>'}<div id="log"></div><textarea id="q" rows="3" aria-label="Your question" placeholder="What does my current dasha traditionally indicate?"></textarea><div class="row"><button id="ask">Send</button><button id="wipe">Clear chat</button></div></section>`);
 $('#jh').value=j?.text||'';$('#jh').oninput=e=>db.put('appSettings',{id:'jhora',text:e.target.value.slice(0,40000)}).catch(fail);
 if($('#key')){try{$('#key').value=localStorage.getItem('trinityKey')||''}catch{}$('#key').onchange=e=>{try{localStorage.setItem('trinityKey',e.target.value.trim())}catch{}}}
 const log=$('#log'),bubble=t=>{const p=document.createElement('p');p.style.whiteSpace='pre-wrap';p.textContent=(t.role==='user'?'You: ':'Guide: ')+t.content;log.append(p);return p};turns.forEach(bubble);
 $('#wipe').onclick=()=>db.put('appSettings',{id:'chat',turns:[]}).then(render).catch(fail);
 $('#ask').onclick=async()=>{const q=$('#q').value.trim(),btn=$('#ask');if(!q)return;const key=$('#key')?.value.trim();if(!hosted&&!key)return say('Enter your API key first.');
  const birth=[...document.querySelectorAll('form [name]')].map(x=>x.name+': '+x.value).join('; ');
  const rules=`You are a Vedic astrology study companion. Today is ${new Date().toDateString()}. Use only the chart data below for positions and dates; never invent any. If data is missing or the two sources disagree, say so. Present interpretations as tradition, not certain prediction. Answer simply and briefly.\nBIRTH: ${birth}\nCALCULATED BY APP:\n${$('#out').innerText}\nIMPORTED FROM JAGANNATHAHORA.COM:\n${imported}\nPASTED FROM JHORA:\n${$('#jh').value}`;
  const msgs=turns.slice(-10).concat({role:'user',content:q});btn.disabled=true;bubble(msgs.at(-1));const out=bubble({role:'assistant',content:'Thinking...'});
  try{let text;
   if(hosted){const sample=await window.claude.use('sample');if(!sample)throw new Error('Chat is not available in this view');
    text=(await sample([{role:'user',content:rules},...msgs],{cache:false,onText:u=>out.textContent='Guide: '+u.text})).text}
   else{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:'claude-sonnet-5-6',max_tokens:4000,system:rules,messages:msgs})});
    const data=await r.json();if(!r.ok)throw new Error(data.error?.message||'Request failed ('+r.status+')');text=data.content.filter(x=>x.type==='text').map(x=>x.text).join('\n')}
   out.textContent='Guide: '+text;turns=msgs.concat({role:'assistant',content:text}).slice(-20);$('#q').value='';await db.put('appSettings',{id:'chat',turns})}
  catch(e){out.textContent='No answer: '+(e.message||e.code)}finally{btn.disabled=false}}}
let imported='';
const SECTIONS=['ayanamsa_value','nakshatra_pada','divisional_charts','graha_dashas','yogas','doshas','chara_karakas','shad_bala','ashtakavarga','graha_arudhas','planetary_states','saturn_transits'];
async function jsonImport(n){const saved=await db.get('appSettings','jhjson');if(n!==turn)return;const h=saved?.data?.horoscope;
 let cut=false;imported=h?'Birth details in file: '+JSON.stringify(saved.data.birth_details)+'\n'+SECTIONS.filter(k=>k in h).map(k=>{const s=JSON.stringify(h[k]),max=k==='divisional_charts'||k==='graha_dashas'?40000:10000;if(s.length>max)cut=true;return k+': '+s.slice(0,max)}).join('\n'):'';
 const chartRows=k=>Object.entries(h?.divisional_charts?.[k]||{}).filter(([,v])=>v?.sign).map(([p,v])=>`<p>${esc(p)}: ${esc(v.sign)} ${Number.isFinite(v.longitude)?v.longitude.toFixed(2)+'°':''}</p>`).join('');
 const b=saved?.data?.birth_details;
 $('.grid').insertAdjacentHTML('beforeend',`<section><h2>Import chart JSON</h2><input id="jf" type="file" accept=".json,application/json" aria-label="Chart JSON file">${h?`<p>Loaded for ${esc(b?.date)} ${esc(b?.time)}, ${esc(b?.place)}. Check these match your details.</p><label>Chart<select id="dc">${Object.keys(h.divisional_charts).map(k=>`<option>${esc(k)}</option>`).join('')}</select></label><div id="dcv"></div><label>Other section<select id="sec"><option value="">Choose</option>${Object.keys(h).filter(k=>k!=='divisional_charts').map(k=>`<option>${esc(k)}</option>`).join('')}</select></label><pre id="secv" style="overflow:auto;max-height:300px;white-space:pre-wrap"></pre>${cut?'<p class="dim">The chat receives a shortened copy of the larger sections.</p>':''}<button id="jr">Remove import</button>`:''}<p class="dim">Data from jagannathahora.com.</p></section>`);
 $('#jf').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const data=JSON.parse(await f.text());if(!data?.horoscope?.divisional_charts)throw new Error('This file is not a full horoscope response');await db.put('appSettings',{id:'jhjson',data});await render()}catch(x){say('Could not import: '+x.message)}};
 if(!h)return;const show=()=>$('#dcv').innerHTML=chartRows($('#dc').value);$('#dc').onchange=show;show();
 $('#sec').onchange=e=>$('#secv').textContent=e.target.value?JSON.stringify(h[e.target.value],null,1).slice(0,20000):'';
 $('#jr').onclick=()=>db.del('appSettings','jhjson').then(render).catch(fail)}
const REMEDY={Sun:['Sunday','Om Suryaya Namah','offer water at sunrise','wheat'],Moon:['Monday','Om Chandraya Namah','sit quietly for 10 minutes in the evening','rice or milk'],Mars:['Tuesday','Om Mangalaya Namah','exercise with discipline','red lentils'],Mercury:['Wednesday','Om Budhaya Namah','read or write for 15 minutes','green moong'],Jupiter:['Thursday','Om Gurave Namah','study something wise and thank a teacher','chana dal'],Venus:['Friday','Om Shukraya Namah','tidy your space and do something kind for family','curd or white sweets'],Saturn:['Saturday','Om Shanaischaraya Namah','serve someone and finish a pending duty','black sesame'],Rahu:['Saturday','Om Rahave Namah','keep one hour free of screens','food for someone in need'],Ketu:['Tuesday','Om Ketave Namah','meditate in silence','a blanket or food for someone in need']};
const inr=x=>'₹'+Math.round(x).toLocaleString('en-IN');
async function life(n){const [log,exp,set,list,b]=await Promise.all([db.all('coach'),db.all('expense'),db.get('appSettings','life'),db.all('task'),db.get('birthProfile','owner')]);if(n!==turn)return;
 const cfg=set||{id:'life',limit:180,budget:0},today=key(new Date()),c=log.find(r=>r.id===today);
 let lords=[];if(window.Astronomy&&b?.birthDate&&b.birthTime&&b.tz!==''&&b.tz!=null){const born=new Date(Date.parse(b.birthDate+'T'+b.birthTime+'Z')-b.tz*3600000),m=sky(born).p.Moon/(40/3),i=Math.floor(m)%9,md=periods(born-(m%1)*LORDS[i][1]*31557600000,120,i,Date.now()),ad=md&&periods(md.start,md.years,md.i,Date.now());lords=[md?.name,ad?.name].filter(Boolean)}
 const wd=new Date().toLocaleDateString('en-US',{weekday:'long'}),lord=lords.find(l=>REMEDY[l][0]===wd)||lords[1]||lords[0];
 const main=!c?null:+c.mood===1?'Talk to someone you trust today. If things feel unsafe or too heavy, contact a doctor or local emergency help.':+c.sleep<=2?'Protect tonight: no screens 30 minutes before an early bedtime.':+c.screen>cfg.limit?'Take one phone-free hour, with the phone in another room.':+c.energy<=2?'Drink water and walk for 10 minutes.':+c.mood<=2?'Breathe slowly for 5 minutes, then message a friend.':'Give 25 focused minutes to your most important task.';
 const r=REMEDY[lord],extra=r?`Chant ${r[1]} 108 times, or ${r[2]}. Optional giving on ${r[0]}: ${r[3]}.`:'';
 const opt=(id,l,v)=>`<label>${l}<input id="${id}" type="number" inputmode="numeric" value="${v??''}"></label>`;
 const month=exp.filter(e=>e.date.startsWith(today.slice(0,7))),spent=month.reduce((a,e)=>a+e.amount,0),now=new Date(),left=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate()+1;
 const cats=['Food','Transport','Shopping','Housing','Education','Entertainment','Health','Family','Spiritual','Other'];
 const habits=list.filter(t=>t.repeat==='daily').map(t=>{const days=[...Array(30)].map((_,i)=>{const d=fromKey(today);d.setDate(d.getDate()-i);return key(d)}).filter(k=>k>=t.from),yes=days.filter(k=>isDone(t,k)),no=days.filter(k=>k<today&&!isDone(t,k));
  const avg=ks=>{const v=ks.map(k=>+log.find(x=>x.id===k)?.mood).filter(Boolean);return v.length>=5?(v.reduce((a,x)=>a+x)/v.length).toFixed(1):null},a=avg(yes),z=avg(no);
  return `<p><b>${esc(t.title)}</b><br>${yes.length} of ${days.length} days (${days.length?Math.round(yes.length/days.length*100):0}%), streak ${streakOf(t)}<br>${days.slice(0,14).reverse().map(k=>isDone(t,k)?'●':'○').join(' ')}${a&&z?`<br><span class="dim">Mood ${a} on days done, ${z} on days missed. A pattern, not proof.</span>`:''}</p>`}).join('');
 const week=log.filter(x=>x.screen!=='').sort((a,z)=>z.id.localeCompare(a.id)).slice(0,7);
 $('#view').innerHTML=`<div class="grid"><section><h2>Daily check-in</h2>${opt('sleep','Sleep, 1 to 5',c?.sleep)}${opt('energy','Energy, 1 to 5',c?.energy)}${opt('mood','Mood, 1 to 5',c?.mood)}${opt('screen','Screen minutes today (see Digital Wellbeing)',c?.screen)}${opt('limit','Screen limit in minutes',cfg.limit)}<button id="ci">Save check-in</button>${week.length?`<p>Screen average, last ${week.length} entries: ${Math.round(week.reduce((a,x)=>a+ +x.screen,0)/week.length)} min</p>`:''}</section>
 <section><h2>Today’s remedy</h2>${main?`<p>${main}</p>`:'<p class="dim">Save a check-in to get your action.</p>'}${r?`<h2>Traditional practice</h2><p>${lords.join(' / ')} period. For ${lord}: ${extra}</p><p class="dim">Customs vary by lineage; not proven to change outcomes.</p>`:'<p class="dim">Add birth details in Astro for the traditional practice.</p>'}${c?`<button id="did">${c.did?'Done today, tap to undo':'Mark remedy done'}</button>`:''}</section>
 <section><h2>Set a practice</h2><label>Daily practice<input id="pn" value="${r?esc(r[1]+' × 108'):''}"></label><button id="pa">Add as daily task</button><h2>Habit analysis</h2>${habits||'<p class="dim">Daily tasks will be analysed here.</p>'}</section>
 <section><h2>Spending</h2>${opt('amt','Amount in ₹','')}<label>Category<select id="cat">${cats.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Note<input id="note"></label><button id="ea">Add expense</button>${opt('budget','Monthly budget',cfg.budget||'')}
 <p>This month: ${inr(spent)}${cfg.budget?`<br>${spent>cfg.budget?'Over budget by '+inr(spent-cfg.budget):inr(cfg.budget-spent)+' left, about '+inr((cfg.budget-spent)/left)+' a day'}`:''}</p>${cats.map(x=>[x,month.filter(e=>e.category===x).reduce((a,e)=>a+e.amount,0)]).filter(x=>x[1]).map(([x,v])=>`<div>${x} <span class="dim">${inr(v)}</span></div><div class="bar" style="width:${v/spent*100}%"></div>`).join('')}
 ${month.sort((a,z)=>z.date.localeCompare(a.date)).slice(0,15).map(e=>`<p>${e.date} ${e.category} ${inr(e.amount)} ${esc(e.note)} <button data-x="${e.id}">Delete</button></p>`).join('')}</section></div>`;
 const keep=(s,v)=>db.put(s,v).then(render).catch(fail);
 $('#ci').onclick=()=>{const v=i=>$('#'+i).value;if(['sleep','energy','mood'].some(i=>!(+v(i)>=1&&+v(i)<=5)))return say('Rate sleep, energy and mood from 1 to 5.');keep('coach',stamp(c,{id:today,date:today,sleep:+v('sleep'),energy:+v('energy'),mood:+v('mood'),screen:v('screen')}))};
 $('#limit').onchange=e=>keep('appSettings',{...cfg,limit:+e.target.value||180});$('#budget').onchange=e=>keep('appSettings',{...cfg,budget:Math.max(0,+e.target.value||0)});
 if($('#did'))$('#did').onclick=()=>keep('coach',stamp(c,{did:!c.did}));
 $('#pa').onclick=()=>{const title=$('#pn').value.trim();if(!title)return say('Name the practice.');if(list.some(t=>t.title===title&&t.repeat==='daily'))return say('That practice is already set.');keep('task',stamp(null,{id:uid(),title,priority:2,repeat:'daily',due:'',from:today,done:{}}))};
 $('#ea').onclick=()=>{const amount=+$('#amt').value;if(!(amount>0))return say('Enter an amount above zero.');keep('expense',stamp(null,{id:uid(),date:today,amount,category:$('#cat').value,note:$('#note').value.trim()}))};
 document.querySelectorAll('[data-x]').forEach(x=>x.onclick=()=>{if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Tap again to delete'}else db.del('expense',x.dataset.x).then(render).catch(fail)})}
const NUT=[['kcal','Calories'],['protein','Protein (g)'],['carbs','Carbs (g)'],['fat','Fat (g)'],['fibre','Fibre (g)']];
async function nutrition(n){const [all,saved]=await Promise.all([db.all('meal'),db.get('appSettings','foods')]);if(n!==turn)return;
 const foods=saved?.items||[],day=all.filter(m=>m.date===date),meals=day.filter(m=>m.type!=='Water'),water=day.reduce((a,m)=>a+(m.water||0),0),tot=(l,k)=>Math.round(l.reduce((a,m)=>a+(m[k]||0),0)*10)/10;
 const from=fromKey(date);from.setDate(from.getDate()-6);const wk=all.filter(m=>m.type!=='Water'&&m.date>=key(from)&&m.date<=date),logged=new Set(wk.map(m=>m.date)).size;
 const g=NUT.slice(1,4).map(([k])=>tot(meals,k)*(k==='fat'?9:4)),gs=g[0]+g[1]+g[2];
 $('.grid').insertAdjacentHTML('beforeend',`<section><h2>Food and water</h2><label>Date<input id="fd" type="date" value="${date}"></label><label>Saved food<select id="fs"><option value="">New food</option>${foods.map((f,i)=>`<option value="${i}">${esc(f.name)}</option>`).join('')}</select></label><label>Meal<select id="ft">${['Breakfast','Lunch','Dinner','Snack','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Food<input id="fn"></label><label>Quantity<input id="fq" placeholder="1 bowl"></label>${NUT.map(([k,l])=>`<label>${l}<input id="f_${k}" type="number" min="0" inputmode="decimal"></label>`).join('')}<label><input id="fk" type="checkbox" style="width:auto"> Save this food for reuse</label><button id="fa">Add food</button><p class="dim">Numbers are your estimates unless copied from a food label. Blank counts as zero.</p></section>
 <section><h2>${date}</h2><p>Water: ${water} ml</p><div class="row"><button data-w="250">+250 ml</button><button data-w="500">+500 ml</button></div><p>${NUT.map(([k,l])=>`${l}: ${tot(meals,k)}`).join('<br>')}</p>${gs?`<p>Energy split: protein ${Math.round(g[0]/gs*100)}%, carbs ${Math.round(g[1]/gs*100)}%, fat ${Math.round(g[2]/gs*100)}%</p>`:''}
 ${day.map(m=>`<p>${m.type==='Water'?`Water ${m.water} ml`:`${esc(m.type)}: ${esc(m.name)} ${esc(m.qty)}, ${m.kcal} cal, ${m.protein} g protein`} <button data-m="${m.id}">Delete</button></p>`).join('')}
 <h2>Seven days</h2><p>Food logged on ${logged} of 7 days.${logged?`<br>Average per logged day: ${Math.round(tot(wk,'kcal')/logged)} cal, ${Math.round(tot(wk,'protein')/logged)} g protein`:''}</p></section>`);
 const keep=(s,v)=>db.put(s,v).then(render).catch(fail);
 $('#fd').onchange=e=>{if(e.target.value){date=e.target.value;render()}};
 $('#fs').onchange=e=>{const f=foods[e.target.value];if(!f)return;$('#fn').value=f.name;$('#fq').value=f.qty;NUT.forEach(([k])=>$('#f_'+k).value=f[k])};
 document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>keep('meal',stamp(null,{id:uid(),date,type:'Water',water:+b.dataset.w})));
 $('#fa').onclick=async()=>{const name=$('#fn').value.trim();if(!name)return say('Enter the food name.');const f={name,qty:$('#fq').value.trim()};for(const [k] of NUT){f[k]=+$('#f_'+k).value||0;if(f[k]<0)return say('Values cannot be negative.')}
  try{if($('#fk').checked)await db.put('appSettings',{id:'foods',items:foods.filter(x=>x.name!==name).concat(f)});await db.put('meal',stamp(null,{id:uid(),date,type:$('#ft').value,...f}));await render()}catch(e){fail(e)}};
 document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete'}else db.del('meal',b.dataset.m).then(render).catch(fail)})}
const PLAN=['Soya 30–40 g dry weight','Sprouts 1 bowl, steamed','Cucumber 1','Paneer 50–75 g','Yoga 15–20 minutes','Walk 30 minutes'];
async function planButton(n){const list=await db.all('task');if(n!==turn)return;const miss=PLAN.filter(p=>!list.some(t=>t.title===p&&t.repeat==='daily'));
 $('.grid').insertAdjacentHTML('afterbegin',`<section><h2>My daily food and movement</h2><p>${PLAN.join('<br>')}</p>${miss.length?'<button id="plan">Add to my daily tasks</button>':'<p class="dim">Added. Tick them off in Tasks.</p>'}</section>`);
 if(miss.length)$('#plan').onclick=()=>db.putMany(miss.map((title,i)=>['task',stamp(null,{id:uid()+i,title,priority:2,repeat:'daily',due:'',from:key(new Date()),done:{}})])).then(render).catch(fail)}
async function horoscope(n){
 const [b,saved]=await Promise.all([db.get('birthProfile','owner'),db.get('appSettings','jhjson')]);if(n!==turn)return;
 const top=h=>$('.grid').insertAdjacentHTML('afterbegin',`<section><h2>Your personalised Jyotish analysis</h2>${h}</section>`);
 if(!window.Astronomy||!b?.birthDate||!b.birthTime||[b.lat,b.lon,b.tz].some(v=>v===''||v==null))
  return top('<p class="dim">Complete birth details in Astro, then calculate your chart.</p>');
 const born=new Date(Date.parse(b.birthDate+'T'+b.birthTime+'Z')-b.tz*3600000),at=new Date(),natal=sky(born).p,transits=sky(at).p,ascendant=lagna(born,+b.lat,+b.lon);
 const importedBirth=saved?.data?.birth_details,matched=matchJHoraBirth(importedBirth,b);
 const jhD=matched?jhoraDashaAt(saved?.data?.horoscope?.graha_dashas?.vimsottari,+at,+b.tz):null;
 const calcD=calculateVimshottari(+born,natal.Moon,+at);
 const dasha=jhD||{md:calcD.md?.name,ad:calcD.ad?.name,pd:calcD.pd?.name,source:'TRINITY calculated Vimshottari (365.25-day year)',start:calcD.pd?.start,end:calcD.pd?.end};
 const report=buildDailyReport({natal,ascendant,transits,at:+at,timezone:+b.tz,dasha,Astronomy:window.Astronomy,reference:matched?saved.data.horoscope:null});
 const dateText=at.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const dashaLine=['md','ad','pd'].map((k,i)=>dasha[k]?`<b>${['Mahadasha','Antardasha','Pratyantar'][i]}:</b> ${esc(dasha[k])}`:'').filter(Boolean).join(' · ');
 const next=dasha.nextStart?`Next dasha transition: ${new Date(dasha.nextStart).toLocaleString()}`:dasha.end?`Calculated period boundary: ${new Date(dasha.end).toLocaleString()}`:'';
 const p=report.panchanga;
 const areas=report.areas.map(a=>`<article class="astro-area"><h3>${esc(a.name)} — ${esc(a.status)}</h3><p>${esc(a.action)}</p><details><summary>Why the engine says this</summary><ul>${a.reasons.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>No strong rule trigger was found.</li>'}</ul></details></article>`).join('');
 const natalRows=Object.entries(report.natal.planets).map(([name,x])=>`<tr><td>${esc(name)}</td><td>${esc(x.sign)}</td><td>${x.house}</td><td>${esc(x.dignity)}</td><td>${esc(x.functional.role)}</td><td>${x.retrograde?'Retrograde':'Direct'}${x.combust?', combust':''}</td><td>${x.aspects.map(a=>a.house).join(', ')}</td><td>${esc(x.navamsaSign)}${x.vargottama?' (Vargottama)':''}</td><td>${x.shadBala?.ratio?.toFixed(2)??'—'}</td></tr>`).join('');
 const transitRows=report.transits.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.sign)} ${Math.floor(x.longitude%30)}°</td><td>${x.houseFromLagna}</td><td>${x.houseFromMoon}</td><td>${report.natal.samudhayaAshtakavarga?.[Math.floor(x.longitude/30)]??'—'}</td></tr>`).join('');
 const contactRows=report.closeContacts.map(x=>`<li>${esc(x.transit)} transit ${esc(x.type)} natal ${esc(x.natal)} (orb ${x.orb}°)</li>`).join('');
 const conjunctions=report.natal.conjunctions.map(x=>`<li>${esc(x.a)} conjunct ${esc(x.b)} (${x.orb}°)</li>`).join('');
 const lordRows=report.natal.houseLords.map(x=>`<li>House ${x.house} (${esc(x.sign)}) → ${esc(x.lord)}</li>`).join('');
 const yogaRows=report.natal.yogas.map(x=>`<li><b>${esc(x.name)}</b> (${esc(x.varga)}): ${esc(x.rule)}</li>`).join('');
 const doshaRows=report.natal.doshas.map(x=>`<li><b>${esc(x.name)}:</b> ${esc(x.summary.slice(0,280))}</li>`).join('');
 const bhavaRows=(report.natal.bhavaBala||[]).map((x,i)=>`<li>House ${i+1}: ${Number.isFinite(x.ratio)?x.ratio.toFixed(2):'—'} strength ratio</li>`).join('');
 const d9Rows=Object.entries(report.natal.divisional.D9||{}).filter(([k])=>k!=='Ascendant').map(([k,v])=>`<li>${esc(k)}: ${esc(v.sign||'')}</li>`).join('');
 const d10Rows=Object.entries(report.natal.divisional.D10||{}).filter(([k])=>k!=='Ascendant').map(([k,v])=>`<li>${esc(k)}: ${esc(v.sign||'')}</li>`).join('');
 top(`<p class="dim">${esc(dateText)} · ${esc(ENGINE_INFO.label)}</p>
 <h3>Central theme: ${esc(report.centralTheme)}</h3>
 <p><b>Running periods:</b> ${dashaLine||'Unavailable'}<br><span class="dim">${esc(dasha.source||'Calculated from natal Moon')}${next?' · '+esc(next):''}</span></p>
 ${matched?'<p class="dim">JHora reference matched to your saved birth profile. Vimshottari start boundaries below come from the imported JHora sequence.</p>':saved?'<p class="dim">The imported JHora chart does not match the current saved birth profile, so it was not used for dasha timing.</p>':'<p class="dim">Import a matching JHora JSON to calibrate dasha boundaries. The local calculation remains an approximation.</p>'}
 <h3>Today's Panchanga snapshot</h3><p>Vara: ${esc(p.vara)} · Tithi: ${esc(p.tithi)}<br>Nakshatra: ${esc(p.nakshatra)} pada ${p.pada}<br>Yoga: ${esc(p.yoga)} · Karana: ${esc(p.karana)}</p><p class="dim">${esc(p.note)}</p>
 <h3>Moon today</h3><p>${esc(report.moon.sign)} · house ${report.moon.houseFromLagna} from Lagna and house ${report.moon.houseFromNatalMoon} from natal Moon.</p>
 <h3>Daily synthesis by life area</h3>${areas}
 <h3>Shad Ripu observation</h3><p><b>${esc(report.reflection.ripu)} — ${esc(report.reflection.theme)}</b><br>${esc(report.reflection.question)}</p><p class="dim">This is a contemplative prompt associated with the strongest active dasha lord, not a diagnosis or claim about your personality.</p>
 <details><summary>Transit positions and houses</summary><div style="overflow:auto"><table><thead><tr><th>Graha</th><th>Transit</th><th>From Lagna</th><th>From Moon</th><th>SAV bindus</th></tr></thead><tbody>${transitRows}</tbody></table></div></details>
 <details><summary>Natal strength, lordship and condition</summary><div style="overflow:auto"><table><thead><tr><th>Graha</th><th>Sign</th><th>House</th><th>Dignity</th><th>Functional role</th><th>Motion/combustion</th><th>Aspect houses</th><th>D9 sign</th><th>Shadbala ratio</th></tr></thead><tbody>${natalRows}</tbody></table></div></details>
 <details><summary>House lordships</summary><ul>${lordRows}</ul></details>
 <details><summary>JHora strength, Bhava Bala and Ashtakavarga</summary><p>Shadbala ratios are shown beside each natal graha. A ratio above 1.00 meets the imported required strength; below 1.00 is below that threshold. Transit SAV bindus are shown in the transit table.</p><ul>${bhavaRows}</ul></details>
 <details><summary>Imported JHora yogas</summary><p>${report.natal.yogaSummary?`Yogas found: ${report.natal.yogaSummary.total_yogas_found} of ${report.natal.yogaSummary.total_yogas_possible}; Raja yogas: ${report.natal.yogaSummary.total_raja_yogas_found}.`:'No matching JHora yoga reference loaded.'}</p><ul>${yogaRows||'<li>No imported yoga list.</li>'}</ul></details>
 <details><summary>Imported JHora dosha notes</summary><ul>${doshaRows||'<li>No matching JHora dosha reference loaded.</li>'}</ul></details>
 <details><summary>Imported divisional charts</summary><h4>D9 Navamsa</h4><ul>${d9Rows||'<li>No imported D9 data.</li>'}</ul><h4>D10 Dashamsa</h4><ul>${d10Rows||'<li>No imported D10 data.</li>'}</ul></details>
 <details><summary>Natal conjunctions</summary><ul>${conjunctions||'<li>No conjunctions within the engine 8° orb.</li>'}</ul></details>
 <details><summary>Close transit-to-natal contacts</summary><ul>${contactRows||'<li>No close contacts within the selected orbs.</li>'}</ul></details>
 <p class="dim">Method: whole-sign houses; Parashari 7th aspects plus Mars 4th/8th, Jupiter 5th/9th and Saturn 3rd/10th are exposed in natal structure. Daily scoring is a transparent heuristic combining dasha lordship/dignity and transit house contacts; it is not a classical bala calculation or a guaranteed prediction. Panchanga is an instant snapshot, not a sunrise-corrected local almanac.</p>
 <button id="deep">Ask the chart guide to explain this analysis</button>`);
 $('#deep').onclick=()=>{if(!$('#q'))return;$('#q').value="Explain today's TRINITY Jyotish analysis in depth. Separate calculated facts from traditional interpretation, and connect the active Mahadasha, Antardasha, Pratyantar, natal placements, transits and Shad Ripu reflection.";$('#q').scrollIntoView({block:'center'});$('#ask').click()};
}
addEventListener('hashchange',render);setInterval(tick,15000);render();
navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>say('Offline mode needs the app to be served over HTTPS.'));
