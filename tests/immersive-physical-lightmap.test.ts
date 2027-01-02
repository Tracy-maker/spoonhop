import test from 'node:test';
import assert from 'node:assert/strict';
import {physicalLightmapFragment,validPhysicalLightmaps} from '../src/immersive/physicalLightmap.ts';
const source='vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );\nvec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;';
test('V7 physical atlas validity must explicitly preserve measured black texels in every group',()=>{
 const groups=['floor','kitchen'];
 assert.equal(validPhysicalLightmaps(groups,{floor:{linear_scale:3},kitchen:{linear_scale:2}},false),true);
 assert.equal(validPhysicalLightmaps(groups,{floor:{linear_scale:3},kitchen:{linear_scale:2}},true),false);
 assert.equal(validPhysicalLightmaps(groups,{floor:{linear_scale:3,invalid_alpha_zero:true},kitchen:{linear_scale:2,invalid_alpha_zero:true}},true),true);
 assert.equal(validPhysicalLightmaps(groups,{floor:{linear_scale:3,invalid_alpha_zero:true},kitchen:{linear_scale:0,invalid_alpha_zero:true}},true),false);
});
test('V7 uses exactly one physical texture sample and only unmeasured coverage falls back to real lighting',()=>{
 const v7=physicalLightmapFragment(source,true),v6=physicalLightmapFragment(source,false);
 assert.equal((v7.match(/texture2D\(/g)||[]).length,1);
 assert.match(v7,/spoonPhysicalTexel\.a\*255\.0/);assert.match(v7,/mix\(1\.0,spoonDynamic,spoonCoverage\)/);
 assert.match(v7,/lightMapTexel\.rgb \* lightMapTexel\.a \* lightMapIntensity/);
 assert.match(v7,/reflectedLight\.directDiffuse \*= spoonDiffuseMix/);
 assert.match(v7,/iblIrradiance \*= spoonDiffuseMix/);
 assert.doesNotMatch(v6,/spoonCoverage/);assert.match(v6,/irradiance \*= spoonDynamic/);
});
