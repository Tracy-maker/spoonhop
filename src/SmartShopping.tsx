import {plannedWeekAdvice,weeklyPlanFinancials} from './monthlyFinance.ts';
import {useId,useState} from 'react';
import {ArrowUpRight,Tag,Plus,Pencil,Trash2,BookOpen,CalendarDays,ChevronDown} from 'lucide-react';
import {chinese,tr} from './i18n.ts';
import {money,uid,maxShoppingOffers,validShoppingOffer,type Recipe,type State,type ShoppingOffer,type Unit} from './model.ts';
import {calendarWeek,householdDate,weeklyBudgetSnapshot} from './weeklyFinance.ts';
import {missingForWeek} from './weeklyPlanner.ts';
import {offerExpiry,type OfferExpectation} from './shoppingOffers.ts';
import {SmartBasketPanel} from './SmartBasketPanel.tsx';
import {supermarketCatalogues,thirdPartyShopping} from './shoppingSources.ts';
import './design/smart-shopping.css';

const units:Unit[]=['pcs','pack','g','kg','ml','L','portion'];
type NoteDraft={name:string;store:string;observedOn:string;expiresOn:string;amount:string;quantity:string;unit:Unit;source:string;notes:string;region:string;confirmedPack:boolean};
const initialDraft=(today:string):NoteDraft=>({name:'',store:'',observedOn:today,expiresOn:'',amount:'',quantity:'',unit:'pcs',source:'',notes:'',region:'',confirmedPack:false});
const draftOf=(note:ShoppingOffer):NoteDraft=>({name:note.name,store:note.store,observedOn:note.observedOn,expiresOn:note.expiresOn||'',amount:note.amount===undefined?'':String(note.amount),quantity:note.quantity===undefined?'':String(note.quantity),unit:note.unit||'pcs',source:note.source||'',notes:note.notes||'',region:note.region||'',confirmedPack:!!note.confirmedPack});
type Props={state:State;recipes:Recipe[];selectedDate:string;startBasketOpen?:boolean;onBasketApply:(next:State)=>void;onUndo:()=>void;onPlan:()=>void;onPrices:()=>void;onOfferSave:(note:ShoppingOffer,expected:OfferExpectation)=>boolean;onOfferRemove:(note:ShoppingOffer)=>boolean};

export function SmartShopping({state,recipes,selectedDate,startBasketOpen,onBasketApply,onUndo,onPlan,onPrices,onOfferSave,onOfferRemove}:Props){
 const zh=chinese(state.settings.language),t=(en:string,cn:string)=>zh?cn:tr(state.settings.language,en);
 const today=householdDate(state.settings).date,week=calendarWeek(today);
 const hasWeekPlan=state.meals.some(m=>m.date>=week.start&&m.date<=week.end&&!m.intent);
 const forecast=weeklyPlanFinancials(state,recipes,today,plannedWeekAdvice(state,recipes,today,today).limit,today);
 const headingId=useId(),storesId=useId(),notesId=useId(),formId=useId();
 const [draft,setDraft]=useState<NoteDraft|null>(null),[expected,setExpected]=useState<OfferExpectation>(null),[remove,setRemove]=useState<string|null>(null),[error,setError]=useState('');
 const all=[...(state.offers||[])].sort((a,b)=>b.observedOn.localeCompare(a.observedOn));
 const update=<K extends keyof NoteDraft>(key:K,value:NoteDraft[K])=>setDraft(x=>x?{...x,[key]:value}:x);
 const cancel=()=>{setDraft(null);setExpected(null);setError('')};
 const start=(note?:ShoppingOffer)=>{setExpected(note||null);setDraft(note?draftOf(note):initialDraft(today));setRemove(null);setError('')};
 const save=()=>{
  if(!draft)return;
  const hasAmount=!!draft.amount.trim(),hasQuantity=!!draft.quantity.trim();
  if(hasAmount!==hasQuantity){setError(t('Enter both the observed price and quantity, or leave both blank.','同时填写观察价格与数量，或两项均留空。'));return}
  const note:ShoppingOffer={id:expected?.id||uid(),name:draft.name.trim(),store:draft.store.trim(),observedOn:draft.observedOn,currency:'AUD',...(draft.expiresOn?{expiresOn:draft.expiresOn}:{}),...(hasAmount?{amount:Number(draft.amount),quantity:Number(draft.quantity),unit:draft.unit}:{}),...(draft.source.trim()?{source:draft.source.trim()}:{}),...(draft.notes.trim()?{notes:draft.notes.trim()}:{}),...(draft.region.trim()?{region:draft.region.trim()}:{}),...(draft.confirmedPack?{confirmedPack:true as const}:{})};
  if(draft.confirmedPack&&(!draft.region.trim()||!draft.source.trim()||!draft.expiresOn||!hasAmount)){setError(t('Confirmed pack specials require a region, source, expiry, pack quantity and total price.','确认整包优惠需要地区、来源、截止日期、包装数量及总价。'));return}
  if(!validShoppingOffer(note)||note.observedOn>today){setError(t('Check the food, store, dates and optional offer price and quantity.','请检查食材、商店、日期及可选的价格和数量。'));return}
  if(onOfferSave(note,expected))cancel();
 };
 const directory=(entries:readonly {name:string;url:string;en:string;zh:string}[])=><ul className="shopping-source-list">{entries.map(row=><li key={row.name}><a href={row.url} target="_blank" rel="noopener noreferrer"><span><strong>{row.name}</strong><small>{t(row.en,row.zh)}</small></span><ArrowUpRight aria-hidden="true" size={17}/><span className="shopping-sr-only">{t('(opens in a new tab)','（在新标签页打开）')}</span></a></li>)}</ul>;
 const basket=<SmartBasketPanel key={selectedDate} state={state} recipes={recipes} date={selectedDate} initiallyOpen={startBasketOpen} onApply={onBasketApply} onUndo={onUndo} onPlan={onPlan}/>;
 return <section className="smart-shopping" aria-labelledby={headingId}>
  <header className="smart-shopping-head"><div><p className="smart-shopping-kicker">{t('Australian household','澳洲家庭')}</p><h2 id={headingId}>{t('Shop with a plan','按餐单聪明购物')}</h2><p>{t('Make the week’s menu work with your budget.','让每周餐单符合家庭预算。')}</p></div><CalendarDays aria-hidden="true" size={27}/></header>
  {startBasketOpen&&basket}
  <section className="smart-shopping-forecast" aria-label={t('This week’s menu estimate','本周餐单预计采购')}>
   <div><span>{t('This week’s menu estimate','本周餐单预计采购')}</span><strong data-testid="smart-week-estimate">{!hasWeekPlan?t('No meals planned this week','本周尚未安排餐食'):forecast.lines.length===0?t('No missing menu ingredients','餐单无需补充食材'):forecast.lines.length===forecast.unknownPlanned?t('Price unknown','价格未知'):money(forecast.knownPlanned,'AUD')}</strong><small>{week.start} – {week.end}</small></div>
   {forecast.unknownPlanned>0&&<p className="smart-shopping-unknown">{forecast.unknownPlanned} {t('ingredient(s) with unknown prices · estimate incomplete','项食材价格未知 · 预计金额不完整')}</p>}
   {forecast.limit!==null&&<div className="smart-shopping-budget"><span>{t('Known spend + known menu estimate','已知消费 + 已知餐单预计')}</span><b>{money(forecast.knownTotal,'AUD')} / {money(forecast.limit,'AUD')}</b>{!forecast.complete&&<small>{t('Partial total · some prices are unknown','部分合计 · 存在未知价格')}</small>}</div>}
   <small>{t('Uses your confirmed purchase history and current meal plan; extra manual items are excluded from this weekly forecast. No live shelf prices.','根据已确认采购记录及本周餐单估算；本周预测不包含额外手动添加的商品，并非实时货架价格。')}</small>
  </section>
  {!startBasketOpen&&basket}
  <button type="button" className="secondary smart-shopping-history" onClick={onPrices}><BookOpen size={18} aria-hidden="true"/>{t('Compare recorded prices','比较历史实付价格')}</button>
  <section className="smart-shopping-sources" aria-labelledby={storesId}>
   <h3 id={storesId}>{t('Official supermarket catalogues','超市官方优惠目录')}</h3>
   <p>{t('Check your local store, dates, pack size and conditions before shopping. Links open external sites; SpoonHop does not fetch their prices.','购物前核对附近商店、日期、包装规格及活动条件。链接跳转外部网站；SpoonHop 不获取其中价格。')}</p>
   {directory(supermarketCatalogues)}
   <details className="smart-shopping-external"><summary>{t('Other comparison websites','其他价格比较网站')}<ChevronDown size={16} aria-hidden="true"/></summary><p>{t('Optional third-party services. Their listings, availability and any account requirements are independent of SpoonHop. Always verify the retailer’s current price.','可选第三方服务。其信息、可用性和账号要求独立于 SpoonHop。请核对超市当时实际价格。')}</p>{directory(thirdPartyShopping)}</details>
  </section>
  <section className="smart-shopping-notes" aria-labelledby={notesId}>
   <div className="smart-shopping-note-head"><div><h3 id={notesId}>{t('My offer notes','我的优惠笔记')}</h3><p>{t('Save observations. Only explicitly confirmed local pack specials may be used in an opt-in basket estimate; never as purchases.','记录你看到的优惠。仅在自愿启用时，确认的当地整包优惠可作估算，绝不是实际采购。')}</p></div><span>{all.length}/{maxShoppingOffers}</span></div>
   {!draft&&<button type="button" className="primary smart-shopping-add-note" disabled={all.length>=maxShoppingOffers} onClick={()=>start()}><Plus aria-hidden="true" size={18}/>{t('Record an offer','记录优惠')}</button>}
   {draft&&<form className="smart-shopping-form" aria-labelledby={formId} onSubmit={e=>{e.preventDefault();save()}}>
    <h4 id={formId}>{expected?t('Edit offer note','编辑优惠笔记'):t('Record an offer','记录优惠')}</h4>
    <div className="smart-form-grid">
     <label>{t('Food or product','食材或商品')}<input required maxLength={160} value={draft.name} onChange={e=>update('name',e.target.value)}/></label>
     <label>{t('Store','商店')}<input required maxLength={120} value={draft.store} onChange={e=>update('store',e.target.value)}/></label>
     <label>{t('Observed on','记录日期')}<input required type="date" max={today} value={draft.observedOn} onChange={e=>update('observedOn',e.target.value)}/></label>
     <label>{t('Offer expiry (optional)','优惠截止日期（可选）')}<input type="date" min={draft.observedOn||undefined} value={draft.expiresOn} onChange={e=>update('expiresOn',e.target.value)}/></label>
    </div>
    <fieldset><legend>{t('Observed price (AUD · optional)','观察价格（澳元 · 可选）')}</legend><p>{t('Enter a total price and the amount offered together, not an assumed unit price.','请同时填写总优惠金额和对应数量，不推测单价。')}</p><div className="smart-offer-price">
     <label>{t('Offer total (AUD)','优惠总额（澳元）')}<input type="number" min="0" max="100000" step=".01" inputMode="decimal" value={draft.amount} onChange={e=>update('amount',e.target.value)}/></label>
     <label>{t('Offer quantity','优惠数量')}<input type="number" min=".00001" max="1000000" step="any" inputMode="decimal" value={draft.quantity} onChange={e=>update('quantity',e.target.value)}/></label>
     <label>{t('Unit','单位')}<select aria-label={t('Unit','单位')} value={draft.unit} onChange={e=>update('unit',e.target.value as Unit)}>{units.map(u=><option key={u} value={u}>{u}</option>)}</select></label>
    </div></fieldset>
    <label>{t('Source (optional)','来源（可选）')}<input maxLength={250} placeholder={t('e.g. shelf ticket, catalogue page','例如货架标签、目录页')} value={draft.source} onChange={e=>update('source',e.target.value)}/></label>
    <label>{t('Applicable region (optional)','适用地区（可选）')}<input maxLength={120} placeholder={state.settings.city||state.settings.stateOrTerritory||'Australia'} value={draft.region} onChange={e=>update('region',e.target.value)}/></label><label className="checklabel"><input type="checkbox" checked={draft.confirmedPack} onChange={e=>update('confirmedPack',e.target.checked)}/>{t('I confirmed this local offer is for the stated whole pack','我确认此当地优惠对应上述整包规格')}</label>
    <label>{t('Notes (optional)','备注（可选）')}<textarea rows={2} maxLength={500} placeholder={t('Pack size, conditions, location…','包装规格、活动条件、位置……')} value={draft.notes} onChange={e=>update('notes',e.target.value)}/></label>
    {error&&<p role="alert" className="smart-shopping-error">{error}</p>}
    <div className="smart-shopping-form-actions"><button className="secondary" type="button" onClick={cancel}>{t('Cancel','取消')}</button><button className="primary" type="submit">{t('Save offer note','保存优惠笔记')}</button></div>
   </form>}
   {!all.length&&!draft&&<p className="smart-shopping-empty">{t('No saved observations yet. Record a shelf ticket or catalogue offer you want to check later.','暂无优惠记录。可记录想要稍后核对的货架标签或目录优惠。')}</p>}
   {all.length>0&&<ul className="smart-offer-list">{all.map(note=><li key={note.id} className="smart-offer-note" data-expiry={offerExpiry(note,today)}>
    <div className="smart-offer-title"><div><b>{note.name}</b><small>{note.store}</small></div><Tag size={19} aria-hidden="true"/></div>
    <p><strong>{note.amount===undefined?t('Price not recorded','未记录价格'):`${money(note.amount,'AUD')} / ${note.quantity} ${note.unit}`}</strong></p>
    <small>{t('Observed','记录日期')} {note.observedOn} · {note.expiresOn?t('Recorded expiry','记录截止日期')+' '+note.expiresOn:t('Expiry not recorded','未记录截止日期')}{offerExpiry(note,today)==='expired'&&' · '+t('Past recorded expiry','已超过记录截止日期')}</small>
    {note.region&&<p>{t('Applicable region','适用地区')}: {note.region}{note.confirmedPack?' · '+t('Confirmed pack special','已确认整包优惠'):''}</p>}
    {note.source&&<p>{t('Source','来源')}: {note.source}</p>}{note.notes&&<p>{note.notes}</p>}
    {remove===note.id?<div className="smart-offer-remove-confirm"><span>{t('Remove this personal note?','删除这条个人笔记？')}</span><button type="button" className="secondary" onClick={()=>setRemove(null)}>{t('Keep note','保留')}</button><button type="button" className="secondary smart-remove" onClick={()=>{if(onOfferRemove(note)){setRemove(null);if(expected?.id===note.id)cancel()}}}>{t('Remove note','删除笔记')}</button></div>:<div className="smart-offer-actions"><button type="button" className="textbtn" disabled={!!draft} onClick={()=>start(note)}><Pencil size={16} aria-hidden="true"/>{t('Edit note','编辑笔记')}</button><button type="button" className="textbtn" disabled={!!draft} onClick={()=>setRemove(note.id)}><Trash2 size={16} aria-hidden="true"/>{t('Delete note','删除笔记')}</button></div>}
   </li>)}</ul>}
  </section>
 </section>;
}
