import {useEffect,useMemo,useState} from 'react';
import {ChevronRight,Plus,Check} from 'lucide-react';
import {chinese,recipeName,tr,appLocale} from './i18n.ts';
import {householdDate} from './weeklyFinance.ts';
import {todayMeals} from './todayMeals.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
import {recipeDishIllustration} from './visualAssets.ts';
import type {Meal,Recipe,State} from './model.ts';

export function TodayMealPlan({s,recipes,ready,onPlan,onSaved,onIdea,onChoose}:{s:State;recipes:Recipe[];ready:boolean;onPlan:(date:string)=>void;onSaved:(r:Recipe,m:Meal)=>void;onIdea:(r:Recipe,date:string,slot:Meal['slot'])=>void;onChoose:(date:string,slot:Meal['slot'])=>void}){
 const zh=chinese(s.settings.language),t=(en:string,cn:string)=>zh?cn:tr(s.settings.language,en),tx=(key:string)=>tr(s.settings.language,key);
 const [today,setToday]=useState(()=>householdDate(s.settings).date);
 useEffect(()=>{const refresh=()=>setToday(householdDate(s.settings).date);refresh();const timer=setInterval(refresh,60_000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[s.settings.city,s.settings.stateOrTerritory]);
 const menu=useMemo(()=>ready?todayMeals(s,recipes,today):[],[s,recipes,ready,today]);
 const date=new Date(today+'T12:00:00').toLocaleDateString(appLocale(s.settings.language),{weekday:'short',day:'numeric',month:'short'});
 return <section className="today-meal-workspace" aria-labelledby="today-menu-title">
  <header className="today-menu-head"><div><h2 id="today-menu-title">{t('Today’s menu','今日三餐')}</h2><small>{date}</small></div><button className="textbtn" onClick={()=>onPlan(today)}>{t('My plan','我的餐单')}<ChevronRight size={16}/></button></header>
  {!ready?<p className="muted">{t('Opening your kitchen…','正在打开厨房…')}</p>:<div className="today-meal-slots">{menu.map(({slot,meal,recipe,suggested})=>{
   const art=recipe&&recipeDishIllustration(recipe);
   const intent=meal?.intent==='dine-out'?t('Eating out','外出用餐'):meal?.intent==='skip'?t('Skipped','跳过'):null;
   const title=intent||(recipe?recipeName(s.settings.language,recipe):meal?t('Recipe unavailable','菜谱暂不可用'):t('Choose a meal','选择餐食'));
   const status=meal?.completedAt?t('Cooked','已烹饪'):intent?t('Saved plan','已安排'):meal?t('Planned · ','已安排 · ')+meal.servings+' '+tx('servings'):suggested?t('Suggested · review ingredients','建议 · 核对食材'):t('Not planned','未安排');
   return <button type="button" className="today-meal-slot" key={slot} data-status={meal?'saved':suggested?'suggested':'empty'} onClick={()=>{if(meal&&recipe&&!intent)onSaved(recipe,meal);else if(meal)onPlan(today);else if(recipe&&suggested)onIdea(recipe,today,slot);else onChoose(today,slot)}}>
    <span className="today-slot-label">{tx(slot)}{meal?.completedAt&&<Check size={14} aria-hidden="true"/>}</span>
    <span className="today-slot-content"><strong>{title}</strong><small>{status}</small></span>
    {art&&!intent?<FoodIllustration asset={art} decorative/>:suggested||meal?<ChevronRight size={18}/>:<Plus size={18}/>}
   </button>
  })}</div>}
  {menu.some(m=>m.suggested)&&<p className="today-menu-note">{t('Ideas use your recorded stock. Nothing is added until you choose it.','建议参考已记录库存，选择确认前不会自动加入餐单。')}</p>}
 </section>
}
