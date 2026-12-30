import {useEffect,useId,useState} from 'react';
import {Camera,Upload,ReceiptText} from 'lucide-react';
import {tr} from './i18n.ts';

export function useWorkspaceLayout(minWidth=1024){
 const [wide,setWide]=useState(()=>window.matchMedia('(min-width:'+minWidth+'px)').matches);
 useEffect(()=>{const m=window.matchMedia('(min-width:'+minWidth+'px)');const change=()=>setWide(m.matches);m.addEventListener('change',change);return()=>m.removeEventListener('change',change)},[minWidth]);
 return wide;
}
/** Layout and capture intent are separate: a wide touch tablet still uses its
 * rear camera; a management workspace keeps uploads and typed entry first. */
export function useHandheldCapture(){
 const compact=!useWorkspaceLayout(768);
 const [touch,setTouch]=useState(()=>window.matchMedia('(pointer: coarse) and (hover: none)').matches);
 useEffect(()=>{const m=window.matchMedia('(pointer: coarse) and (hover: none)');const change=()=>setTouch(m.matches);m.addEventListener('change',change);return()=>m.removeEventListener('change',change)},[]);
 return touch||(compact&&window.screen.width<768);
}
function useCaptureCapability(enabled:boolean){
 const [availability,setAvailability]=useState<'unknown'|'available'|'unavailable'>(()=>typeof navigator.mediaDevices?.getUserMedia==='function'?'unknown':'unavailable');
 useEffect(()=>{
  if(!enabled)return;
  const media=navigator.mediaDevices;let active=true,permission:PermissionStatus|undefined;
  const inspect=async()=>{
   if(typeof media?.getUserMedia!=='function'){if(active)setAvailability('unavailable');return}
   let denied=false,granted=false;
   try{const next=await navigator.permissions.query({name:'camera' as PermissionName});if(active&&permission!==next){permission?.removeEventListener('change',inspect);permission=next;permission.addEventListener('change',inspect)}denied=next.state==='denied';granted=next.state==='granted'}catch{/* Safari may not expose camera permission state. */}
   if(!active)return;
   if(denied){setAvailability('unavailable');return}
   try{const devices=await media.enumerateDevices();if(active)setAvailability(devices.some(d=>d.kind==='videoinput')?'available':granted?'unavailable':'unknown')}catch{if(active)setAvailability('unknown')}
  };
  void inspect();media?.addEventListener?.('devicechange',inspect);
  return()=>{active=false;media?.removeEventListener?.('devicechange',inspect);permission?.removeEventListener('change',inspect)}
 },[enabled]);
 return availability;
}
type Props={label:string;camera?:boolean;disabled?:boolean;onFile:(file:File)=>void;language:string};
export function DeviceCapture({label,camera=false,disabled,onFile,language}:Props){
 const id=useId(),t=(key:string)=>tr(language,key),handheld=useHandheldCapture();
 const availability=useCaptureCapability(camera&&handheld);
 const [error,setError]=useState('');
 function choose(file?:File){if(!file||disabled)return;if(!file.type.startsWith('image/')||file.size>12_000_000){setError('Choose an image under 12 MB.');return}setError('');onFile(file)}
 // Capture is a native mobile/tablet file action. No desktop webcam prompt or
 // stream is opened, regardless of the computer's camera permission.
 if(camera&&!handheld)return null;
 if(camera&&availability==='unavailable')return <p className="device-capture-note" role="status">{t('Camera unavailable. Upload an image or enter the details manually.')}</p>;
 const Icon=camera?Camera:!handheld?Upload:ReceiptText;
 return <div className={'capture-field '+(!camera&&!handheld?'device-drop-zone':'')} onDragOver={e=>{if(!camera&&!handheld){e.preventDefault();e.dataTransfer.dropEffect=disabled?'none':'copy'}}} onDrop={e=>{if(!camera&&!handheld){e.preventDefault();choose(e.dataTransfer.files[0])}}}>
  <input id={id} aria-label={t(label)} type="file" accept="image/*" capture={camera?'environment':undefined} disabled={disabled} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/>
  <label htmlFor={id}><Icon size={22} strokeWidth={1.8}/><span>{t(label)}</span>{!camera&&!handheld&&<small>{t('or drop an image here')}</small>}</label>
  {error&&<p role="status">{t(error)}</p>}
 </div>
}
