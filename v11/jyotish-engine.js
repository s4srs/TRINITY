// TRINITY Jyotish interpretation engine.
// Deterministic traditional rule layer; astronomy positions are supplied by astro-engine.js.
// This is an explicitly heuristic Parashari-style synthesis, not a certainty engine.
export const VIMSHOTTARI = Object.freeze([
  ['Ketu',7],['Venus',20],['Sun',6],['Moon',10],['Mars',7],
  ['Rahu',18],['Jupiter',16],['Saturn',19],['Mercury',17]
]);
export const SIGNS = Object.freeze(['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']);
export const NAKSHATRAS = Object.freeze(['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati']);
const SIGN_LORDS=['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const EXALT={Sun:0,Moon:1,Mars:9,Mercury:5,Jupiter:3,Venus:11,Saturn:6};
const OWN={Sun:[4],Moon:[3],Mars:[0,7],Mercury:[2,5],Jupiter:[8,11],Venus:[1,6],Saturn:[9,10]};
const COMBUST={Moon:12,Mars:17,Mercury:14,Jupiter:11,Venus:10,Saturn:15};
const YOGAS=['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyana','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const TITHIS=['Pratipada','Dvitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima'];
const KARANAS=['Bava','Balava','Kaulava','Taitila','Garaja','Vanija','Vishti'];
const norm=x=>(x%360+360)%360;
const sign=x=>Math.floor(norm(x)/30);
const house=(x,base)=>(sign(x)-sign(base)+12)%12+1;
const angle=(a,b)=>Math.abs(((a-b+540)%360)-180);
const dateMs=365.25*86400000;
const canonical=x=>({Raagu:'Rahu',Kethu:'Ketu'}[x]||x);
function nestedPeriod(start,years,first,now){
  let t=start;
  for(let n=0;n<9;n++){
    const i=(first+n)%9,[name,span]=VIMSHOTTARI[i],end=t+years*span/120*dateMs;
    if(now>=t&&now<end)return {name,index:i,start:t,end,years:years*span/120};
    t=end;
  }
  return null;
}
export function calculateVimshottari(birthMs,moonLongitude,now=Date.now()){
  const n=norm(moonLongitude)/(360/27),nak=Math.floor(n),fraction=n-nak,first=nak%9;
  const [firstLord,firstYears]=VIMSHOTTARI[first],start=birthMs-fraction*firstYears*dateMs;
  const md=nestedPeriod(start,120,first,now);
  if(!md)return {md:null,ad:null,pd:null,nakshatra:NAKSHATRAS[nak],pada:Math.floor(fraction*4)+1};
  const ad=nestedPeriod(md.start,md.years,md.index,now);
  const pd=ad&&nestedPeriod(ad.start,ad.years,ad.index,now);
  return {md,ad,pd,nakshatra:NAKSHATRAS[nak],pada:Math.floor(fraction*4)+1};
}
function parseLocalTimestamp(s,tz){
  const m=String(s||'').match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)$/);
  if(!m)return NaN;
  return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])-(Number(tz)||0)*3600000;
}
export function jhoraDashaAt(rows,now=Date.now(),timezone=5.5){
  if(!Array.isArray(rows)||!rows.length)return null;
  const seq=rows.map(r=>({label:String(r?.[0]||''),start:parseLocalTimestamp(r?.[1],timezone)}))
    .filter(r=>Number.isFinite(r.start)).sort((a,b)=>a.start-b.start);
  let i=-1;for(let n=0;n<seq.length;n++){if(seq[n].start<=now)i=n;else break;}
  if(i<0)return null;
  const parts=seq[i].label.split('-').map(canonical),next=seq[i+1];
  return {source:'Jagannatha Hora imported Vimshottari sequence',label:seq[i].label,
    md:parts[0],ad:parts[1],pd:parts[2],start:seq[i].start,end:next?.start??null,
    nextLabel:next?.label??null,nextStart:next?.start??null};
}
export function matchJHoraBirth(birth,profile){
  if(!birth||!profile)return false;
  const close=(a,b,t)=>Number.isFinite(+a)&&Number.isFinite(+b)&&Math.abs(+a-+b)<=t;
  return birth.date===profile.birthDate&&String(birth.time||'').slice(0,5)===String(profile.birthTime||'').slice(0,5)&&
    close(birth.latitude,profile.lat,.02)&&close(birth.longitude,profile.lon,.02)&&close(birth.timezone,profile.tz,.01);
}
function dignity(name,lon){
  const s=sign(lon),e=EXALT[name];
  if(e!=null&&s===e)return 'exalted';
  if(e!=null&&s===(e+6)%12)return 'debilitated';
  if(OWN[name]?.includes(s))return 'own sign';
  return 'ordinary';
}
function naturalAspects(name){
  const a=[7];
  if(name==='Mars')a.push(4,8);
  if(name==='Jupiter')a.push(5,9);
  if(name==='Saturn')a.push(3,10);
  return a;
}
function functionalRole(name,ascSign){
  const owned=SIGN_LORDS.map((l,i)=>l===name?i+1:null).filter(Boolean);
  const kendra=owned.filter(h=>[1,4,7,10].includes(h)),trikona=owned.filter(h=>[1,5,9].includes(h)),dusthana=owned.filter(h=>[6,8,12].includes(h));
  const upachaya=owned.filter(h=>[3,6,10,11].includes(h));
  let role='mixed';
  if(trikona.length||name===SIGN_LORDS[ascSign])role='functional benefic tendency';
  if(dusthana.length&&!trikona.length)role='functional challenging tendency';
  if(owned.includes(7)||owned.includes(2))role+='; maraka house lordship';
  return {owned,kendra,trikona,dusthana,upachaya,role};
}
function speed(Astronomy,name,at){
  if(['Rahu','Ketu'].includes(name))return -1;
  try{
    const a=new Date(+at-43200000),b=new Date(+at+43200000);
    const x=Astronomy.Ecliptic(Astronomy.GeoVector(name,a,true)).elon;
    const y=Astronomy.Ecliptic(Astronomy.GeoVector(name,b,true)).elon;
    return ((y-x+540)%360-180);
  }catch{return null}
}
const SHAD_ORDER=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
function referenceData(reference){
  if(!reference)return null;
  const totals=reference.shad_bala?.[7],ratios=reference.shad_bala?.[8],required=reference.shad_bala_required;
  const shad={};
  SHAD_ORDER.forEach((p,i)=>{if(Number.isFinite(+totals?.[i]))shad[p]={rupas:+totals[i],ratio:Number.isFinite(+ratios?.[i])?+ratios[i]:null,required:Number.isFinite(+required?.[i])?+required[i]:null}});
  const bhava=(reference.bhava_bala||[]).map(v=>{
    const nums=String(v).match(/-?\d+(?:\.\d+)?/g)||[];
    return {total:+nums[0],rupas:+nums[1],ratio:+nums[2]};
  });
  const sav=reference.ashtakavarga?.samudhaya_ashtaka_varga||null;
  const yogaValues=Object.values(reference.yogas?.yoga_list||{}).filter(Array.isArray);
  const yogas=yogaValues.map(v=>({varga:String(v[0]||''),name:String(v[1]||''),rule:String(v[2]||''),description:String(v[3]||'')})).filter(v=>v.name);
  const doshas=Object.entries(reference.doshas||{}).map(([name,html])=>({name,summary:String(html||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()}));
  const states=reference.planetary_states||{};
  const d9=reference.divisional_charts?.['D-9_navamsa']||{};
  const d10=reference.divisional_charts?.['D-10_dasamsa']||{};
  return {shad,bhava,sav:Array.isArray(sav)?sav.map(Number):null,yogas,doshas,states,
    divisional:{D9:d9,D10:d10},yogaSummary:reference.yogas?.summary||null};
}
export function enrichChart(natal,ascendant,at,Astronomy,reference){
  const planets={},ref=referenceData(reference);
  for(const [name,lon] of Object.entries(natal)){
    const s=sign(lon),sp=speed(Astronomy,name,at),sun=natal.Sun,sep=sun==null?999:angle(lon,sun),isSun=name==='Sun';
    const d9=ref?.divisional?.D9?.[name]?.sign||SIGNS[Math.floor(norm(lon)*9/30)%12];
    const states=ref?.states||{},listed=(key)=>Array.isArray(states[key])&&states[key].map(canonical).includes(name);
    const jhDignity=listed('exalted_planets')?'exalted':listed('debilitated_planets')?'debilitated':listed('own_sign_planets')?'own sign':listed('friend_sign_planets')?'friend sign':listed('enemy_sign_planets')?'enemy sign':null;
    const combust=ref?.states?listed('combusted_planets'):(!isSun&&COMBUST[name]!=null&&sep<COMBUST[name]);
    const retrograde=ref?.states&&!['Rahu','Ketu'].includes(name)?listed('retrograde_planets'):(sp==null?null:sp<0);
    planets[name]={longitude:lon,sign:SIGNS[s],house:house(lon,ascendant),houseFromMoon:natal.Moon==null?null:house(lon,natal.Moon),
      dignity:jhDignity||dignity(name,lon),functional:functionalRole(name,sign(ascendant)),combust,retrograde,
      aspects:naturalAspects(name).map(h=>({house:h,targetSign:(s+h-1)%12})),
      navamsaSign:d9,vargottama:d9===SIGNS[s],shadBala:ref?.shad?.[name]||null};
  }
  const conjunctions=[],names=Object.keys(natal);
  for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){
    const orb=angle(natal[names[i]],natal[names[j]]);
    if(orb<=8)conjunctions.push({a:names[i],b:names[j],orb:+orb.toFixed(2)});
  }
  return {planets,conjunctions,ascendant:{longitude:ascendant,sign:SIGNS[sign(ascendant)]},
    bhavaBala:ref?.bhava||null,samudhayaAshtakavarga:ref?.sav||null,
    yogas:ref?.yogas||[],yogaSummary:ref?.yogaSummary||null,doshas:ref?.doshas||[],
    planetaryStates:ref?.states||null,divisional:{D9:ref?.divisional?.D9||null,D10:ref?.divisional?.D10||null},
    houseLords:Array.from({length:12},(_,i)=>({house:i+1,sign:SIGNS[(sign(ascendant)+i)%12],lord:SIGN_LORDS[(sign(ascendant)+i)%12]}))};
}
function panchanga(sun,moon,at,tz){
  const elong=norm(moon-sun),tithiIndex=Math.floor(elong/12),yogaIndex=Math.floor(norm(sun+moon)/(360/27)),nakIndex=Math.floor(norm(moon)/(360/27)),nakFrac=norm(moon)/(360/27)-nakIndex;
  const half=Math.floor(elong/6),karana=half===0?'Kimstughna':half>=57?(['Shakuni','Chatushpada','Naga'][half-57]):KARANAS[(half-1)%7];
  const local=new Date(at+tz*3600000),weekday=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][local.getUTCDay()];
  return {vara:weekday,tithi:(tithiIndex<15?'Shukla ':'Krishna ')+(tithiIndex===29?'Amavasya':TITHIS[tithiIndex%15]),nakshatra:NAKSHATRAS[nakIndex],pada:Math.floor(nakFrac*4)+1,
    yoga:YOGAS[yogaIndex],karana,elongation:+elong.toFixed(2),
    note:'Calculated for this instant; sunrise-based day boundaries and local Panchanga conventions can differ.'};
}
const AREAS=[
 {id:'work',name:'Work and direction',houses:[10,6,3,11],planets:['Sun','Saturn','Mercury','Mars'],action:'Choose one measurable outcome and complete it before opening another task.'},
 {id:'resources',name:'Money and resources',houses:[2,11,5,9],planets:['Jupiter','Venus','Mercury'],action:'Review facts, obligations and long-term priorities before committing resources.'},
 {id:'relationships',name:'Relationships',houses:[7,2,5,8],planets:['Venus','Moon','Jupiter'],action:'Listen for what is actually being said; do not turn a passing emotion into a verdict.'},
 {id:'body',name:'Body, energy and routine',houses:[1,6,8,12],planets:['Sun','Moon','Mars','Saturn'],action:'Keep the body steady: food, hydration, movement and sleep before intensity.'},
 {id:'spirit',name:'Sadhana and inner work',houses:[9,12,5,8],planets:['Jupiter','Ketu','Saturn','Moon'],action:'Keep the practice sincere and simple; observe the mind without bargaining with it.'}
];
function activeDashaNames(dasha){return dasha?[dasha.md,dasha.ad,dasha.pd].filter(Boolean):[]}
function scoreArea(area,chart,transits,dasha){
  let score=0,reasons=[],active=activeDashaNames(dasha);
  for(const p of active){
    const natal=chart.planets[p];if(!natal)continue;
    const weight=p===active[0]?3:p===active[1]?2:1.5;
    const dignityWeight=natal.dignity==='exalted'?1.4:natal.dignity==='own sign'?1.15:natal.dignity==='debilitated'?.65:1;
    const houses=natal.functional.owned,relevant=houses.filter(h=>area.houses.includes(h)).length;
    const dusthana=natal.functional.dusthana.filter(h=>area.houses.includes(h)).length;
    const beneficLordship=natal.functional.trikona.length||natal.functional.kendra.length;
    score+=((relevant?Math.min(2,relevant)*.65:0)+(beneficLordship?.35:0)-dusthana*.55)*weight;
    score+=(natal.dignity==='exalted'?.65:natal.dignity==='own sign'?.4:natal.dignity==='debilitated'?-.75:0)*weight;
    if(natal.combust)score-=.2*weight;
    if(Number.isFinite(natal.shadBala?.ratio)){score+=(natal.shadBala.ratio-1)*.55*weight;reasons.push(p+' Shadbala ratio '+natal.shadBala.ratio.toFixed(2)+' (required 1.00)')}
    if(natal.vargottama){score+=.22*weight;reasons.push(p+' is Vargottama in the imported/calculated D9')}
    if(area.houses.includes(natal.house))score+=.2*weight;
    reasons.push(p+' period lord: natal '+natal.sign+', house '+natal.house+', '+natal.dignity+'; owns '+(houses.join(', ')||'no whole-sign house'));
  }
  for(const [p,lon] of Object.entries(transits)){
    const h=house(lon,chart.ascendant.longitude),hm=house(lon,chart.planets.Moon?.longitude??chart.ascendant.longitude);
    const transitWeight=p==='Jupiter'?1.35:p==='Saturn'?1.2:p==='Rahu'||p==='Ketu'?1.05:0.7;
    const benefic=['Jupiter','Venus'].includes(p),malefic=['Sun','Mars','Saturn','Rahu','Ketu'].includes(p);
    if(area.houses.includes(h)){score+=transitWeight*(benefic?.55:malefic?-.3:.08);reasons.push(p+' transit occupies house '+h+' from Lagna')}
    if(area.houses.includes(hm)){score+=transitWeight*(benefic?.25:malefic?-.12:.04);reasons.push(p+' transit occupies house '+hm+' from natal Moon')}
    const bindus=chart.samudhayaAshtakavarga?.[sign(lon)];
    if(Number.isFinite(bindus)){score+=(bindus-28)*.018*transitWeight;reasons.push(p+' transit sign has '+bindus+' Sarvashtakavarga bindus')}
    const offsets=p==='Mars'?[4,7,8]:p==='Jupiter'?[5,7,9]:p==='Saturn'?[3,7,10]:[7];
    for(const offset of offsets){const targetHouse=(h+offset-2)%12+1;if(area.houses.includes(targetHouse)){score+=transitWeight*(benefic?.35:malefic?-.2:.04);reasons.push(p+' special aspect reaches house '+targetHouse)}}
    for(const target of area.planets){
      const natal=chart.planets[target];
      if(natal&&angle(lon,natal.longitude)<5){score+=transitWeight*.7;reasons.push(p+' transit is within 5° of natal '+target)}
    }
  }
  const bhavaRatios=area.houses.map(h=>chart.bhavaBala?.[h-1]?.ratio).filter(Number.isFinite);
  if(bhavaRatios.length){const mean=bhavaRatios.reduce((a,b)=>a+b,0)/bhavaRatios.length;score+=(mean-1)*.5;reasons.push('Bhava Bala average for relevant houses: '+mean.toFixed(2)+' ratio')}
  const avg=score/Math.max(1,active.length*1.5+2);
  return {id:area.id,name:area.name,score:+avg.toFixed(2),
    status:avg>=.28?'More supportive signals':avg<=-.28?'More demanding signals':'Mixed signals',
    action:area.action,reasons:[...new Set(reasons)].slice(0,8)};
}
const RIPU={
 Sun:['mada','pride','Where am I protecting an image of myself instead of looking at the truth?'],
 Moon:['moha','attachment / confusion','What am I clinging to because uncertainty feels uncomfortable?'],
 Mars:['krodha','anger','What is the real need beneath my irritation, and can I respond without aggression?'],
 Mercury:['lobha','grasping / calculation','Am I collecting more information or advantage when enough is already present?'],
 Venus:['kama','craving','Is this desire aligned with my values, or am I using it to escape discomfort?'],
 Saturn:['bhaya','fear / inertia','What responsibility am I avoiding, and what is the smallest honest step?'],
 Rahu:['matsarya','comparison / obsession','Where has comparison or fixation begun to consume my attention?'],
 Ketu:['moha','withdrawal / avoidance','Am I practising detachment, or avoiding a necessary human responsibility?'],
 Jupiter:['mada','certainty / moral pride','Where might my beliefs be protecting my ego from learning?']
};
export function buildDailyReport({natal,ascendant,transits,at=Date.now(),timezone=5.5,dasha,Astronomy,reference}){
  const chart=enrichChart(natal,ascendant,at,Astronomy,reference),areas=AREAS.map(a=>scoreArea(a,chart,transits,dasha));
  const p=panchanga(transits.Sun,transits.Moon,at,timezone),moonHouse=house(transits.Moon,natal.Moon),moonLagna=house(transits.Moon,ascendant);
  const active=activeDashaNames(dasha),weighted=active.map((name,i)=>({name,weight:[3,2,1.5][i],natal:chart.planets[name]}));
  const dominant=weighted.find(x=>x.natal)?.name||'Moon',reflection=RIPU[dominant]||RIPU.Moon,contacts=[];
  for(const [name,lon] of Object.entries(transits)){
    for(const target of Object.keys(natal)){
      const delta=angle(lon,natal[target]);
      if(delta<=3)contacts.push({transit:name,natal:target,orb:+delta.toFixed(2),type:'close conjunction'});
      const nearest=[60,90,120,180].sort((a,b)=>Math.abs(delta-a)-Math.abs(delta-b))[0];
      if(Math.abs(delta-nearest)<=2)contacts.push({transit:name,natal:target,orb:+Math.abs(delta-nearest).toFixed(2),type:nearest+'° aspect'});
    }
  }
  const top=[...areas].sort((a,b)=>b.score-a.score);
  return {date:new Date(at).toISOString(),panchanga:p,moon:{houseFromNatalMoon:moonHouse,houseFromLagna:moonLagna,sign:SIGNS[sign(transits.Moon)]},
    dasha:{...dasha,active:weighted.map(x=>({name:x.name,weight:x.weight,natalHouse:x.natal?.house,dignity:x.natal?.dignity}))},
    areas,centralTheme:top[0]?.name||'Observe and act steadily',
    reflection:{ripu:reflection[0],theme:reflection[1],question:reflection[2]},
    transits:Object.entries(transits).map(([name,longitude])=>({name,longitude,sign:SIGNS[sign(longitude)],houseFromLagna:house(longitude,ascendant),houseFromMoon:house(longitude,natal.Moon)})),
    closeContacts:contacts.slice(0,20),natal:chart};
}
