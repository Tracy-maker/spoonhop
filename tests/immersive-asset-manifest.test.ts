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

// Generate exact syntax fixtures for preceding revisions regardless of the
// active private art version. The hashes/size/MIME remain those of real entries.
function precedingFixture(revision:string){
 const changed=structuredClone(assets);changed.verified=false;changed.revision=revision;
 for(const name of requiredImmersiveAssets){const a=changed.assets[name],dot=name.lastIndexOf('.');a.key=`immersive/v5/${name.slice(0,dot)}/${a.sha256.slice(0,16)}.${name.slice(dot+1)}`;}
 return changed;
}
test('version-six immutable keys are accepted only with the V6 reviewed manifest identity; V5 unchanged assets remain valid',()=>{
 const changed=precedingFixture('v6-private-art-proof');const model=changed.assets['kitchen.glb'];model.key=`immersive/v6/kitchen/${model.sha256.slice(0,16)}.glb`;assert.equal(validateImmersiveManifest(changed,catalogue.origin),true);changed.revision='v5-frozen-art-proof';assert.equal(validateImmersiveManifest(changed,catalogue.origin),false);changed.revision='v6-private-art-proof';model.key='immersive/v7/kitchen/'+model.sha256.slice(0,16)+'.glb';assert.equal(validateImmersiveManifest(changed,catalogue.origin),false);
});
test('version-seven private asset identities permit preceding immutable revisions but not future paths or unsafe identities',()=>{
 const changed=precedingFixture('v7-private-art-proof');
 const model=changed.assets['kitchen.glb'];model.key=`immersive/v7/kitchen/${model.sha256.slice(0,16)}.glb`;
 assert.equal(validateImmersiveManifest(changed,catalogue.origin),true);
 changed.revision='v6-private-art-proof';assert.equal(validateImmersiveManifest(changed,catalogue.origin),false);
 changed.revision='v7-private-art-proof';model.key=`immersive/v8/kitchen/${model.sha256.slice(0,16)}.glb`;
 assert.equal(validateImmersiveManifest(changed,catalogue.origin),false);
});
