import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyTableNote,DAILY_TABLE_NOTE_CYCLE} from '../src/dailyTableNote.ts';
import {householdDate} from '../src/weeklyFinance.ts';
test('daily editorial lines are stable, localized, and unique within a full cycle',()=>{
 for(const lang of ['English','中文','繁體中文','日本語','한국어','Tiếng Việt']){
  const lines=Array.from({length:DAILY_TABLE_NOTE_CYCLE},(_,n)=>dailyTableNote(new Date(Date.UTC(2027,0,1+n)).toISOString().slice(0,10),lang));assert.equal(new Set(lines).size,DAILY_TABLE_NOTE_CYCLE);assert.equal(dailyTableNote('2027-01-01',lang),lines[0]);assert.notEqual(lines[0],lines[1]);assert(lines.every(l=>l.length<100));}
 assert.equal(dailyTableNote('2027-01-01','Auto',['zh-TW']),dailyTableNote('2027-01-01','繁體中文'));assert.equal(dailyTableNote('bad','unknown'),dailyTableNote('bad','English'));
});
test('Australian household civil date advances at local midnight, not UTC midnight',()=>{const a=householdDate({city:'Melbourne',stateOrTerritory:'VIC'},new Date('2026-12-31T12:59:59Z')).date,b=householdDate({city:'Melbourne',stateOrTerritory:'VIC'},new Date('2026-12-31T13:00:00Z')).date;assert.equal(a,'2026-12-31');assert.equal(b,'2027-01-01');assert.notEqual(dailyTableNote(a,'中文'),dailyTableNote(b,'中文'));});
