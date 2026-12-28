import {recipeName,tr,chinese} from './i18n.ts';
import {useMemo,useState} from 'react';
import {changeMeal,demandDelta,alternatives} from './mealChanges.ts';
import {money,localDate,needIdentity,type State,type Meal,type Recipe,type Need} from './model.ts';
import {needDisplayName} from './food-names.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
import {recipeDishIllustration} from './visualAssets.ts';
import {Check} from 'lucide-react';
import './design/plan-unified.css';

const planLabels:Record<string,string>={
 'Make a change without losing your existing meal or shopping list. Review the difference first.':'调整餐食之前，请先核对购物清单的变化。',
 'Move to date':'改到日期','Meal slot':'餐次','Servings':'份数','Replace recipe':'更换菜谱','Find an alternative':'寻找替代菜品',
 'Use my stock':'利用库存','15 minutes':'15 分钟内','Recorded cost':'已记录成本','missing':'项缺少食材',
 'No reliably matching options in this category. Choose a recipe manually.':'该类别暂无可靠匹配，仍可手动选择菜谱。',
 'The destination meal is already cooked. Choose another slot.':'目标餐次已经完成，请选择其他餐次。',
 'This slot is occupied. The two meals will swap dates and slots.':'该餐位已安排，两餐将互换日期和餐次。',
 'Purchase needs after change':'调整后的采购需求','No change to total planned purchase needs.':'计划采购总量不变。',
 'Manual shopping entries remain intact. Quantities account for other planned meals.':'手动添加的购物项会保留，数量已考虑其他计划餐食。',
 'Confirm meal change':'确认调整餐食','Only an uncompleted meal can be changed.':'仅可调整未完成的餐食。',
 'Choose a valid future meal and serving count.':'请选择有效的未来餐次及份数。','A cooked meal cannot be moved or replaced.':'已完成的餐食不可移动或替换。'
};

// The preview must distinguish two products even if their displayed names are
// identical. Show confirmed barcode/pack metadata, never an unrelated image or
// the raw internal JSON identity. Version-1 legacy keys remain readable.
function productDetail(state:State,n:Need,t:(x:string)=>string){
 const id=n.productKey;if(!id)return '';
 if(/^gtin:\d{8,14}$/.test(id))return (chinese(state.settings.language)?'条形码 ':'Barcode ')+id.slice(5);
 const p=state.products?.find(x=>x.key===id)?.food;
 if(p){
  const pack=p.package;
  const size=pack?.perPack!==undefined&&pack.unit?pack.perPack+' '+pack.unit:pack?.kind?t(pack.kind):'';
  return [...new Set([p.brand,p.packLabel,size,p.processing&&p.processing!=='Unknown'?t(p.processing):''].filter(Boolean))].join(' · ');
 }
 if(id.startsWith('food:'))try{
  const v:unknown=JSON.parse(id.slice(5));
  if(Array.isArray(v)){
   const fields:string[]=[];
   if(typeof v[1]==='string'&&v[1])fields.push(v[1]);
   if(Array.isArray(v[3])){
    const [kind,amount,dimension,label]=v[3];
    if(typeof kind==='string'&&kind)fields.push(t(kind));
    if(typeof amount==='number'&&Number.isFinite(amount)&&amount>0&&typeof dimension==='string'&&dimension)fields.push(amount+' '+(dimension==='mass'?'g':dimension==='volume'?'ml':dimension));
    if(typeof label==='string'&&label)fields.push(label);
   }
   if(typeof v[2]==='string'&&v[2]!=='Unknown')fields.push(t(v[2]));
   if(fields.length)return fields.join(' · ');
  }
 }catch{/* valid legacy records may have an opaque identity */}
 return chinese(state.settings.language)?'已记录商品':'Recorded product';
}

export default function MealChange({s,meal,recipes,onConfirm,suggestedRecipeId}:{s:State;meal:Meal;recipes:Recipe[];onConfirm:(next:State)=>void;suggestedRecipeId?:string}){
 const zh=chinese(s.settings.language);
 const t=(label:string)=>zh&&planLabels[label]?planLabels[label]:tr(s.settings.language,label);
 const [draft,setDraft]=useState({date:meal.date,slot:meal.slot,recipeId:suggestedRecipeId||meal.recipeId,servings:meal.servings});
 const [mode,setMode]=useState<'stock'|'time'|'cost'>('stock');
 const picks=useMemo(()=>alternatives(s,meal,recipes,mode),[s,meal,recipes,mode]);
 const result=useMemo(()=>{try{return {next:changeMeal(s,meal.id,draft,recipes),error:''}}catch(e){return {next:null,error:(e as Error).message}}},[s,meal.id,draft,recipes]);
 const delta=result.next?demandDelta(s,result.next,recipes):[];
 const swap=s.meals.find(m=>m.id!==meal.id&&m.date===draft.date&&m.slot===draft.slot);
 const changed=draft.date!==meal.date||draft.slot!==meal.slot||draft.recipeId!==meal.recipeId||draft.servings!==meal.servings;
 return <div className="form plan-adjustment">
 <p className="plan-adjust-intro">{t('Make a change without losing your existing meal or shopping list. Review the difference first.')}</p>
 <h3>{t('Find an alternative')}</h3>
 <div className="plan-adjust-filters">{(['stock','time','cost'] as const).map(x=><button type="button" key={x} className={mode===x?'primary':'secondary'} aria-pressed={mode===x} onClick={()=>setMode(x)}>{t(x==='stock'?'Use my stock':x==='time'?'15 minutes':'Recorded cost')}</button>)}</div>
 {mode==='cost'&&<small>{zh?`只比较 ${s.settings.currency} 中已知且可比的成本，不包含价格未知或混合币种。不是当前市场报价。`:`Only comparable known costs in ${s.settings.currency}; missing or mixed-currency costs are excluded. Not a current market quote.`}</small>}
 <div className="plan-alternatives">
 {picks.map(({r,m,cost})=><button type="button" className="secondary meal-alternative plan-alt-row" key={r.id} aria-pressed={draft.recipeId===r.id} onClick={()=>setDraft(d=>({...d,recipeId:r.id}))}><FoodIllustration asset={recipeDishIllustration(r)} decorative/><span><b>{recipeName(s.settings.language,r)}</b><small>{r.quick?t('Quick meal'):r.time+' '+t('min')} · {m.missing.length} {t('missing')}{mode==='cost'?' · '+money(cost.totals[s.settings.currency],s.settings.currency):''}</small></span>{draft.recipeId===r.id&&<Check size={18} className="plan-alt-check" aria-hidden="true"/>}</button>)}
 {!picks.length&&<p className="note">{t('No reliably matching options in this category. Choose a recipe manually.')}</p>}
 </div>
 <label className="field">{t('Replace recipe')}<select value={draft.recipeId} onChange={e=>setDraft(d=>({...d,recipeId:e.target.value}))}>{recipes.map(r=><option key={r.id} value={r.id}>{recipeName(s.settings.language,r)}</option>)}</select></label>
 <div className="two"><label className="field">{t('Move to date')}<input type="date" min={localDate()} value={draft.date} onChange={e=>setDraft(d=>({...d,date:e.target.value}))}/></label><label className="field">{t('Meal slot')}<select value={draft.slot} onChange={e=>setDraft(d=>({...d,slot:e.target.value as Meal['slot']}))}>{['Breakfast','Lunch','Dinner'].map(x=><option key={x} value={x}>{t(x)}</option>)}</select></label></div>
 <label className="field">{t('Servings')}<input type="number" min="1" max="20" value={draft.servings} onChange={e=>setDraft(d=>({...d,servings:Number(e.target.value)}))}/></label>
 {swap&&<p className="note">{t(swap.completedAt?'The destination meal is already cooked. Choose another slot.':'This slot is occupied. The two meals will swap dates and slots.')}</p>}
 <div className="box plan-purchase-delta"><h3>{t('Purchase needs after change')}</h3>{delta.length?delta.map(n=><div className="line" key={needIdentity(n)}><span>{needDisplayName(s.settings.language,n)}{n.productKey&&<small>{productDetail(s,n,t)}</small>}</span><b>{n.change>0?'+':''}{n.change} {n.unit}</b></div>):<small>{t('No change to total planned purchase needs.')}</small>}<small>{t('Manual shopping entries remain intact. Quantities account for other planned meals.')}</small></div>
 {result.error&&<p role="alert" className="note red">{t(result.error)}</p>}<button type="button" className="primary" disabled={!result.next||!changed} onClick={()=>result.next&&onConfirm(result.next)}>{t('Confirm meal change')}</button></div>
}
