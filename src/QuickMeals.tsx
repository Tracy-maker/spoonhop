import React,{useState,useRef} from 'react';
import {Clock,ChevronRight,ShoppingBasket} from 'lucide-react';
import {batchDisplayName,needDisplayName} from './food-names.ts';
import {confirmedPrep,quickCandidates,makeQuickRecipe,quickStock} from './food.ts';
import {localDate,stock,base,expired,foodProductKey,type Batch,type Need,type Recipe,type State,type Meal} from './model.ts';
import {tr} from './i18n.ts';
import {IngredientIllustration} from './FoodIllustration.tsx';
export function QuickMeals({s,onOpen,onEdit,limit=4,items:filtered}:{s:State;items?:Batch[];onOpen:(b:Batch)=>void;onEdit:(b:Batch)=>void;limit?:number}){
 const t=(x:string)=>tr(s.settings.language,x),items=filtered??quickCandidates(s);const [shown,setShown]=useState(limit);if(!items.length)return null;
 return <section className="quick-meals"><div className="sectionhead compact-head"><h2>{t('Quick meals')}</h2><Clock size={19} aria-hidden="true"/></div>
  <p className="muted">{t('Eat what you already have, without starting a full recipe.')}</p>
  {items.length?items.slice(0,shown).map(b=>{const prep=confirmedPrep(b);return <button className="quick-meal-row" key={b.id} onClick={()=>prep?onOpen(b):onEdit(b)}><IngredientIllustration name={b.name} category={b.food?.category} className="ingredient-thumbnail"/><span><b>{batchDisplayName(s.settings.language,b)}</b><small>{b.qty} {b.unit} · {prep?t(prep.method):t('Confirm package directions')}</small></span><ChevronRight size={18}/></button>}):<small>{t('Add ready-to-eat or prepared foods to see options here.')}</small>}
 {items.length>shown&&<button className="textbtn" onClick={()=>setShown(n=>n+6)}>{t('Show more quick meals')}</button>}
 </section>
}
export function QuickMealReview({s,r,meal,onRecord,onPlan}:{s:State;r:Recipe;meal?:Meal|null;onRecord:(r:Recipe,used:Need[])=>boolean;onPlan:(r:Recipe,date:string,slot:Meal['slot'])=>boolean}){
 const t=(x:string)=>tr(s.settings.language,x),[used,setUsed]=useState(()=>r.ingredients.map(n=>({...n}))),[checked,setChecked]=useState(false),[date,setDate]=useState(meal?.date||localDate()),[slot,setSlot]=useState<Meal['slot']>(meal?.slot||'Dinner'),[side,setSide]=useState('');
 const guard=useRef(false),[saving,setSaving]=useState(false);const run=(fn:()=>boolean)=>{if(guard.current)return;guard.current=true;setSaving(true);if(!fn()){guard.current=false;setSaving(false)}};
 const current=used.map(n=>({...n,available:stock(s.batches,n)/base(1,n.unit)}));
 const valid=used.length>0&&used.every(n=>Number.isFinite(n.qty)&&n.qty>0),enough=valid&&current.every(n=>n.qty<=n.available+.00001);
 const sides=s.batches.filter(b=>!expired(b)&&b.qty>0&&(b.food?.processing==='Ready to eat'||b.food?.preparation?.confirmed&&b.food?.preparation?.method==='Direct')&&foodProductKey(b)!==used[0]?.productKey&&!used.some(n=>n.productKey===foodProductKey(b)));
 const addSide=()=>{const b=sides.find(b=>b.id===side);if(!b)return;setUsed(x=>[...x,{name:b.name,qty:Math.min(1,b.qty),unit:b.unit,productKey:foodProductKey(b)}]);setSide('');setChecked(false)};
 return <div className="form quick-meal-review">
  <div className="quick-prep"><b>{t(r.quick?.method||'Direct')}</b><p>{r.quick?.source==='Confirmed ready-to-eat'?t('Check the package, use-by label, allergens and actual storage before eating. Confirm the amount actually used.'):r.quick?.instructions}</p><small>{t('No automatic cooking time or safety estimate.')}</small></div>
  {current.map((n,i)=><div className="quick-meal-amount" key={i}><div><b>{needDisplayName(s.settings.language,n)}</b><small>{n.available} {n.unit} {t('available')}</small></div><button className="secondary" aria-label={t('Decrease quantity')+' '+n.name} disabled={n.qty<=1} onClick={()=>setUsed(a=>a.map((x,j)=>j===i?{...x,qty:Math.max(.001,x.qty-1)}:x))}>−</button><input aria-label={t('Amount to use')+' '+n.name} type="number" inputMode="decimal" min=".001" step="any" value={n.qty} onChange={e=>{setUsed(a=>a.map((x,j)=>j===i?{...x,qty:Number(e.target.value)}:x));setChecked(false)}}/><button className="secondary" aria-label={t('Increase quantity')+' '+n.name} onClick={()=>{setUsed(a=>a.map((x,j)=>j===i?{...x,qty:x.qty+1}:x));setChecked(false)}}>+</button>{i>0&&!meal&&<button className="textbtn" onClick={()=>setUsed(a=>a.filter((_,j)=>j!==i))}>{t('Remove row')}</button>}</div>)}
  {!meal&&sides.length>0&&<details><summary>{t('Add a ready-to-eat side')}</summary><div className="form"><select aria-label={t('Add a ready-to-eat side')} value={side} onChange={e=>setSide(e.target.value)}><option value="">{t('Choose')}</option>{sides.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select><button className="secondary" disabled={!side} onClick={addSide}>{t('Add')}</button></div></details>}
  {!enough&&<p role="status" className="note">{t('Not enough usable stock. Add to a future meal plan or adjust quantities.')}</p>}
  <label className="checklabel"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{t('I checked labels, allergens and actual storage and prepared food as required.')}</label>
  <button className="primary" disabled={saving||!checked||!enough||!!meal?.completedAt} onClick={()=>run(()=>onRecord(r,used))}>{t('Record meal & update fridge')}</button>
  <details><summary>{t('Add to meal plan')}</summary><div className="form"><label>{t('Plan for')}<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>{t('Meal')}<select value={slot} onChange={e=>setSlot(e.target.value as Meal['slot'])}>{(['Breakfast','Lunch','Dinner'] as const).map(x=><option key={x} value={x}>{t(x)}</option>)}</select></label><button className="secondary" disabled={saving||!valid||!date||date<localDate()} onClick={()=>run(()=>onPlan({...r,ingredients:used,servings:1},date,slot))}>{t('Add to meal plan')}</button></div></details>
 </div>
}
