import {CataloguePicker} from './CataloguePicker.tsx';
import {foodCare} from './storage.ts';
import {GrocerySuggestions,ExistingStock} from './GroceryAssist.tsx';
import {catalogueEntry} from './auCatalogue.ts';
import React,{useId} from 'react';
import {Refrigerator,Snowflake,Archive,ScanLine} from 'lucide-react';
import {foodCategories,processingOptions,emptyFood} from './food.ts';
import {tr} from './i18n.ts';
import {ingredientIllustration} from './visualAssets.ts';
import {IngredientIllustration} from './FoodIllustration.tsx';
import type {Batch,Unit,FoodProfile} from './model.ts';
import type {ReceiptLine} from './receipt.ts';
export type GroceryDraft=ReceiptLine&{storage?:Batch['storage'];label?:Batch['label'];date?:string;reminder?:string;original?:string;food?:FoodProfile};
const options:Unit[]=['pcs','g','kg','ml','L','portion','pack'];
const places=['Fridge','Freezer','Pantry'] as const;
/** A typed correction changes only catalogue-derived defaults. An explicit
 * custom category and a confirmed package/brand/barcode retain their identity. */
export function catalogueFoodAfterRename(food:FoodProfile|undefined,previous:string,next:string):FoodProfile|undefined{
 if(!food||food.barcode||food.brand||food.packLabel||food.package||previous===next)return food;
 if(food.category!=='Unclassified'&&food.category!==catalogueEntry(previous)?.category)return food;
 const category=catalogueEntry(next)?.category||'Unclassified';
 return category===food.category?food:{...food,category};
}
function Field({label,children}:{label:string;children:React.ReactElement}){const id=useId();return <div className="field"><label htmlFor={id}>{label}</label>{React.cloneElement(children,{id} as never)}</div>}
/** A real camera/file photo, not a pre-rendered product mock-up. */
export function BarcodePhotoStage({photo,language,onRescan}:{photo:string;language:string;onRescan?:()=>void}){
 if(!photo)return null;
 const t=(x:string)=>tr(language,x);
 return <div className="barcode-capture-stage barcode-photo-unified"><img src={photo} alt={t('Barcode scan photo')}/><div className="barcode-guide" aria-hidden="true"><i/><i/><i/><i/></div>{onRescan&&<button type="button" className="capture-rescan" onClick={onRescan} aria-label={t('Scan groceries')}><ScanLine size={21}/></button>}</div>
}
export function StorageMark({storage}:{storage:Batch['storage']}){
 const Icon=storage==='Fridge'?Refrigerator:storage==='Freezer'?Snowflake:Archive;
 return <Icon size={16} strokeWidth={1.7} aria-hidden="true"/>
}
export function canConfirmRows(rows:GroceryDraft[]){return rows.length>0&&rows.every(l=>l.name.trim()&&Number.isFinite(Number(l.qty))&&Number(l.qty)>0&&!!l.storage&&(l.label===undefined||l.label==='Unknown'||!!l.date)&&[l.price,l.original||''].every(p=>p===''||Number.isFinite(Number(p))&&Number(p)>=0))}
export function GroceryReview({rows,onChange,label='Item',confidence=[],onRemove,language='English',contextStorage,batches=[]}:{batches?:Batch[];contextStorage?:Batch['storage'];rows:GroceryDraft[];onChange:(rows:GroceryDraft[])=>void;label?:string;confidence?:number[];onRemove?:(i:number)=>void;language?:string}){
 const t=(value:string)=>tr(language,value);const patch=(i:number,value:Partial<GroceryDraft>)=>onChange(rows.map((r,j)=>j===i?{...r,...value}:r));
 if(!rows.length)return null;
 return <><div className="box grocery-review-all unified-grocery-review-all"><p>{t("Choose storage for all items, or adjust each row.")}</p><Field label={t("Apply storage to all")}><select value="" onChange={e=>{if(e.target.value)onChange(rows.map(r=>r.reviewReason==='non-food'?r:({...r,storage:e.target.value as Batch['storage']})))}}><option value="">{t("Choose storage")}</option>{places.map(p=><option key={p} value={p}>{t(p)}</option>)}</select></Field></div>
 {rows.map((r,i)=><div className="box form grocery-review-row unified-grocery-review-row" key={i}>{confidence[i]!==undefined&&<small>{Math.round(confidence[i]*100)}% model confidence · unconfirmed</small>}{r.reviewReason==='non-food'&&<p className="note" role="status">{t('Possibly not food. Remove this row or choose storage if it belongs in your kitchen.')}</p>}<div className="grocery-review-product">{ingredientIllustration(r.name,r.food?.category)&&<IngredientIllustration name={r.name} category={r.food?.category} className="grocery-product-art"/>}<Field label={t(label)+' '+(i+1)}><input value={r.name} onChange={e=>patch(i,{name:e.target.value,storage:r.storage||contextStorage||foodCare(e.target.value).recommended,food:catalogueFoodAfterRename(r.food,r.name,e.target.value)})}/></Field></div><ExistingStock name={r.name} food={r.food} batches={batches} language={language}/><GrocerySuggestions batches={batches} query={r.name} storage={r.storage||contextStorage||'Fridge'} language={language} onChoose={entry=>patch(i,{name:entry.name,storage:r.storage||contextStorage||foodCare(entry.name).recommended,food:{...(r.food||emptyFood('AU')),category:entry.category}})}/><CataloguePicker query={r.name} language={language} onChoose={entry=>patch(i,{name:entry.name,storage:r.storage||contextStorage||foodCare(entry.name).recommended,food:{...(r.food||emptyFood("AU")),category:entry.category}})}/><div className="two"><Field label={t("Quantity")}><input type="number" inputMode="decimal" min=".001" step="any" value={r.qty} onChange={e=>patch(i,{qty:e.target.value})}/></Field><Field label={t("Unit")}><select value={r.unit} onChange={e=>patch(i,{unit:e.target.value as Unit})}>{options.map(u=><option key={u}>{u}</option>)}</select></Field></div>
 <div className="grocery-review-payment"><Field label={'Storage for '+(r.name||label+' '+(i+1))}><select value={r.storage||''} onChange={e=>patch(i,{storage:(e.target.value||undefined) as Batch['storage']|undefined})}><option value="">{t("Choose storage")}</option>{places.map(p=><option key={p} value={p}>{t(p)}</option>)}</select></Field>
 <Field label={t(label==='Food'?'Paid price (optional)':'Paid price')}><input type="number" inputMode="decimal" min="0" step="any" value={r.price} onChange={e=>patch(i,{price:e.target.value})}/></Field>{r.price===''&&<small className="grocery-price-unknown">{t('Price unknown')}</small>}</div>
 <details><summary>{t("Dates & original price (optional)")}</summary><div className="form"><Field label={'Label type for '+(r.name||i+1)}><select value={r.label||'Unknown'} onChange={e=>patch(i,{label:e.target.value as Batch['label'],date:e.target.value==='Unknown'?'':r.date})}>{['Unknown','Use by','Best before'].map(x=><option key={x} value={x}>{t(x)}</option>)}</select></Field><Field label={'Label date for '+(r.name||i+1)}><input type="date" disabled={!r.label||r.label==='Unknown'} value={r.date||''} onChange={e=>patch(i,{date:e.target.value})}/></Field><Field label={'Check date for '+(r.name||i+1)}><input type="date" value={r.reminder||''} onChange={e=>patch(i,{reminder:e.target.value})}/></Field><Field label={'Original price for '+(r.name||i+1)}><input type="number" step="any" min="0" value={r.original||''} onChange={e=>patch(i,{original:e.target.value})}/></Field></div></details>
 <details><summary>{t('Food type, package & label')}</summary><div className="form"><Field label={t('Food category')}><select value={r.food?.category&&!(foodCategories as readonly string[]).includes(r.food.category)?'__custom__':r.food?.category||'Unclassified'} onChange={e=>patch(i,{food:{...(r.food||emptyFood()),category:e.target.value==='__custom__'?'':e.target.value}})}>{foodCategories.map(c=><option key={c} value={c}>{t(c)}</option>)}<option value="__custom__">{t('Custom category')}</option></select></Field>{r.food&&!(foodCategories as readonly string[]).includes(r.food.category)&&<Field label={t('Custom category')}><input maxLength={100} value={r.food.category} onChange={e=>patch(i,{food:{...r.food!,category:e.target.value}})}/></Field>}<Field label={t('Processing state')}><select value={r.food?.processing||'Unknown'} onChange={e=>patch(i,{food:{...(r.food||emptyFood()),processing:e.target.value as FoodProfile['processing']}})}>{processingOptions.map(p=><option key={p} value={p}>{t(p)}</option>)}</select></Field></div></details><button className="textbtn" onClick={()=>{onChange(rows.filter((_,j)=>j!==i));onRemove?.(i)}}>{t("Remove row")}</button></div>)}</>
}
