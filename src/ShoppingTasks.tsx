import {useState} from 'react';
import {ChevronLeft,ChevronRight,ReceiptText,ShoppingBasket,Plus,X} from 'lucide-react';
import {tr} from './i18n.ts';
import {ingredientIllustration} from './visualAssets.ts';
import {IngredientIllustration} from './FoodIllustration.tsx';
import {needDisplayName} from './food-names.ts';
import {estimateShoppingItem} from './business.ts';
import {money,type Shop,type State,type Unit,type Need} from './model.ts';

const units:Unit[]=['pcs','g','kg','ml','L','portion','pack'];
type Props={state:State;onBack:()=>void;onAdd:(n:Need)=>void;onPurchase:(s:Shop)=>void;onToggle:(s:Shop,bought:boolean)=>void;onRemove:(s:Shop)=>void;onScan:()=>void;onPrices:()=>void;onBuild:()=>void};
export function ShoppingTasks({state,onBack,onAdd,onPurchase,onToggle,onRemove,onScan,onPrices,onBuild}:Props){
 const t=(x:string)=>tr(state.settings.language,x);
 const [adding,setAdding]=useState(false);const [kind,setKind]=useState<'pending'|'bought'>('pending'),[name,setName]=useState(''),[qty,setQty]=useState(1),[unit,setUnit]=useState<Unit>('pcs');
 const pending=state.shopping.filter(i=>!i.bought),bought=state.shopping.filter(i=>i.bought),totals=new Map<string,number>();
 let unknown=0;
 for(const item of pending){const e=estimateShoppingItem(state,item);if(!e){unknown++;continue}totals.set(e.currency,(totals.get(e.currency)||0)+e.amount)}
 const rows=kind==='pending'?pending:bought;
 const render=(i:Shop)=>{const est=estimateShoppingItem(state,i);return <article className="foodrow shopping-task" key={i.id}>
  <input type="checkbox" aria-label={i.name+' purchased'} checked={i.bought} disabled={i.source==='plan'||(i.bought&&!!i.purchasedQty)} onChange={e=>onToggle(i,e.target.checked)}/>
  {ingredientIllustration(i.name)&&<IngredientIllustration name={i.name} className="shopping-task-art"/>}
  <div className="shopping-task-info"><b>{needDisplayName(state.settings.language,i)}</b><small>{i.qty} {i.unit}{i.purchasedQty?' · '+t('Purchased')+' '+i.purchasedQty+' '+i.unit:''}</small>
  {kind==='pending'&&<small>{est?t('Est.')+' '+money(est.amount,est.currency):t('Price unknown')}</small>}
  {est&&kind==='pending'&&<small className="shopping-price-source" title={(est.store||t('Past receipt'))+' · '+est.date}>{est.store||t('Past receipt')} · {est.date}</small>}
  {i.bought&&!i.purchasedQty&&<small>{t('Marked bought; no purchase amount recorded.')}</small>}
  </div>{(!i.bought||!i.purchasedQty)&&<button className="shopping-buy" onClick={()=>onPurchase(i)} aria-label={t('Add to fridge')} title={t('Add to fridge')}><ChevronRight size={22}/></button>}
  {i.source!=='plan'&&<button className="iconbtn shopping-remove" aria-label={'Delete '+i.name} onClick={()=>onRemove(i)}><X size={16}/></button>}
 </article>};
 return <section className="living-shopping-page" id="shopping-list" aria-label={t('Shopping list')}>
  <header className="shopping-page-title"><button className="iconbtn" onClick={onBack} aria-label={t('Close shopping list')} title={t('Close shopping list')}><ChevronLeft size={24}/></button><h1>{t('Shopping list')}</h1><button className="iconbtn" onClick={onBuild} aria-label={t('Build from menu')} title={t('Build from menu')}><ShoppingBasket size={21}/></button></header>
  <div className="shopping-segments"><button aria-pressed={kind==='pending'} onClick={()=>setKind('pending')}>{t('To buy')} · {pending.length}</button><button aria-pressed={kind==='bought'} onClick={()=>setKind('bought')}>{t('Bought')} · {bought.length}</button></div>
  {kind==='pending'&&rows.some(x=>x.source==='plan')&&<section className="shopping-group"><h2>{t('For your meal plan')}</h2>{rows.filter(x=>x.source==='plan').map(render)}</section>}
  {rows.some(x=>x.source!=='plan')&&<section className="shopping-group"><h2>{t(kind==='pending'?'Other groceries':'Bought manually')}</h2>{rows.filter(x=>x.source!=='plan').map(render)}</section>}
  {!rows.length&&<div className="empty">{t(kind==='pending'?'No outstanding shopping tasks.':'No completed manual shopping tasks yet.')}</div>}
  {kind==='bought'&&<p className="muted">{t('Complete purchase history is kept in My kitchen. Plan needs disappear when fulfilled.')}</p>}
  {kind==='pending'&&<><div className="living-shopping-summary"><ShoppingBasket size={23}/><div><h3>{t('Known estimated subtotal')}</h3>{[...totals].map(([c,v])=><p key={c}>{money(v,c)}</p>)}{!totals.size&&<p>{pending.length?t('Price unknown'):t('No items to buy')}</p>}{unknown>0&&<small>{unknown} {t('item(s) with unknown price')}</small>}</div></div>
  <button className="primary living-receipt-cta" onClick={onScan}><ReceiptText size={21}/>{t('Scan receipt')}</button>
  <div className="shopping-secondary-actions"><button className="textbtn" onClick={()=>setAdding(x=>!x)} aria-expanded={adding}><Plus size={19}/>{t('Add an item')}</button><button className="textbtn" onClick={onPrices}>{t('Compare recorded prices')}</button></div>{adding&&<form className="shopform shopping-quick-add" onSubmit={e=>{e.preventDefault();if(name.trim()&&Number.isFinite(qty)&&qty>0){onAdd({name:name.trim(),qty,unit});setName('');setQty(1);setAdding(false)}}}>
   <input aria-label={t('Shopping ingredient')} value={name} placeholder={t('Add an item')} required onChange={e=>setName(e.target.value)}/><input aria-label={t('Shopping quantity')} value={qty} type="number" inputMode="decimal" min=".01" step="any" onChange={e=>setQty(Number(e.target.value))}/><select aria-label={t('Shopping unit')} value={unit} onChange={e=>setUnit(e.target.value as Unit)}>{units.map(u=><option key={u}>{u}</option>)}</select><button className="primary" type="submit"><Plus size={17}/>{t('Add')}</button>
  </form>}</>}
  {kind==='bought'&&<button className="textbtn" onClick={onPrices}>{t('Compare recorded prices')}</button>}<small className="muted">{t('Purchase estimates use recorded receipts, not live retailer prices.')}</small>
 </section>;
}
