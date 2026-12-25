import {useCallback,useEffect,useRef,useState} from 'react';
import {initial,loadState,saveState,type State} from './model.ts';
import {readCloud,writeCloud,SyncError} from './sync.ts';
type Mode='opening'|'local'|'available'|'cloud'|'unavailable';
const hasKitchen=(s:State)=>s.batches.length+s.logs.length+s.meals.length+s.shopping.length+s.favorites.length+s.customRecipes.length>0;
export function useKitchen(prepare:(s:State)=>State){
 const [s,setS]=useState<State>(initial);const [ready,setReady]=useState(false);
 const [mode,setMode]=useState<Mode>('opening');const [syncStatus,setSyncStatus]=useState('Opening kitchen…');
 const [paused,setPaused]=useState(false);const [lastSync,setLastSync]=useState<number|null>(null);const failure=useRef<'conflict'|'network'|'invalid'|null>(null);const [tick,setTick]=useState(0);const [saveErr,setSaveErr]=useState('');
 const [legacyExists,setLegacyExists]=useState(false);
 const ref=useRef(s);ref.current=s;const revision=useRef(0);const saved=useRef('');const busy=useRef(false);const modeRef=useRef<Mode>('opening');modeRef.current=mode;
 const open=useCallback(async()=>{try{
  const cloud=await readCloud();
  if(cloud.state){revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(prepare(cloud.state));setMode('cloud');setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());failure.current=null;}
  else{const legacy=await loadState().catch(()=>initial());setLegacyExists(hasKitchen(legacy));setS(prepare(initial()));setMode('available');setSyncStatus('Cloud sync available · not enabled');}
 }catch(e){
  const code=e instanceof SyncError?e.status:503;
  if(code===404||code===401||code===405){try{setS(prepare(await loadState()));setMode('local');setSyncStatus('Device-only mode · cloud unavailable');}catch{setS(prepare(initial()));setMode('unavailable');setSaveErr('Storage unavailable. Export any new data before leaving.')}}
  else {setS(prepare(initial()));setMode('unavailable');setSyncStatus('Cloud connection unavailable · no saved records loaded');}
 }finally{setReady(true)}},[]);
 useEffect(()=>{void open()},[open]);
 useEffect(()=>{if(ready&&mode==='local')saveState(s).catch(()=>setSaveErr('Device storage could not save. Export a backup.'))},[s,ready,mode]);
 const isDirty=()=>JSON.stringify(ref.current)!==saved.current;
 const flush=useCallback(async()=>{if(modeRef.current!=='cloud'||busy.current||!isDirty())return;busy.current=true;const snapshot=ref.current,serialized=JSON.stringify(snapshot);setSyncStatus('Saving to cloud…');try{revision.current=await writeCloud(snapshot,revision.current);saved.current=serialized;setSyncStatus('Cloud kitchen · synced');setLastSync(Date.now());failure.current=null;setSaveErr('')}catch(e){setPaused(true);failure.current=e instanceof SyncError&&e.status===409?'conflict':e instanceof SyncError&&[400,413].includes(e.status)?'invalid':'network';setSyncStatus(e instanceof SyncError&&e.status===409?'Conflict · another device changed this kitchen':'Cloud save paused · retry when connected');setSaveErr((e as Error).message)}finally{busy.current=false;setTick(x=>x+1)}},[]);
 useEffect(()=>{if(mode!=='cloud'||paused||!isDirty())return;setSyncStatus('Changes waiting to sync');const t=setTimeout(()=>void flush(),1100);return()=>clearTimeout(t)},[s,mode,paused,tick,flush]);
 const pull=useCallback(async(force=false)=>{if(busy.current||modeRef.current!=='cloud'||!force&&isDirty())return;busy.current=true;try{const cloud=await readCloud();if(!cloud.state)throw Error('Cloud kitchen no longer exists');if(!force&&isDirty())return;if(cloud.revision!==revision.current||force){revision.current=cloud.revision;saved.current=JSON.stringify(cloud.state);setS(cloud.state);}setPaused(false);setSaveErr('');setSyncStatus('Cloud kitchen · synced')}catch(e){setSyncStatus('Unable to refresh cloud kitchen');setSaveErr((e as Error).message)}finally{busy.current=false;setTick(x=>x+1)}},[]);
 useEffect(()=>{if(mode!=='cloud')return;let last=Date.now();const wake=()=>{if(document.visibilityState==='visible'&&Date.now()-last>15_000&&!paused){last=Date.now();void pull()}};window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);return()=>{window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake)}},[mode,paused,pull]);
 useEffect(()=>{if(mode!=='cloud')return;const guard=(e:BeforeUnloadEvent)=>{if(isDirty()){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[mode]);
 const enable=async(importLegacy=false)=>{if(modeRef.current!=='available'||busy.current)return;busy.current=true;try{const before=ref.current;let state=before;if(importLegacy){const legacy=await loadState();if(!hasKitchen(legacy))throw Error('No previous device kitchen found');state=prepare(legacy)}revision.current=await writeCloud(state,0);saved.current=JSON.stringify(state);const changed=ref.current!==before;if(!changed)setS(state);setMode('cloud');setSyncStatus(changed?'Cloud activated · additional local edits retained':'Cloud kitchen · synced');if(changed&&importLegacy){setPaused(true);setSaveErr('Local edits changed during backup import. Export or review before replacing cloud records.')}else setSaveErr('');setLegacyExists(false)}catch(e){setSaveErr((e as Error).message);setSyncStatus('Cloud activation not confirmed')}finally{busy.current=false}};
 useEffect(()=>{const online=()=>{if(modeRef.current==='cloud'&&failure.current==='network'){setPaused(false);setTick(x=>x+1)}};window.addEventListener('online',online);return()=>window.removeEventListener('online',online)},[]);
 const retry=()=>{if(mode==='cloud'){setPaused(false);setTick(x=>x+1)}else void open()};
 return {s,setS,ready,mode,syncStatus,lastSync,paused,saveErr,legacyExists,enable,pull,retry};
}
