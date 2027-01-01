import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDailyReport,jhoraDashaAt,matchJHoraBirth} from '../docs/jyotish-engine.js';

const birth={date:'2003-02-21',time:'07:35:00',latitude:20.9333,longitude:77.75,timezone:5.5};
const profile={birthDate:'2003-02-21',birthTime:'07:35',lat:20.9333,lon:77.75,tz:5.5};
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
