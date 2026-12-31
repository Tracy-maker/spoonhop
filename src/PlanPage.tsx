import {ChevronLeft,ChevronRight,RefreshCw,X,ShoppingBasket,Plus,LockKeyhole,LockKeyholeOpen} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {appLocale,tr,recipeName,chinese} from './i18n.ts';
import {localDate,type State,type Meal,type Recipe} from './model.ts';
import {recipeDishIllustration} from './visualAssets.ts';
import {FoodIllustration,IngredientIllustration} from './FoodIllustration.tsx';
import {needDisplayName} from './food-names.ts';
import './design/plan-unified.css';
import {useWorkspaceLayout} from './DeviceCapture.tsx';
import {calendarWeek,civilAdd,householdDate} from './weeklyFinance.ts';
import {FoodScenarioPanel} from './FoodScenarioPanel.tsx';
import AdaptivePlanPanel from './AdaptivePlanPanel.tsx';
import {WeeklyPlannerPanel} from './WeeklyPlannerPanel.tsx';

type Props={
 state:State;
 recipes:Recipe[];
 selectedDate:string;
 initialWeeklyOpen?:boolean;
 onDate:(date:string)=>void;
 onOpen:(recipe:Recipe,meal:Meal)=>void;
 onChange:(meal:Meal)=>void;
 onRemove:(meal:Meal)=>void;
 onMove:(meal:Meal,date:string,slot:Meal["slot"])=>void;
 onChoose:(slot:Meal['slot'])=>void;
 onShopping:()=>void;
 onSmartBasket:()=>void;
 onScenarioApply:(next:State)=>void;
 onWeeklyApply:(next:State)=>void;
 onAdaptiveApply:(next:State)=>void;
 onUndo:()=>void;
 onLock:(meal:Meal)=>void;
 onDisposition:(date:string,slot:Meal['slot'],intent:NonNullable<Meal['intent']>)=>void;
};
const mealSlots=['Breakfast','Lunch','Dinner'] as const;

export default function PlanPage({state,recipes,selectedDate,initialWeeklyOpen=false,onDate,onOpen,onChange,onRemove,onMove,onChoose,onShopping,onSmartBasket,onScenarioApply,onWeeklyApply,onAdaptiveApply,onUndo,onLock,onDisposition}:Props){
 const [scenarioOpen,setScenarioOpen]=useState(false);
 const [dragging,setDragging]=useState<string|null>(null);
 const language=state.settings.language,wide=useWorkspaceLayout(),[dayDetails,setDayDetails]=useState(false),[weeklyOpen,setWeeklyOpen]=useState(initialWeeklyOpen);
 const t=(key:string)=>tr(language,key);
 const locale=appLocale(language);
 const dateText=(date:string,options:Intl.DateTimeFormatOptions)=>new Date(date+'T12:00:00').toLocaleDateString(locale,options);
 const week=calendarWeek(selectedDate),today=householdDate(state.settings).date;
 const intentLabel=(m:Meal)=>m.intent==='skip'?(chinese(language)?'跳过':'Skipped'):(chinese(language)?'外出用餐':'Eating out');
 const lockButton=(m:Meal)=><button type="button" className="plan-meal-lock" aria-label={m.locked?(chinese(language)?'解锁餐食':'Unlock meal'):(chinese(language)?'锁定餐食':'Lock meal')} title={m.locked?'Unlock meal':'Lock meal'} aria-pressed={!!m.locked} onClick={()=>onLock(m)}>{m.locked?<LockKeyhole size={17}/>:<LockKeyholeOpen size={17}/>}</button>;
 const dateRange=useRef<HTMLDivElement>(null);
 const selected=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
   const strip=dateRange.current,day=selected.current;
   if(!strip||!day)return;
   const rail=strip.getBoundingClientRect(),tile=day.getBoundingClientRect();
   if(tile.left<rail.left)strip.scrollLeft-=rail.left-tile.left;
   else if(tile.right>rail.right)strip.scrollLeft+=tile.right-rail.right;
 },[selectedDate]);
 const count=state.shopping.filter(item=>!item.bought).length;
 const countLabel=chinese(language)?`${count} 项待采购`:`${count} ${count===1?'item':'items'} to buy`;
 return <article className={"plan-page"+(wide?" studio-plan-page":"")} aria-labelledby="plan-title" data-weekly-open={weeklyOpen} data-scenario-open={scenarioOpen}>
  <header className="plan-week-head">
    <h1 id="plan-title">{t(week.start===calendarWeek(today).start?'This week':'My weekly menu')}</h1>
    <div className="plan-week-range">
      <button type="button" aria-label={t('Previous week')} onClick={()=>onDate(civilAdd(selectedDate,-7))}><ChevronLeft size={19} strokeWidth={1.8}/></button>
      <span>{dateText(week.days[0],{day:'numeric',month:'short'})} – {dateText(week.days[6],{day:'numeric',month:'short'})}</span>
      <button type="button" aria-label={t('Next week')} onClick={()=>onDate(civilAdd(selectedDate,7))}><ChevronRight size={19} strokeWidth={1.8}/></button>
    </div>
    <div className="plan-workspace-tabs" role="group" aria-label={chinese(language)?'规划工作区':'Plan workspace'}><button type="button" aria-pressed={!scenarioOpen} onClick={()=>{if(scenarioOpen){setScenarioOpen(false);setWeeklyOpen(false)}}}>{chinese(language)?'我的一周':'My Week'}</button><button type="button" aria-pressed={scenarioOpen} onClick={()=>{setScenarioOpen(true);setWeeklyOpen(false)}}>{chinese(language)?'探索替代方案':'Explore Alternatives'}</button><button type="button" aria-pressed={false} onClick={onSmartBasket}>{chinese(language)?'智能采购':'Smart Basket'}</button></div>
  </header>
  {scenarioOpen?<FoodScenarioPanel key={'scenario-'+week.start} state={state} recipes={recipes} date={selectedDate} onApply={onScenarioApply} onUndo={onUndo} onWeek={()=>setScenarioOpen(false)}/>:<>
  <section className="plan-shopping-link" aria-label={t('Shopping list')}>
    <span><ShoppingBasket size={23} strokeWidth={1.7}/><strong>{countLabel}</strong></span>
    <button type="button" onClick={onShopping} aria-label={t('Shopping list')}>{t('Shopping list')}<ChevronRight size={16} strokeWidth={1.8}/></button>
  </section>
  <WeeklyPlannerPanel key={"weekly-"+week.start} initiallyOpen={initialWeeklyOpen} s={state} recipes={recipes} selected={selectedDate} onApply={onWeeklyApply} onOpenChange={setWeeklyOpen}/>
  {!weeklyOpen&&<AdaptivePlanPanel key={"adaptive-"+week.start} state={state} recipes={recipes} date={selectedDate} onApply={onAdaptiveApply} onUndo={onUndo}/>}
  <div className="plan-date-strip" ref={dateRange} aria-label={chinese(language)?'本周日期':'Week dates'}>
    {week.days.map(d=>{
      const planned=state.meals.some(m=>m.date===d),current=d===selectedDate;
      return <button key={d} type="button" ref={current?selected:undefined} aria-label={dateText(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(planned?' · '+t('Meal planned'):'')} aria-pressed={current} aria-current={d===today?'date':undefined} className={current?'selected':''} onClick={()=>onDate(d)}>
       <span>{dateText(d,{weekday:'short'})}</span><b>{dateText(d,{day:'numeric'})}</b><span className="plan-meal-marker" data-planned={planned} aria-hidden="true"/>
      </button>;
    })}
  </div>
  {wide&&<section className="desktop-week-overview studio-week-grid" aria-label={t('Seven-day meal overview')}>
   <div className="studio-week-label">{chinese(language)?'餐食':'Meals'}</div>
   {week.days.map(d=><button className="desktop-week-day" type="button" key={d} aria-pressed={d===selectedDate} onClick={()=>onDate(d)}><strong>{dateText(d,{weekday:'short',day:'numeric',month:'short'})}</strong></button>)}
   {mealSlots.map(slot=><div className="studio-week-row" key={slot}>
    <span className="studio-week-label">{t(slot)}</span>
    {week.days.map(d=>{const m=state.meals.find(x=>x.date===d&&x.slot===slot),r=recipes.find(x=>x.id===m?.recipeId);return <div className="mealrow studio-week-cell" key={d} data-selected={d===selectedDate} data-completed={!!m?.completedAt} role="group" aria-label={t(slot)+' · '+d} onDragOver={e=>{if(dragging&&!m?.completedAt&&!m?.locked&&!m?.intent){e.preventDefault();e.dataTransfer.dropEffect='move'}}} onDrop={e=>{e.preventDefault();const source=state.meals.find(x=>x.id===dragging);setDragging(null);if(source&&!source.completedAt&&!source.locked&&!m?.completedAt&&!m?.locked&&!m?.intent&&source.id!==m?.id)onMove(source,d,slot)}}>
     {m&&r?<><button className="studio-week-open" draggable={!m.completedAt&&!m.locked} onDragStart={e=>{if(m.completedAt||m.locked){e.preventDefault();return}setDragging(m.id);e.dataTransfer.setData('text/plain',m.id);e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>setDragging(null)} aria-label={t('Open')} onClick={()=>onOpen(r,m)}><FoodIllustration asset={recipeDishIllustration(r)} decorative className="studio-week-dish"/><strong>{recipeName(language,r)}</strong><small>{m.servings} {t('servings')}{m.completedAt?' · '+t('Cooked'):''}</small></button><div className="studio-week-actions">{!m.completedAt&&lockButton(m)}{!m.completedAt&&!m.locked&&<button aria-label={t('Change')} title={t('Change')} onClick={()=>{onDate(d);onChange(m)}}><RefreshCw size={17}/></button>}{!m.locked&&<button aria-label={chinese(language)?'取消'+t(slot):'Remove '+slot} onClick={()=>onRemove(m)}><X size={16}/></button>}</div></>:m?.intent?<><p>{intentLabel(m)}</p><button className="secondary" onClick={()=>onRemove(m)}>{chinese(language)?'清除':'Clear'}</button></>:m?<><p>{t('Recipe unavailable')}</p>{!m.completedAt&&!m.locked&&<button className="secondary" onClick={()=>{onDate(d);onChange(m)}}>{t('Change')}</button>}</>:<button className="studio-week-add" aria-label={t('Choose')+' '+t(slot)+' '+d} onClick={()=>{onDate(d);onChoose(slot)}}><Plus size={19}/><span>{t('Choose')}</span></button>}
    </div>})}
   </div>)}
  </section>}
  {wide&&<button className="studio-day-disclosure secondary" onClick={()=>setDayDetails(v=>!v)} aria-expanded={dayDetails}>{chinese(language)?(dayDetails?'收起单日详情':'展开选中日期详情'):(dayDetails?'Hide selected day':'Show selected day')}</button>}
  {(!wide||dayDetails)&&<section className="plan-selected-day" aria-labelledby="plan-day-title">
    <header className="plan-day-heading">
      <h2 id="plan-day-title">{dateText(selectedDate,{weekday:'short',day:'numeric',month:'short'})}</h2><span className="plan-heading-rule" aria-hidden="true"/>
      {selectedDate!==today&&<button className="plan-return-today" aria-label={t('Jump to today')} onClick={()=>onDate(today)}>{t('Today')}</button>}
    </header>
    <div className="plan-meals">
    {mealSlots.map(slot=>{
      const meal=state.meals.find(m=>m.date===selectedDate&&m.slot===slot);
      const r=recipes.find(r=>r.id===meal?.recipeId);
      const missingRecipe=Boolean(meal&&!r&&!meal.intent);
      const removeLabel=chinese(language)?`取消${t(slot)}`:`Remove ${slot}`;
      return <div className="mealrow plan-meal-row" key={slot} data-empty={!meal} data-missing-recipe={missingRecipe} role="group" aria-label={t(slot)}>
        {r&&meal?<button type="button" className="plan-meal-entry" aria-label={t('Open')} aria-description={t(slot)+' · '+recipeName(language,r)} title={recipeName(language,r)} onClick={()=>onOpen(r,meal)}>
           <FoodIllustration asset={recipeDishIllustration(r)} className="plan-dish-art" decorative/>
           <span className="plan-meal-copy">
             <em>{t(slot)}</em>
             <small>{meal.servings} {t('servings')}{meal.completedAt?' · '+t('Cooked'):''}</small>
             <strong>{recipeName(language,r)}</strong>
           </span>
          </button>:
          <div className="plan-meal-empty"><em>{t(slot)}</em><span>{meal?.intent?intentLabel(meal):missingRecipe?(chinese(language)?'该菜谱已不可用':'Recipe unavailable'):t('Nothing planned')}</span></div>}
        <div className="plan-meal-controls">
          {meal&&!meal.intent&&!meal.completedAt&&lockButton(meal)}
          {meal&&!meal.intent?!meal.completedAt&&!meal.locked&&<button type="button" className="plan-swap" aria-label={t('Change')} title={t('Change')} onClick={()=>onChange(meal)}><RefreshCw size={20} strokeWidth={1.8}/></button>:!meal?<button type="button" className="plan-choose" aria-label={t('Choose')} title={t('Choose')} onClick={()=>onChoose(slot)}><Plus size={19}/></button>:null}
          {meal&&!meal.locked&&<button type="button" className="plan-remove" aria-label={removeLabel} title={removeLabel} onClick={()=>onRemove(meal)}><X size={17} strokeWidth={1.6}/></button>}
          {!meal&&selectedDate>=today&&<details className="plan-disposition"><summary>{chinese(language)?'其他安排':'More'}</summary><button type="button" className="textbtn" onClick={()=>onDisposition(selectedDate,slot,'skip')}>{chinese(language)?'跳过':'Skip'}</button><button type="button" className="textbtn" onClick={()=>onDisposition(selectedDate,slot,'dine-out')}>{chinese(language)?'外出用餐':'Eat out'}</button></details>}
        </div>
      </div>;
    })}
    </div>
  </section>}
  <aside className="desktop-plan-needs" aria-label={t('Shopping list')}>
    <h2>{t('Shopping list')}</h2>
    <p>{countLabel}</p>
    {state.shopping.filter(i=>!i.bought).slice(0,6).map(i=><div key={i.id} className="desktop-plan-item"><IngredientIllustration name={i.name}/><span><strong>{needDisplayName(language,i)}</strong><small>{i.qty} {i.unit}</small></span></div>)}
    <button className="secondary" aria-label={t(wide?'Open shopping list':'Shopping list')} onClick={onShopping}>{t('Open shopping list')}<ChevronRight size={17}/></button>
  </aside>
  <details className="plan-calendar-jump">
    <summary>{t('Jump to date')}</summary>
    <label className="field">{t('Meal date')}<input type="date" value={selectedDate} onChange={e=>{if(e.target.value)onDate(e.target.value)}}/></label>
  </details>
 </>}
 </article>;
}
