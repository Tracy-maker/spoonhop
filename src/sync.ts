import type {State} from './model.ts';
export type CloudSnapshot={revision:number;state:State|null;updatedAt?:number;scope:string};
export class SyncError extends Error {status:number;code?:string;constructor(status:number,message:string,code?:string){super(message);this.status=status;this.code=code}}
const disabled=()=>new SyncError(404,'Cloud sync is disabled in this public demo. Use the browser-only sample kitchen.');
export async function readCloud():Promise<CloudSnapshot>{throw disabled()}
export async function writeCloud(_state:State,_expectedRevision:number,_expectedScope?:string):Promise<number>{throw disabled()}
