import {useState} from 'react';
import {editorialSample} from './editorialSample.ts';
import type {State} from './model.ts';
import type {useKitchen} from './useKitchen.ts';
/** Only selected by explicit review build + query parameter. No storage,
 * identity, network request, or private/public kitchen access. Reload resets. */
export function useEditorialSample(prepare:(s:State)=>State):ReturnType<typeof useKitchen>{
 const [s,setS]=useState(()=>prepare(editorialSample(import.meta.env.VITE_MONTHLY_REVIEW==='1')));
 const no=async()=>false;
 const noop=async()=>{};
 return {s,setS,ready:true,mode:'local',syncStatus:'Design sample · no cloud connection; edits reset on reload',lastSync:null,paused:false,saveErr:'',legacyExists:false,enable:noop,pull:no,retry:()=>{},vaultExists:false,vaultUnlocked:false,offlineStatus:'Encrypted offline copy is unavailable in this design sample.',offlineBusy:false,enableOffline:noop,unlockOffline:noop,clearOffline:noop,reconnectOffline:noop,beforeAccountEnter:async()=>{throw Error('This design sample is not an account kitchen.')},beforeAccountExit:noop};
}
