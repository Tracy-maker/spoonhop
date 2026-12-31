import test from 'node:test';
import assert from 'node:assert/strict';
import {readPublicCloudConfig} from '../src/publicCloudConfig.ts';
import {publicKitchenScope,validatePublicWrite,parsePublicRow,assertPublicRevision} from '../src/publicFirestore.ts';
import {initial} from '../src/model.ts';
import {publicAccount} from '../src/publicAccount.ts';
const env={VITE_PUBLIC_SYNC_BACKEND:'firestore',VITE_PUBLIC_FIREBASE_PROJECT_ID:'spoonhop-fixture',VITE_PUBLIC_FIREBASE_API_KEY:'AIza'+'a'.repeat(35),VITE_PUBLIC_FIREBASE_APP_ID:'1:1234:web:abcd1234'};
test('public provider is disabled by default and rejects malformed/parallel backend config',()=>{
 assert.equal(readPublicCloudConfig({}),null);
 assert.equal(readPublicCloudConfig({...env,VITE_PUBLIC_SYNC_BACKEND:'worker'}),null);
 assert.equal(readPublicCloudConfig({...env,VITE_PUBLIC_FIREBASE_PROJECT_ID:'https://other.example.com/path'}),null);
 assert.equal(readPublicCloudConfig({...env,VITE_PUBLIC_FIREBASE_API_KEY:'secret-ish'}),null);
 assert.equal(readPublicCloudConfig({...env,VITE_PUBLIC_FIREBASE_APP_ID:''}),null);
 assert.deepEqual(readPublicCloudConfig(env),{backend:'firestore',projectId:'spoonhop-fixture',apiKey:env.VITE_PUBLIC_FIREBASE_API_KEY,appId:env.VITE_PUBLIC_FIREBASE_APP_ID});
 assert.equal(publicAccount.getSnapshot().status,'disabled');
});
test('public scope is project and UID bound, distinct from private Sites scopes',async()=>{
 const alice=await publicKitchenScope('project-a','alice'),bob=await publicKitchenScope('project-a','bob'),other=await publicKitchenScope('project-b','alice');
 assert.match(alice,/^[a-f0-9]{64}$/);assert.equal(await publicKitchenScope('project-a','alice'),alice);assert.notEqual(alice,bob);assert.notEqual(alice,other);
 await assert.rejects(()=>publicKitchenScope('project-a','nested/other'));
});
test('public cloud state never coerces invalid revisions, unknown fields or corrupt row',()=>{
 const state=initial(),scope='a'.repeat(64),rev=2,stamp={toMillis:()=>1700000000123};
 const payload=validatePublicWrite(state,rev,scope,scope);
 assert.deepEqual(parsePublicRow({state:payload,revision:rev,updatedAt:stamp}),{state,revision:rev,updatedAt:1700000000123});
 for(const bad of [-1,1.5,Number.MAX_SAFE_INTEGER,NaN])assert.throws(()=>validatePublicWrite(state,bad,scope,scope));
 assert.throws(()=>validatePublicWrite(state,rev,scope,'b'.repeat(64)),{code:'account_changed'});
 assert.throws(()=>validatePublicWrite({...state,unexpected:true} as never,rev,scope,scope));
 assert.throws(()=>parsePublicRow({state:'{broken',revision:rev,updatedAt:stamp}));
 assert.throws(()=>parsePublicRow({state:payload,revision:'2',updatedAt:stamp}));
 assert.throws(()=>parsePublicRow({state:payload,revision:rev,updatedAt:null}));
 assert.throws(()=>parsePublicRow({state:' '.repeat(600001),revision:rev,updatedAt:stamp}));
});
test('compare-and-swap retains the caller original revision across retries',()=>{
 assert.doesNotThrow(()=>assertPublicRevision(0,0));
 assert.doesNotThrow(()=>assertPublicRevision(2,2));
 assert.throws(()=>assertPublicRevision(3,2),{status:409});
 assert.throws(()=>assertPublicRevision(1,0),{status:409});
});
