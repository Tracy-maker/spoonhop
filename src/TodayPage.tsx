import {LivingKitchenSpace} from './LivingKitchenSpace.tsx';
import {KitchenOrnament} from './KitchenMarks.tsx';
import {regionLabel} from './locale.ts';
import {adaptiveSignals} from './adaptivePlan.ts';
import {householdDate,weeklyBudgetSnapshot} from './weeklyFinance.ts';
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Refrigerator,CookingPot,ChevronRight,MapPin,ChevronDown,CircleUserRound,ScanLine,ShoppingBasket,Plus,Archive,CalendarDays,Wallet,Utensils,Leaf,Clock,Globe2} from 'lucide-react';
import {tr,recipeName,chinese} from './i18n.ts';
import {money,type State,type Batch,type Recipe} from './model.ts';
import {sceneIllustration} from './visualAssets.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
import {MealArtwork} from './TodayMealPlan.tsx';
import {cookbookGroups,cuisineGroup} from './cookbook.ts';
import {discoveryRecipes,themes,weeklyCuisine,type MealTheme} from './todayDiscovery.ts';
import './design/today.css';
import './design/meal-home.css';
import {useHandheldCapture} from './DeviceCapture.tsx';

type Props={state:State;recipes:Recipe[];ready:boolean;attention:Batch[];outstanding:number;onFridge:()=>void;onPantry:()=>void;onCook:()=>void;onRecipe:(r:Recipe)=>void;onCreateWeek:(date:string)=>void;onReviewWeek:(date:string)=>void;onCuisine:(group:string)=>void;onBudget:()=>void;onScan:()=>void;onShopping:()=>void;onAdd:()=>void;onViewFridge:()=>void;onDemo:()=>void;dayPlan:ReactNode;children:ReactNode};
export function TodayHeader({state,onSettings}:{state:State;onSettings:()=>void}){
 const t=(x:string)=>tr(state.settings.language,x);
 return <header className="today-header"><div className="today-wordmark" aria-label="SpoonHop">SpoonHop<svg viewBox="0 0 51 9" aria-hidden="true"><path d="M2 3 Q12 8 24 5 L49 1 Q48 4 44 4 L24 8 Q11 10 2 5Z" fill="currentColor"/></svg></div><button className="today-region" onClick={onSettings} aria-label={[regionLabel(state.settings),state.settings.currency].filter(Boolean).join(' · ')}><MapPin size={17}/><span>{regionLabel(state.settings)}</span><ChevronDown size={15}/></button><button className="today-profile" onClick={onSettings} aria-label={t('Settings')}><CircleUserRound size={27} strokeWidth={1.6}/></button></header>
}
const themeDetail:Record<MealTheme,{en:string;cn:string;detail:string;detailCn:string;Icon:typeof Utensils}>={
 everyday:{en:'Everyday Meals',cn:'日常家庭餐',detail:'Practical family meal ideas.',detailCn:'适合家庭日常的实用餐食。',Icon:Utensils},
 healthy:{en:'Healthy Living',cn:'健康饮食',detail:'Meals with three or more food groups, based on measured ingredient data. No restrictive diet or weight-loss promise.',detailCn:'基于实测食材数据，包含三类或以上食物的餐食。不提供限制性饮食或减重承诺。',Icon:Leaf},
 budget:{en:'Budget Meals',cn:'经济餐食',detail:'Prefer recorded stock and known purchase history, then simple ingredient lists. Unknown prices are not savings guarantees.',detailCn:'优先考虑库存与已记录采购价格，再考虑简单食材搭配。未知价格不代表一定省钱。',Icon:Wallet},
 quick:{en:'Quick & Easy',cn:'快速简单',detail:'Recipe preparation estimates of 20 minutes or less.',detailCn:'菜谱预计准备时间不超过 20 分钟。',Icon:Clock},
 vegetarian:{en:'Vegetarian',cn:'素食选择',detail:'Reviewed recipes with no listed meat or seafood. May include eggs or dairy; check labels such as cheese and sauces.',detailCn:'已核对菜谱未列出肉类或海鲜，可能含蛋奶。请检查奶酪及酱料等标签。',Icon:Leaf}
};
export function TodayPage(p:Props){
 const capture=useHandheldCapture(),{state}=p,language=state.settings.language,zh=chinese(language),copy=(en:string,cn:string)=>zh?cn:tr(language,en),t=(x:string)=>tr(language,x);
 const [today,setToday]=useState(()=>householdDate(state.settings).date),[theme,setTheme]=useState<MealTheme>('everyday'),[group,setGroup]=useState('');
 useEffect(()=>{const refresh=()=>setToday(householdDate(state.settings).date);refresh();const timer=setInterval(refresh,60_000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[state.settings.city,state.settings.stateOrTerritory]);
 const budget=useMemo(()=>weeklyBudgetSnapshot(state,today,[],state.settings.weeklyGroceryBudget?.amount??null,today),[state,today]);
 const picks=useMemo(()=>p.ready?discoveryRecipes(state,p.recipes,today,theme,group||undefined).slice(0,3):[],[state,p.recipes,today,theme,group,p.ready]);
 const groups=useMemo(()=>cookbookGroups(p.recipes).filter(([g])=>g!=='Any cuisine'),[p.recipes]);
 const cuisineOfWeek=useMemo(()=>weeklyCuisine(p.recipes,today),[p.recipes,today]);
 const mealsOfWeek=state.meals.filter(m=>m.date>=budget.week.start&&m.date<=budget.week.end&&m.recipeId&&!m.intent).length;
 const reviewSignal=useMemo(()=>p.ready&&mealsOfWeek?adaptiveSignals(state,p.recipes,today,today):null,[state.batches,state.meals,state.logs,state.settings,state.customRecipes,p.recipes,today,p.ready,mealsOfWeek]);
 const scene=sceneIllustration('kitchen-counter');
 const themeInfo=themeDetail[theme];
 const cover=useRef<HTMLDivElement>(null);
 // Mask the cover typography using the exact same decoded dish already on the menu.
 useEffect(()=>{const root=cover.current,img=root?.querySelector<HTMLImageElement>('.today-meal-slot:first-child .meal-dish-art img');if(!root)return;const clear=()=>{root.style.removeProperty('--cover-art');delete root.dataset.coverArt};const apply=()=>{if(img?.complete&&img.naturalWidth){root.style.setProperty('--cover-art',`url("${img.currentSrc}")`);root.dataset.coverArt='true'}else clear()};clear();apply();img?.addEventListener('load',apply);img?.addEventListener('error',clear);return()=>{img?.removeEventListener('load',apply);img?.removeEventListener('error',clear)}},[p.dayPlan]);
 const weekly=<section className="meal-week-cta editorial-week" aria-labelledby="today-create-week"><KitchenOrnament/><div className="meal-week-cta-copy"><p className="meal-eyebrow">{copy('Plan ahead','提前安排')}</p><h2 id="today-create-week">{copy('Create My Weekly Menu','创建一周餐单')}</h2><p>{copy('Make a draft from your preferences, household size, budget and ingredients. Confirm before saving.','按喜好、家庭人数、预算和食材生成草稿，确认后才保存。')}</p></div><button className="meal-week-action" onClick={()=>p.onCreateWeek(today)}><CalendarDays size={19}/>{copy('Create My Weekly Menu','创建一周餐单')}<ChevronRight size={18}/></button>{mealsOfWeek>0&&<span className="meal-week-count">{copy(mealsOfWeek+' meals already planned',mealsOfWeek+' 餐已安排')}</span>}{reviewSignal&&reviewSignal.editable>0&&reviewSignal.why.length>0&&<button type="button" className="textbtn meal-review-link" onClick={()=>p.onReviewWeek(today)}>{copy('Review this week’s meals','核对本周餐食')}<ChevronRight size={15}/></button>}</section>;
 const explore=<section className="meal-discovery" aria-labelledby="today-discovery-title">
  <header className="meal-section-heading"><div><p className="meal-eyebrow">{copy('Find your next favourite','寻找下一道喜欢的菜')}</p><h2 id="today-discovery-title">{copy('What sounds good?','今天想吃什么？')}</h2></div><button className="textbtn" onClick={p.onCook}>{copy('All recipes','所有菜谱')}<ChevronRight size={16}/></button></header>
  <div className="meal-theme-tabs" aria-label={copy('Menu themes','餐单主题')}>{themes.map(k=>{const item=themeDetail[k],Icon=item.Icon;return <button type="button" key={k} aria-pressed={theme===k} onClick={()=>{setTheme(k);setGroup('')}}><Icon size={18} aria-hidden="true"/><span>{copy(item.en,item.cn)}</span></button>})}</div>
  <div className="meal-theme-intro"><h3>{copy(themeInfo.en,themeInfo.cn)}{group?' · '+t(group):''}</h3><p>{copy(themeInfo.detail,themeInfo.detailCn)}</p></div>
  {state.settings.allergens.trim()&&<p className="meal-caution">{copy('Browse only: known avoided ingredients are filtered; these recipes are not allergen-safe certifications. Check the full ingredients and cross-contact.','仅供浏览：已过滤已知避用食材，但菜谱并非过敏原安全认证，请核对食材和交叉接触。')}</p>}
  {picks.length?<div className="meal-theme-recipes">{picks.map(({recipe,allPricesKnown,known,groups,prepared,missing})=><button type="button" className="meal-theme-recipe" key={recipe.id} onClick={()=>p.onRecipe(recipe)}>
   <MealArtwork recipe={recipe} language={language}/><span className="meal-theme-recipe-copy"><strong>{recipeName(language,recipe)}</strong><small>{t(cuisineGroup(recipe.region))}{Number.isFinite(prepared)?' · '+prepared+' '+t('min'):''}</small>
   {theme==='budget'&&<small className="meal-theme-evidence">{allPricesKnown?missing?copy('Estimated extra groceries: ','补购估算：')+money(known,'AUD'):copy('Listed stock available','所列食材已有库存'):copy('Purchase price incomplete','采购价格不完整')}</small>}
   {theme==='healthy'&&<small className="meal-theme-evidence">{copy(groups+' food groups',groups+' 类食物')}</small>}
   </span><ChevronRight size={16} aria-hidden="true"/>
  </button>)}</div>:<div className="meal-discovery-empty"><p>{copy('No matching ideas for this selection. Explore another theme or cuisine.','暂未找到符合选择的菜谱，请选择其他主题或菜系。')}</p><button className="secondary" onClick={()=>{setGroup('');setTheme('everyday')}}>{copy('Clear selection','清除选择')}</button></div>}
  <div className="meal-cuisine" aria-labelledby="today-cuisine-title">
   <header className="meal-section-heading"><h3 id="today-cuisine-title">{copy('Explore Cuisines','探索世界菜系')}</h3><button className="textbtn" onClick={p.onCook}>{copy('Browse recipes','浏览菜谱')}<ChevronRight size={15}/></button></header>
   <div className="meal-cuisine-controls"><label htmlFor="today-cuisine-select">{copy('Choose a cuisine','选择菜系')}</label><select id="today-cuisine-select" value={group} onChange={e=>setGroup(e.target.value)}><option value="">{copy('All cuisines','全部菜系')}</option>{groups.map(([g,count])=><option key={g} value={g}>{t(g)} · {count}</option>)}</select><button className="secondary" onClick={()=>group?p.onCuisine(group):p.onCook()}>{copy('See recipes','查看菜谱')}<ChevronRight size={15}/></button></div>
   {cuisineOfWeek&&<div className="meal-cuisine-week"><Globe2 size={29} aria-hidden="true"/><div><small>{copy('Cuisine of the Week','本周特色菜系')}</small><strong>{t(cuisineOfWeek)}</strong></div><button type="button" className="textbtn" onClick={()=>{setTheme('everyday');setGroup(cuisineOfWeek);p.onCuisine(cuisineOfWeek)}}>{copy('Explore','探索')}<ChevronRight size={17}/></button></div>}
  </div>
 </section>;
 const budgetPanel=<section className="meal-budget" aria-labelledby="today-budget-title">
  <div className="meal-section-heading"><h2 id="today-budget-title">{copy('Weekly Budget','每周食品预算')}</h2><button className="textbtn" onClick={p.onBudget}>{copy('View spending','查看消费')}<ChevronRight size={15}/></button></div>
  <p className="meal-budget-kicker">{copy('Recorded AUD purchases this week','本周已记录澳元采购')}</p>
  <div className="meal-budget-total"><strong>{money(budget.actual,'AUD')}</strong>{budget.limit!==null&&<span>{copy('of ','预算 ')}{money(budget.limit,'AUD')}</span>}</div>
  {budget.limit!==null&&budget.limit>0&&<div className="meal-budget-bar" role="progressbar" aria-label={copy('Known grocery budget used','已知预算使用')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.round(budget.actual/budget.limit*100))}><i style={{width:Math.min(100,Math.max(0,budget.actual/budget.limit*100))+'%'}}/></div>}
  {budget.limit===null?<p className="meal-note">{copy('Set a weekly budget in Kitchen or the planner.','在厨房或餐单设置每周预算。')}</p>:<p className="meal-note">{copy('Known remaining: ','已知剩余：')}{money(budget.remainingKnown!,'AUD')}</p>}
  {!!budget.unknownActual&&<p className="meal-caution">{copy(budget.unknownActual+' purchase prices unknown. Total is incomplete.',budget.unknownActual+' 笔采购价格未知，总额不完整。')}</p>}
 </section>;
 const actions=<section className="meal-groceries" aria-labelledby="today-groceries-title"><h2 id="today-groceries-title">{copy('Manage groceries','管理采购')}</h2><div className="today-quick"><button onClick={capture?p.onScan:p.onAdd}>{capture?<ScanLine size={21}/>:<Plus size={21}/>} {t(capture?'Scan groceries':'Add groceries')}</button><button onClick={p.onShopping}><ShoppingBasket size={21}/>{t('Shopping list')}{p.outstanding>0&&<span className="today-count">{p.outstanding}</span>}</button></div></section>;
 const kitchen=<section className="today-stage meal-kitchen-strip" aria-label={copy('Your kitchen','我的厨房')}><div className="meal-kitchen-blurb"><div><strong>{copy('Your kitchen','我的厨房')}</strong><p>{copy('Check your ingredients and keep food fresh.','查看食材，保持新鲜。')}</p></div><FoodIllustration asset={scene} decorative className="meal-kitchen-scene"/></div>
 <div className="meal-kitchen-links"><button className="today-fridge" aria-label={t('Open fridge')} onClick={p.onFridge}><Refrigerator size={18}/>{t('Fridge')}</button><button className="today-pantry" onClick={p.onPantry}><Archive size={18}/>{t('Pantry')}</button><button className="today-cook" aria-label={t('Open cooking studio')} onClick={p.onCook}><CookingPot size={18}/>{t('Cook')}</button></div>
 {p.attention.length>0&&<button className="meal-check-nudge" onClick={p.onViewFridge}>{copy(p.attention.length+' pantry / fridge date alerts',p.attention.length+' 项食材日期提醒')}<ChevronRight size={15}/></button>}
 {p.ready&&!state.batches.length&&!state.logs.length&&<button className="today-sample" onClick={p.onDemo}>{t('Try sample kitchen')}</button>}
 </section>;
 return <article className="today-page workspace-today meal-home">
  <div className="meal-home-layout v19-living-edition">
   <div className="living-edition-hero"><LivingKitchenSpace batches={state.batches} meal={p.recipes.find(r=>r.id===state.meals.find(m=>m.date===today&&m.recipeId&&!m.intent)?.recipeId)} zh={zh} onFridge={p.onFridge} onPantry={p.onPantry} onMenu={()=>cover.current?.scrollIntoView({block:'start'})}/>
   <div className="v19-cover-composition" ref={cover}><header className="workspace-page-intro meal-home-intro"><div className="cover-issue"><span>{copy('THE DAILY TABLE','每日餐桌')}</span><span>{new Date(today+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'long'})} · {copy('AUSTRALIAN HOMES','澳洲家庭')}</span></div><div className="cover-typography"><h1 aria-label={copy('Eat well. Live well.','好好吃饭，好好生活。')}><span className="cover-mask">{copy('TODAY','今天')}</span><span className="editorial-accent">{copy('at the table','一起吃饭')}</span></h1><p>{copy('Eat well. Spend wisely. Waste less.','好好吃饭，理性采购，减少浪费。')}</p><KitchenOrnament/></div></header>{p.dayPlan}</div></div>
   <div className="editorial-menu-spread v19-week-spread">{weekly}</div>
   <div className="editorial-discovery-spread">{explore}<aside className="meal-home-secondary" aria-label={copy('Kitchen and grocery tools','厨房与采购工具')}>{budgetPanel}{actions}{kitchen}<div className="meal-home-prepared">{p.children}</div></aside></div>
  </div>
 </article>;
}
