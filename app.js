const KEY='trinity-v1-data';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let data=load();
let page='home', selected=today(), running=null, deferredInstall=null;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{days:{},birth:{}}}catch{return{days:{},birth:{}}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function day(){
  if(!data || typeof data!=='object') data={days:{},birth:{}};
  if(!data.days || typeof data.days!=='object') data.days={};
  const d=data.days[selected] ||= {};
  if(!Array.isArray(d.time)) d.time=[];
  if(!Array.isArray(d.meals)) d.meals=[];
  if(!Array.isArray(d.finance)) d.finance=[];
  if(!Number.isFinite(+d.japa)) d.japa=0;
  if(!Number.isFinite(+d.water)) d.water=0;
  if(d.weight==null) d.weight='';
  return d;
}
function mins(n){return Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m'}
function totalTime(){return day().time.reduce((a,x)=>a+(+x.minutes||0),0)}
function money(n){return '₹'+Number(n||0).toLocaleString('en-IN')}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(s){const el=document.getElementById('toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1900)}
function setPage(p){page=p;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===p));render()}
function section(title,kicker='DAILY PRACTICE'){return '<div class="section-head"><h2>'+title+'</h2><span class="section-kicker">'+kicker+'</span></div>'}
function home(){const d=day(),spent=totalTime(),income=d.finance.filter(x=>x.kind==='Income').reduce((a,x)=>a+x.amount,0),expense=d.finance.filter(x=>x.kind==='Expense').reduce((a,x)=>a+x.amount,0);
return '<div class="hero"><div class="section-kicker">ONE DAY AT A TIME</div><h2>Make today<br>meaningful.</h2><p>Your life is the sum of the attention you give it. Track what matters, one day at a time.</p></div>'+
'<div class="grid"><div class="card"><div class="muted">TIME INVESTED</div><div class="metric">'+mins(spent)+'</div><div class="muted">Logged today</div></div><div class="card"><div class="muted">JAPA COUNT</div><div class="metric">'+d.japa.toLocaleString('en-IN')+'</div><div class="muted">Repetitions today</div></div><div class="card"><div class="muted">WATER</div><div class="metric">'+d.water+' <small class="muted">/ 8 glasses</small></div><div class="progress"><span style="width:'+Math.min(100,d.water/8*100)+'%"></span></div></div><div class="card"><div class="muted">WEIGHT</div><div class="metric">'+(d.weight?d.weight+' kg':'—')+'</div><div class="muted">Daily check-in</div></div></div>'+
section('Today’s focus','YOUR CHECK-IN')+
'<div class="card"><div class="row"><div><div class="card-title">Daily reflection</div><div class="muted">What deserves your attention today?</div></div><span class="pill">RESET</span></div><div class="field" style="margin-top:12px"><textarea id="reflection" rows="3" placeholder="Write a thought, intention or lesson...">'+esc(d.reflection||'')+'</textarea></div><button class="primary" id="saveReflection">Save reflection</button></div>'+
section('Quick access','YOUR SYSTEM')+'<div class="grid"><button class="card secondary" data-go="time">◷ &nbsp; Log time</button><button class="card secondary" data-go="sadhana">ॐ &nbsp; Count japa</button><button class="card secondary" data-go="life">✧ &nbsp; Life tracking</button><button class="card secondary" data-go="astro">☾ &nbsp; Birth details</button></div>'}
function timePage(){const d=day();return section('Time ledger','TIME IS LIFE')+'<div class="card"><div class="muted">TOTAL TRACKED</div><div class="big-count">'+mins(totalTime())+'</div><div class="muted">Add completed sessions against the selected date.</div><div class="form-row"><div class="field"><label>Activity</label><input id="timeTask" placeholder="e.g. Deep work"></div><div class="field" style="max-width:110px"><label>Minutes</label><input id="timeMinutes" type="number" min="1" placeholder="60"></div></div><button class="primary" id="addTime">Add time entry</button></div><div class="card"><div class="card-title">Sessions</div>'+(d.time.length?d.time.map((x,i)=>'<div class="list-item"><span>'+esc(x.task)+'</span><strong>'+mins(+x.minutes)+'</strong></div>').join(''):'<div class="empty">No time entries for this date yet.</div>')+'</div>'}
function sadhana(){const d=day();return section('Sadhana','CONSISTENCY OVER INTENSITY')+'<div class="card"><div class="muted">TODAY’S JAPA</div><div class="big-count" id="japaCount">'+d.japa.toLocaleString('en-IN')+'</div><div class="muted">Repetitions recorded</div><div class="grid" style="margin-top:18px"><button class="secondary" id="add108">+108</button><button class="secondary" id="add1008">+1008</button></div><div class="form-row"><div class="field"><label>Custom count</label><input id="customJapa" type="number" min="1" placeholder="Enter repetitions"></div></div><button class="primary" id="addCustom">Add count</button></div><div class="card"><div class="card-title">Practice note</div><p class="muted">Record your mantra, duration and inner observations in the daily reflection on Home. A dedicated mantra library and session history will follow.</p></div>'}
function life(){const d=day(),inc=d.finance.filter(x=>x.kind==='Income').reduce((a,x)=>a+x.amount,0),exp=d.finance.filter(x=>x.kind==='Expense').reduce((a,x)=>a+x.amount,0);return section('Life dashboard','BODY · MONEY · FOOD')+
'<div class="card"><div class="card-title">Fitness check-in</div><div class="form-row"><div class="field"><label>Weight (kg)</label><input id="weight" type="number" step=".1" value="'+esc(d.weight)+'" placeholder="e.g. 85.5"></div><div class="field"><label>Water glasses</label><input id="water" type="number" min="0" max="30" value="'+d.water+'"></div></div><button class="primary" id="saveFitness">Save check-in</button></div>'+
'<div class="card"><div class="row"><div class="card-title">Finance today</div><span class="pill">NET '+money(inc-exp)+'</span></div><div class="muted" style="margin-top:8px">Income '+money(inc)+' · Expenses '+money(exp)+'</div><div class="form-row"><div class="field"><label>Type</label><select id="financeKind"><option>Expense</option><option>Income</option></select></div><div class="field"><label>Amount (₹)</label><input id="financeAmount" type="number" min="1" placeholder="500"></div></div><div class="field"><label>Note</label><input id="financeNote" placeholder="Groceries, salary..."></div><button class="primary" id="addFinance">Add transaction</button></div>'+
'<div class="card"><div class="card-title">Nutrition log</div><div class="form-row"><div class="field"><label>Meal / food</label><input id="mealName" placeholder="Paneer, dal, fruit..."></div><div class="field" style="max-width:100px"><label>Protein (g)</label><input id="mealProtein" type="number" min="0" placeholder="25"></div></div><button class="primary" id="addMeal">Add meal</button>'+(d.meals.length?d.meals.map(x=>'<div class="list-item"><span>'+esc(x.name)+'</span><strong>'+x.protein+'g protein</strong></div>').join(''):'<div class="empty">No meals logged yet.</div>')+'</div>'}
function astro(){const b=data.birth||{};return section('Your sky','PERSONAL ASTROLOGY')+'<div class="hero"><div class="section-kicker">NOT A GENERIC SUN SIGN</div><h2>Your chart.<br>Your timing.</h2><p>The astrology area is being prepared for birth-chart-based calculations: natal placements, Vimshottari dasha and daily transits.</p></div><div class="card"><div class="card-title">Birth details</div><p class="muted">Add or confirm your birth data. These details stay on this device.</p><div class="stack"><div class="field"><label>Date of birth</label><input id="birthDate" type="date" value="'+esc(b.date||'')+'"></div><div class="form-row"><div class="field"><label>Birth time</label><input id="birthTime" type="time" value="'+esc(b.time||'')+'"></div><div class="field"><label>Birth place</label><input id="birthPlace" value="'+esc(b.place||'')+'" placeholder="City, country"></div></div><button class="primary" id="saveBirth">Save birth details</button></div></div><div class="card"><div class="card-title">Calculation integrity</div><div class="astro-note">No daily prediction is shown yet. I won't invent planetary positions or present generic horoscope text as a personalized calculation. The next astrology phase needs a verified ephemeris and chosen ayanāṃśa / house-system settings.</div></div>'}
function render(){
  const dateInput=document.getElementById('selectedDate');
  const dayName=document.getElementById('dayName');
  const view=document.getElementById('view');
  if(!dateInput || !dayName || !view) return;
  dateInput.value=selected;
  dayName.textContent=selected===today()?'TODAY':new Date(selected+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}).toUpperCase();
  const views={home,time,sadhana,life,astro};
  try { view.innerHTML=views[page](); bind(); }
  catch(error) { console.error('TRINITY render error:',error); view.innerHTML='<div class="card"><h2>Could not load this section</h2><p class="muted">Your saved data has been preserved. Please reload TRINITY.</p><button class="primary" onclick="location.reload()">Reload app</button></div>'; }
}
function bind(){const on=(id,fn)=>{const e=document.getElementById(id);if(e)e.addEventListener('click',fn)};
on('saveReflection',()=>{day().reflection=document.getElementById('reflection').value;save();toast('Reflection saved')});
on('addTime',()=>{const task=document.getElementById('timeTask').value.trim(),minutes=+document.getElementById('timeMinutes').value;if(!task||minutes<1)return toast('Enter an activity and minutes');day().time.push({task,minutes});save();render();toast('Time entry added')});
const addJapa=n=>{day().japa+=n;save();render();toast('Japa count updated')};on('add108',()=>addJapa(108));on('add1008',()=>addJapa(1008));on('addCustom',()=>{const n=+document.getElementById('customJapa').value;if(n>0)addJapa(n);else toast('Enter a valid count')});
on('saveFitness',()=>{day().weight=document.getElementById('weight').value;day().water=Math.max(0,+document.getElementById('water').value||0);save();render();toast('Fitness check-in saved')});
on('addFinance',()=>{const amount=+document.getElementById('financeAmount').value;if(amount<=0)return toast('Enter an amount');day().finance.push({kind:document.getElementById('financeKind').value,amount,note:document.getElementById('financeNote').value});save();render();toast('Transaction saved')});
on('addMeal',()=>{const name=document.getElementById('mealName').value.trim();if(!name)return toast('Enter a meal');day().meals.push({name,protein:+document.getElementById('mealProtein').value||0});save();render();toast('Meal added')});
on('saveBirth',()=>{data.birth={date:document.getElementById('birthDate').value,time:document.getElementById('birthTime').value,place:document.getElementById('birthPlace').value};save();toast('Birth details saved locally')});
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.go)))}
let lastNavAction=0;
function handleNav(e){const b=e.target.closest('.nav-item[data-page]');if(!b)return;e.preventDefault();e.stopPropagation();const now=Date.now();if(e.type==='click'&&now-lastNavAction<600)return;lastNavAction=now;setPage(b.dataset.page)}
const nav=document.querySelector('.bottom-nav');
if(nav){nav.addEventListener('pointerup',handleNav,{passive:false});nav.addEventListener('click',handleNav);}
window.addEventListener('error',e=>{const v=document.getElementById('view');if(v)v.innerHTML='<div class="card"><h2>TRINITY encountered an error</h2><p class="muted">The app is still open, but this screen could not load. Reload to try again.</p><button class="primary" onclick="location.reload()">Reload TRINITY</button></div>';});
document.getElementById('selectedDate').addEventListener('change',e=>{selected=e.target.value||today();render()});
document.getElementById('prevDay').addEventListener('click',()=>shift(-1));document.getElementById('nextDay').addEventListener('click',()=>shift(1));
function shift(n){const d=new Date(selected+'T12:00:00');d.setDate(d.getDate()+n);selected=d.toLocaleDateString('en-CA');render()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;document.getElementById('installBtn').hidden=false});
document.getElementById('installBtn').addEventListener('click',async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
render();