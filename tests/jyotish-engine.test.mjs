import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDailyReport,jhoraDashaAt,matchJHoraBirth} from '../docs/jyotish-engine.js';

const birth={date:'2003-02-21',time:'07:35:00',latitude:20.9333,longitude:77.75,timezone:5.5};
const profile={birthDate:'2003-02-21',birthTime:'07:35',lat:20.9333,lon:77.75,tz:5.5};
const natal={Sun:308.128,Moon:183.65,Mars:238.5636,Mercury:287.2816,Jupiter:106.8154,Venus:265.0575,Saturn:58.2396,Rahu:40.4275,Ketu:220.4275};
const dashaRows=[
 ['Jupiter-Saturn-Raagu','2026-09-03 18:22:45'],
 ['Jupiter-Saturn-Jupiter','2027-01-20 13:31:02']
];

test('JHora import is accepted only when birth details match',()=>{
 assert.equal(matchJHoraBirth(birth,profile),true);
 assert.equal(matchJHoraBirth(birth,{...profile,birthTime:'07:36'}),false);
});
test('JHora dasha reference returns the correct active PD and next boundary',()=>{
 const now=Date.UTC(2027,0,1,21,30); // 2027-01-02 03:00 at UTC+05:30
 const d=jhoraDashaAt(dashaRows,now,5.5);
 assert.equal(d.md,'Jupiter');assert.equal(d.ad,'Saturn');assert.equal(d.pd,'Rahu');
 assert.equal(d.nextLabel,'Jupiter-Saturn-Jupiter');
 assert.equal(new Date(d.nextStart).toISOString(),'2027-01-20T08:01:02.000Z');
});
test('instant Panchanga formula matches the imported JHora natal snapshot',()=>{
 const natal={Sun:308.128,Moon:183.65,Mars:238.5636,Mercury:287.2816,Jupiter:106.8154,Venus:265.0575,Saturn:58.2396,Rahu:40.4275,Ketu:220.4275};
 const report=buildDailyReport({natal,ascendant:322.5575,transits:natal,at:Date.UTC(2003,1,21,2,5),timezone:5.5,dasha:{md:'Mars',ad:'Venus',pd:'Rahu'}});
 assert.equal(report.panchanga.tithi,'Krishna Panchami');
 assert.equal(report.panchanga.nakshatra,'Chitra');
 assert.equal(report.panchanga.pada,4);
 assert.equal(report.panchanga.yoga,'Ganda');
 assert.equal(report.panchanga.karana,'Taitila');
});

test('matching JHora reference contributes Shadbala, Bhava Bala, Ashtakavarga and divisional context',()=>{
 const reference={
  shad_bala:[[],[],[],[],[],[],[403.48,358.2,399.84,484.66,499.89,495.85,279.4],[6.72,5.97,6.66,8.08,8.33,8.26,4.66],[1.03,.99,1.33,1.15,1.28,1.5,.93]],
  shad_bala_required:[6.5,6,5,7,6.5,5.5,5],
  bhava_bala:['[369.79 6.16 0.88]'],
  ashtakavarga:{samudhaya_ashtaka_varga:[24,34,24,25,30,28,25,34,37,20,27,29]},
  yogas:{summary:{total_yogas_found:32,total_yogas_possible:283,total_raja_yogas_found:0},yoga_list:{ruchaka:['D1','Ruchaka Yoga','Mars in own sign','Traditional description']}},
  doshas:{'Manglik Dosha':'<html>Not present</html>'},
  planetary_states:{retrograde_planets:['Jupiter','Saturn'],combusted_planets:[],exalted_planets:['Jupiter'],debilitated_planets:[],own_sign_planets:['Mars'],friend_sign_planets:['Venus','Saturn'],enemy_sign_planets:['Sun']},
  divisional_charts:{'D-9_navamsa':{Jupiter:{sign:'Sagittarius'}},'D-10_dasamsa':{Jupiter:{sign:'Leo'}}}
 };
 const report=buildDailyReport({natal,ascendant:322.5575,transits:natal,at:Date.UTC(2003,1,21,2,5),timezone:5.5,dasha:{md:'Jupiter',ad:'Saturn',pd:'Rahu'},reference});
 assert.equal(report.natal.planets.Jupiter.shadBala.ratio,1.28);
 assert.equal(report.natal.planets.Jupiter.navamsaSign,'Sagittarius');
 assert.equal(report.natal.planets.Jupiter.retrograde,true);
 assert.equal(report.natal.planets.Jupiter.dignity,'exalted');
 assert.equal(report.natal.planets.Mars.dignity,'own sign');
 assert.equal(report.natal.planets.Saturn.retrograde,true);
 assert.equal(report.natal.bhavaBala[0].ratio,.88);
 assert.equal(report.natal.samudhayaAshtakavarga[8],37);
 assert.equal(report.natal.yogas[0].name,'Ruchaka Yoga');
 assert.match(report.natal.doshas[0].summary,/Not present/);
});
