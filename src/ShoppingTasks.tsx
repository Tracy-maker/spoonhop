import {CataloguePicker} from './CataloguePicker.tsx';
import {useState} from 'react';
import {ChevronLeft,ScanLine,Upload,ShoppingCart,PlusCircle,Tag,X,Search,RefreshCw} from 'lucide-react';
import {tr,chinese} from './i18n.ts';
import {ingredientIllustration} from './visualAssets.ts';
import {IngredientIllustration} from './FoodIllustration.tsx';
import {needDisplayName} from './food-names.ts';
import {estimateShoppingItem} from './business.ts';
import {estimatePlannedPurchase} from './weeklyFinance.ts';
import {money,type Shop,type State,type Unit,type Need,type Recipe,type ShoppingOffer} from './model.ts';
import {PlanWorkspaceTabs,type PlanWorkspace} from './PlanWorkspaceTabs.tsx';
import {SmartShopping} from './SmartShopping.tsx';
import type {OfferExpectation} from './shoppingOffers.ts';
import './design/shopscan-unified.css';
import {useWorkspaceLayout,useHandheldCapture} from './DeviceCapture.tsx';

const units:Unit[]=['pcs','g','kg','ml','L','portion','pack'];
type Props={state:State;recipes:Recipe[];selectedDate:string;startBasketOpen?:boolean;onPlanWorkspace:(view:PlanWorkspace)=>void;onBasketApply:(next:State)=>void;onUndo:()=>void;onOfferSave:(note:ShoppingOffer,expected:OfferExpectation)=>boolean;onOfferRemove:(note:ShoppingOffer)=>boolean;onBack:()=>void;onAdd:(n:Need)=>void;onQuantity:(s:Shop,qty:number)=>boolean;onPurchase:(s:Shop)=>void;onToggle:(s:Shop,bought:boolean)=>void;onRemove:(s:Shop)=>void;onScan:()=>void;onPrices:()=>void;onBuild:()=>void};

export function ShoppingTasks({state,recipes,selectedDate,startBasketOpen,onPlanWorkspace,onBasketApply,onUndo,onOfferSave,onOfferRemove,onBack,onAdd,onQuantity,onPurchase,onToggle,onRemove,onScan,onPrices,onBuild}:Props){
 const t=(x:string)=>tr(state.settings.language,x),wide=useWorkspaceLayout(),capture=useHandheldCapture();
 const [adding,setAdding]=useState(false),[editingQty,setEditingQty]=useState<{id:string;qty:string}|null>(null);
 const [searching,setSearching]=useState(false),[query,setQuery]=useState('');
 const [kind,setKind]=useState<'pending'|'bought'|'smart'>(startBasketOpen?'smart':'pending'),[name,setName]=useState(''),[qty,setQty]=useState(1),[unit,setUnit]=useState<Unit>('pcs');
 const basketWorkspace=!!startBasketOpen&&kind==='smart';
 const pending=state.shopping.filter(i=>!i.bought),bought=state.shopping.filter(i=>i.bought),totals=new Map<string,number>();
 let unknown=0;
 const estimate=(item:Shop)=>{const observed=estimateShoppingItem(state,item);if(!observed)return null;const projected=item.source==='plan'?estimatePlannedPurchase(state,item):undefined;return {...observed,amount:projected?.amount??observed.amount,buyQty:projected?.buyQty??item.qty,basis:projected?.basis||'recorded rate'};};
 const estimates=pending.map(item=>({item,estimate:estimate(item)}));
 for(const {estimate:e} of estimates){if(!e){unknown++;continue}totals.set(e.currency,(totals.get(e.currency)||0)+e.amount)}
 const allRows=kind==='pending'?pending:bought;
 const rows=allRows.filter(i=>!query.trim()||(i.name+' '+needDisplayName(state.settings.language,i)).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 const render=(i:Shop)=>{
  const est=estimate(i),buyRow=est?.basis==='whole pack'&&!i.bought?{...i,qty:est.buyQty}:i,canPurchase=!i.bought||!i.purchasedQty;
  const name=needDisplayName(state.settings.language,i);
  const content=<>
   {ingredientIllustration(i.name)&&<div className="shopping-art-wrap"><IngredientIllustration name={i.name} className="shopping-task-art"/></div>}
   <span className="shopping-task-info"><b>{name}</b>
    <small>{i.qty} {i.unit}{i.purchasedQty?' · '+t('Purchased')+' '+i.purchasedQty+' '+i.unit:''}</small>
    {kind==='pending'&&est?.basis==='whole pack'&&est.buyQty>i.qty&&<small>{chinese(state.settings.language)?'建议购买整包：':'Suggested pack purchase: '}{est.buyQty} {i.unit}</small>}
    {kind==='pending'&&<small className={est?'shopping-estimate':'shopping-estimate shopping-price-unknown'}>{est?t('Est.')+' '+money(est.amount,est.currency):t('Price unknown')}</small>}
    {i.bought&&!i.purchasedQty&&<small>{t('Marked bought; no purchase amount recorded.')}</small>}
   </span></>;
  return <article className="foodrow shopping-task" aria-label={name} key={i.id}>
   <label className="shopping-check">
    <input type="checkbox" aria-label={i.source==='plan'&&!i.bought?t('Add to fridge')+' '+name:name+' '+t('Purchased')} checked={i.bought} disabled={i.bought&&!!i.purchasedQty} onChange={e=>{
     if(i.source==='plan'&&!i.bought){onPurchase(buyRow);return}
     onToggle(i,e.target.checked);
    }}/>
   </label>
   {canPurchase?<button type="button" className="shopping-row-entry" onClick={()=>onPurchase(buyRow)} aria-label={t('Add to fridge')} title={t('Add to fridge')}>{content}</button>:<div className="shopping-row-entry shopping-row-readonly">{content}</div>}
   {i.source!=='plan'&&!i.bought&&<div className="desktop-shopping-quantity">{editingQty?.id===i.id?<form onSubmit={e=>{e.preventDefault();if(onQuantity(i,Number(editingQty.qty)))setEditingQty(null)}}><input type="number" min=".01" max="1000000000" step="any" required aria-label={t('Shopping quantity')} value={editingQty.qty} onChange={e=>setEditingQty({id:i.id,qty:e.target.value})}/><button className="secondary" type="submit">{t('Save')}</button><button className="textbtn" type="button" onClick={()=>setEditingQty(null)}>{t('Cancel')}</button></form>:<button type="button" className="textbtn" onClick={()=>setEditingQty({id:i.id,qty:String(i.qty)})}>{t('Edit quantity')}</button>}</div>}
   {i.source!=='plan'&&<button className="iconbtn shopping-remove" aria-label={(chinese(state.settings.language)?'删除':'Delete')+' '+name} onClick={()=>onRemove(i)}><X size={17}/></button>}
  </article>
 };
 return <section className="living-shopping-page unified-shopping-page" data-basket-workspace={basketWorkspace} id="shopping-list" aria-label={t('Shopping list')}>
  <header className="shopping-page-title"><button className="iconbtn" onClick={onBack} aria-label={t('Close shopping list')} title={t('Close shopping list')}><ChevronLeft size={24}/></button><h1>{basketWorkspace?(chinese(state.settings.language)?'智能采购':'Smart Basket'):t('Shopping list')}</h1>{basketWorkspace?<button className="iconbtn" type="button" onClick={()=>{setKind('pending');setSearching(false);setQuery('')}} aria-label={t('Open shopping list')} title={t('Open shopping list')}><ShoppingCart size={23}/></button>:<button className="iconbtn" onClick={()=>{setSearching(x=>!x);setQuery('')}} disabled={kind==='smart'} aria-expanded={kind!=='smart'&&searching} aria-label={t('Search ingredients')}><Search size={23}/></button>}</header>
  {kind!=='smart'&&searching&&<div className="shopping-search"><Search size={18}/><input autoFocus aria-label={t('Search ingredients')} placeholder={t('Search ingredients')} value={query} onChange={e=>setQuery(e.target.value)}/></div>}
  {basketWorkspace?<PlanWorkspaceTabs language={state.settings.language} view="basket" onSelect={onPlanWorkspace}/>:<div className="shopping-segments smart-shopping-segments"><button aria-pressed={kind==='pending'} onClick={()=>setKind('pending')}>{t('To buy')} · {pending.length}</button><button aria-pressed={kind==='bought'} onClick={()=>setKind('bought')}>{t('Bought')}{bought.length>0?' · '+bought.length:''}</button><button aria-pressed={kind==='smart'} onClick={()=>{setKind('smart');setSearching(false);setQuery('')}}>{chinese(state.settings.language)?'智能采购':t('Smart shopping')}</button></div>}
  <div className="shopping-desktop-rows">{kind==='smart'?<SmartShopping state={state} recipes={recipes} selectedDate={selectedDate} startBasketOpen={startBasketOpen} onBasketApply={onBasketApply} onUndo={onUndo} onPlan={onBack} onPrices={onPrices} onOfferSave={onOfferSave} onOfferRemove={onOfferRemove}/>:<>{kind==='pending'&&rows.some(x=>x.source==='plan')&&<section className="shopping-group"><h2>{t('For your meal plan')}</h2>{rows.filter(x=>x.source==='plan').map(render)}</section>}
  {rows.some(x=>x.source!=='plan')&&<section className="shopping-group"><h2>{t(kind==='pending'?'Other groceries':'Bought manually')}</h2>{rows.filter(x=>x.source!=='plan').map(render)}</section>}
  {!rows.length&&<div className="empty">{allRows.length&&query.trim()?(chinese(state.settings.language)?'暂无匹配食材。':'No matching ingredients.'):t(kind==='pending'?'No outstanding shopping tasks.':'No completed manual shopping tasks yet.')}</div>}
  {kind==='bought'&&<p className="muted">{t('Complete purchase history is kept in My kitchen. Plan needs disappear when fulfilled.')}</p>}</>}
  </div><aside className="shopping-desktop-summary">{kind==='pending'&&<>
   <div className="living-shopping-summary"><ShoppingCart size={27} strokeWidth={1.6}/><div className="shopping-summary-copy"><div><h3>{t('Known estimated subtotal')}</h3>{[...totals].map(([c,v])=><strong key={c}>{money(v,c)}</strong>)}{!totals.size&&<strong>{pending.length?t('Price unknown'):t('No items to buy')}</strong>}</div>{unknown>0&&<small>{unknown} {t('item(s) with unknown price')}</small>}</div></div>
   <button className="primary living-receipt-cta" onClick={onScan}>{capture?<ScanLine size={23} strokeWidth={1.8}/>:<Upload size={23} strokeWidth={1.8}/>} {t(capture?'Scan receipt':'Upload receipt')}</button>
   <div className="shopping-secondary-actions"><button className="textbtn" onClick={()=>setAdding(x=>!x)} aria-expanded={adding}><PlusCircle size={21} strokeWidth={1.7}/>{t('Add an item')}</button><button className="textbtn" onClick={onPrices}><Tag size={21} strokeWidth={1.7}/>{t('Compare recorded prices')}</button></div>
   {adding&&<form className="shopform shopping-quick-add" onSubmit={e=>{e.preventDefault();if(name.trim()&&Number.isFinite(qty)&&qty>0){onAdd({name:name.trim(),qty,unit});setName('');setQty(1);setAdding(false)}}}>
    <input aria-label={t('Shopping ingredient')} value={name} placeholder={t('Add an item')} required onChange={e=>setName(e.target.value)}/><input aria-label={t('Shopping quantity')} value={qty} type="number" inputMode="decimal" min=".01" step="any" onChange={e=>setQty(Number(e.target.value))}/><select aria-label={t('Shopping unit')} value={unit} onChange={e=>setUnit(e.target.value as Unit)}>{units.map(u=><option key={u}>{u}</option>)}</select><button className="primary" type="submit"><PlusCircle size={17}/>{t('Add')}</button>
   <CataloguePicker query={name} language={state.settings.language} onChoose={entry=>setName(entry.name)}/>
   </form>}
   <div className="shopping-extra-actions"><button className="textbtn" onClick={onBuild}><RefreshCw size={17}/>{t('Build from menu')}</button></div>
   <details className="shopping-price-provenance"><summary>{t('Purchase estimates use recorded receipts, not live retailer prices.')}</summary>
    {estimates.filter(x=>x.estimate).map(({item,estimate:e})=><p key={item.id}>{needDisplayName(state.settings.language,item)} · {e!.store||t('Past receipt')} · {e!.date} · {money(e!.amount,e!.currency)}{!e!.country?' · '+t('Purchase country not recorded'):''}</p>)}
   </details>
  </>}
  {kind==='bought'&&<button className="textbtn" onClick={onPrices}>{t('Compare recorded prices')}</button>}
  {kind==='smart'&&<section className="smart-shopping-outstanding"><div className="living-shopping-summary"><ShoppingCart size={27} strokeWidth={1.6} aria-hidden="true"/><div className="shopping-summary-copy"><h3>{chinese(state.settings.language)?'所有待采购商品':t('All outstanding groceries')}</h3><strong>{pending.length} {chinese(state.settings.language)?'项':t('items')}</strong><small>{totals.size?[...totals].map(([c,v])=>money(v,c)).join(' · '):pending.length?t('Price unknown'):t('No items to buy')}</small>{unknown>0&&<small>{unknown} {t('item(s) with unknown price')}</small>}</div></div><p>{chinese(state.settings.language)?'仅按历史实付价格估算。包括本周以外及手动添加的项目。':'Estimate from recorded purchase prices only. Includes manually added or future items.'}</p><button type="button" className="primary" onClick={()=>setKind('pending')}>{chinese(state.settings.language)?'返回购物清单':'Back to shopping list'}</button></section>}
 </aside></section>;
}
