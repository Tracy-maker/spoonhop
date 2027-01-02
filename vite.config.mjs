import {validateImmersiveManifest} from './src/immersive/assetManifest.ts';
import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
const hash=createHash('sha256');
function add(path){for(const entry of readdirSync(path,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const p=join(path,entry.name);if(entry.isDirectory())add(p);else if(entry.isFile()){hash.update(p+'\0');hash.update(readFileSync(p));}}}
for(const dir of ['src','public','worker'])add(dir);
for(const p of ['index.html','package-lock.json','vite.config.mjs']){hash.update(p+'\0');hash.update(readFileSync(p));}
for(const name of ['VITE_PUBLIC_SYNC_BACKEND','VITE_PUBLIC_FIREBASE_PROJECT_ID','VITE_PUBLIC_FIREBASE_API_KEY','VITE_PUBLIC_FIREBASE_APP_ID'])hash.update(name+'\0'+(process.env[name]||''));
// The explicitly preview-only sample capability receives a distinct cache/build identity.
if(process.env.VITE_EDITORIAL_REVIEW==='1')hash.update('editorial-review-only');
if(process.env.VITE_MONTHLY_REVIEW==='1'){if(process.env.VITE_EDITORIAL_REVIEW!=='1'||process.env.VITE_PUBLIC_SYNC_BACKEND||process.env.VITE_PUBLIC_FIREBASE_PROJECT_ID||process.env.VITE_IMMERSIVE_PUBLIC==='1')throw Error('Monthly private review must be isolated from public cloud and immersive release.');hash.update('monthly-review-only');}
if(process.env.VITE_IMMERSIVE_REVIEW==='1')hash.update('immersive-owner-review-only');
if(process.env.VITE_IMMERSIVE_PUBLIC==='1')hash.update('immersive-public-release');
const id=hash.digest('hex').slice(0,16);
const art=JSON.parse(readFileSync('src/catalogue-art-registry.json','utf8'));
const origin=art.origin;
const immersiveManifest=JSON.parse(readFileSync('src/immersive/asset-manifest.json','utf8'));
if(!validateImmersiveManifest(immersiveManifest,origin)||!immersiveManifest.verified)throw Error('Official Pages requires the verified immutable immersive asset manifest');
if(process.env.VITE_IMMERSIVE_PUBLIC!=='1'||process.env.VITE_EDITORIAL_REVIEW==='1'||process.env.VITE_IMMERSIVE_REVIEW==='1')throw Error('Official Pages requires the explicit public immersive build, never the private review');
const localFixture=process.env.SPOONHOP_ARTWORK_LOCAL_TEST==='1'&&typeof origin==='string'&&/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origin);
if(origin!==null&&!localFixture&&(typeof origin!=='string'||!/^https:\/\/(?:[a-z0-9-]+\.web\.app|[a-z0-9-]+\.pages\.dev|[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev)$/.test(origin)))throw Error('Catalogue artwork origin must be the verified fixed HTTPS static hosting origin');
if(!art.assets||typeof art.assets!=='object'||Array.isArray(art.assets))throw Error('Invalid catalogue artwork registry');
const entries=Object.entries(art.assets);
if((origin===null)!==(entries.length===0))throw Error('Catalogue artwork registry must be empty until hosting is verified');
const expected=JSON.parse(readFileSync('docs/au-catalogue-artwork.json','utf8')).entries.filter(x=>x.status==='pending-generation-and-hosting');
const expectedKeys=new Map(expected.map(x=>[x.name,x.objectKeyPrefix]));
if(origin!==null&&entries.length!==expectedKeys.size)throw Error('Incomplete catalogue artwork registry');
const keys={};
for(const [name,a] of entries){
 if(!expectedKeys.has(name)||!a.key?.startsWith(expectedKeys.get(name))||a.alt!==name||typeof a.key!=='string'||!/^au\/[a-z0-9-]+\/[a-f0-9]{16}\.webp$/.test(a.key)||!/^([a-f0-9]{64})$/.test(a.sha256)||!a.key.endsWith('/'+a.sha256.slice(0,16)+'.webp')||!Number.isInteger(a.bytes)||a.bytes<12||a.bytes>1000000||Object.hasOwn(keys,a.key))throw Error('Invalid catalogue art entry: '+name);
 keys[a.key]={sha256:a.sha256,bytes:a.bytes};
}
const recipeArt=art.recipes||{};
if(typeof recipeArt!=='object'||Array.isArray(recipeArt))throw Error('Invalid recipe artwork registry');
for(const [recipeId,a] of Object.entries(recipeArt)){
 if(origin===null||!/^([a-z0-9-]+)$/.test(recipeId)||!a||typeof a.alt!=='string'||!a.alt||a.alt.length>300||typeof a.signature!=='string'||a.signature.length>24000||!/^([a-f0-9]{64})$/.test(a.sha256)||a.key!==`recipes/${recipeId}/${a.sha256.slice(0,16)}.webp`||!Number.isInteger(a.bytes)||a.bytes<12||a.bytes>1000000||Object.hasOwn(keys,a.key))throw Error('Unapproved recipe artwork entry: '+recipeId);
 let sig;try{sig=JSON.parse(a.signature)}catch{throw Error('Invalid recipe artwork signature')}
 if(!Array.isArray(sig)||sig[0]!==recipeId||sig[1]!==a.alt||!Array.isArray(sig[2])||!Array.isArray(sig[3]))throw Error('Recipe artwork identity mismatch: '+recipeId);
 keys[a.key]={sha256:a.sha256,bytes:a.bytes};
}
const artConfig=JSON.stringify({origin,keys});
export default defineConfig({base:'/spoonhop/',define:{__SPOONHOP_BUILD__:JSON.stringify(id)},plugins:[{name:'spoonhop-build-identity',closeBundle(){const sw=readFileSync('dist/sw.js','utf8');if(!sw.includes('__SPOONHOP_BUILD_ID__'))throw Error('Missing worker build marker');writeFileSync('dist/sw.js',sw.replaceAll('__SPOONHOP_BUILD_ID__',id).replace('/*__SPOONHOP_CATALOGUE_ART__*/null',artConfig));writeFileSync('dist/build-info.json',JSON.stringify({build:id,label:'Smart Kitchen public'}));for(const legacy of ['dish-photos','fridge-food','dishes','kitchen-table-v3.jpg'])rmSync('dist/'+legacy,{recursive:true,force:true});}}]});
