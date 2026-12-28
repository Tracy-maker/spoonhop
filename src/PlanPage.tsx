import {ChevronLeft,ChevronRight,RefreshCw,X,ShoppingBasket,Plus} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {appLocale,tr,recipeName,chinese} from './i18n.ts';
import {dayOffset,localDate,type State,type Meal,type Recipe} from './model.ts';
import {recipeDishIllustration} from './visualAssets.ts';
import {FoodIllustration,IngredientIllustration} from './FoodIllustration.tsx';
import {needDisplayName} from './food-names.ts';
import './design/plan-unified.css';
import {useWorkspaceLayout} from './DeviceCapture.tsx';

type Props={
 state:State;
 recipes:Recipe[];
 selectedDate:string;
 onDate:(date:string)=>void;
 onOpen:(recipe:Recipe,meal:Meal)=>void;
 onChange:(meal:Meal)=>void;
 onRemove:(meal:Meal)=>void;
 onMove:(meal:Meal,date:string,slot:Meal["slot"])=>void;
 onChoose:(slot:Meal['slot'])=>void;
 onShopping:()=>void;
};
const mealSlots=['Breakfast','Lunch','Dinner'] as const;

/** Calendar dates are local calendar days, not UTC instants.
 * The rolling seven-day range begins at the same local today as existing planning logic.
 * UTC day arithmetic is used only for counting civil-day boundaries (including DST weeks). */
function weekOf(date:string){
 const today=localDate();
 const delta=Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
 const start=Number.isFinite(delta)?Math.floor(delta/7)*7:0;
 return {start,days:Array.from({length:7},(_,i)=>dayOffset(start+i))};
}

export default function PlanPage({state,recipes,selectedDate,onDate,onOpen,onChange,onRemove,onMove,onChoose,onShopping}:Props){
 const [dragging,setDragging]=useState<string|null>(null);
 const language=state.settings.language,wide=useWorkspaceLayout(),[dayDetails,setDayDetails]=useState(false);
 const t=(key:string)=>tr(language,key);
 const locale=appLocale(language);
 const dateText=(date:string,options:Intl.DateTimeFormatOptions)=>new Date(date+'T12:00:00').toLocaleDateString(locale,options);
 const week=weekOf(selectedDate);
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
 return <article className={"plan-page"+(wide?" studio-plan-page":"")} aria-labelledby="plan-title">
  <header className="plan-week-head">
    <h1 id="plan-title">{t(week.start===0?'This week':'My weekly menu')}</h1>
    <div className="plan-week-range">
      <button type="button" aria-label={t('Previous week')} onClick={()=>onDate(dayOffset(week.start-7))}><ChevronLeft size={19} strokeWidth={1.8}/></button>
      <span>{dateText(week.days[0],{day:'numeric',month:'short'})} – {dateText(week.days[6],{day:'numeric',month:'short'})}</span>
      <button type="button" aria-label={t('Next week')} onClick={()=>onDate(dayOffset(week.start+7))}><ChevronRight size={19} strokeWidth={1.8}/></button>
    </div>
  </header>
  <div className="plan-date-strip" ref={dateRange} aria-label={chinese(language)?'本周日期':'Week dates'}>
    {week.days.map(d=>{
      const planned=state.meals.some(m=>m.date===d),current=d===selectedDate;
      return <button key={d} type="button" ref={current?selected:undefined} aria-label={dateText(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(planned?' · '+t('Meal planned'):'')} aria-pressed={current} aria-current={d===localDate()?'date':undefined} className={current?'selected':''} onClick={()=>onDate(d)}>
       <span>{dateText(d,{weekday:'short'})}</span><b>{dateText(d,{day:'numeric'})}</b><span className="plan-meal-marker" data-planned={planned} aria-hidden="true"/>
      </button>;
    })}
  </div>
  {wide&&<section className="desktop-week-overview studio-week-grid" aria-label={t('Seven-day meal overview')}>
   <div className="studio-week-label">{chinese(language)?'餐食':'Meals'}</div>
   {week.days.map(d=><button className="desktop-week-day" type="button" key={d} aria-pressed={d===selectedDate} onClick={()=>onDate(d)}><strong>{dateText(d,{weekday:'short',day:'numeric',month:'short'})}</strong></button>)}
   {mealSlots.map(slot=><div className="studio-week-row" key={slot}>
    <span className="studio-week-label">{t(slot)}</span>
    {week.days.map(d=>{const m=state.meals.find(x=>x.date===d&&x.slot===slot),r=recipes.find(x=>x.id===m?.recipeId);return <div className="mealrow studio-week-cell" key={d} data-selected={d===selectedDate} data-completed={!!m?.completedAt} role="group" aria-label={t(slot)+' · '+d} onDragOver={e=>{if(dragging&&!m?.completedAt){e.preventDefault();e.dataTransfer.dropEffect='move'}}} onDrop={e=>{e.preventDefault();const source=state.meals.find(x=>x.id===dragging);setDragging(null);if(source&&!source.completedAt&&!m?.completedAt&&source.id!==m?.id)onMove(source,d,slot)}}>
     {m&&r?<><button className="studio-week-open" draggable={!m.completedAt} onDragStart={e=>{if(m.completedAt){e.preventDefault();return}setDragging(m.id);e.dataTransfer.setData('text/plain',m.id);e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>setDragging(null)} aria-label={t('Open')} onClick={()=>onOpen(r,m)}><FoodIllustration asset={recipeDishIllustration(r)} decorative className="studio-week-dish"/><strong>{recipeName(language,r)}</strong><small>{m.servings} {t('servings')}{m.completedAt?' · '+t('Cooked'):''}</small></button><div className="studio-week-actions">{!m.completedAt&&<button aria-label={t('Change')} title={t('Change')} onClick={()=>{onDate(d);onChange(m)}}><RefreshCw size={17}/></button>}<button aria-label={chinese(language)?'取消'+t(slot):'Remove '+slot} onClick={()=>onRemove(m)}><X size={16}/></button></div></>:m?<><p>{t('Recipe unavailable')}</p>{!m.completedAt&&<button className="secondary" onClick={()=>{onDate(d);onChange(m)}}>{t('Change')}</button>}</>:<button className="studio-week-add" aria-label={t('Choose')+' '+t(slot)+' '+d} onClick={()=>{onDate(d);onChoose(slot)}}><Plus size={19}/><span>{t('Choose')}</span></button>}
    </div>})}
   </div>)}
  </section>}
  {wide&&<button className="studio-day-disclosure secondary" onClick={()=>setDayDetails(v=>!v)} aria-expanded={dayDetails}>{chinese(language)?(dayDetails?'收起单日详情':'展开选中日期详情'):(dayDetails?'Hide selected day':'Show selected day')}</button>}
  {(!wide||dayDetails)&&<section className="plan-selected-day" aria-labelledby="plan-day-title">
    <header className="plan-day-heading">
      <h2 id="plan-day-title">{dateText(selectedDate,{weekday:'short',day:'numeric',month:'short'})}</h2><span className="plan-heading-rule" aria-hidden="true"/>
      {selectedDate!==localDate()&&<button className="plan-return-today" aria-label={t('Jump to today')} onClick={()=>onDate(localDate())}>{t('Today')}</button>}
    </header>
    <div className="plan-meals">
    {mealSlots.map(slot=>{
      const meal=state.meals.find(m=>m.date===selectedDate&&m.slot===slot);
      const r=recipes.find(r=>r.id===meal?.recipeId);
      const missingRecipe=Boolean(meal&&!r);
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
          <div className="plan-meal-empty"><em>{t(slot)}</em><span>{missingRecipe?(chinese(language)?'该菜谱已不可用':'Recipe unavailable'):t('Nothing planned')}</span></div>}
        <div className="plan-meal-controls">
          {meal?!meal.completedAt&&<button type="button" className="plan-swap" aria-label={t('Change')} title={t('Change')} onClick={()=>onChange(meal)}><RefreshCw size={20} strokeWidth={1.8}/></button>:<button type="button" className="plan-choose" aria-label={t('Choose')} title={t('Choose')} onClick={()=>onChoose(slot)}><Plus size={19}/></button>}
          {meal&&<button type="button" className="plan-remove" aria-label={removeLabel} title={removeLabel} onClick={()=>onRemove(meal)}><X size={17} strokeWidth={1.6}/></button>}
        </div>
      </div>;
    })}
    </div>
  </section>}
  <section className="plan-shopping-link" aria-label={t('Shopping list')}>
    <span><ShoppingBasket size={23} strokeWidth={1.7}/><strong>{countLabel}</strong></span>
    <button type="button" onClick={onShopping} aria-label={t('Shopping list')}>{t('Shopping list')}<ChevronRight size={16} strokeWidth={1.8}/></button>
  </section>
  <aside className="desktop-plan-needs" aria-label={t('Shopping list')}>
    <h2>{t('Shopping list')}</h2>
    <p>{countLabel}</p>
    {state.shopping.filter(i=>!i.bought).slice(0,6).map(i=><div key={i.id} className="desktop-plan-item"><IngredientIllustration name={i.name}/><span><strong>{needDisplayName(language,i)}</strong><small>{i.qty} {i.unit}</small></span></div>)}
    <button className="secondary" onClick={onShopping}>{t('Open shopping list')}<ChevronRight size={17}/></button>
  </aside>
  <details className="plan-calendar-jump">
    <summary>{t('Jump to date')}</summary>
    <label className="field">{t('Meal date')}<input type="date" value={selectedDate} onChange={e=>{if(e.target.value)onDate(e.target.value)}}/></label>
  </details>
 </article>;
}
