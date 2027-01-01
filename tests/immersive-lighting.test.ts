import {test} from 'node:test';
import assert from 'node:assert/strict';
import {householdLighting} from '../src/immersive/lighting.ts';
import {householdDate} from '../src/weeklyFinance.ts';
test('same instant follows Australia-wide household local time, not Melbourne alone',()=>{
 const time=new Date('2027-01-01T10:00:00Z');
 assert.deepEqual([householdLighting({city:'Perth'},time,'America/New_York').hour,householdLighting({city:'Perth'},time,'America/New_York').phase],[18,'Dusk']);
 assert.deepEqual([householdLighting({city:'Sydney'},time,'Australia/Perth').hour,householdLighting({city:'Sydney'},time,'Australia/Perth').phase],[21,'Night']);
 assert.equal(householdLighting({city:'Adelaide'},time).timeZone,'Australia/Adelaide');
 assert.equal(householdLighting({city:'Brisbane'},time).hour,20);
 assert.equal(householdLighting({city:'Darwin'},time).hour,19);
 assert.equal(householdLighting({city:'Hobart'},time).hour,21);
 assert.equal(householdLighting({city:'Broken Hill'},time).timeZone,'Australia/Broken_Hill');
 assert.equal(householdLighting({city:'Eucla'},time).timeZone,'Australia/Eucla');
 assert.equal(householdLighting({city:'Lord Howe Island'},time).timeZone,'Australia/Lord_Howe');
});
test('state or valid Australian device timezone only; transparent fallback, unchanged existing date behavior',()=>{
 const time=new Date('2027-01-01T10:00:00Z');
 assert.deepEqual([householdLighting({city:'Suburb',stateOrTerritory:'WA'},time,'Australia/Sydney').timeZone,householdLighting({city:'Suburb',stateOrTerritory:'WA'},time).source],['Australia/Perth','state']);
 assert.equal(householdLighting({city:''},time,'Australia/Perth').source,'device');
 assert.equal(householdLighting({city:''},time,'Australia/Invalid').source,'fallback');
 assert.equal(householdLighting({city:''},time,'Asia/Shanghai').source,'fallback');
 assert.equal(householdDate({city:''},time).timeZone,'Australia/Melbourne','existing calendar fallback remains unchanged');
});
