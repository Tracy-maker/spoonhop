import React,{useMemo,useState} from 'react';
import {ArrowUpRight,BookOpen,CalendarDays,ChefHat,Clock,Globe2,Heart,Leaf,ShoppingBasket,Sparkles,Wallet} from 'lucide-react';
import {localDate,money,type Meal,type Recipe,type State} from './model.ts';
import {chinese,recipeName} from './i18n.ts';
import {companionSuggestions,currentBudget,proactiveNeeds,replacementChanges,type CompanionMode} from './companion.ts';

type Page='Today'|'Fridge'|'Cook'|'Plan'|'Kitchen';
type Props={s:State;recipes:Recipe[];onRecipe:(recipe:Recipe,servings:number)=>void;onNavigate:(tab:Exclude<Page,'Today'>)=>void;page?:Page;selectedMeal?:Meal;onReplaceMeal?:(meal:Meal,recipe:Recipe)=>void};
const modes=[
 ['tonight','Help me decide','帮我决定今天吃什么',Sparkles],
 ['quick','15 minutes','只有15分钟',Clock],
 ['budget','Spend less','减少采购开销',Wallet],
 ['stock','Use what I have','用家里现有食材',Leaf],
 ['world','Try a new cuisine','尝试新菜系',Globe2],
 ['easy','Keep it simple','简单做一顿',ChefHat],
 ['replace','Change a meal','调整餐单',CalendarDays],
] as const;

export default function SpoonCompanion({s,recipes,onRecipe,onNavigate,page='Today',selectedMeal,onReplaceMeal}:Props){
 const en=!chinese(s.settings.language),t=(a:string,b:string)=>en?a:b;
 const [mode,setMode]=useState<CompanionMode>(page==='Plan'?'replace':page==='Kitchen'?'budget':'quick');
 const [target,setTarget]=useState('');
 const plans=s.meals.filter(m=>m.date>=localDate()&&!m.completedAt).sort((a,b)=>a.date.localeCompare(b.date));
 const meal=plans.find(m=>m.id===target)||plans.find(m=>m.id===selectedMeal?.id)||plans[0];
 const servings=mode==='replace'&&meal?meal.servings:s.settings.household;
 const info=useMemo(()=>proactiveNeeds(s,recipes),[s,recipes]);
 const choices=useMemo(()=>mode==='replace'&&!meal?[]:companionSuggestions(s,recipes,mode,servings,mode==='replace'?meal:undefined),[s,recipes,mode,servings,meal]);
 const budget=currentBudget(s);
 const name=(r:Recipe)=>recipeName(s.settings.language,r);
 const changeText=(n:number)=>String(Math.round(n*1000)/1000);
 return <section className="spoon-companion" aria-label={t('Spoon kitchen companion','Spoon 厨房助手')}>
   <header className="spoon-intro">
    <span className="spoon-emblem"><Sparkles size={22} aria-hidden="true"/></span>
    <div><span className="eyebrow">{t('SPOON · YOUR KITCHEN COMPANION','SPOON · 你的厨房助手')}</span><h2>{t('A little help for your day','今天，让我帮你一点忙')}</h2><p>{t('Real ingredients, real choices. Suggestions stay in your kitchen.','真实库存，实用建议；在你的厨房数据中完成推荐。')}</p></div>
   </header>
   <div className="spoon-notices">
    {!!(info.needsCheck.length||info.expiredBatches.length)&&<div className="spoon-notice"><Leaf size={20} aria-hidden="true"/><span>{info.needsCheck.length?t(`${info.needsCheck.length} batch(es) need a date check`,`${info.needsCheck.length} 批食材需检查日期`):t('Check your dated groceries','请检查食材日期')}{info.expiredBatches.length>0&&<small>{t(`${info.expiredBatches.length} past use-by excluded from dishes`,`${info.expiredBatches.length} 批已过食用期限，已排除在推荐之外`)}</small>}</span><button className="textbtn" onClick={()=>onNavigate('Fridge')}>{t('Review','查看')} <ArrowUpRight size={15}/></button></div>}
    {info.todayMissing.length>0&&<div className="spoon-notice"><CalendarDays size={20} aria-hidden="true"/><span>{t('Today’s plan is short of ingredients','今日餐单缺少食材')}<small>{info.todayMissing.map(({recipe,missing})=>name(recipe)+': '+missing.map(n=>n.name).join(', ')).join(' · ')}</small></span><button className="textbtn" onClick={()=>{setTarget(info.todayMissing[0].meal.id);setMode('replace')}}>{t('Find alternatives','找替代餐')} <ArrowUpRight size={15}/></button></div>}
    {info.unavailableMeals.length>0&&<div className="spoon-notice"><CalendarDays size={20} aria-hidden="true"/><span>{t('A planned recipe is unavailable; its ingredient needs cannot be verified.','餐单中有食谱不可用，无法确认其食材需求。')}</span><button className="textbtn" onClick={()=>onNavigate('Plan')}>{t('Review plan','查看餐单')} <ArrowUpRight size={15}/></button></div>}
    {info.shopping.length>0&&page==='Today'&&<div className="spoon-notice"><ShoppingBasket size={20} aria-hidden="true"/><span>{t(`${info.shopping.length} shopping task(s) left`,`${info.shopping.length} 项待采购`)}</span><button className="textbtn" onClick={()=>onNavigate('Plan')}>{t('Shopping list','购物清单')} <ArrowUpRight size={15}/></button></div>}
   </div>
   <div className="spoon-modes" aria-label={t('What would help today?','今天需要什么帮助？')}>
    {modes.filter(([id])=>page!=='Today'||!['tonight','stock','world'].includes(id)).map(([id,label,cn,Icon])=><button type="button" className={mode===id?'spoon-mode selected':'spoon-mode'} key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={17} aria-hidden="true"/>{t(label,cn)}</button>)}
   </div>
   {mode==='replace'&&<div className="spoon-context"><label>{t('Choose an upcoming meal','选择待完成餐单')}<select aria-label={t('Meal to replace','待替换餐单')} value={meal?.id||''} onChange={e=>setTarget(e.target.value)}>{!plans.length&&<option value="">{t('No upcoming meals','暂无待完成餐单')}</option>}{plans.map(m=><option key={m.id} value={m.id}>{m.date} · {m.slot} · {recipes.find(r=>r.id===m.recipeId)?name(recipes.find(r=>r.id===m.recipeId)!):t('Recipe unavailable','食谱不可用')}</option>)}</select></label><small>{t('Alternatives use the same servings and date. Your meal plan will not change until you confirm.','保留原餐次日期和人数，仅在确认后修改餐单。')}</small></div>}
   {mode==='budget'&&<div className="spoon-context"><small>{budget?t(`Monthly budget remaining from known purchases: ${money(budget.remaining,budget.currency)}${budget.complete?'':' (some prices unknown)'}.`,`根据已知采购金额，本月预算剩余：${money(budget.remaining,budget.currency)}${budget.complete?'':'（部分价格未知）'}。`):t('Set a monthly grocery budget in Kitchen if you like.','可以在厨房页面设置每月采购预算。')} {t('Extra purchases are estimated using matching recorded receipt prices only.','新增采购估算仅使用规格相容的历史实付价格。')}</small></div>}
   {mode==='easy'&&<p className="spoon-caption">{t('Simple here means up to 25 minutes, 5 listed ingredients and 4 steps.','这里的简单指25分钟以内、最多5种主要食材和4个步骤。')}</p>}
   <div className="spoon-suggestions" aria-live="polite">
    {!choices.length&&<div className="spoon-empty"><p>{mode==='replace'&&!meal?t('Plan a meal first, then Spoon can show alternatives.','先安排一个餐食，Spoon 才能比较替代方案。'):t('No matching recipe with this option yet. Try another choice, adjust preferences, or review your ingredients.','暂时没有符合条件的食谱。可尝试其他选项、调整偏好或补充库存。')}</p><button className="textbtn" onClick={()=>onNavigate(mode==='replace'?'Plan':mode==='stock'?'Fridge':'Cook')}>{mode==='replace'?t('Open meal plan','查看餐单'):mode==='stock'?t('Review stock','查看库存'):t('Browse recipes','浏览菜谱')} <ArrowUpRight size={16}/></button></div>}
    {choices.map(x=>{
     const changes=mode==='replace'&&meal?replacementChanges(s,recipes,meal,x.recipe):[];
     return <article key={x.recipe.id} className="spoon-suggestion">
      <div className="spoon-suggestion-main"><span className="spoon-recipe-icon"><BookOpen size={21} aria-hidden="true"/></span>
      <div><h3>{name(x.recipe)}</h3><p>{x.recipe.region} · {x.recipe.time>0?x.recipe.time+' '+t('min','分钟'):t('Time unknown','时间未知')} · {servings} {t('servings','份')}{x.observedMinutes&&<small> · {t('Your last time: ','你上次用时：')}{x.observedMinutes} {t('min','分钟')}</small>}</p></div></div>
      <div className="spoon-badges">
       <span className={x.missing.length?'chip amber':'chip'}>{x.missing.length?t(`${x.missing.length} ingredient(s) short`,`缺少${x.missing.length} 种食材`):t('Listed ingredients in stock','所列食材齐全')}</span>
       {x.urgent>0&&<span className="chip">{t('Uses dated ingredients','使用需关注食材')}</span>}
       {x.liked&&<span className="chip"><Heart size={12} aria-hidden="true"/> {t('Your preference','你的偏好')}</span>}
       {mode==='world'&&x.newCuisine&&<span className="chip">{t('New in your diary','日记中的新菜系')}</span>}
      </div>
      {!!x.missing.length&&<p className="spoon-caption">{t('Missing: ','缺少：')}{x.missing.map(n=>`${n.name} (${changeText(n.qty)} ${n.unit})`).join(', ')}</p>}
      {mode==='budget'&&<p className="spoon-caption">{!x.missing.length?t('No extra listed ingredients to buy','无新增主要食材采购需求'):x.purchase.complete?t(`Estimated extra groceries: ${money(x.purchase.amount,x.purchase.currency)}`,`新增食材估算：${money(x.purchase.amount,x.purchase.currency)}`):t('Extra grocery cost unknown or not comparable','新增采购价格未知或币种不一致')}</p>}
      {mode==='replace'&&meal&&<details className="spoon-delta"><summary>{t('Planned shopping changes','查看采购需求变化')}</summary>{changes.length?<ul>{changes.map(c=><li key={c.name+c.unit}><span>{c.name}</span><span>{changeText(c.before)} → {changeText(c.after)} {c.unit}</span></li>)}</ul>:<p>{t('No change to outstanding plan-generated quantities.','餐单生成的待采购数量无变化。')}</p>}</details>}
      <div className="spoon-card-actions"><button className="secondary" onClick={()=>onRecipe(x.recipe,servings)}>{t('View recipe','查看食谱')} <ArrowUpRight size={15}/></button>{mode==='replace'&&meal&&onReplaceMeal&&<button className="primary" onClick={()=>onReplaceMeal(meal,x.recipe)}>{t('Review replacement','预览餐食替换')}</button>}</div>
     </article>;
    })}
   </div>
   <p className="spoon-caption">{t('Check use-by labels, storage, allergens and seasonings yourself. Spoon excludes matching avoided ingredient names, but cannot certify food safety or allergy safety.','请自行核实食用期限、储存状态、过敏原与调味料。Spoon 排除与避用食材匹配的名称，但不能保证食品或过敏原安全。')}</p>
  </section>
}
