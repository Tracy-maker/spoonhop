import React,{useId,useRef,useState} from 'react';
import {allFoodCategories,emptyFood,foodCategories,packageQuantity,packKinds,prepMethods,processingOptions,personalPriceProvider,openPricesProvider,referenceComparable,outsideReference} from './food.ts';
import {expired,foodProductKey,money,type Batch,type FoodProfile,type PackageInfo,type PrepMethod,type State,type Unit} from './model.ts';
import {countryCode,regionOptions} from './locale.ts';
import {appLocale,tr,chinese} from './i18n.ts';
import {PackageOpen,Utensils} from 'lucide-react';
import {QuickEditor} from './InteractiveFridge.tsx';
import {batchDisplayName} from './food-names.ts';
import {ingredientIllustration} from './visualAssets.ts';
import {CareCard,SketchArt} from './GroceryAssist.tsx';
import {IngredientIllustration} from './FoodIllustration.tsx';
function F({label,children}:{label:string;children:React.ReactElement<{id?:string}>}){const id=useId();return <div className="field"><label htmlFor={id}>{label}</label>{React.cloneElement(children,{id})}</div>}
export function FoodDetails({batch,kitchen,onChange,editing}:{batch:Batch;kitchen:State;onChange:(patch:Partial<Batch>)=>void;editing:boolean}){
 const t=(v:string)=>tr(kitchen.settings.language,v),food=batch.food||emptyFood();const display=new Intl.DisplayNames([appLocale(kitchen.settings.language)],{type:'region'});
 const current=useRef(batch);current.current=batch;const [profileOpen,setProfileOpen]=useState(false),[tagText,setTagText]=useState(food.tags.join(', '));const cats=allFoodCategories(kitchen),[custom,setCustom]=useState(!cats.includes(food.category)),[packOpen,setPackOpen]=useState(!!food.package);
 const [kind,setKind]=useState<PackageInfo['kind']>(food.package?.kind||'bag'),[count,setCount]=useState(String(food.package?.count||1)),[per,setPer]=useState(food.package?.perPack===undefined?'':String(food.package.perPack)),[unit,setUnit]=useState<Unit>(food.package?.unit||'pcs');
 const [method,setMethod]=useState<PrepMethod>(food.preparation?.method||'Direct'),[instructions,setInstructions]=useState(food.preparation?.instructions||''),[prepConfirmed,setPrepConfirmed]=useState(!!food.preparation),[checking,setChecking]=useState(false),[refStatus,setRefStatus]=useState(''),[packStatus,setPackStatus]=useState('');
 const change=(patch:Partial<FoodProfile>)=>onChange({food:{...food,...patch}});
 const ref=food.reference&&referenceComparable(batch,food.reference)?food.reference:undefined;
 const check=async()=>{if(checking)return;setChecking(true);setRefStatus(t('Checking reference prices…'));try{const result=await personalPriceProvider.reference(kitchen,batch)||await openPricesProvider.reference(kitchen,batch);if(foodProductKey(current.current)!==foodProductKey(batch)||current.current.currency!==batch.currency||current.current.food?.country!==food.country||current.current.food?.packLabel!==food.packLabel){setRefStatus(t('Selection changed. Check prices again.'));return}onChange({food:{...current.current.food!,reference:result}});setRefStatus(result?'':t('Price unavailable'))}catch{setRefStatus(t('Price unavailable'))}finally{setChecking(false)}};
 const apply=()=>{try{const p:PackageInfo={kind,count:Number(count),...(per.trim()?{perPack:Number(per),unit}:{})};const q=packageQuantity(p);const prior=editing?kitchen.logs.find(l=>l.id===batch.id&&l.type==='Purchase')?.items?.[0]:undefined;if(prior&&(prior.unit!==q.unit||Math.abs(prior.qty-q.qty)>.00001))throw Error('The package conversion must match the original purchased quantity and unit.');onChange({...(!editing?q:{}),food:{...food,package:p,reference:undefined}});setPackStatus(editing?t('Purchase packaging updated; remaining inventory was not changed.'):t('Quantity updated from confirmed package contents.'))}catch(e){setPackStatus(String(e))}};
 const onPrep=(next:PrepMethod,text:string,checked:boolean)=>{setMethod(next);setInstructions(text);setPrepConfirmed(checked);change({preparation:checked&&text.trim()?{method:next,instructions:text,confirmed:true}:undefined})};
 return <details className="calm-disclosure food-profile" open={profileOpen} onToggle={e=>setProfileOpen(e.currentTarget.open)}>
  <summary>{t('Food type, package & label')}</summary>
  <div className="form">
   <F label={t('Food category')}><select value={custom?'__custom__':food.category} onChange={e=>{if(e.target.value==='__custom__'){setCustom(true);change({category:''})}else{setCustom(false);change({category:e.target.value})}}}>{cats.map(c=><option key={c} value={c}>{t(c)}</option>)}<option value="__custom__">{t('Custom category')}</option></select></F>
   {custom&&<F label={t('Custom category')}><input value={food.category} maxLength={100} onChange={e=>change({category:e.target.value})}/></F>}
   <F label={t('Processing state')}><select value={food.processing} onChange={e=>change({processing:e.target.value as FoodProfile['processing']})}>{processingOptions.map(x=><option value={x} key={x}>{t(x)}</option>)}</select></F>
   <details><summary>{t('Product details & tags')}</summary><div className="form"><F label={t('Tags (optional, comma separated)')}><input value={tagText} onChange={e=>{setTagText(e.target.value);change({tags:e.target.value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,25).map(x=>x.slice(0,80))})}} maxLength={500}/></F>
   <div className="two"><F label={t('Barcode / GTIN (optional)')}><input inputMode="numeric" value={food.barcode||''} maxLength={14} onChange={e=>change({barcode:e.target.value.replace(/\D/g,'')||undefined,reference:undefined})}/></F><F label={t('Brand (optional)')}><input value={food.brand||''} maxLength={120} onChange={e=>change({brand:e.target.value||undefined})}/></F></div>
   <F label={t('Purchase country')}><select value={food.country||''} onChange={e=>change({country:e.target.value||undefined,reference:undefined})}><option value="">{t('Unknown')}</option>{regionOptions.map(c=><option key={c.code} value={c.code}>{display.of(c.code)||c.name}</option>)}</select></F></div></details>
<F label={t('Package size as printed')}><input value={food.packLabel||''} placeholder={t('e.g. 500 g or 20 pieces')} maxLength={120} onChange={e=>change({packLabel:e.target.value||undefined,reference:undefined})}/></F>
   <details open={packOpen} onToggle={e=>setPackOpen(e.currentTarget.open)}><summary>{t('Package quantity & known contents')}</summary><div className="form">
    <div className="two"><F label={t('Package type')}><select value={kind} onChange={e=>setKind(e.target.value as PackageInfo['kind'])}>{packKinds.map(k=><option key={k} value={k}>{t(k)}</option>)}</select></F><F label={t('Number of packages')}><input type="number" inputMode="decimal" min=".001" step="any" value={count} onChange={e=>setCount(e.target.value)}/></F></div>
    <div className="two"><F label={t('Contents per package (if known)')}><input type="number" inputMode="decimal" min=".001" step="any" value={per} onChange={e=>setPer(e.target.value)}/></F><F label={t('Contents unit')}><select value={unit} onChange={e=>setUnit(e.target.value as Unit)}>{['pcs','portion','g','kg','ml','L'].map(u=><option key={u}>{u}</option>)}</select></F></div>
    <small>{t('Leave contents blank when unknown. No guessed conversion.')}</small><button type="button" className="secondary" onClick={apply}>{t('Apply package quantity')}</button>{packStatus&&<p role="status">{packStatus}</p>}
    {!!food.package&&<button type="button" className="textbtn" onClick={()=>{change({package:undefined,reference:undefined});setPackStatus('')}}>{t('Clear package conversion')}</button>}
   </div></details>
   <details><summary>{t('Preparation & storage label')}</summary><div className="form">
    <F label={t('Preparation method')}><select value={method} onChange={e=>onPrep(e.target.value as PrepMethod,instructions,false)}>{prepMethods.map(m=><option value={m} key={m}>{t(m)}</option>)}</select></F>
    <F label={t('Package preparation instructions')}><textarea rows={3} value={instructions} maxLength={2000} onChange={e=>onPrep(method,e.target.value,false)} placeholder={t('Copy the actual package instructions')}/></F>
    <label className="checklabel"><input type="checkbox" checked={prepConfirmed} disabled={!instructions.trim()} onChange={e=>onPrep(method,instructions,e.target.checked)}/>{t('I checked these instructions on the package')}</label>
    <F label={t('Storage requirements on package')}><textarea rows={2} value={food.storageNote||''} maxLength={1000} onChange={e=>change({storageNote:e.target.value||undefined})}/></F>
    <F label={t('Opened date')}><input type="date" value={batch.openedDate||''} onChange={e=>onChange({openedDate:e.target.value||undefined})}/></F>
    <small>{t('Opening or moving food does not establish a new expiry date.')}</small>
   </div></details>
   <details><summary>{t('Simple stock level (optional)')}</summary><F label={t('Stock level')}><select value={food.stockLevel||''} onChange={e=>change({stockLevel:(e.target.value||undefined) as FoodProfile['stockLevel']})}><option value="">{t('Track quantity')}</option><option value="Enough">{t('Enough')}</option><option value="Low">{t('Low')}</option></select></F><p>{t('For oils or seasonings, use one package if the exact contents are unknown. Mark empty when used up.')}</p></details>
   <div className="food-reference"><b>{t('Reference price')}</b>{food.country&&batch.currency&&<small>{food.country} · {batch.currency}</small>}{ref?<p>{money(ref.low,ref.currency)} – {money(ref.high,ref.currency)} / {t('pack')} · {t(ref.source)} · {ref.count} {t('observations')} · {ref.newest}</p>:<p>{t('Price unavailable')}</p>}{ref&&outsideReference(batch,ref)&&<p role="status" className="note">{t('Price differs from the reference range. Check the entered total; discounts and bulk purchases are allowed.')}</p>}
   <button type="button" className="secondary" disabled={checking||!food.packLabel||!food.package||!food.country||!batch.currency} onClick={()=>void check()}>{checking?t('Checking reference prices…'):t('Check reference prices')}</button>
   <small>{refStatus||t('Only matching country, currency and confirmed package size are comparable. Actual purchase price stays separate.')}</small></div>
  </div>
 </details>
}

/** The actual Food Details sheet. The advanced product form above stays available
 * through More details; this surface deliberately works with the selected batch only. */
export function QuickBatchDetails({batch,language,desktop=false,onSave,onAdjust,onDetails,onOpened,onLevel,onRestock,onEmpty,onCookIngredient}:{batch:Batch;language:string;desktop?:boolean;onCookIngredient?:()=>void;onOpened:()=>void;onLevel:(level:'Enough'|'Low')=>void;onRestock:()=>void;onEmpty:()=>void;onSave:(qty:number,storage:Batch['storage'])=>void;onAdjust:(qty:number,type:'Use'|'Waste'|'Adjust',reason:string)=>void;onDetails:()=>void}){
 const zh=chinese(language),t=(en:string,cn:string)=>zh?cn:en;
 const [amount,setAmount]=useState(''),[action,setAction]=useState<'Use'|'Waste'|'Adjust'>('Use'),[reason,setReason]=useState(''),[useOpen,setUseOpen]=useState(false);
 const q=Number(amount),valid=amount.trim()!==''&&Number.isFinite(q)&&q>0&&q<=batch.qty;
 const art=batch.sketch||ingredientIllustration(batch.name,batch.food?.category),area=t(batch.storage,batch.storage==='Fridge'?'冷藏':batch.storage==='Freezer'?'冷冻':'储藏柜');
 const dateLabel=batch.date?new Date(batch.date+'T12:00').toLocaleDateString(appLocale(language),{day:'numeric',month:'short'}):'';
 const usable=!expired(batch),canUseOne=usable&&['pcs','pack','portion'].includes(batch.unit)&&batch.qty>=1;
 return <div className={"mobile-quick-batch fridge-detail-unified"+(desktop?" studio-food-detail":"")}>
  <div className={'quick-batch-summary'+(!art?' fridge-no-art':'')}>
   {art&&<div className="fridge-details-artframe">{batch.sketch?<SketchArt value={batch.sketch}/>:<IngredientIllustration name={batch.name} category={batch.food?.category}/>} </div>}
   <div className="fridge-details-copy">
    <h3 className="quick-food-title">{batchDisplayName(language,batch)}</h3>
    <b>{batch.qty} {batch.unit} · {area}</b>
    <span className={'fridge-detail-date '+(expired(batch)?'expired':'')}>{dateLabel?<>{tr(language,batch.label)} · {dateLabel}</>:t('Date not recorded','日期未记录')}</span>
    {batch.reminder&&<span className="fridge-detail-date">{t('Check','检查')} · {batch.reminder}</span>}
    {batch.openedDate&&<span className="fridge-detail-date">{t('Opened','已开封')} · {batch.openedDate}</span>}
    {expired(batch)&&<p className="fridge-expiry-warning" role="status">{t('Expired use-by · check the label and discard safely.','已过食用期限，请检查标签并安全丢弃。')}</p>}
    <div className="living-food-quick-actions">
     {canUseOne&&<button className="primary" onClick={()=>onAdjust(1,'Use','Use one')}><Utensils size={18} strokeWidth={1.6}/>{t('Use one','食用一个')}</button>}
     {!canUseOne&&<button className="primary" onClick={()=>{setUseOpen(true);if(!usable)setAction('Waste')}}><Utensils size={18} strokeWidth={1.6}/>{usable?t('Use amount','记录用量'):t('Record stock change','记录库存变化')}</button>}
     {!batch.openedDate&&<button className="secondary" onClick={onOpened}><PackageOpen size={18} strokeWidth={1.6}/>{t('Mark opened','标记已开封')}</button>}{onCookIngredient&&<button type="button" className="textbtn" onClick={onCookIngredient}>{t('Find recipes','查找菜谱')}</button>}
    </div>
   </div>
  </div>
  <QuickEditor batch={batch} zh={zh} onSave={onSave} onDetails={onDetails} onRestock={onRestock}/><CareCard batch={batch} language={language} onStorage={storage=>onSave(batch.qty,storage)}/>
  <details className="quick-use" open={useOpen} onToggle={e=>setUseOpen(e.currentTarget.open)}>
   <summary>{t('Record use or waste','记录食用或浪费')}</summary>
   <div className="form">
    <F label={t('Amount','数量')}><input type="number" inputMode="decimal" min=".00001" max={batch.qty} step="any" value={amount} onChange={e=>setAmount(e.target.value)}/></F>
    <button type="button" className="textbtn" onClick={()=>setAmount(String(batch.qty))}>{t('Use whole batch','选择整批')}</button>
    <F label={t('Stock change','库存变化')}><select value={action} onChange={e=>setAction(e.target.value as typeof action)}><option value="Use">{t('Eaten or used','已食用')}</option><option value="Waste">{t('Discarded / wasted','丢弃或浪费')}</option><option value="Adjust">{t('Inventory correction','库存纠正')}</option></select></F>
    {action!=='Use'&&<F label={t('Reason (optional)','原因（可选）')}><input value={reason} maxLength={200} onChange={e=>setReason(e.target.value)}/></F>}
    <button className="primary" disabled={!valid} onClick={()=>onAdjust(q,action,reason||action)}>{t('Confirm stock change','确认库存变化')}</button>
   </div>
  </details>
  <details className="quick-use"><summary>{t('Opening, stock & restock','开封、库存状态及补货')}</summary>
   <div className="stock-shortcuts">
    {batch.openedDate&&<p>{t('Opened','已开封')} · {batch.openedDate}</p>}
    {batch.food?.stockLevel&&<p>{t('Stock level','库存状态')}: {batch.food.stockLevel==='Low'?t('Low','快用完'):t('Enough','充足')}</p>}
    <button className="secondary" onClick={()=>onLevel('Enough')}>{t('Enough','充足')}</button><button className="secondary" onClick={()=>onLevel('Low')}>{t('Low','快用完')}</button><button className="textbtn" onClick={onEmpty}>{t('Mark empty','标记已用完')}</button>
   </div>
  </details>
 </div>
}
