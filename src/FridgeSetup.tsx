import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {X,Settings2,Refrigerator} from 'lucide-react';
import {chinese} from './i18n.ts';
import {fridgeTypes,suggestedLayout,storageZones,validFridgeProfile,visualStorageRows,type FridgeProfile,type FridgeType,type StorageZone,type VisualRow} from './fridgeProfile.ts';
import './design/fridge-profile.css';
const typesZh=['小型／单门','上冷冻下冷藏','上冷藏下冷冻','对开门','法式多门','独立冷藏和冷冻柜','其他／不确定'];
const zonesZh={Fridge:'冷藏',Freezer:'冷冻',Pantry:'储藏柜'};
const title=(type:FridgeType,zh:boolean)=>zh?typesZh[fridgeTypes.indexOf(type)]:type;
export function FridgeSetup({profile,language,onSave,onClose}:{profile?:FridgeProfile;language:string;onSave:(p:FridgeProfile|undefined)=>void;onClose:()=>void}){
 const zh=chinese(language),t=(en:string,cn:string)=>zh?cn:en;
 const [draft,setDraft]=useState<FridgeProfile>(()=>profile||{type:'Other / not sure',zones:suggestedLayout('Other / not sure')});
 const [unit,setUnit]=useState<'L'|'mL'>('L'),[zone,setZone]=useState<StorageZone>('Fridge'),[error,setError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close()},[]);
 const update=(key:'litres'|'fridgeLitres'|'freezerLitres',value:string)=>setDraft(d=>({...d,[key]:value===''?undefined:Number(value)/(unit==='mL'?1000:1)}));
 const changeType=(type:FridgeType)=>{setDraft(d=>({...d,type,zones:{...suggestedLayout(type,d.litres),Pantry:d.zones.Pantry}}));setError('')};
 const layout=draft.zones[zone],preview=visualStorageRows(draft,zone,true);
 function save(){const clean={...draft,brand:draft.brand?.trim()||undefined,model:draft.model?.trim()||undefined};if(!validFridgeProfile(clean)){setError(t('Check the declared capacity and ensure each area has at least one shelf or drawer. Compartment volumes cannot exceed the total.','请检查容量，每个区域至少有一层或一个抽屉，各区容量不能大于总容量。'));return}onSave(clean);onClose()}
 return <dialog ref={dialog} className="dialog fridge-setup-dialog" aria-labelledby="fridge-setup-title" onCancel={e=>{e.preventDefault();onClose()}}>
  <div className="dialoghead"><h2 id="fridge-setup-title">{t('My fridge setup','我的专属冰箱')}</h2><button type="button" className="iconbtn" aria-label={t('Close','关闭')} onClick={onClose}><X size={22}/></button></div>
  <p className="muted">{t('Optional. Create a layout that resembles your appliance. You can change it anytime. Your food and purchase history stay unchanged.','选填。创建更接近你家冰箱的布局，可随时调整，不影响食材与采购历史。')}</p>
  <div className="fridge-setup-content"><form className="form" onSubmit={e=>{e.preventDefault();save()}}>
   <div className="field"><label htmlFor="fridge-type">{t('Appliance type','冰箱类型')}</label><select id="fridge-type" value={draft.type} onChange={e=>changeType(e.target.value as FridgeType)}>{fridgeTypes.map(type=><option key={type} value={type}>{title(type,zh)}</option>)}</select></div>
   <div className="two"><div className="field"><label htmlFor="fridge-brand">{t('Brand (optional)','品牌（选填）')}</label><input id="fridge-brand" maxLength={100} value={draft.brand||''} onChange={e=>setDraft(d=>({...d,brand:e.target.value}))}/></div><div className="field"><label htmlFor="fridge-model">{t('Model (optional)','型号（选填）')}</label><input id="fridge-model" maxLength={100} value={draft.model||''} onChange={e=>setDraft(d=>({...d,model:e.target.value}))}/></div></div>
   <div className="two"><div className="field"><label htmlFor="litres">{t('Total declared volume','总标称容量')} ({unit})</label><input id="litres" type="number" min={unit==='L'?'.001':'1'} max={unit==='L'?5000:5000000} step="any" placeholder={t('Unknown / optional','未知／选填')} value={draft.litres===undefined?'':Number((draft.litres*(unit==='mL'?1000:1)).toFixed(6))} onChange={e=>update('litres',e.target.value)}/></div><div className="field"><label htmlFor="capacity-unit">{t('Volume unit','容量单位')}</label><select id="capacity-unit" value={unit} onChange={e=>setUnit(e.target.value as 'L'|'mL')}><option>L</option><option>mL</option></select></div></div>
   <div className="two">{(['fridgeLitres','freezerLitres'] as const).map((k,i)=><div className="field" key={k}><label htmlFor={k}>{[t('Fridge declared volume','冷藏标称容量'),t('Freezer declared volume','冷冻标称容量')][i]} ({unit})</label><input id={k} type="number" min={unit==='L'?'.001':'1'} max={unit==='L'?5000:5000000} step="any" placeholder={t('Unknown / optional','未知／选填')} value={draft[k]===undefined?'':Number((draft[k]!*(unit==='mL'?1000:1)).toFixed(6))} onChange={e=>update(k,e.target.value)}/></div>)}</div>
   <small>{t('Enter only volumes from your appliance label or manual. We do not calculate occupied or remaining litres.','请仅填写铭牌或说明书上的容量。不计算已占用或剩余升数。')}</small>
   <button type="button" className="secondary" onClick={()=>setDraft(d=>({...d,zones:{...suggestedLayout(d.type,d.litres),Pantry:d.zones.Pantry}}))}>{t('Suggest layout from type and volume','根据类型与容量建议布局')}</button>
   <fieldset className="setup-zone-fieldset"><legend>{t('Adjust storage compartments','调整储存空间')}</legend><div className="setup-zone-switch">{storageZones.map(z=><button type="button" key={z} className={zone===z?'primary':'secondary'} aria-pressed={zone===z} onClick={()=>setZone(z)}>{zh?zonesZh[z]:z}</button>)}</div>
    <div className="two">{(['shelves','drawers'] as const).map(k=><div className="field" key={k}><label htmlFor={'layout-'+k}>{k==='shelves'?t('Shelf levels','层架层数'):t('Drawers','抽屉数量')}</label><select id={'layout-'+k} value={layout[k]} onChange={e=>setDraft(d=>({...d,zones:{...d.zones,[zone]:{...d.zones[zone],[k]:Number(e.target.value)}}}))}>{Array.from({length:k==='shelves'?7:5},(_,i)=><option key={i} value={i}>{i}</option>)}</select></div>)}</div>
   </fieldset><small>{t('The suggestion uses type and size bands, not brand specifications. Adjust to match your appliance; pantry is independent.','按类型和容量范围提供示意建议，不代表品牌的实际规格。请按实际调整，储藏柜独立。')}</small>
   {error&&<p role="alert" className="note red">{error}</p>}
   <button type="submit" className="primary">{t('Save my layout','保存我的布局')}</button>
   {profile?<button type="button" className="textbtn" onClick={()=>{onSave(undefined);onClose()}}>{t('Restore standard layout','恢复标准布局')}</button>:<button type="button" className="textbtn" onClick={onClose}>{t('Keep standard layout','使用标准布局')}</button>}
  </form><aside className="fridge-layout-preview" aria-label={t('Layout preview','布局预览')}><h3><Refrigerator size={19}/>{t('Layout preview','布局预览')} · {zh?zonesZh[zone]:zone}</h3><div className="setup-preview-frame" data-zone={zone.toLowerCase()} style={{'--profile-rows':Math.max(1,preview.length)} as CSSProperties}><ProfileCabinet rows={preview}/></div><p>{layout.shelves} {t('shelf levels','层架')} · {layout.drawers} {t('drawers','个抽屉')}</p><small>{t('Illustrative layout, not a model-specific rendering.','示意布局，不是品牌型号的精确复刻。')}</small></aside></div>
 </dialog>
}
export function ProfileCabinet({rows}:{rows:VisualRow[]}){return <div className="profile-cabinet" aria-hidden="true"><div className="profile-cabinet-light"/><div className="profile-cabinet-rows">{rows.map((r,i)=><div key={i} className={'profile-cabinet-row profile-'+r.kind}>{r.kind==='drawer'&&Array.from({length:r.drawers},(_,j)=><div className="profile-drawer-front" key={j}><i/></div>)}</div>)}</div></div>}
export function SetupLink({profile,language,onClick}:{profile?:FridgeProfile;language:string;onClick:()=>void}){const zh=chinese(language);return <div className="fridge-setup-link">{profile&&<span>{[profile.brand,profile.model,profile.litres!==undefined?profile.litres+' L':undefined].filter(Boolean).join(' · ')||title(profile.type,zh)}</span>}<button type="button" className="textbtn" onClick={onClick}><Settings2 size={16}/>{zh?'专属冰箱设置':'My fridge setup'}</button></div>}
