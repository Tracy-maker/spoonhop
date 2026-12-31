import {useEffect,useMemo,useState} from 'react';
import {ChevronRight,Plus,Check} from 'lucide-react';
import {chinese,recipeName,tr,appLocale} from './i18n.ts';
import {householdDate} from './weeklyFinance.ts';
import {todayMeals} from './todayMeals.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
import {ingredientIllustration,recipeDishIllustration} from './visualAssets.ts';
import {needDisplayName} from './food-names.ts';
import type {Meal,Recipe,State} from './model.ts';

/** Only exact approved dish art, otherwise selected actual ingredient art
 * clearly identified as such. No generic dish or unreviewed photograph. */
export function MealArtwork({recipe,language,spatial=false}:{recipe:Recipe;language:string;spatial?:boolean}){
 const art=recipeDishIllustration(recipe),t=(en:string,cn:string)=>chinese(language)?cn:tr(language,en);
 if(art)return <span className={"meal-dish-art"+(spatial?" spatial-dish-art":"")}><FoodIllustration asset={art} decorative/></span>;
 const ingredients=recipe.ingredients.map(n=>({n,a:ingredientIllustration(n.name)})).filter(x=>!!x.a).slice(0,2);
 if(!ingredients.length)return null;
 return <span className="meal-ingredient-art" title={t('Ingredient illustrations','食材插画')}><span className="meal-ingredient-pictures">{ingredients.map(({n,a},i)=><FoodIllustration key={i} asset={a} decorative/>)}</span><small>{t('Ingredients','食材')}</small></span>;
}

export function TodayMealPlan({s,recipes,ready,onPlan,onSaved,onIdea,onChoose}:{s:State;recipes:Recipe[];ready:boolean;onPlan:(date:string)=>void;onSaved:(r:Recipe,m:Meal)=>void;onIdea:(r:Recipe,date:string,slot:Meal['slot'])=>void;onChoose:(date:string,slot:Meal['slot'])=>void}){
 const zh=chinese(s.settings.language),t=(en:string,cn:string)=>zh?cn:tr(s.settings.language,en),tx=(key:string)=>tr(s.settings.language,key);
 const [today,setToday]=useState(()=>householdDate(s.settings).date);
 useEffect(()=>{const refresh=()=>setToday(householdDate(s.settings).date);refresh();const timer=setInterval(refresh,60_000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[s.settings.city,s.settings.stateOrTerritory]);
 const menu=useMemo(()=>ready?todayMeals(s,recipes,today):[],[s,recipes,ready,today]);
 const date=new Date(today+'T12:00:00').toLocaleDateString(appLocale(s.settings.language),{weekday:'short',day:'numeric',month:'short'});
 return <section className="today-meal-workspace" aria-labelledby="today-menu-title">
  <header className="today-menu-head"><div><p className="meal-eyebrow">{t('At the table','此刻餐桌')}</p><h2 id="today-menu-title">{t('Today’s menu','今日三餐')}</h2><small>{date} · {s.settings.household} {tx('servings')}</small></div><button className="textbtn" onClick={()=>onPlan(today)}>{t('My plan','我的餐单')}<ChevronRight size={16}/></button></header>
  {!ready?<p className="muted">{t('Opening your kitchen…','正在打开厨房…')}</p>:<div className="today-meal-slots">{menu.map(({slot,meal,recipe,suggested,basis,missing})=>{
   const intent=meal?.intent==='dine-out'?t('Eating out','外出用餐'):meal?.intent==='skip'?t('Skipped','跳过'):null;
   const title=intent||(recipe?recipeName(s.settings.language,recipe):meal?t('Recipe unavailable','菜谱暂不可用'):t('Choose a meal','选择餐食'));
   const status=meal?.completedAt?t('Cooked','已烹饪'):intent?t('Saved plan','已安排'):meal?t('Planned · ','已安排 · ')+meal.servings+' '+tx('servings'):suggested?(basis==='stock'?t('Suggested · uses recorded stock','建议 · 使用已记录库存'):t('Suggested · menu idea','建议 · 通用餐单')):s.settings.allergens.trim()?t('Review allergens before choosing','选择前核对过敏原'):t('Not planned','未安排');
   const needs=missing?.map(n=>needDisplayName(s.settings.language,n))||[];
   const missingText=suggested&&recipe?(needs.length?t('Prepare: ','需准备：')+needs.slice(0,2).join(', ')+(needs.length>2?' +'+(needs.length-2):''):t('Listed ingredients available','所列食材已有库存')):null;
   return <button type="button" className="today-meal-slot" key={slot} data-status={meal?'saved':suggested?'suggested':'empty'} data-basis={basis} onClick={()=>{if(meal&&recipe&&!intent)onSaved(recipe,meal);else if(meal)onPlan(today);else if(recipe&&suggested)onIdea(recipe,today,slot);else onChoose(today,slot)}}>
    <span className="today-slot-label">{tx(slot)}{meal?.completedAt&&<Check size={14} aria-hidden="true"/>}</span>
    <span className="today-slot-content"><strong>{title}</strong><small>{status}</small>{missingText&&<small className="today-slot-missing">{missingText}</small>}</span>
    <span className="today-slot-visual">{recipe&&!intent&&<MealArtwork recipe={recipe} language={s.settings.language} spatial={slot==='Breakfast'}/>}<ChevronRight size={15} aria-hidden="true"/></span>
   </button>
  })}</div>}
  {menu.some(m=>m.suggested)&&<p className="today-menu-note">{t('Ideas are not saved. Missing ingredients reflect recorded stock and existing plans; check the full recipe before adding.','建议不会自动保存。待准备食材参考已记录库存和现有餐单，请确认完整菜谱后再添加。')}</p>}
  {s.settings.allergens.trim()&&menu.some(m=>!m.meal)&&<p className="today-menu-note">{t('Automatic suggestions pause when allergens are recorded. Review ingredients and cross-contact yourself.','记录过敏原后暂停自动建议，请自行核对食材和交叉接触风险。')}</p>}
 </section>
}
