// Test-only fixture selected by public-account-fixture.config.mjs. NEVER used
// by the application build or a production deployment. It models cloud CAS;
// Firestore's real server rules have a separate emulator suite.
import {publicAccount} from '../../../src/publicAccount.ts';
import {publicCloudConfig} from '../../../src/publicCloudConfig.ts';
import {publicKitchenScope,validatePublicWrite} from '../../../src/publicFirestore.ts';
import type {State} from '../../../src/model.ts';
import {SyncError} from '../../../src/sync.ts';
async function identity(){const {uid,token}=await publicAccount.token();return {uid,token,scope:await publicKitchenScope(publicCloudConfig!.projectId,uid)}}
export async function readPublicKitchen(){const {token,scope}=await identity();const response=await fetch('/__fixture/public-kitchen',{headers:{Authorization:'Bearer '+token}});if(!response.ok)throw new SyncError(response.status,'Fixture read failed');return {...await response.json(),scope};}
export async function writePublicKitchen(state:State,revision:number,expectedScope?:string){
 const {token,scope}=await identity();validatePublicWrite(state,revision,scope,expectedScope);
 const response=await fetch('/__fixture/public-kitchen',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({state,revision})});
 if(!response.ok)throw new SyncError(response.status,'This kitchen changed on another device. Review both copies before replacing anything.');
 return (await response.json()).revision;
}
