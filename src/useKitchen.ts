import {useCallback,useEffect,useRef,useState} from 'react';
import {initial,loadState,saveState,type State} from './model.ts';
import {readCloud,writeCloud,SyncError} from './sync.ts';
import {publicCloudEnabled} from './publicCloudConfig.ts';
import {publicAccount} from './publicAccount.ts';
import {createVault,deleteVault,saveVault,unlockVault,vaultAvailable,type VaultSession} from './offlineVault.ts';
type Mode='opening'|'local'|'available'|'cloud'|'offline'|'unavailable'|'locked';
const identityFailure=(e:unknown)=>e instanceof SyncError&&(e.status===401||e.status===403||e.code==='account_changed');
const hasKitchen=(s:State)=>s.batches.length+s.logs.length+s.meals.length+s.shopping.length+s.favorites.length+s.customRecipes.length+(s.offers?.length||0)+(s.monthlyGoals?.length||0)+(s.foodExpenses?.length||0)+(s.weeklyFoodOverrides?.length||0)>0;
const hasLegacyKitchen=(s:State,empty:State)=>hasKitchen(s)||(publicCloudEnabled&&JSON.stringify(s.settings)!==JSON.stringify(initial().settings)&&JSON.stringify(s.settings)!==JSON.stringify(empty.settings));
export function useKitchen(prepare:(s:State)=>State){
 const [s,setS]=useState<State>(initial);const [ready,setReady]=useState(false);
 const [mode,setMode]=useState<Mode>('opening');const [syncStatus,setSyncStatus]=useState('Opening kitchen…');
 const [paused,setPaused]=useState(false);const [lastSync,setLastSync]=useState<number|null>(null);const failure=useRef<'conflict'|'network'|'invalid'|null>(null);const [tick,setTick]=useState(0);const [saveErr,setSaveErr]=useState('');
 const [legacyExists,setLegacyExists]=useState(false);
 const [vaultExists,setVaultExists]=useState(false),[vaultUnlocked,setVaultUnlocked]=useState(false),[offlineStatus,setOfflineStatus]=useState(''),[offlineBusy,setOfflineBusy]=useState(false);
 const ref=useRef(s);ref.current=s;const revision=useRef(0);const saved=useRef('');const busy=useRef(false);const modeRef=useRef<Mode>('opening');modeRef.current=mode;
 const scope=useRef<string|undefined>(undefined),vault=useRef<VaultSession|null>(null),vaultQueue=useRef<Promise<void>>(Promise.resolve()),lastVault=useRef(''),lastVaultFingerprint=useRef(''),vaultAction=useRef(false);
 const guestQueue=useRef<Promise<void>>(Promise.resolve());
 const isDirty=()=>JSON.stringify(ref.current)!==saved.current;
 const lockedFrom=useRef<'available'|'cloud'>('cloud');
 // Retain pending edits in this tab, but never expose the previous kitchen to
 // a different signed-in account. Resume only after the original scope verifies.
 const lockAccount=useCallback(()=>{
  if(modeRef.current==='available'||modeRef.current==='cloud')lockedFrom.current=modeRef.current;
  modeRef.current='locked';setMode('locked');setPaused(true);failure.current='conflict';
  vault.current=null;setVaultUnlocked(false);
  setSyncStatus('Kitchen locked · verify the original account');setSaveErr('Sign in with the original account to recover this kitchen. Unsaved edits remain in this tab.');
 },[]);
 const recoverAccount=useCallback(async()=>{
  if(modeRef.current!=='locked'||busy.current)return;busy.current=true;
  try{const cloud=await readCloud();
   if(!scope.current||cloud.scope!==scope.current)throw Error('Sign in with the original account to recover this kitchen. Unsaved edits remain in this tab.');
   if(lockedFrom.current==='available'&&!cloud.state){modeRef.current='available';setMode('available');setPaused(false);setSaveErr('');failure.current=null;setSyncStatus('Cloud sync available · not enabled');return;}
   if(!cloud.state)throw Error('Original cloud kitchen could not be verified. Keep this tab open.');
   const dirty=isDirty()&&JSON.stringify(ref.current)!==JSON.stringify(cloud.state),conflict=dirty&&revision.current!==cloud.revision;
   if(dirty){saved.current=JSON.stringify(cloud.state);if(!conflict)revision.current=cloud.revision;}
   else{revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));}
   modeRef.current='cloud';setMode('cloud');setPaused(conflict);failure.current=conflict?'conflict':null;setSaveErr(conflict?'Unsaved edits retained. Export before choosing the newer cloud version.':'');setSyncStatus(conflict?'Conflict · another device changed this kitchen':dirty?'Changes waiting to sync':'Cloud kitchen · synced');setLastSync(Date.now());
  }catch(e){setSaveErr((e as Error).message)}finally{busy.current=false;setTick(x=>x+1)}
 },[]);

 const open=useCallback(async()=>{try{
  const cloud=await readCloud();scope.current=cloud.scope;
  if(cloud.state){revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));setMode('cloud');setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());failure.current=null;}
  else{const legacy=await loadState().catch(()=>initial());const empty=prepare(initial());saved.current=JSON.stringify(empty);setLegacyExists(hasLegacyKitchen(legacy,empty));setS(empty);setMode('available');setSyncStatus('Cloud sync available · not enabled');}
 }catch(e){
  scope.current=undefined;const code=e instanceof SyncError?e.status:503;
  if((code===404||code===401||code===405)&&!(publicCloudEnabled&&publicAccount.getSnapshot().uid)){try{setS(prepare(await loadState()));setMode('local');setSyncStatus('Device-only mode · cloud unavailable');}catch{setS(prepare(initial()));setMode('unavailable');setSaveErr('Storage unavailable. Export any new data before leaving.')}}
  else {setS(prepare(initial()));setMode('unavailable');setSyncStatus('Cloud connection unavailable · no saved records loaded');}
 }finally{setReady(true)}},[]);
 useEffect(()=>{void open();void vaultAvailable().then(setVaultExists).catch(()=>setOfflineStatus('Offline storage unavailable. Export manual backups instead.'))},[open]);
 useEffect(()=>{if(ready&&mode==='local'){guestQueue.current=guestQueue.current.catch(()=>{}).then(()=>saveState(s));void guestQueue.current.catch(()=>setSaveErr('Device storage could not save. Export a backup.'))}},[s,ready,mode]);
 const flush=useCallback(async()=>{if(modeRef.current!=='cloud'||busy.current||!isDirty())return;busy.current=true;const snapshot=ref.current,serialized=JSON.stringify(snapshot);setSyncStatus('Saving to cloud…');try{
  revision.current=await writeCloud(snapshot,revision.current,scope.current);saved.current=serialized;setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());failure.current=null;setSaveErr('')
 }catch(e){if(identityFailure(e)){lockAccount();return;}setPaused(true);failure.current=e instanceof SyncError&&e.status===409?'conflict':e instanceof SyncError&&[400,413].includes(e.status)?'invalid':'network';setSyncStatus(e instanceof SyncError&&e.status===409?'Conflict · another device changed this kitchen':'Cloud save paused · retry when connected');setSaveErr((e as Error).message)}finally{busy.current=false;setTick(x=>x+1)}},[lockAccount]);
 useEffect(()=>{if(mode!=='cloud'||paused||!isDirty())return;setSyncStatus('Changes waiting to sync');const t=setTimeout(()=>void flush(),1100);return()=>clearTimeout(t)},[s,mode,paused,tick,flush]);
 const pull=useCallback(async(force=false)=>{if(busy.current||!['cloud','available'].includes(modeRef.current))return false;busy.current=true;try{const cloud=await readCloud();
  if(!scope.current||scope.current!==cloud.scope){lockAccount();return false;}
  if(modeRef.current==='available'){
   // Another signed-in device may activate this kitchen after this tab opened.
   // Adopt it only when clean; otherwise retain the unsaved local edits and
   // explicitly resolve the conflict. Revision zero cannot overwrite the cloud.
   if(!cloud.state)return true;
   const dirty=isDirty()&&JSON.stringify(ref.current)!==JSON.stringify(cloud.state);
   modeRef.current='cloud';setMode('cloud');setLegacyExists(false);
   if(dirty&&!force){setPaused(true);failure.current='conflict';setSyncStatus('Conflict · another device changed this kitchen');setSaveErr('Unsaved edits retained. Export before choosing the newer cloud version.');return true;}
   revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));setPaused(false);failure.current=null;setSaveErr('');setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());return true;
  }
  if(!cloud.state)throw Error('Cloud kitchen no longer exists');if(!force&&isDirty())return true;
  scope.current=cloud.scope;if(cloud.revision!==revision.current||force){revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));}setPaused(false);failure.current=null;setSaveErr('');setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());return true;
 }catch(e){if(identityFailure(e))lockAccount();else{setSyncStatus('Unable to refresh cloud kitchen');setSaveErr((e as Error).message)}return false}finally{busy.current=false;setTick(x=>x+1)}},[lockAccount]);
 // No subscription or new provider: refresh the existing account-bound endpoint
 // only in a visible, online, recently active cloud tab. Stop background/idle
 // polling, bound automatic reads and back off after a connection failure.
 useEffect(()=>{
  if(mode!=='cloud'&&mode!=='available')return;
  let lastAttempt=0,lastActivity=Date.now(),nextAttempt=0,autoReads=0,disposed=false;
  const active=()=>{lastActivity=Date.now()};
  const refresh=async(automatic:boolean)=>{
   const now=Date.now();
   if(disposed||document.visibilityState!=='visible'||!navigator.onLine||busy.current||now<nextAttempt||now-lastAttempt<15_000)return;
   if(automatic&&(isDirty()||now-lastActivity>10*60_000||autoReads>=120))return;
   lastAttempt=now;if(automatic)autoReads++;
   const ok=await pull();if(!ok&&!disposed)nextAttempt=Date.now()+3*60_000;
  };
  const wake=()=>{if(document.visibilityState!=='visible')return;active();void refresh(false)};
  const online=()=>{nextAttempt=0;wake()};
  const timer=window.setInterval(()=>void refresh(true),45_000);
  window.addEventListener('focus',wake);window.addEventListener('online',online);
  window.addEventListener('pointerdown',active);window.addEventListener('keydown',active);
  document.addEventListener('visibilitychange',wake);
  return()=>{disposed=true;clearInterval(timer);window.removeEventListener('focus',wake);window.removeEventListener('online',online);window.removeEventListener('pointerdown',active);window.removeEventListener('keydown',active);document.removeEventListener('visibilitychange',wake)};
 },[mode,pull]);
 useEffect(()=>{if(mode!=='cloud'&&mode!=='offline'&&mode!=='locked')return;const guard=(e:BeforeUnloadEvent)=>{if(isDirty()&&(mode==='cloud'||mode==='locked'||lastVault.current!==JSON.stringify(ref.current))){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[mode]);
 const enable=async(importLegacy=false)=>{if(modeRef.current!=='available'||busy.current)return;busy.current=true;try{const before=ref.current;let state=before;if(importLegacy){const legacy=await loadState();if(!hasLegacyKitchen(legacy,prepare(initial())))throw Error('No previous device kitchen found');state=prepare(legacy)}revision.current=await writeCloud(state,0,scope.current);saved.current=JSON.stringify(state);const changed=ref.current!==before;if(!changed)setS(state);setMode('cloud');setLastSync(Date.now());setSyncStatus(changed?'Cloud activated · additional local edits retained':'Cloud kitchen · synced');if(changed&&importLegacy){setPaused(true);setSaveErr('Local edits changed during backup import. Export or review before replacing cloud records.')}else setSaveErr('');setLegacyExists(false)}catch(e){if(identityFailure(e))lockAccount();else{setSaveErr((e as Error).message);setSyncStatus('Cloud activation not confirmed')}}finally{busy.current=false}};
 // Explicit, encrypted trusted-device copy. Snapshot writes are serialized so
 // slow crypto/IndexedDB operations cannot overwrite a later edit with an older one.
 useEffect(()=>{
  const session=vault.current;if(!vaultUnlocked||!session||mode!=='cloud'&&mode!=='offline')return;
  if(mode==='cloud'&&scope.current!==session.scope)return;
  const snapshot=s,serialized=JSON.stringify(snapshot),rev=revision.current,dirty=serialized!==saved.current,fingerprint=JSON.stringify([rev,dirty,serialized]);
  if(lastVaultFingerprint.current===fingerprint)return;setOfflineStatus('Saving encrypted offline copy…');
  vaultQueue.current=vaultQueue.current.catch(()=>{}).then(async()=>{
   if(vault.current!==session)return;if(lastVaultFingerprint.current===fingerprint){if(serialized===JSON.stringify(ref.current))setOfflineStatus('Encrypted offline copy saved');return;}try{await saveVault(session,{scope:session.scope,revision:rev,dirty,state:snapshot});if(vault.current===session){lastVault.current=serialized;lastVaultFingerprint.current=fingerprint;if(serialized===JSON.stringify(ref.current))setOfflineStatus('Encrypted offline copy saved')}}catch(e){if(vault.current===session)setOfflineStatus((e instanceof Error?e.message+' ':'')+'Offline copy not saved. Export a backup before leaving.')}
  })
 },[s,mode,tick,vaultUnlocked]);
 const enableOffline=async(pass:string)=>{if(vaultAction.current)return;if(modeRef.current!=='cloud'||!scope.current||revision.current<1||isDirty()||busy.current){setOfflineStatus('Wait for cloud sync before enabling offline access.');return;}
  vaultAction.current=true;setOfflineBusy(true);try{const session=await createVault(scope.current,pass);if(modeRef.current!=='cloud'||scope.current!==session.scope)throw Error('Verify the original account before enabling offline access.');const snapshot=ref.current,rev=revision.current,dirty=isDirty();await saveVault(session,{scope:session.scope,revision:rev,dirty,state:snapshot});setVaultExists(true);if(modeRef.current!=='cloud'||scope.current!==session.scope)throw Error('Offline copy saved but locked. Verify the original account.');vault.current=session;lastVault.current=JSON.stringify(snapshot);lastVaultFingerprint.current=JSON.stringify([rev,dirty,lastVault.current]);setVaultExists(true);setVaultUnlocked(true);setOfflineStatus('Encrypted offline copy saved')}catch(e){setOfflineStatus((e as Error).message)}finally{vaultAction.current=false;setOfflineBusy(false)}
 };
 const unlockOffline=async(pass:string)=>{if(vaultAction.current||busy.current||modeRef.current==='locked')return;vaultAction.current=true;setOfflineBusy(true);
  try{
   if(modeRef.current==='cloud'&&isDirty()||modeRef.current!=='cloud'&&hasKitchen(ref.current))throw Error('Current session has data. Export a backup before unlocking a different copy.');
   const {session,payload}=await unlockVault(pass,scope.current);
   if((modeRef.current as Mode)==='locked')throw Error('Verify the original account before unlocking.');
   vault.current=session;setVaultUnlocked(true);lastVault.current=JSON.stringify(payload.state);lastVaultFingerprint.current=JSON.stringify([payload.revision,payload.dirty,lastVault.current]);
   if(modeRef.current==='cloud'){
    if(payload.dirty){const mismatch=payload.revision!==revision.current;revision.current=payload.revision;setS(prepare(payload.state));setPaused(mismatch);failure.current=mismatch?'conflict':null;setSyncStatus(mismatch?'Conflict · another device changed this kitchen':'Offline changes waiting to sync');if(mismatch)setSaveErr('Offline edits retained. Export a backup before choosing the newer cloud version.')}
    else setTick(x=>x+1);
   }else{scope.current=undefined;revision.current=payload.revision;saved.current=payload.dirty?'':JSON.stringify(payload.state);setS(prepare(payload.state));setMode('offline');setPaused(false);setSyncStatus('Offline kitchen · not connected to cloud');setSaveErr('')}
   setOfflineStatus('Encrypted offline copy unlocked')
  }catch(e){setOfflineStatus((e as Error).message)}finally{vaultAction.current=false;setOfflineBusy(false)}
 };
 const reconnectOffline=useCallback(async()=>{
  const session=vault.current;if(!session||modeRef.current!=='offline'||busy.current)return;busy.current=true;setSyncStatus('Checking the original cloud account…');
  try{const cloud=await readCloud();
   if(cloud.scope!==session.scope||!cloud.state)throw Error('Sign in with the original cloud account to sync. Offline records remain on this device.');
   scope.current=cloud.scope;const dirty=isDirty()&&JSON.stringify(ref.current)!==JSON.stringify(cloud.state),mismatch=dirty&&cloud.revision!==revision.current;
   if(dirty){saved.current=JSON.stringify(cloud.state);if(!mismatch)revision.current=cloud.revision;setPaused(mismatch);failure.current=mismatch?'conflict':null;setSyncStatus(mismatch?'Conflict · another device changed this kitchen':'Offline changes waiting to sync');if(mismatch)setSaveErr('Offline edits retained. Export before choosing the newer cloud version.')}
   else{revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));setPaused(false);failure.current=null;setSyncStatus('Cloud kitchen · synced');setSaveErr('')}
   setMode('cloud');
  }catch(e){scope.current=undefined;setSyncStatus('Offline kitchen · sign in to the original account to sync');setSaveErr((e as Error).message)}
  finally{busy.current=false;setTick(x=>x+1)}
 },[]);
 const clearOffline=async()=>{if(vaultAction.current)return;if(modeRef.current!=='cloud'||!vault.current||vault.current.scope!==scope.current||isDirty()){setOfflineStatus('Sync or export unsynced changes before removing the offline copy.');return;}const session=vault.current;vaultAction.current=true;setOfflineBusy(true);try{vault.current=null;setVaultUnlocked(false);await vaultQueue.current.catch(()=>{});await deleteVault(session);lastVault.current='';lastVaultFingerprint.current='';setVaultExists(false);setOfflineStatus('Offline copy removed from this device')}catch{setOfflineStatus('Unable to remove offline copy. Try again.')}finally{vaultAction.current=false;setOfflineBusy(false)}};
 useEffect(()=>{const online=()=>{if(modeRef.current==='offline'){void reconnectOffline()}else if(modeRef.current==='cloud'&&failure.current==='network'){setPaused(false);setTick(x=>x+1)}};window.addEventListener('online',online);return()=>window.removeEventListener('online',online)},[reconnectOffline]);
 // Persist the guest snapshot before authentication changes the mounted workspace.
 const beforeAccountEnter=async()=>{
  if(modeRef.current==='local'){await guestQueue.current.catch(()=>{});await saveState(ref.current);return;}
  if(modeRef.current==='offline'){if(lastVault.current!==JSON.stringify(ref.current))throw Error('Wait for the encrypted offline copy to save, or export a backup first.');return;}
  if(modeRef.current==='unavailable'||modeRef.current==='available'){if(hasKitchen(ref.current)&&isDirty())throw Error('Export your current unsaved kitchen before switching accounts.');}
 };
 // No sign-out while a write is unresolved; unsaved conflicts remain visible
 // until reconciled, or the user explicitly acknowledges an exported backup.
 const beforeAccountExit=async(discard=false)=>{
  if(busy.current||vaultAction.current)throw Error('Wait for the current save to finish before signing out.');
  if(modeRef.current==='local'){await beforeAccountEnter();return;}
  if(modeRef.current==='cloud'&&isDirty()&&!paused)await flush();
  if(modeRef.current==='offline'&&lastVault.current===JSON.stringify(ref.current))return;
  if(isDirty()&&(modeRef.current==='cloud'||modeRef.current==='available'||modeRef.current==='offline'||modeRef.current==='locked'||modeRef.current==='unavailable'&&hasKitchen(ref.current))&&!discard)throw Error('Unsaved changes remain. Sync or export a backup before signing out.');
 };
 const retry=()=>{if(mode==='locked'){void recoverAccount()}else if(mode==='offline'){void reconnectOffline()}else if(mode==='cloud'){setPaused(false);setTick(x=>x+1)}else void open()};
 return {s,setS,ready,mode,syncStatus,lastSync,paused,saveErr,legacyExists,enable,pull,retry,vaultExists,vaultUnlocked,offlineStatus,offlineBusy,enableOffline,unlockOffline,clearOffline,reconnectOffline,beforeAccountEnter,beforeAccountExit};
}
