import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,validState,validWritableState} from '../src/model.ts';
import {fridgeTypes,suggestedLayout,validFridgeProfile,visualStorageRows,visualPositions,storageZones,type FridgeProfile} from '../src/fridgeProfile.ts';
test('optional profile is backward compatible and validated for private sync and imports',()=>{
 const old=initial();assert(validState(old));assert(validWritableState(old));
 const profile:FridgeProfile={type:'French door',brand:'Example',model:'Test',litres:500,fridgeLitres:330,freezerLitres:170,zones:suggestedLayout('French door')};
 const next={...old,settings:{...old.settings,fridgeProfile:profile}};assert(validState(next));assert(validWritableState(next));assert.deepEqual(JSON.parse(JSON.stringify(next)).settings.fridgeProfile,profile);
 for(const bad of [{...profile,litres:0},{...profile,freezerLitres:171},{...profile,brand:'x'.repeat(101)},{...profile,unexpected:true},{...profile,zones:{...profile.zones,Pantry:{shelves:0,drawers:0}}}])assert(!validWritableState({...old,settings:{...old.settings,fridgeProfile:bad}}));
});
test('every profile layout has exact bounded, non-overlapping display positions for each separate storage zone',()=>{
 for(const type of fridgeTypes){const p:FridgeProfile={type,zones:suggestedLayout(type)};assert(validFridgeProfile(p));
 for(const z of storageZones)for(const wide of [false,true]){const rows=visualStorageRows(p,z,wide),positions=visualPositions(rows);assert(positions.length>0);assert.equal(new Set(positions.map(x=>x.row+':'+x.col)).size,positions.length);assert.equal(rows.filter(x=>x.kind==='shelf').length,p.zones[z].shelves);assert.equal(rows.reduce((a,x)=>a+x.drawers,0),p.zones[z].drawers);assert(positions.every(x=>x.col<x.cols));}}
});
test('declared size suggests only a starting layout and keeps pantry independent',()=>{
 const small=suggestedLayout('French door',150),large=suggestedLayout('French door',550);
 assert(large.Fridge.shelves>small.Fridge.shelves);assert.deepEqual(large.Pantry,small.Pantry);
});
