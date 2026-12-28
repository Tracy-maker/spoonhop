import {useEffect,useId,useRef,useState} from 'react';
import {Camera,Upload,ReceiptText} from 'lucide-react';
import {tr} from './i18n.ts';

export function useWorkspaceLayout(minWidth=1024){
 const [wide,setWide]=useState(()=>window.matchMedia('(min-width:'+minWidth+'px)').matches);
 useEffect(()=>{const m=window.matchMedia('(min-width:'+minWidth+'px)');const change=()=>setWide(m.matches);m.addEventListener('change',change);return()=>m.removeEventListener('change',change)},[minWidth]);
 return wide;
}
function useCaptureCapability(){
 const [touch,setTouch]=useState(()=>window.matchMedia('(pointer: coarse)').matches&&window.matchMedia('(hover: none)').matches);
 const [availability,setAvailability]=useState<'unknown'|'available'|'unavailable'>(()=>typeof navigator.mediaDevices?.getUserMedia==='function'?'unknown':'unavailable');
 useEffect(()=>{
  const m=window.matchMedia('(pointer: coarse) and (hover: none)');const onChange=()=>setTouch(m.matches);m.addEventListener('change',onChange);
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
  return()=>{active=false;m.removeEventListener('change',onChange);media?.removeEventListener?.('devicechange',inspect);permission?.removeEventListener('change',inspect)}
 },[]);
 return {touch,availability};
}
type Props={label:string;camera?:boolean;disabled?:boolean;onFile:(file:File)=>void;language:string};
export function DeviceCapture({label,camera=false,disabled,onFile,language}:Props){
 const id=useId(),t=(key:string)=>tr(language,key),{touch,availability}=useCaptureCapability(),wide=useWorkspaceLayout();
 const [error,setError]=useState(''),[active,setActive]=useState(false),[opening,setOpening]=useState(false),[videoReady,setVideoReady]=useState(false);
 const stream=useRef<MediaStream|null>(null),alive=useRef(true),video=useRef<HTMLVideoElement>(null);
 // A browser permission prompt may finish after a modal is closed.
 const generation=useRef(0);
 const stop=()=>{generation.current++;stream.current?.getTracks().forEach(track=>track.stop());stream.current=null};
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;stop()}},[]);
 useEffect(()=>{if(active&&video.current&&stream.current)video.current.srcObject=stream.current},[active]);
 async function open(){
  setError('');setOpening(true);const request=++generation.current;
  try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(!alive.current||request!==generation.current){s.getTracks().forEach(track=>track.stop());return}
   stream.current=s;setVideoReady(false);setActive(true);
  }catch{if(alive.current&&request===generation.current)setError('Camera unavailable. Upload an image or enter the details manually.')}
  finally{if(alive.current&&request===generation.current)setOpening(false)}
 }
 function choose(file?:File){if(!file||disabled)return;if(!file.type.startsWith('image/')||file.size>12_000_000){setError('Choose an image under 12 MB.');return}setError('');onFile(file)}
 function capture(){const v=video.current;if(!v?.videoWidth||!v.videoHeight)return;const c=document.createElement('canvas');const scale=Math.min(1,Math.sqrt(12_000_000/(v.videoWidth*v.videoHeight)));c.width=Math.max(1,Math.round(v.videoWidth*scale));c.height=Math.max(1,Math.round(v.videoHeight*scale));c.getContext('2d')?.drawImage(v,0,0,c.width,c.height);c.toBlob(blob=>{if(!alive.current)return;if(blob)choose(new File([blob],'kitchen-camera.jpg',{type:'image/jpeg'}));stop();setActive(false);setVideoReady(false)},'image/jpeg',.9)}
 if(camera&&availability==='unavailable')return <p className="device-capture-note" role="status">{t('Camera unavailable. Upload an image or enter the details manually.')}</p>;
 // Keep native rear-camera capture on touch devices; desktop camera is only opened by an explicit action.
 if(camera&&wide&&!touch)return <div className="device-camera-option">
  {!active?<button className="secondary" type="button" disabled={disabled||opening} onClick={()=>void open()}><Camera size={20}/>{t(opening?'Opening camera…':'Use camera (optional)')}</button>:<><video ref={video} autoPlay playsInline muted onLoadedMetadata={()=>setVideoReady(true)} aria-label={t('Camera preview')}/><div className="two"><button type="button" className="primary" disabled={!videoReady||disabled} onClick={capture}>{t('Take photo')}</button><button type="button" className="secondary" onClick={()=>{stop();setActive(false);setVideoReady(false)}}>{t('Close camera')}</button></div></>}
  {error&&<p role="status">{t(error)}</p>}
 </div>;
 const Icon=camera?Camera:wide?Upload:ReceiptText;
 return <div className={'capture-field '+(!camera&&wide?'device-drop-zone':'')} onDragOver={e=>{if(!camera&&wide){e.preventDefault();e.dataTransfer.dropEffect=disabled?'none':'copy'}}} onDrop={e=>{if(!camera&&wide){e.preventDefault();choose(e.dataTransfer.files[0])}}}>
  <input id={id} type="file" accept="image/*" capture={camera?'environment':undefined} disabled={disabled} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/>
  <label htmlFor={id}><Icon size={22} strokeWidth={1.8}/><span>{t(label)}</span>{!camera&&wide&&<small>{t('or drop an image here')}</small>}</label>
  {error&&<p role="status">{t(error)}</p>}
 </div>
}
