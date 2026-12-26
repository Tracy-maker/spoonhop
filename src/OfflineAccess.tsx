import {useState} from 'react';
import {tr} from './i18n.ts';
type Props={mode:string;language:string;exists:boolean;unlocked:boolean;status:string;busy:boolean;onEnable:(pass:string)=>Promise<void>;onUnlock:(pass:string)=>Promise<void>;onClear:()=>Promise<void>;onReconnect:()=>Promise<void>};
export function OfflineAccess({mode,language,exists,unlocked,status,busy,onEnable,onUnlock,onClear,onReconnect}:Props){
 const t=(s:string)=>tr(language,s),[pass,setPass]=useState(''),[confirmPass,setConfirmPass]=useState('');
 return <section className="box form" aria-label={t('Trusted device offline access')}>
  <h3>{t('Trusted device offline access')}</h3>
  <p>{t('An optional encrypted copy on this device. It requires your private passphrase after reopening; only the original signed-in account can sync it.')}</p>
  {status&&<p role="status">{t(status)}</p>}
  {!unlocked&&(exists||mode==='cloud')&&<><label>{t('Offline passphrase')}<input type="password" autoComplete={exists?'current-password':'new-password'} value={pass} onChange={e=>setPass(e.target.value)} minLength={10} maxLength={512}/></label>{!exists&&<label>{t('Confirm offline passphrase')}<input type="password" autoComplete="new-password" value={confirmPass} onChange={e=>setConfirmPass(e.target.value)}/></label>}
   <button className="primary" disabled={busy||pass.length<10||!exists&&pass!==confirmPass} onClick={async()=>{await (exists?onUnlock(pass):onEnable(pass));setPass('');setConfirmPass('')}}>{t(exists?'Unlock offline copy':'Enable encrypted offline copy')}</button>
   <small>{t('Use only on a trusted device. If you forget the passphrase or clear browser data, this local copy cannot be recovered. Keep a separate backup.')}</small></>}
  {!exists&&mode!=='cloud'&&<p>{t('Enable offline access once you have synced a kitchen while signed in.')}</p>}
  {mode==='offline'&&unlocked&&<button className="secondary" disabled={busy} onClick={()=>void onReconnect()}>{t('Reconnect & sync original account')}</button>}
  {exists&&unlocked&&mode==='cloud'&&<button className="textbtn" disabled={busy} onClick={()=>{if(confirm(t('Delete the encrypted copy from this device? Export any unsynced data first. Cloud records are not deleted.')))void onClear()}}>{t('Remove this device’s offline copy')}</button>}
 </section>
}
