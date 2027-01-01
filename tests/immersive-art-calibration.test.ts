import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeArtCalibration,nativeLutExposure,nativeMoverIndirect,nativeShadowRadius} from '../src/immersive/nativeArtCalibration.ts';
test('V5/V6 source light and original AgX exposure calibration are preserved',()=>{
 const v5=nativeArtCalibration('v5-original'),v6=nativeArtCalibration('v6-art');
 assert.equal(v5.sunEnergy,4.1);assert.equal(v6.sunEnergy,3.7);assert.equal(nativeLutExposure(v5),1);assert.equal(nativeLutExposure(v6),2**(-.07));assert.deepEqual(v6.sunRay,[.13693936,-.15650243,-.97813833]);assert.equal(v6.catYaw,.15);
});
test('V7 uses the actual native Y-up ray, spectrum, energy, exposure, and resting cat yaw',()=>{
 const c=nativeArtCalibration('v7-craft');
 assert.ok(Math.abs(Math.hypot(...c.sunRay)-1)<1e-6);assert.deepEqual(c.sunRay,[-.12508796,-.43837115,-.89004707]);assert.equal(c.sunEnergy,4.85);assert.deepEqual(c.sunColor,[1,.78,.51]);assert.equal(c.sunAngle,.025);assert.ok(Math.abs(nativeLutExposure(c)-2**(-.04))<1e-10);assert.equal(c.catYaw,1.35);
});

test('verified V7 mover response is local, daylight closed only, returns original response when opened; fixed-cost softness preserves Performance and legacy',()=>{
 assert.equal(nativeMoverIndirect('v7-art','fridge_door','Day',0),.55);
 assert.equal(nativeMoverIndirect('v7-art','pantry_left_door','Day',0),.30);
 assert.equal(nativeMoverIndirect('v7-art','pantry_right_door','Day',1),1);
 assert.equal(nativeMoverIndirect('v7-art','fridge_door','Night',0),1);
 assert.equal(nativeMoverIndirect('v7-art','window_sash','Day',0),1);
 assert.equal(nativeMoverIndirect('v6-art','fridge_door','Day',0),1);
 assert.ok(nativeMoverIndirect('v7-art','fridge_door','Day',.5)>.55&&nativeMoverIndirect('v7-art','fridge_door','Day',.5)<1);
 assert.equal(nativeShadowRadius('v7-art',512),2);assert.equal(nativeShadowRadius('v6-art',2048),2);assert.ok(nativeShadowRadius('v7-art',2048)>5&&nativeShadowRadius('v7-art',2048)<7);
});
