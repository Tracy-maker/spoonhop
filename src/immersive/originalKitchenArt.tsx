import {useEffect,useState} from 'react';
import {immersiveEnabled,immersiveBlobURL} from './assets.ts';
/** The exact approved Australian kitchen illustration, already verified in the
 * existing mobile-home static gallery. No replacement or external image API. */
export function useOriginalKitchenArt(enabled=immersiveEnabled){
 const [retrying,setRetrying]=useState(0),[url,setUrl]=useState<string|null>(null),[status,setStatus]=useState<'loading'|'ready'|'unavailable'>(enabled?'loading':'unavailable');
 useEffect(()=>{if(!enabled){setUrl(null);setStatus('unavailable');return}const controller=new AbortController();let objectUrl:string|undefined;
  setStatus('loading');void immersiveBlobURL('mobile-home.webp',controller.signal).then(v=>{if(controller.signal.aborted){URL.revokeObjectURL(v);return}objectUrl=v;setUrl(v);setStatus('ready')}).catch(()=>{if(!controller.signal.aborted){setUrl(null);setStatus('unavailable')}});
  return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)};
 },[enabled,retrying]);return {url,status,retry:()=>setRetrying(n=>n+1),markUnavailable:()=>{setUrl(null);setStatus('unavailable')}};
}
