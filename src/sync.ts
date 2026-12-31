import type {State} from './model.ts';
import {publicCloudEnabled} from './publicCloudConfig.ts';
import {publicAccount} from './publicAccount.ts';
export type CloudSnapshot={revision:number;state:State|null;updatedAt?:number;scope:string};
export class SyncError extends Error {status:number;code?:string;constructor(status:number,message:string,code?:string){super(message);this.status=status;this.code=code}}
function disabled(){return new SyncError(404,'Device-only mode; public account sync is not enabled.');}
export async function readCloud():Promise<CloudSnapshot>{if(!publicCloudEnabled)throw disabled();if(publicAccount.getSnapshot().status!=='verified')throw new SyncError(401,'Sign in with a verified account.');return (await import('./publicFirestore.ts')).readPublicKitchen();}
export async function writeCloud(state:State,expectedRevision:number,expectedScope?:string):Promise<number>{if(!publicCloudEnabled)throw disabled();return (await import('./publicFirestore.ts')).writePublicKitchen(state,expectedRevision,expectedScope);}
