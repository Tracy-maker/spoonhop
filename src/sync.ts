import type {State} from './model.ts';
import {validState,validWritableState} from './model.ts';
import {publicCloudEnabled} from './publicCloudConfig.ts';
import {publicAccount} from './publicAccount.ts';
export type CloudSnapshot={revision:number;state:State|null;updatedAt?:number;scope:string};
export class SyncError extends Error {status:number;code?:string;constructor(status:number,message:string,code?:string){super(message);this.status=status;this.code=code}}
async function query(options:RequestInit={}){
 const c=new AbortController();const timer=setTimeout(()=>c.abort(),8000);
 try{
  const r=await fetch('/api/kitchen',{...options,cache:'no-store',credentials:'same-origin',signal:c.signal});
  let d;try{d=await r.json()}catch{throw new SyncError(r.status,'Cloud sync is not available in this preview')}
  if(!r.ok)throw new SyncError(r.status,d?.error||'Cloud sync unavailable',d?.code);
  return d;
 }catch(e){if(e instanceof SyncError)throw e;throw new SyncError(503,'Connection interrupted; your changes have not been synced.')}finally{clearTimeout(timer)}
}
export async function readCloud():Promise<CloudSnapshot>{if(publicCloudEnabled){if(publicAccount.getSnapshot().status!=='verified')throw new SyncError(401,'Sign in with a verified account.');return (await import('./publicFirestore.ts')).readPublicKitchen();}const d=await query();if(typeof d?.scope!=='string'||!(/^[a-f0-9]{64}$/.test(d.scope)))throw new SyncError(409,'Cloud identity could not be verified','account_changed');if(!Number.isSafeInteger(d.revision)||d.revision<0||d.revision===0&&d.state!==null||d.revision>0&&!validState(d.state))throw new SyncError(409,'Cloud response could not be verified');return d}
export async function writeCloud(state:State,expectedRevision:number,expectedScope?:string):Promise<number>{if(publicCloudEnabled)return (await import('./publicFirestore.ts')).writePublicKitchen(state,expectedRevision,expectedScope);if(typeof expectedScope!=='string'||!(/^[a-f0-9]{64}$/.test(expectedScope)))throw new SyncError(409,'Cloud identity could not be verified','account_changed');if(!validWritableState(state))throw new SyncError(400,'Kitchen data has invalid dates or unsupported fields. Export a backup before correcting it; no cloud data was changed.');const body=JSON.stringify({state,expectedRevision,expectedScope});if(new TextEncoder().encode(body).length>600_000)throw new SyncError(413,'Kitchen exceeds the current 600 KB sync limit. Export a backup; no cloud records were replaced.');const d=await query({method:'PUT',headers:{'Content-Type':'application/json'},body});if(d?.scope!==expectedScope)throw new SyncError(409,'Cloud identity could not be verified','account_changed');if(d.revision!==expectedRevision+1)throw new SyncError(503,'Cloud save was not confirmed');return d.revision}
