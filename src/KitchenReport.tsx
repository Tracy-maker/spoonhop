import React,{useMemo,useState} from 'react';
import {dayOffset,localDate,money,type State} from './model.ts';
import {chinese,tr} from './i18n.ts';
import {finance} from './finance.ts';
export {finance} from './finance.ts';

const amounts=(values:Record<string,number>)=>Object.entries(values).map(([c,v])=><div className="bigamount" key={c}>{money(v,c)}</div>);

/** A journal report is a breakdown of recorded money, not a market-price dashboard.
 * Keep original purchase currencies separate, and never turn unknown into zero. */
export function KitchenReport({s,onBudget,area='spending'}:{s:State;onBudget:(amount:number|null)=>void;area?:'spending'|'waste'}){
 const [range,setRange]=useState('Month'),[start,setStart]=useState(dayOffset(-30)),[end,setEnd]=useState(localDate());
 const [budget,setBudget]=useState(s.settings.groceryBudget?.currency===s.settings.currency?String(s.settings.groceryBudget.amount):'');
 const zh=chinese(s.settings.language),t=(en:string,cn:string)=>zh?cn:en,label=(en:string)=>tr(s.settings.language,en);
 const from=range==='Week'?dayOffset(-6):range==='Month'?localDate().slice(0,7)+'-01':range==='Custom'?start:'',to=range==='Custom'?end:range==='All'?'':localDate();
 const report=useMemo(()=>finance(s.logs,from,to),[s.logs,from,to]),monthly=finance(s.logs,localDate().slice(0,7)+'-01',localDate());
 const configured=s.settings.groceryBudget;
 const periodNames:Record<string,string>={Month:t('Month','本月'),Week:t('Week','过去7天'),All:t('All','全部'),Custom:t('Custom','自选日期')};
 const summary=(title:string,values:Record<string,number>,empty:string,help?:string,unknown?:string)=><section className="journal-report-row">
   <h2>{title}</h2>{Object.keys(values).length?amounts(values):<p>{empty}</p>}{unknown&&<small>{unknown}</small>}{help&&<p>{help}</p>}
  </section>;
 const describeCurrencies=(values:Record<string,number>)=>Object.entries(values).map(([c,v])=><small key={c}>{money(v,c)}</small>);
 return <div className="kitchen-report">
  <div className="journal-period">
   <label>{t('Spending period','统计周期')}<select value={range} onChange={e=>setRange(e.target.value)}>{Object.entries(periodNames).map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>
   {range==='Custom'&&<><label>{t('From','开始日期')}<input type="date" value={start} max={end} onChange={e=>setStart(e.target.value)}/></label><label>{t('To','结束日期')}<input type="date" value={end} min={start} onChange={e=>setEnd(e.target.value)}/></label></>}
  </div>
  {area==='spending'&&summary(label('Grocery spending'),report.purchases,t('No recorded prices.','暂无已记录价格。'),t('Original currencies kept separate.','原始币种分别统计。'),report.unknownPurchase>0?t(`${report.unknownPurchase} purchase prices unknown`,`${report.unknownPurchase} 笔购买价格未知`):undefined)}
  {summary(label('Recorded discounts'),report.discounts,t('Record original and paid prices to calculate discounts.','记录原价与实付价后，才能计算折扣。'))}
  {area==='spending'&&summary(label('Food used in cooking'),report.cooking,t('No recorded cooking costs.','暂无已记录烹饪成本。'),t('Estimated from actual ingredient use, not extra spending.','根据实际食材用量估算，并非额外开销。'),report.unknownCook>0?t(`${report.unknownCook} meals with incomplete costs`,`${report.unknownCook} 次烹饪成本不完整`):undefined)}
  {area==='waste'&&summary(label('Food waste loss'),report.waste,t('No recorded waste value.','暂无已记录浪费金额。'),t('Estimated remaining purchase value.','按剩余采购价值估算。'),report.unknownWaste>0?t(`${report.unknownWaste} items with unknown cost`,`${report.unknownWaste} 项成本未知`):undefined)}
  {area==='spending'&&<>
   <details className="journal-report-detail"><summary>{t('Monthly grocery budget','每月买菜预算')}</summary>
    <p>{t('Budget uses one chosen purchase currency; other currencies remain separate.','预算使用选定的购买币种，其他币种分别统计。')}</p>
    <label>{t('Budget','预算')} ({s.settings.currency})<input type="number" step="any" min="0" value={budget} onChange={e=>setBudget(e.target.value)}/></label>
    <button className="secondary" disabled={!s.settings.currency||budget!==''&&(!Number.isFinite(Number(budget))||Number(budget)<0)} onClick={()=>onBudget(budget===''?null:Number(budget))}>{t('Save budget','保存预算')}</button>
    {configured&&<p>{money(configured.amount,configured.currency)} {t('budget','预算')} · {t('Known recorded spend','已知开销')} {money(monthly.purchases[configured.currency]||0,configured.currency)} · {monthly.unknownPurchase?t('Balance from known prices only','仅按已知价格计算的余额'):t('Remaining','剩余')} {money(configured.amount-(monthly.purchases[configured.currency]||0),configured.currency)}{monthly.unknownPurchase?' · '+t('Some prices unknown','部分价格未知'):''}</p>}
   </details>
   <details className="journal-report-detail"><summary>{t('Spending by store','按商店统计开销')}</summary>
    {Object.entries(report.stores).map(([name,values])=><div className="line" key={name}><b>{name}</b><span>{describeCurrencies(values)}</span></div>)}
    {!Object.keys(report.stores).length&&<p>{t('No recorded store prices.','暂无已记录商店价格。')}</p>}
   </details>
   <details className="journal-report-detail"><summary>{t('Spending by ingredient category','按食材类别统计开销')}</summary>
    <p>{t('Groups are based on recorded ingredient names; unknown names remain unclassified.','按已记录食材分类，未知名称保持未分类。')}</p>
    {Object.entries(report.categories).map(([name,values])=><div className="line" key={name}><b>{label(name)}</b><span>{describeCurrencies(values)}</span></div>)}
   </details>
  </>}
 </div>;
}
