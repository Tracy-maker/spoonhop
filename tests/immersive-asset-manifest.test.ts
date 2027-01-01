import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateImmersiveManifest,requiredImmersiveAssets} from '../src/immersive/assetManifest.ts';
const assets=JSON.parse(readFileSync('src/immersive/asset-manifest.json','utf8'));
const catalogue=JSON.parse(readFileSync('src/catalogue-art-registry.json','utf8'));
test('3D gallery manifest is confined to reviewed origin and exact immutable keys with bounded asset size',()=>{
 assert.ok(validateImmersiveManifest(assets,catalogue.origin));assert.equal(Object.keys(assets.assets).length,requiredImmersiveAssets.length);
 for(const mutate of [(m:any)=>m.origin='https://example.invalid',(m:any)=>m.assets['kitchen.glb'].key='../wrong.glb',(m:any)=>m.assets['kitchen.glb'].sha256='0'.repeat(64),(m:any)=>m.assets['kitchen.glb'].bytes=25_000_001,(m:any)=>m.assets['kitchen.glb'].mime='text/html',(m:any)=>delete m.assets['mobile-home.webp'],(m:any)=>m.assets['new-model.glb']=m.assets['kitchen.glb']]){
  const changed=structuredClone(assets);mutate(changed);assert.equal(validateImmersiveManifest(changed,catalogue.origin),false);
 }
});
