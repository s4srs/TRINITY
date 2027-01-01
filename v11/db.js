const NAME='trinity';
// Add new schema steps to the END. Never edit or remove a released step.
const MIGRATIONS=[db=>{for(const s of ['dailyJournal','userProfile','birthProfile','appSettings'])db.createObjectStore(s,{keyPath:'id'})},
 db=>db.createObjectStore('timeEntry',{keyPath:'id'}),
 db=>db.createObjectStore('task',{keyPath:'id'}),
 db=>{for(const s of ['japa','meditation','weeklyReview'])db.createObjectStore(s,{keyPath:'id'})},
 db=>db.createObjectStore('audio',{keyPath:'id'}),
 db=>{for(const s of ['coach','expense'])db.createObjectStore(s,{keyPath:'id'})},
 db=>db.createObjectStore('meal',{keyPath:'id'})];
export const VERSION=MIGRATIONS.length;
let opening;
function open(){return opening||=new Promise((ok,no)=>{const r=indexedDB.open(NAME,VERSION);
 r.onupgradeneeded=e=>{for(let v=e.oldVersion;v<VERSION;v++)MIGRATIONS[v](r.result,r.transaction)};
 r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();location.reload()};ok(r.result)};
 r.onerror=()=>{opening=null;no(r.error)};r.onblocked=()=>{opening=null;no(new Error('Close other Trinity tabs and reload.'))}})}
async function run(stores,mode,fn){const db=await open();return new Promise((ok,no)=>{const t=db.transaction(stores,mode),out=fn(t);
 t.oncomplete=()=>ok(out?.result);t.onabort=t.onerror=()=>no(t.error)})}
export const get=(s,id)=>run(s,'readonly',t=>t.objectStore(s).get(id));
export const all=s=>run(s,'readonly',t=>t.objectStore(s).getAll());
export const put=(s,rec)=>run(s,'readwrite',t=>{t.objectStore(s).put(rec)});
export const del=(s,id)=>run(s,'readwrite',t=>{t.objectStore(s).delete(id)});
export async function stores(){return [...(await open()).objectStoreNames]}
export async function putMany(items){if(!items.length)return;await run([...new Set(items.map(i=>i[0]))],'readwrite',t=>{for(const [s,r] of items)t.objectStore(s).put(r)})}
