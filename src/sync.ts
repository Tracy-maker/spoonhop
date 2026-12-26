import type {State} from './model.ts';
import {validState} from './model.ts';
export type CloudSnapshot={revision:number;state:State|null;updatedAt?:number;scope?:string};
export class SyncError extends Error {status:number;constructor(status:number,message:string){super(message);this.status=status}}
async function query(options:RequestInit={}){
 const c=new AbortController();const timer=setTimeout(()=>c.abort(),8000);
 try{
  const r=await fetch('/api/kitchen',{...options,cache:'no-store',credentials:'same-origin',signal:c.signal});
  let d;try{d=await r.json()}catch{throw new SyncError(r.status,'Cloud sync is not available in this preview')}
  if(!r.ok)throw new SyncError(r.status,d.error||'Cloud sync unavailable');
  return d;
 }catch(e){if(e instanceof SyncError)throw e;throw new SyncError(503,'Connection interrupted; your changes have not been synced.')}finally{clearTimeout(timer)}
}
export async function readCloud():Promise<CloudSnapshot>{const d=await query();if(d.scope!==undefined&&(typeof d.scope!=='string'||!(/^[a-f0-9]{64}$/.test(d.scope))))throw new SyncError(409,'Cloud identity could not be verified');if(!Number.isSafeInteger(d.revision)||d.revision<0||d.revision===0&&d.state!==null||d.revision>0&&!validState(d.state))throw new SyncError(409,'Cloud response could not be verified');return d}
export async function writeCloud(state:State,expectedRevision:number,expectedScope?:string):Promise<number>{const body=JSON.stringify({state,expectedRevision,...(expectedScope?{expectedScope}:{})});if(!validState(state))throw new SyncError(400,'Kitchen changes are invalid; export a backup before correcting them.');if(new TextEncoder().encode(body).length>600_000)throw new SyncError(413,'Kitchen exceeds the current 600 KB sync limit. Export a backup; no cloud records were replaced.');const d=await query({method:'PUT',headers:{'Content-Type':'application/json'},body});if(d.revision!==expectedRevision+1)throw new SyncError(503,'Cloud save was not confirmed');return d.revision}
