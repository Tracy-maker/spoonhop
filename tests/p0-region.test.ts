import test from 'node:test';
import assert from 'node:assert/strict';
import {initial} from '../src/model.ts';
import {initializeRegion,selectRegion,suggestRegion} from '../src/locale.ts';

test('first device suggestion fills only unconfigured location/currency',()=>{
 const base=initial().settings,suggestion=suggestRegion('Asia/Shanghai','en-AU');
 const first=initializeRegion(base,suggestion);assert.equal(first.country,'China');assert.equal(first.currency,'CNY');assert.equal(first.language,base.language);
 const previous={...base,currency:'AUD',language:'English'};
 const seeded=initializeRegion(previous,suggestion);assert.equal(seeded.currency,'AUD');assert.equal(seeded.language,'English');
 assert.deepEqual(initializeRegion(seeded,suggestRegion('Asia/Tokyo','ja-JP')),seeded);
});
test('country changes preserve chosen currency, language, budget, and independent historical records',()=>{
 const state={...initial(),settings:{...initial().settings,country:'Australia',city:'Melbourne',currency:'AUD',language:'中文',groceryBudget:{currency:'AUD',amount:200}},logs:[{originalAmount:12,originalCurrency:'AUD',country:'AU',date:'2026-12-01'}]};
 const settings=selectRegion(state.settings,'Japan');assert.equal(settings.city,'');assert.equal(settings.currency,'AUD');assert.equal(settings.language,'中文');assert.deepEqual(settings.groceryBudget,state.settings.groceryBudget);
 assert.equal(selectRegion(settings,'Japan','Tokyo').city,'Tokyo');assert.equal(selectRegion(state.settings,'Australia').city,'Melbourne');
 assert.deepEqual({...state,settings}.logs,state.logs);
 assert.equal(state.settings.country,'Australia');
});
