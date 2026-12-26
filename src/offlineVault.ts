import {validState,type State} from './model.ts';
export type VaultSession={scope:string;salt:Uint8Array<ArrayBuffer>;key:CryptoKey;sequence:number};
export type VaultPayload={scope:string;revision:number;dirty:boolean;state:State};
type Envelope={v:1;sequence:number;scope:string;salt:number[];iv:number[];cipher:ArrayBuffer};
const dbName='spoonhop-offline-vault',storeName='vault',entry='current';
const validScope=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
async function db(){return new Promise<IDBDatabase>((res,rej)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore(storeName);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function readEnvelope(){const d=await db();return new Promise<Envelope|undefined>((res,rej)=>{const t=d.transaction(storeName),r=t.objectStore(storeName).get(entry);r.onsuccess=()=>{d.close();res(r.result)};r.onerror=()=>{d.close();rej(r.error)}})}
async function mutate(session:VaultSession,value?:Envelope){const d=await db();return new Promise<void>((res,rej)=>{
 const t=d.transaction(storeName,'readwrite'),store=t.objectStore(storeName),r=store.get(entry);let conflict=false;
 r.onsuccess=()=>{const old=r.result as Envelope|undefined;const actual=old?.sequence||0;
  if(actual!==session.sequence||(old&&old.scope!==session.scope)){conflict=true;t.abort();return}
  if(value)store.put(value,entry);else store.delete(entry)
 };
 t.oncomplete=()=>{d.close();session.sequence=value?.sequence||0;res()};t.onerror=()=>{d.close();rej(t.error)};t.onabort=()=>{d.close();rej(conflict?Error('Another tab changed the offline copy. Export this session before reopening.'):t.error)}
})}
export async function vaultAvailable(){return !!await readEnvelope()}
const encoder=new TextEncoder();
async function derive(passphrase:string,salt:Uint8Array<ArrayBuffer>){const material=await crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export async function createVault(scope:string,passphrase:string):Promise<VaultSession>{
 if(!validScope(scope)||passphrase.length<10||passphrase.length>512)throw Error('Use a private offline passphrase of at least 10 characters.');
 if(await vaultAvailable())throw Error('An encrypted offline copy already exists. Unlock it or export and delete it first.');
 const salt=crypto.getRandomValues(new Uint8Array(16));return {scope,salt,key:await derive(passphrase,salt),sequence:0}
}
export async function saveVault(session:VaultSession,payload:VaultPayload){
 if(payload.scope!==session.scope||!validState(payload.state)||!Number.isSafeInteger(payload.revision)||payload.revision<1)throw Error('Offline copy could not be verified.');
 // Never persist a plaintext kitchen, passphrase, or raw account identity.
 const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(session.scope)},session.key,encoder.encode(JSON.stringify(payload)));
 await mutate(session,{v:1,sequence:session.sequence+1,scope:session.scope,salt:[...session.salt],iv:[...iv],cipher})
}
export async function unlockVault(passphrase:string,expectedScope?:string):Promise<{session:VaultSession;payload:VaultPayload}>{
 const v=await readEnvelope();if(!v||v.v!==1||!Number.isSafeInteger(v.sequence)||v.sequence<1||!validScope(v.scope)||!Array.isArray(v.salt)||v.salt.length!==16||!Array.isArray(v.iv)||v.iv.length!==12)throw Error('No usable encrypted offline copy.');
 if(expectedScope&&expectedScope!==v.scope)throw Error('Offline copy belongs to a different signed-in account.');
 try{const salt=new Uint8Array(v.salt),key=await derive(passphrase,salt);const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(v.iv),additionalData:encoder.encode(v.scope)},key,v.cipher);const payload=JSON.parse(new TextDecoder().decode(raw));if(payload.scope!==v.scope||typeof payload.dirty!=='boolean'||!Number.isSafeInteger(payload.revision)||payload.revision<1||!validState(payload.state))throw Error('Invalid');return {session:{scope:v.scope,salt,key,sequence:v.sequence},payload}}
 catch{throw Error('Unable to unlock offline copy. Check the passphrase or recover from a backup.')}
}
export async function deleteVault(session:VaultSession){await mutate(session)}
