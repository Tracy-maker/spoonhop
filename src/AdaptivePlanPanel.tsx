import {useEffect,useMemo,useRef,useState} from 'react';
import {RefreshCw} from 'lucide-react';
import {chinese,recipeName,tr} from './i18n.ts';
import {money,type Meal,type Recipe,type State} from './model.ts';
import {needDisplayName} from './food-names.ts';
import {createAdaptiveDraft,applyAdaptiveDraft,isAdaptiveCurrent,adaptiveSignals,type AdaptiveDraft,type AdaptivePrefs} from './adaptivePlan.ts';
import {usableRecipes} from './decisionEngine.ts';
import {householdDate} from './weeklyFinance.ts';
import './design/adaptive-plan.css';

export default function AdaptivePlanPanel({state,recipes,date,onApply,onUndo,initiallyOpen=false}:{state:State;recipes:Recipe[];date:string;onApply:(next:State)=>void;onUndo:()=>void;initiallyOpen?:boolean}){
 const zh=chinese(state.settings.language),t=(en:string,cn:string)=>zh?cn:en,txt=(en:string)=>tr(state.settings.language,en);
 const today=householdDate(state.settings).date;
 const signals=useMemo(()=>adaptiveSignals(state,recipes,date,today),[state.batches,state.logs,state.meals,state.settings,state.customRecipes,recipes,date,today]);
 const [open,setOpen]=useState(initiallyOpen),[draft,setDraft]=useState<AdaptiveDraft|null>(null),[err,setErr]=useState(''),[applied,setApplied]=useState<State|null>(null);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(draft){heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start',behavior:'instant'});}},[!!draft]);
 const [expanded,setExpanded]=useState(false);
 const [opts,setOpts]=useState<AdaptivePrefs>({goal:signals.why.includes('budget')?'budget':'inventory',allowRepeats:false});
 const current=useMemo(()=>!draft||isAdaptiveCurrent(state,recipes,draft,today),[state,recipes,draft,today]);
 const canUndo=!!applied&&JSON.stringify(applied)===JSON.stringify(state);
 const labels={stock:t('Stock or grocery needs to review','核对库存或采购需求'),budget:t('Known projected cost exceeds the budget','已知预计费用超出预算'),household:t('Some servings differ from household size','部分餐食份量与家庭人数不同'),preference:t('Dietary preferences need review','饮食偏好需要核对'),schedule:t('Eating out or skipped meals are retained','保留外出或跳过的餐次'),general:t('Review remaining meals','核对剩余餐食')};
 function generate(prefs=opts){try{setErr('');setOpts(prefs);setDraft(createAdaptiveDraft(state,recipes,date,prefs,today));setExpanded(false);setOpen(true)}catch(e){setErr((e as Error).message)}}
 function apply(){if(!draft)return;try{const next=applyAdaptiveDraft(state,recipes,draft,today);onApply(next);setApplied(next);setDraft(null);setOpen(false);setErr('')}catch(e){setErr((e as Error).message)}}
 function name(meal:Meal|undefined){if(!meal)return t('Not planned','未安排');const r=recipes.find(r=>r.id===meal.recipeId);return r?recipeName(state.settings.language,r):t('Recipe unavailable','菜谱不可用')}
 if(!signals.available||!signals.active&&!canUndo)return null;
 return <section className="adaptive-plan" aria-label={t('Adaptive meal intelligence','动态餐单调整')}>
  <header className="adaptive-header"><div><strong>{t('Adapt my week','调整本周餐单')}</strong><small>{signals.why.length?labels[signals.why.includes('budget')?'budget':signals.why[0]]:t('Review remaining meals as life changes.','生活有变化时重新安排剩余餐食。')}</small></div><button type="button" className="secondary" aria-expanded={open} onClick={()=>{setOpen(!open);setDraft(null);setErr('')}}><RefreshCw size={17}/>{open?t('Close review','关闭预览'):t('Review changes','预览调整')}</button></header>
  {canUndo&&<div className="adaptive-undo"><span>{t('Menu updated. Stock and spending unchanged.','餐单已更新，库存及消费记录不变。')}</span><button type="button" className="textbtn" onClick={onUndo}>{t('Undo adjustment','撤销调整')}</button></div>}
  {open&&!draft&&<div className="adaptive-body"><p>{t('Only future, unfinished, unlocked meals can change. We use your latest stock, household and weekly budget.','仅调整未完成、未锁定的未来餐食，使用最新库存、家庭人数和周预算。')}</p>
  {signals.why.length>1&&<ul className="adaptive-signals">{signals.why.map(r=><li key={r}>{labels[r]}</li>)}</ul>}
  <label>{t('Planning priority','规划重点')}<select value={opts.goal} onChange={e=>setOpts({...opts,goal:e.target.value as AdaptivePrefs['goal']})}><option value="inventory">{t('Use what I have','优先利用库存')}</option><option value="budget">{t('Budget friendly','预算优先')}</option><option value="balanced">{t('Variety & balance','多样均衡')}</option><option value="quick">{t('Quick & easy','方便快捷')}</option><option value="explore">{t('Explore cuisines','探索菜系')}</option></select></label>
  <label className="checklabel"><input type="checkbox" checked={!!opts.fillOpen} onChange={e=>setOpts({...opts,fillOpen:e.target.checked})}/>{t('Also fill unplanned meals','同时填补未安排餐次')}</label><details><summary>{t('More preferences','更多偏好')}</summary><label>{t('Cuisine preference','偏好菜系')}<select value={opts.cuisines?.[0]||''} onChange={e=>setOpts({...opts,cuisines:e.target.value?[e.target.value]:undefined})}><option value="">{t('Any cuisine','不限菜系')}</option>{[...new Set(recipes.map(r=>r.region).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select></label><label>{t('Maximum minutes','最多分钟数')}<input type="number" min="1" value={opts.maxMinutes??''} onChange={e=>setOpts({...opts,maxMinutes:e.target.value?Number(e.target.value):undefined})}/></label><label>{t('Foods to avoid','避免食材')}<input value={opts.avoid||''} onChange={e=>setOpts({...opts,avoid:e.target.value})}/></label><label className="checklabel"><input type="checkbox" checked={!!opts.allowRepeats} onChange={e=>setOpts({...opts,allowRepeats:e.target.checked})}/>{t('Allow repeated meals','允许重复餐食')}</label></details>
  <button type="button" className="primary" onClick={()=>generate({...opts,forcedRecipes:undefined,preserveCells:undefined})}>{t('Compare menus','比较餐单')}</button></div>}
  {open&&draft&&<div className="adaptive-body"><h2 ref={heading} tabIndex={-1}>{t('Original vs suggested','原餐单与建议餐单')}</h2>
   {!current&&<p role="alert" className="note">{t('Your kitchen changed. Compare again before applying.','厨房数据已变化，请重新比较后再应用。')}</p>}
   <div className="adaptive-compare"><span/><strong>{t('Original','原餐单')}</strong><strong>{t('Suggested','建议餐单')}</strong>
   <span>{t('Extra groceries (known)','补购费用（已知）')}</span><b>{money(draft.original.budget.knownPlanned,'AUD')}</b><b>{money(draft.draft.budget.knownPlanned,'AUD')}</b>
   <span>{t('Projected known total','预计已知总额')}</span><b>{money(draft.original.budget.knownTotal,'AUD')}</b><b>{money(draft.draft.budget.knownTotal,'AUD')}</b>
   <span>{t('Unknown price lines','未知价格项')}</span><b>{draft.original.budget.unknownPlanned}</b><b>{draft.draft.budget.unknownPlanned}</b>
   <span>{t('Missing ingredient groups','缺少食材种类')}</span><b>{draft.original.missing.length}</b><b>{draft.draft.missing.length}</b>
   <span>{t('Complete nutrition estimates','营养估算完整')}</span><b>{draft.original.decision.completeNutritionMeals}/{draft.original.decision.plannedMeals}</b><b>{draft.draft.decision.completeNutritionMeals}/{draft.draft.decision.plannedMeals}</b>
   <span>{t('Food groups represented','涵盖食物组')}</span><b>{draft.original.decision.groups.length}</b><b>{draft.draft.decision.groups.length}</b></div>
   <p className="note">{draft.knownCostDelta===null?t('Prices are incomplete. Known subtotals are not comparable savings.','价格不完整，已知小计不能作为节省金额。'):t('Difference in estimated extra groceries: ','预计补购费用差额：')+money(draft.knownCostDelta,'AUD')} {t('Actual spending stays unchanged.','实际消费记录不变。')}</p>
   {draft.draft.decision.months.map(m=>{const before=draft.original.decision.months.find(x=>x.month===m.month);return <p key={m.month}>{m.month} · {t('Known projected month: ','月度已知预测：')}{before?money(before.projectedKnown,'AUD')+' → ':''}{money(m.projectedKnown,'AUD')} / {money(m.limit,'AUD')}{!m.complete||!before?.complete?' · '+t('Incomplete, not verified savings','估算不完整，不代表已核实节省'):''}</p>})}
   {draft.draft.budget.limit!==null&&<p>{t('Weekly budget: ','本周预算：')}{money(draft.draft.budget.limit,'AUD')} · {t('Actual known spending: ','实际已知消费：')}{money(draft.original.budget.actual,'AUD')}</p>}
   <p>{t('Food groups are general guidance; nutrition coverage is not a health or allergy guarantee.','食物组仅供一般参考，不保证营养或过敏安全。')}</p>
   <h3>{draft.changes.length} {t('meal changes','餐食调整')}</h3>
   {!draft.changes.length&&<p>{t('No alternative changes found. Keep your current plan.','没有找到替代调整，请保留当前餐单。')}</p>}
   {draft.changes.slice(0,expanded?draft.changes.length:4).map(c=><article className="adaptive-change" key={c.date+'|'+c.slot}><small>{c.date} · {txt(c.slot)}</small><div><span>{name(c.before)}{c.before?' · '+c.before.servings:''}</span><span aria-hidden="true">→</span><strong>{name(c.after)} · {c.after.servings}</strong></div><small>{c.why?.stockFit==='full'?t('No added ingredient shortage when selected.','选中时未增加食材缺口。'):c.why?.stockFit==='partial'?t('Some additional ingredients are covered by stock.','部分新增食材由库存满足。'):t('Additional ingredients needed.','需要额外食材。')}{c.why?.newUnknownPrices?' '+t('New prices unknown.','新增价格未知。'):''}</small><details><summary>{t('Edit suggestion','编辑建议')}</summary><select aria-label={t('Choose alternative','选择替代餐食')+' '+c.date+' '+c.slot} disabled={!current} value={c.after.recipeId} onChange={e=>generate({...draft.opts,forcedRecipes:{...draft.opts.forcedRecipes,[c.date+'|'+c.slot]:e.target.value}})}>{usableRecipes(state,recipes,draft.draft.preferences,c.slot).map(r=><option key={r.id} value={r.id}>{recipeName(state.settings.language,r)}</option>)}</select><button type="button" className="textbtn" disabled={!current} onClick={()=>generate({...draft.opts,preserveCells:[...(draft.opts.preserveCells||[]),c.date+'|'+c.slot]})}>{t('Keep original meal','保留原餐食')}</button></details></article>)}
   {draft.changes.length>4&&<button type="button" className="textbtn" onClick={()=>setExpanded(v=>!v)}>{expanded?t('Show fewer changes','收起调整') : t('Show all meal changes','查看全部调整')}</button>}
   <details><summary>{t('Grocery quantity changes','采购数量变化')} ({draft.missingChanges.length})</summary>{draft.missingChanges.map(c=><div className="adaptive-detail" key={c.id}><span>{needDisplayName(state.settings.language,c.need)}</span><b>{c.from} → {c.to} {c.need.unit}</b></div>)}</details>
   <details><summary>{t('Stock reservation changes','库存分配变化')} ({draft.stockChanges.length})</summary><small>{t('Reservations only; no actual ingredients are used.','仅调整规划分配，不扣减实际库存。')}</small>{draft.stockChanges.map(c=><div className="adaptive-detail" key={c.batchId}><span>{c.name} · {t('actual','实际')} {c.actual} {c.unit}</span><b>{c.reserved} → {c.nextReserved} {c.unit}</b></div>)}</details>
   {draft.draft.decision.limitReached&&<p className="note">{t('Review paused at the planning limit; remaining meals were retained or left open.','达到规划计算上限，剩余餐食保留或留空。')}</p>}
   <div className="adaptive-actions"><button className="secondary" type="button" onClick={()=>{setDraft(null);setOpen(false)}}>{t('Keep original','保留原餐单')}</button><button className="secondary" type="button" onClick={()=>{setDraft(null);setErr('')}}>{t('Edit preferences','调整偏好')}</button><button className="primary" type="button" disabled={!current||!draft.changes.length} onClick={apply}>{t('Apply suggested plan','应用建议餐单')}</button></div>
  </div>}
  {err&&<p role="alert" className="note">{err}</p>}
 </section>;
}
