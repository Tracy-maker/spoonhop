import {useCallback,useEffect,useRef,useState} from 'react';
import {initial,loadState,saveState,type State} from './model.ts';
import {readCloud,writeCloud,SyncError} from './sync.ts';
import {createVault,deleteVault,saveVault,unlockVault,vaultAvailable,type VaultSession} from './offlineVault.ts';
type Mode='opening'|'local'|'available'|'cloud'|'offline'|'unavailable';
const hasKitchen=(s:State)=>s.batches.length+s.logs.length+s.meals.length+s.shopping.length+s.favorites.length+s.customRecipes.length>0;
export function useKitchen(prepare:(s:State)=>State){
 const [s,setS]=useState<State>(initial);const [ready,setReady]=useState(false);
 const [mode,setMode]=useState<Mode>('opening');const [syncStatus,setSyncStatus]=useState('Opening kitchen…');
 const [paused,setPaused]=useState(false);const [lastSync,setLastSync]=useState<number|null>(null);const failure=useRef<'conflict'|'network'|'invalid'|null>(null);const [tick,setTick]=useState(0);const [saveErr,setSaveErr]=useState('');
 const [legacyExists,setLegacyExists]=useState(false);
 const [vaultExists,setVaultExists]=useState(false),[vaultUnlocked,setVaultUnlocked]=useState(false),[offlineStatus,setOfflineStatus]=useState(''),[offlineBusy,setOfflineBusy]=useState(false);
 const ref=useRef(s);ref.current=s;const revision=useRef(0);const saved=useRef('');const busy=useRef(false);const modeRef=useRef<Mode>('opening');modeRef.current=mode;
 const scope=useRef<string|undefined>(undefined),vault=useRef<VaultSession|null>(null),vaultQueue=useRef<Promise<void>>(Promise.resolve()),lastVault=useRef(''),lastVaultFingerprint=useRef(''),vaultAction=useRef(false);
 const isDirty=()=>JSON.stringify(ref.current)!==saved.current;
 const open=useCallback(async()=>{try{
  const cloud=await readCloud();scope.current=cloud.scope;
  if(cloud.state){revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));setMode('cloud');setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());failure.current=null;}
  else{const legacy=await loadState().catch(()=>initial());setLegacyExists(hasKitchen(legacy));setS(prepare(initial()));setMode('available');setSyncStatus('Cloud sync available · not enabled');}
 }catch(e){
  scope.current=undefined;const code=e instanceof SyncError?e.status:503;
  if(code===404||code===401||code===405){try{setS(prepare(await loadState()));setMode('local');setSyncStatus('Device-only mode · cloud unavailable');}catch{setS(prepare(initial()));setMode('unavailable');setSaveErr('Storage unavailable. Export any new data before leaving.')}}
  else {setS(prepare(initial()));setMode('unavailable');setSyncStatus('Cloud connection unavailable · no saved records loaded');}
 }finally{setReady(true)}},[]);
 useEffect(()=>{void open();void vaultAvailable().then(setVaultExists).catch(()=>setOfflineStatus('Offline storage unavailable. Export manual backups instead.'))},[open]);
 useEffect(()=>{if(ready&&mode==='local')saveState(s).catch(()=>setSaveErr('Device storage could not save. Export a backup.'))},[s,ready,mode]);
 const flush=useCallback(async()=>{if(modeRef.current!=='cloud'||busy.current||!isDirty())return;busy.current=true;const snapshot=ref.current,serialized=JSON.stringify(snapshot);setSyncStatus('Saving to cloud…');try{
  revision.current=await writeCloud(snapshot,revision.current,scope.current);saved.current=serialized;setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());failure.current=null;setSaveErr('')
 }catch(e){setPaused(true);failure.current=e instanceof SyncError&&e.status===409?'conflict':e instanceof SyncError&&[400,413].includes(e.status)?'invalid':'network';setSyncStatus(e instanceof SyncError&&e.status===409?'Conflict · another device changed this kitchen':'Cloud save paused · retry when connected');setSaveErr((e as Error).message)}finally{busy.current=false;setTick(x=>x+1)}},[]);
 useEffect(()=>{if(mode!=='cloud'||paused||!isDirty())return;setSyncStatus('Changes waiting to sync');const t=setTimeout(()=>void flush(),1100);return()=>clearTimeout(t)},[s,mode,paused,tick,flush]);
 const pull=useCallback(async(force=false)=>{if(busy.current||modeRef.current!=='cloud'||!force&&isDirty())return;busy.current=true;try{const cloud=await readCloud();
  if(scope.current&&scope.current!==cloud.scope){setPaused(true);failure.current='conflict';throw Error('Signed-in account changed. Export unsynced changes; different-account data was not loaded.')}
  if(!cloud.state)throw Error('Cloud kitchen no longer exists');if(!force&&isDirty())return;
  scope.current=cloud.scope;if(cloud.revision!==revision.current||force){revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(cloud.state);}setPaused(false);setSaveErr('');setSyncStatus('Cloud kitchen · synced')
 }catch(e){setSyncStatus('Unable to refresh cloud kitchen');setSaveErr((e as Error).message)}finally{busy.current=false;setTick(x=>x+1)}},[]);
 useEffect(()=>{if(mode!=='cloud')return;let last=Date.now();const wake=()=>{if(document.visibilityState==='visible'&&Date.now()-last>15_000&&!paused){last=Date.now();void pull()}};window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);return()=>{window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake)}},[mode,paused,pull]);
 useEffect(()=>{if(mode!=='cloud'&&mode!=='offline')return;const guard=(e:BeforeUnloadEvent)=>{if(isDirty()&&(mode==='cloud'||lastVault.current!==JSON.stringify(ref.current))){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[mode]);
 const enable=async(importLegacy=false)=>{if(modeRef.current!=='available'||busy.current)return;busy.current=true;try{const before=ref.current;let state=before;if(importLegacy){const legacy=await loadState();if(!hasKitchen(legacy))throw Error('No previous device kitchen found');state=prepare(legacy)}revision.current=await writeCloud(state,0,scope.current);saved.current=JSON.stringify(state);const changed=ref.current!==before;if(!changed)setS(state);setMode('cloud');setSyncStatus(changed?'Cloud activated · additional local edits retained':'Cloud kitchen · synced');if(changed&&importLegacy){setPaused(true);setSaveErr('Local edits changed during backup import. Export or review before replacing cloud records.')}else setSaveErr('');setLegacyExists(false)}catch(e){setSaveErr((e as Error).message);setSyncStatus('Cloud activation not confirmed')}finally{busy.current=false}};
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
  vaultAction.current=true;setOfflineBusy(true);try{const session=await createVault(scope.current,pass);const snapshot=ref.current,rev=revision.current,dirty=isDirty();await saveVault(session,{scope:session.scope,revision:rev,dirty,state:snapshot});vault.current=session;lastVault.current=JSON.stringify(snapshot);lastVaultFingerprint.current=JSON.stringify([rev,dirty,lastVault.current]);setVaultExists(true);setVaultUnlocked(true);setOfflineStatus('Encrypted offline copy saved')}catch(e){setOfflineStatus((e as Error).message)}finally{vaultAction.current=false;setOfflineBusy(false)}
 };
 const unlockOffline=async(pass:string)=>{if(vaultAction.current||busy.current)return;vaultAction.current=true;setOfflineBusy(true);
  try{
   if(modeRef.current==='cloud'&&isDirty()||modeRef.current!=='cloud'&&hasKitchen(ref.current))throw Error('Current session has data. Export a backup before unlocking a different copy.');
   const {session,payload}=await unlockVault(pass,scope.current);
   vault.current=session;setVaultUnlocked(true);lastVault.current=JSON.stringify(payload.state);lastVaultFingerprint.current=JSON.stringify([payload.revision,payload.dirty,lastVault.current]);
   if(modeRef.current==='cloud'){
    if(payload.dirty){const mismatch=payload.revision!==revision.current;revision.current=payload.revision;setS(payload.state);setPaused(mismatch);failure.current=mismatch?'conflict':null;setSyncStatus(mismatch?'Conflict · another device changed this kitchen':'Offline changes waiting to sync');if(mismatch)setSaveErr('Offline edits retained. Export a backup before choosing the newer cloud version.')}
    else setTick(x=>x+1);
   }else{scope.current=undefined;revision.current=payload.revision;saved.current=payload.dirty?'':JSON.stringify(payload.state);setS(payload.state);setMode('offline');setPaused(false);setSyncStatus('Offline kitchen · not connected to cloud');setSaveErr('')}
   setOfflineStatus('Encrypted offline copy unlocked')
  }catch(e){setOfflineStatus((e as Error).message)}finally{vaultAction.current=false;setOfflineBusy(false)}
 };
 const reconnectOffline=useCallback(async()=>{
  const session=vault.current;if(!session||modeRef.current!=='offline'||busy.current)return;busy.current=true;setSyncStatus('Checking the original cloud account…');
  try{const cloud=await readCloud();
   if(cloud.scope!==session.scope||!cloud.state)throw Error('Sign in with the original cloud account to sync. Offline records remain on this device.');
   scope.current=cloud.scope;const dirty=isDirty()&&JSON.stringify(ref.current)!==JSON.stringify(cloud.state),mismatch=dirty&&cloud.revision!==revision.current;
   if(dirty){saved.current=JSON.stringify(cloud.state);if(!mismatch)revision.current=cloud.revision;setPaused(mismatch);failure.current=mismatch?'conflict':null;setSyncStatus(mismatch?'Conflict · another device changed this kitchen':'Offline changes waiting to sync');if(mismatch)setSaveErr('Offline edits retained. Export before choosing the newer cloud version.')}
   else{revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(cloud.state);setPaused(false);failure.current=null;setSyncStatus('Cloud kitchen · synced');setSaveErr('')}
   setMode('cloud');
  }catch(e){scope.current=undefined;setSyncStatus('Offline kitchen · sign in to the original account to sync');setSaveErr((e as Error).message)}
  finally{busy.current=false;setTick(x=>x+1)}
 },[]);
 const clearOffline=async()=>{if(vaultAction.current)return;if(modeRef.current!=='cloud'||!vault.current||vault.current.scope!==scope.current||isDirty()){setOfflineStatus('Sync or export unsynced changes before removing the offline copy.');return;}const session=vault.current;vaultAction.current=true;setOfflineBusy(true);try{vault.current=null;setVaultUnlocked(false);await vaultQueue.current.catch(()=>{});await deleteVault(session);lastVault.current='';lastVaultFingerprint.current='';setVaultExists(false);setOfflineStatus('Offline copy removed from this device')}catch{setOfflineStatus('Unable to remove offline copy. Try again.')}finally{vaultAction.current=false;setOfflineBusy(false)}};
 useEffect(()=>{const online=()=>{if(modeRef.current==='offline'){void reconnectOffline()}else if(modeRef.current==='cloud'&&failure.current==='network'){setPaused(false);setTick(x=>x+1)}};window.addEventListener('online',online);return()=>window.removeEventListener('online',online)},[reconnectOffline]);
 const retry=()=>{if(mode==='offline'){void reconnectOffline()}else if(mode==='cloud'){setPaused(false);setTick(x=>x+1)}else void open()};
 return {s,setS,ready,mode,syncStatus,lastSync,paused,saveErr,legacyExists,enable,pull,retry,vaultExists,vaultUnlocked,offlineStatus,offlineBusy,enableOffline,unlockOffline,clearOffline,reconnectOffline};
}
