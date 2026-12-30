import {regionLabel} from './locale.ts';
import {householdDate} from './weeklyFinance.ts';
import {useEffect,useState,type ReactNode} from 'react';
import {Refrigerator,CookingPot,ChevronRight,MapPin,ChevronDown,CircleUserRound,ScanLine,ShoppingBasket,Plus,Archive} from 'lucide-react';
import {tr,recipeName,chinese} from './i18n.ts';
import {batchDisplayName} from './food-names.ts';
import {expired,overdue,type State,type Batch,type Recipe} from './model.ts';
import {ingredientIllustration,recipeDishIllustration,sceneIllustration,tabletopIllustration,quickDishIllustration,type VisualAsset} from './visualAssets.ts';
import {assetUrl} from './buildInfo.ts';
import {confirmedPrep} from './food.ts';
import './design/today.css';
import {useHandheldCapture} from './DeviceCapture.tsx';

type Props={state:State;ready:boolean;featured?:Recipe;featuredQuick?:Batch;missing?:number;servings:number;attention:Batch[];outstanding:number;onFridge:()=>void;onPantry:()=>void;onCook:()=>void;onRecipe:()=>void;onScan:()=>void;desktop?:boolean;onShopping:()=>void;onAdd:()=>void;onFood:(b:Batch)=>void;onViewFridge:()=>void;onDemo:()=>void;dayPlan:ReactNode;children:ReactNode};
export function TodayHeader({state,onSettings}:{state:State;onSettings:()=>void}){
 const t=(x:string)=>tr(state.settings.language,x);
 return <header className="today-header"><div className="today-wordmark" aria-label="SpoonHop">SpoonHop<svg viewBox="0 0 51 9" aria-hidden="true"><path d="M2 3 Q12 8 24 5 L49 1 Q48 4 44 4 L24 8 Q11 10 2 5Z" fill="currentColor"/></svg></div><button className="today-region" onClick={onSettings} aria-label={[regionLabel(state.settings),state.settings.currency].filter(Boolean).join(' · ')}><MapPin size={17}/><span>{regionLabel(state.settings)}</span><ChevronDown size={15}/></button><button className="today-profile" onClick={onSettings} aria-label={t('Settings')}><CircleUserRound size={27} strokeWidth={1.6}/></button></header>
}
function light(hour:number){return hour>=5&&hour<9?'dawn':hour>=9&&hour<17?'day':hour>=17&&hour<20?'dusk':'night'}
function ObjectArt({asset,className='',onError}:{asset:VisualAsset;className?:string;onError?:()=>void}){
 return <img className={className} src={assetUrl(asset.path)} alt="" decoding="async" onError={onError}/>;
}
export function TodayPage(p:Props){
 const capture=useHandheldCapture();
 const {state}=p, zh=chinese(state.settings.language), copy=(en:string,cn:string)=>zh?cn:tr(state.settings.language,en), t=(x:string)=>tr(state.settings.language,x), [hour,setHour]=useState(()=>new Date().getHours()), [failed,setFailed]=useState<string[]>([]);
 useEffect(()=>{const update=()=>setHour(new Date().getHours());const id=setInterval(update,60_000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',update)}},[]);
 const priority=(b:Batch)=>expired(b)?0:overdue(b)?1:2;
 const earliest=(b:Batch)=>[b.date,b.reminder].filter(Boolean).sort()[0]||'9999-12-31';
 const attention=[...p.attention].sort((a,b)=>priority(a)-priority(b)||earliest(a).localeCompare(earliest(b)));
 const hasFood=state.batches.some(b=>!expired(b)&&b.qty>0), recipe=hasFood&&!p.featuredQuick?p.featured:undefined;const quick=hasFood?p.featuredQuick:undefined,prep=quick&&confirmedPrep(quick);
 const table=recipe&&tabletopIllustration(recipe.id), full=quick&&prep?quickDishIllustration(quick.name,prep.method,prep.instructions):recipe&&recipeDishIllustration(recipe);
 const art=[table,full].find(a=>a&&!failed.includes(a.path));
 const mode=!p.ready?'loading':!recipe&&!quick?'empty':art===table&&art?'tabletop':art?'editorial':'text';
 const scene=sceneIllustration('kitchen-counter')!;
 const fail=(asset:VisualAsset)=>setFailed(xs=>xs.includes(asset.path)?xs:[...xs,asset.path]);
 const plannedDish=recipe&&state.meals.some(m=>m.date===householdDate(state.settings).date&&!m.completedAt&&!m.intent&&m.recipeId===recipe.id);
 const ticket=<button className="today-meal-ticket" disabled={!p.ready} onClick={recipe||quick?p.onRecipe:hasFood?p.onCook:p.onAdd}>
 <span className="today-ticket-section">{plannedDish?copy('Planned dish','已安排餐食'):t(recipe||quick?'Spoon’s pick':'Your kitchen')}</span><span className="today-meal-copy"><strong>{!p.ready?t('Opening your kitchen…'):quick?batchDisplayName(state.settings.language,quick):recipe?recipeName(state.settings.language,recipe):t(hasFood?'Make something delicious':'Add groceries')}</strong><small>{!p.ready?'':quick?[quick.qty+' '+quick.unit,t(prep?.source==='Confirmed ready-to-eat'?'Ready to eat':'Confirmed package directions')].join(' · '):recipe?[recipe.time>0?recipe.time+' '+t('min'):t('Time unknown'),p.missing?t('Check ingredients'):t('Listed ingredients in stock')].join(' · '):t(hasFood?'Find recipes for your kitchen.':'Add groceries to find recipes that match your kitchen.')}</small></span><ChevronRight size={19}/>
 </button>;
 const room=<section className="today-stage" data-art-mode={mode} data-light={light(hour)} aria-label={t('Living kitchen')}>
 <ObjectArt asset={scene} className="today-room"/><div className="today-light" aria-hidden="true"/>
 <button className="today-hotspot today-fridge" aria-label={t("Open fridge")} onClick={p.onFridge}><Refrigerator size={17} strokeWidth={1.7}/>{t('Fridge')}<ChevronRight size={14}/></button>
 <button className="today-hotspot today-pantry" aria-label={t("Pantry")} onClick={p.onPantry}><Archive size={17}/>{t("Pantry")}<ChevronRight size={14}/></button><button className="today-hotspot today-cook" aria-label={t("Open cooking studio")} onClick={p.onCook}><CookingPot size={18} strokeWidth={1.7}/>{t('Cook')}<ChevronRight size={14}/></button>
 {art&&<button className={mode==='tabletop'?'today-on-table':'today-editorial-art'} onClick={p.onRecipe} aria-label={t('View recommended dish')}><ObjectArt asset={art} onError={()=>fail(art)}/></button>}
 {ticket}
 </section>;
 const actions=<div className="today-quick"><button onClick={capture?p.onScan:p.onAdd}>{capture?<ScanLine size={23}/>:<Plus size={23}/>} {t(capture?'Scan groceries':'Add groceries')}</button><button onClick={p.onShopping}><ShoppingBasket size={23}/>{t('Shopping list')}{p.outstanding>0&&<span className="today-count">{p.outstanding}</span>}</button></div>;
 const pastUseBy=attention.filter(b=>expired(b)).length;
 const priorityFoods=<section className="today-use-first"><details className="today-food-check"><summary><span><strong>{copy('Food to check','食材检查')}</strong><small>{attention.length?copy(attention.length+' recorded date alerts',attention.length+' 项日期提醒'):copy('No recorded date alerts','暂无已记录日期提醒')}{pastUseBy>0?' · '+copy(pastUseBy+' past use-by',pastUseBy+' 项超过食用期限'):''}</small></span><ChevronDown size={18}/></summary>
 <div className="today-section-line"><button onClick={p.onViewFridge}>{t('View fridge')}<ChevronRight size={14}/></button></div>
 {attention.length?<div className="today-food-strip">{attention.slice(0,6).map(b=>{const a=ingredientIllustration(b.name,b.food?.category);return <button key={b.id} className={'today-food-object '+(!a||failed.includes(a.path)?'today-food-text':'')} onClick={()=>p.onFood(b)}>{a&&!failed.includes(a.path)&&<ObjectArt asset={a} onError={()=>fail(a)}/>}<strong>{batchDisplayName(state.settings.language,b)} · {b.qty} {b.unit}<ChevronRight size={13}/></strong><small className={expired(b)?'today-expired':''}>{t(expired(b)?'Expired use-by':overdue(b)?'Check now':'Use soon')}</small></button>})}</div>:<p className="today-no-attention">{t(!p.ready?'Opening your kitchen…':state.batches.length?'Nothing flagged to check.':'No ingredients yet.')}</p>}
 </details>{p.ready&&!state.batches.length&&!state.logs.length&&<button className="today-sample" onClick={p.onDemo}>{t('Try sample kitchen')}</button>}
 </section>;
 return <article className="today-page workspace-today">
  <header className="workspace-page-intro"><div><h1>{t('Your kitchen today')}</h1></div></header>
  <div className="workspace-home-grid">
   <div className="workspace-home-menu">{p.dayPlan}</div>
   <div className="workspace-home-actions">{actions}</div>
   <div className="workspace-scene-column">{room}</div>
   <div className="workspace-home-tasks"><div className="today-more">{p.children}</div>{priorityFoods}</div>
  </div>
 </article>;
}
