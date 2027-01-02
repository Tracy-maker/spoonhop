import {MonthlyFoodReport} from './MonthlyFood.tsx';
import {plannedWeekAdvice,weeklyPlanFinancials} from './monthlyFinance.ts';
import {effectiveWeekBudget,monthlyGoal,monthBudgetStatus} from './monthlyBudget.ts';
import React,{useMemo,useState} from 'react';
import {money,type State,type Recipe} from './model.ts';
import {chinese,tr} from './i18n.ts';
import {finance} from './finance.ts';
import {calendarWeek,civilAdd,householdDate,weeklyBudgetSnapshot} from './weeklyFinance.ts';
import {missingForWeek} from './weeklyPlanner.ts';
import {ChevronRight,Wallet,Leaf,Utensils} from 'lucide-react';
export {finance} from './finance.ts';

const amounts=(values:Record<string,number>)=>Object.entries(values).map(([c,v])=><div className="bigamount" key={c}>{money(v,c)}</div>);

/** Period and values are identical to the default report, with consumption
 * counts recorded independently of grocery payments. */
export function KitchenOverview({s,recipes=[],onSpending,onWaste}:{s:State;recipes?:Recipe[];onSpending:()=>void;onWaste:()=>void}){
 const zh=chinese(s.settings.language),t=(en:string,cn:string)=>zh?cn:tr(s.settings.language,en);
 const today=householdDate(s.settings).date;
 const report=useMemo(()=>finance(s.logs,today.slice(0,7)+'-01',today,s.foodExpenses||[]),[s.logs,s.foodExpenses,today]);
 const week=weeklyBudgetSnapshot(s,today,[],plannedWeekAdvice(s,recipes,today,today).limit,today);
 const purchases=report.rows.filter(l=>l.type==='Purchase').length+report.expenseRows.filter(e=>e.kind==='groceries').length;
 const cooked=report.rows.filter(l=>l.type==='Cook').length,used=report.rows.filter(l=>l.type==='Use').length,wasted=report.rows.filter(l=>l.type==='Waste').length;
 const paid=Object.entries(s.monthlyGoals?.length?report.spending:report.purchases).map(([c,v])=>money(v,c)).join(' · ');
 return <section className="kitchen-journal-tools kitchen-overview" aria-label={t('This month in your kitchen','本月厨房记录')}>
  <h2>{t('This month in your kitchen','本月厨房记录')}</h2>
  <button className="journal-spending" onClick={onSpending} aria-label={tr(s.settings.language,'Spending & budget')}><Wallet size={24} aria-hidden="true"/><span className="journal-spending-copy"><b>{s.monthlyGoals?.length?t('Food spending','食品消费'):t('Grocery spending','买菜开销')}</b><strong>{paid||(!purchases?t('No purchases recorded','暂无采购记录'):t('No known prices','暂无已知价格'))}</strong>{report.unknownPurchase>0&&<small className="journal-spending-unknown">{t(`${report.unknownPurchase} purchase prices unknown`,`${report.unknownPurchase} 笔购买价格未知`)}</small>}</span><span className="journal-report-cta">{t('View report','查看')}<ChevronRight size={18} aria-hidden="true"/></span></button>
  <div className="journal-week-brief"><div><span>{t('This week · known spend','本周 · 已知消费')}</span>{week.limit===null?<p>{t('Your week is not limited by a budget.','本周没有预算限制。')}</p>:<strong>{money(week.actual,'AUD')} / {money(week.limit,'AUD')}</strong>}</div>{week.limit!==null&&week.limit>0&&<div className="editorial-budget-rail" role="progressbar" aria-label={t('Known weekly budget used','已知周预算使用')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.round(Math.max(0,week.actual/week.limit)*100))}><i style={{width:Math.min(100,Math.max(0,week.actual/week.limit*100))+'%'}}/></div>}{week.unknownActual>0&&<small>{t('Some purchase prices unknown','部分采购价格未知')}</small>}</div>
  <div className="journal-activity">
   <span><Utensils size={19} aria-hidden="true"/><span>{cooked?<><strong>{cooked}</strong> {t('cooked meals','次烹饪')}</>:t('No meals recorded yet','尚未记录餐食')}{used>0&&<small>{used} {t('food use records','次食用记录')}</small>}</span></span>
   <button onClick={onWaste} aria-label={tr(s.settings.language,'Food waste & savings')}><Leaf size={19} aria-hidden="true"/><span>{wasted?<><strong>{wasted}</strong> {t('waste records','次浪费记录')}</>:t('No waste recorded','未记录浪费')}<small>{t('View waste','查看浪费')}</small></span><ChevronRight size={16} aria-hidden="true"/></button>
  </div>
 </section>;
}

/** A journal report is a breakdown of recorded money, not a market-price dashboard.
 * Keep original purchase currencies separate, and never turn unknown into zero. */
export function KitchenReport({s,onBudget,onWeeklyBudget,recipes=[],area='spending',onMonthlyCommit,onEditMonthly}:{s:State;onBudget:(amount:number|null)=>void;onWeeklyBudget?:(amount:number|null)=>void;recipes?:Recipe[];area?:'spending'|'waste';onMonthlyCommit?:(next:State,base:State)=>boolean;onEditMonthly?:()=>void}){
 const auToday=householdDate(s.settings).date;
 const [range,setRange]=useState('Month'),[start,setStart]=useState(civilAdd(auToday,-30)),[end,setEnd]=useState(auToday);
 const [budget,setBudget]=useState(s.settings.groceryBudget?String(s.settings.groceryBudget.amount):'');const [weeklyLimit,setWeeklyLimit]=useState(s.settings.weeklyGroceryBudget?String(s.settings.weeklyGroceryBudget.amount):'');const currentWeek=calendarWeek(auToday),weekly=weeklyPlanFinancials(s,recipes,auToday,plannedWeekAdvice(s,recipes,auToday,auToday).limit,auToday);
 const zh=chinese(s.settings.language),t=(en:string,cn:string)=>zh?cn:tr(s.settings.language,en),label=(en:string)=>tr(s.settings.language,en);
 const from=range==='Week'?currentWeek.start:range==='Month'?auToday.slice(0,7)+'-01':range==='Custom'?start:'',to=range==='Custom'?end:range==='All'?'':auToday;
 const report=useMemo(()=>finance(s.logs,from,to,s.foodExpenses||[]),[s.logs,s.foodExpenses,from,to]),monthly=finance(s.logs,auToday.slice(0,7)+'-01',auToday,s.foodExpenses||[]);
 const configured=s.settings.groceryBudget, budgetCurrency=configured?.currency||s.settings.currency, budgetIncomplete=!!configured&&monthly.rows.some(l=>l.type==='Purchase'&&l.currency===configured.currency&&l.amount===null);
 const rangeValid=range!=='Custom'||!!start&&!!end&&start<=end;
 const periodNames:Record<string,string>={Month:t('Month','本月'),Week:t('Week','本周（周一至周日）'),All:t('All','全部'),Custom:t('Custom','自选日期')};
 const summary=(title:string,values:Record<string,number>,empty:string,help?:string,unknown?:string)=><section className="journal-report-row">
   <h2>{title}</h2>{Object.keys(values).length?amounts(values):<p>{empty}</p>}{unknown&&<small>{unknown}</small>}{help&&<p>{help}</p>}
  </section>;
 const describeCurrencies=(values:Record<string,number>)=>Object.entries(values).map(([c,v])=><small key={c}>{money(v,c)}</small>);
 return <div className="kitchen-report">
  {area==='spending'&&onMonthlyCommit&&onEditMonthly&&<MonthlyFoodReport s={s} recipes={recipes} onCommit={onMonthlyCommit} onEdit={onEditMonthly}/>}
  {area==='spending'&&(!onMonthlyCommit||!s.monthlyGoals?.length&&!!(s.settings.groceryBudget||s.settings.weeklyGroceryBudget))&&<section className="journal-current-budget" aria-label={t('Current grocery budgets','当前食品预算')}>
   {onWeeklyBudget&&<section className="journal-report-row weekly-report-summary"><h2>{t('Weekly grocery budget','每周食品预算')}</h2><p>{currentWeek.start} – {currentWeek.end} · AUD</p><div className="weekly-forecast"><div><span>{t('Known purchases','已知采购金额')}</span><strong>{money(weekly.actual,'AUD')}</strong></div><div><span>{t('Known planned shopping','已知预计采购')}</span><strong>{money(weekly.knownPlanned,'AUD')}</strong></div><div><span>{t('Known projected total','预计已知总额')}</span><strong>{money(weekly.knownTotal,'AUD')}</strong></div></div>{!weekly.complete&&<small>{t('Some actual or planned prices are unknown; totals are incomplete.','存在未知实际或预计价格，合计不完整。')}</small>}{weekly.limit!==null&&<p>{t('Remaining (known prices only)','余额（仅已知价格）')} {money(weekly.remainingKnown!,'AUD')} · {t('Projected balance','预计余额')} {money(weekly.projectedRemainingKnown!,'AUD')}</p>}<label>{t('Weekly budget (AUD)','每周食品预算（澳元）')}<input type="number" min="0" step=".01" value={weeklyLimit} onChange={e=>setWeeklyLimit(e.target.value)} /></label><div className="journal-budget-actions"><button className="secondary" disabled={weeklyLimit.trim()===''||!Number.isFinite(Number(weeklyLimit))||Number(weeklyLimit)<0} onClick={()=>onWeeklyBudget(Number(weeklyLimit))}>{t('Save weekly budget','保存每周预算')}</button>{s.settings.weeklyGroceryBudget&&<button className="textbtn" onClick={()=>{onWeeklyBudget(null);setWeeklyLimit('')}}>{t('Remove weekly budget','移除每周预算')}</button>}</div><small>{t('Your monthly budget and original purchase records stay separate.','每月预算与原始采购记录独立保留。')}</small></section>}
   <details className="journal-report-detail"><summary>{t('Monthly grocery budget','每月买菜预算')}</summary>
    <p>{t('Budget uses one chosen purchase currency; other currencies remain separate.','预算使用选定的购买币种，其他币种分别统计。')}</p>
    <label>{t('Budget','预算')} ({budgetCurrency})<input type="number" step="any" min="0" value={budget} onChange={e=>setBudget(e.target.value)}/></label>
    <button className="secondary" disabled={!budgetCurrency||budget.trim()===''||!Number.isFinite(Number(budget))||Number(budget)<0} onClick={()=>onBudget(Number(budget))}>{t('Save budget','保存预算')}</button>
    {configured&&<button className="textbtn" onClick={()=>{if(confirm(t('Remove your monthly grocery budget? Purchase history stays unchanged.','移除每月买菜预算？历史采购记录保持不变。'))){onBudget(null);setBudget('')}}}>{t('Remove budget','移除预算')}</button>}
    {configured&&<p>{money(configured.amount,configured.currency)} {t('budget','预算')} · {t('Known recorded spend','已知开销')} {money(monthly.purchases[configured.currency]||0,configured.currency)} · {budgetIncomplete?t('Balance from known prices only','仅按已知价格计算的余额'):t('Remaining','剩余')} {money(configured.amount-(monthly.purchases[configured.currency]||0),configured.currency)}{budgetIncomplete?' · '+t('Some prices unknown','部分价格未知'):''}</p>}
   </details>
  </section>}
  <section className="journal-recorded-history" aria-label={t('Recorded spending history','历史消费记录')}>
  {area==='spending'&&<h2 className="journal-history-heading">{t('Recorded spending history','历史消费记录')}</h2>}
  <div className="journal-period">
   <label>{t('Spending period','统计周期')}<select value={range} onChange={e=>setRange(e.target.value)}>{Object.entries(periodNames).map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>
   {range==='Custom'&&<><label>{t('From','开始日期')}<input type="date" value={start} max={end} onChange={e=>setStart(e.target.value)}/></label><label>{t('To','结束日期')}<input type="date" value={end} min={start} onChange={e=>setEnd(e.target.value)}/></label></>}
  </div>
  {!rangeValid&&<p role="alert">{t('Choose a valid date range.','请选择有效日期范围。')}</p>}
  {rangeValid&&<>
  {area==='spending'&&summary(label('Grocery spending'),report.purchases,report.unknownPurchase?t('No known purchase prices.','暂无已知采购价格。'):t('No purchases recorded.','暂无采购记录。'),t('Original currencies kept separate.','原始币种分别统计。'),report.unknownPurchase>0?t(`${report.unknownPurchase} purchase prices unknown`,`${report.unknownPurchase} 笔购买价格未知`):undefined)}
  {area==='spending'&&summary(label('Recorded discounts'),report.discounts,t('Record original and paid prices to calculate discounts.','记录原价与实付价后，才能计算折扣。'))}
  {area==='spending'&&summary(label('Food used in cooking'),report.cooking,t('No recorded cooking costs.','暂无已记录烹饪成本。'),t('Estimated from actual ingredient use, not extra spending.','根据实际食材用量估算，并非额外开销。'),report.unknownCook>0?t(`${report.unknownCook} meals with incomplete costs`,`${report.unknownCook} 次烹饪成本不完整`):undefined)}
  {area==='waste'&&summary(label('Food waste loss'),report.waste,t('No recorded waste value.','暂无已记录浪费金额。'),t('Estimated remaining purchase value.','按剩余采购价值估算。'),report.unknownWaste>0?t(`${report.unknownWaste} items with unknown cost`,`${report.unknownWaste} 项成本未知`):undefined)}
  {area==='spending'&&<>
   <details className="journal-report-detail"><summary>{t('Spending by store','按商店统计开销')}</summary>
    {Object.entries(report.stores).map(([name,values])=><div className="line" key={name}><b>{name}</b><span>{describeCurrencies(values)}</span></div>)}
    {!Object.keys(report.stores).length&&<p>{t('No recorded store prices.','暂无已记录商店价格。')}</p>}
   </details>
   <details className="journal-report-detail"><summary>{t('Spending by ingredient category','按食材类别统计开销')}</summary>
    <p>{t('Groups are based on recorded ingredient names; unknown names remain unclassified.','按已记录食材分类，未知名称保持未分类。')}</p>
    {Object.entries(report.categories).map(([name,values])=><div className="line" key={name}><b>{label(name)}</b><span>{describeCurrencies(values)}</span></div>)}
   </details>
  </>}
  </>}
  </section>
 </div>;
}
