// Opt-in public cloud adapter. The private Sites/D1 implementation is untouched.
// No persistent Firestore local cache: only the existing encrypted vault may
// retain personal cloud records across sessions.
import {publicCloudConfig} from './publicCloudConfig.ts';
import {publicAccount} from './publicAccount.ts';
import {SyncError,type CloudSnapshot} from './sync.ts';
import {validState,validWritableState,type State} from './model.ts';
import type {Firestore} from 'firebase/firestore';
const MAX_BYTES=600_000;
let connection:Promise<{db:Firestore;sdk:typeof import('firebase/firestore')}>|undefined;
const enc=new TextEncoder();
const safeUid=(uid:string)=>/^[A-Za-z0-9_-]{1,128}$/.test(uid);
export async function publicKitchenScope(projectId:string,uid:string){
 if(!safeUid(uid))throw new SyncError(403,'Account identity could not be verified.');
 const raw=await crypto.subtle.digest('SHA-256',enc.encode('spoonhop-public-firestore-v1:'+projectId+':'+uid));
 return Array.from(new Uint8Array(raw),n=>n.toString(16).padStart(2,'0')).join('');
}
const mapError=(e:unknown)=>{
 if(e instanceof SyncError)return e;
 const v=e&&typeof e==='object'?e as {code?:string;status?:number}:{};
 if(v.status===401||v.code==='unauthenticated'||v.code==='auth/user-token-expired'||v.code==='auth/invalid-user-token'||v.code==='auth/user-disabled')return new SyncError(401,'Sign in with the original verified account.');
 if(v.code==='permission-denied')return new SyncError(403,'Cloud kitchen permission was not verified.');
 if(v.code==='aborted'||v.code==='failed-precondition'||v.code==='already-exists')return new SyncError(409,'This kitchen changed on another device. Review both copies before replacing anything.');
 if(v.code==='resource-exhausted')return new SyncError(429,'Cloud free quota unavailable. Keep your edits and retry later.');
 return new SyncError(503,'Cloud connection interrupted. Changes were not confirmed.');
};
async function identity(){
 if(!publicCloudConfig||publicCloudConfig.backend!=='firestore')throw new SyncError(503,'Public cloud sync is not enabled.');
 const {uid}=await publicAccount.token(); // refresh a verified Firebase session
 const scope=await publicKitchenScope(publicCloudConfig.projectId,uid);
 return {uid,scope};
}
function deadline<T>(promise:Promise<T>,ms=10_000):Promise<T>{
 return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new SyncError(503,'Cloud connection timed out. Changes were not confirmed.')),ms);promise.then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})});
}
export async function releasePublicCloud(){
 const previous=connection;connection=undefined;if(!previous)return;const {db,sdk}=await previous;await sdk.terminate(db);
}
function assertIdentity(uid:string){
 const auth=publicAccount.getSnapshot();
 if(auth.status!=='verified'||auth.uid!==uid)throw new SyncError(409,'Account changed. No cloud data was exposed.','account_changed');
}
async function db(){
 // Single selected public backend; do not initialize D1 or any Firebase
 // database for default local / private builds.
 if(!publicCloudConfig||publicCloudConfig.backend!=='firestore')throw new SyncError(503,'Public cloud sync is not enabled.');
 if(!connection)connection=Promise.all([publicAccount.app(),import('firebase/firestore')]).then(([app,sdk])=>({db:sdk.initializeFirestore(app,{localCache:sdk.memoryLocalCache()}),sdk}));
 return connection;
}
type Row={revision:unknown;state:unknown;updatedAt:unknown;schemaVersion?:unknown};
export function parsePublicRow(data:Row):{revision:number;state:State;updatedAt:number}{
 if(!Number.isSafeInteger(data.revision)||Number(data.revision)<1||typeof data.state!=='string'||enc.encode(data.state).length>MAX_BYTES)throw new SyncError(409,'Saved kitchen requires recovery; no changes made.');
 let state:unknown;try{state=JSON.parse(data.state)}catch{throw new SyncError(409,'Saved kitchen requires recovery; no changes made.');}
 if(!validState(state)||state.version===2&&data.schemaVersion!==2||data.schemaVersion!==undefined&&data.schemaVersion!==state.version)throw new SyncError(409,'Saved kitchen requires recovery or a newer app; no changes made.');
 const stamp=data.updatedAt as {toMillis?:()=>number}|null;
 const updatedAt=typeof stamp?.toMillis==='function'?stamp.toMillis():NaN;
 if(!Number.isSafeInteger(updatedAt)||updatedAt<0)throw new SyncError(409,'Saved kitchen requires recovery; no changes made.');
 return {state,revision:Number(data.revision),updatedAt};
}
export function validatePublicWrite(state:State,expectedRevision:number,scope:string,expectedScope?:string){
 if(expectedScope!==scope)throw new SyncError(409,'Cloud identity could not be verified.','account_changed');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision>=Number.MAX_SAFE_INTEGER||!validWritableState(state))throw new SyncError(400,'Kitchen data has invalid dates or unsupported fields. Export a backup before correcting it; no cloud data was changed.');
 const serialized=JSON.stringify(state);
 if(enc.encode(serialized).length>MAX_BYTES)throw new SyncError(413,'Kitchen exceeds the current 600 KB sync limit. Export a backup; no cloud records were replaced.');
 return serialized;
}
export function assertPublicRevision(actual:number,expected:number){
 if(actual!==expected)throw new SyncError(409,'This kitchen changed on another device. Review both copies before replacing anything.');
}
export async function readPublicKitchen():Promise<CloudSnapshot>{
 try{
  const {uid,scope}=await identity(),{db:firestore,sdk}=await db();
  assertIdentity(uid);
  const snapshot=await deadline(sdk.getDocFromServer(sdk.doc(firestore,'kitchens',uid)));
  // Never fall back to a locally cached Firestore record after a failed read.
  assertIdentity(uid);
  if(!snapshot.exists())return {revision:0,state:null,scope};
  return {...parsePublicRow(snapshot.data() as Row),scope};
 }catch(e){throw mapError(e)}
}
export async function writePublicKitchen(state:State,expectedRevision:number,expectedScope?:string):Promise<number>{
 try{
  const {uid,scope}=await identity(),serialized=validatePublicWrite(state,expectedRevision,scope,expectedScope),{db:firestore,sdk}=await db(),ref=sdk.doc(firestore,'kitchens',uid);
  assertIdentity(uid);
  await deadline(sdk.runTransaction(firestore,async txn=>{
   assertIdentity(uid);
   const prior=await txn.get(ref);assertIdentity(uid);
   const previous=prior.exists()?parsePublicRow(prior.data() as Row):null;
   const actual=previous?.revision??0;
   if(previous&&previous.state.version>state.version)throw new SyncError(409,'A newer kitchen version exists. Update the app before replacing records.');
   // Firestore may retry contention. The original expected revision never
   // changes, so a retry cannot silently replace another device's edits.
   assertPublicRevision(actual,expectedRevision);
   txn.set(ref,{revision:expectedRevision+1,state:serialized,updatedAt:sdk.serverTimestamp(),...(state.version===2?{schemaVersion:2}:{})});
  },{maxAttempts:3}));
  assertIdentity(uid);
  return expectedRevision+1;
 }catch(e){throw mapError(e)}
}
