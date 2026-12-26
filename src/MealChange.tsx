import {recipeName} from './i18n.ts';
import React,{useMemo,useState} from 'react';
import {changeMeal,demandDelta,alternatives} from './mealChanges.ts';
import {money,localDate,type State,type Meal,type Recipe} from './model.ts';
export default function MealChange({s,meal,recipes,onConfirm,suggestedRecipeId}:{s:State;meal:Meal;recipes:Recipe[];onConfirm:(next:State)=>void;suggestedRecipeId?:string}){
 const [draft,setDraft]=useState({date:meal.date,slot:meal.slot,recipeId:suggestedRecipeId||meal.recipeId,servings:meal.servings});
 const [mode,setMode]=useState<'stock'|'time'|'cost'>('stock');
 const picks=useMemo(()=>alternatives(s,meal,recipes,mode),[s,meal,recipes,mode]);
 const result=useMemo(()=>{try{return {next:changeMeal(s,meal.id,draft,recipes),error:''}}catch(e){return {next:null,error:(e as Error).message}}},[s,meal.id,draft,recipes]);
 const delta=result.next?demandDelta(s,result.next,recipes):[];
 const swap=s.meals.find(m=>m.id!==meal.id&&m.date===draft.date&&m.slot===draft.slot);
 const changed=draft.date!==meal.date||draft.slot!==meal.slot||draft.recipeId!==meal.recipeId||draft.servings!==meal.servings;
 return <div className="form"><p>Make a change without losing your existing meal or shopping list. Review the difference first.</p>
 <div className="two"><label className="field">Move to date<input type="date" min={localDate()} value={draft.date} onChange={e=>setDraft(d=>({...d,date:e.target.value}))}/></label><label className="field">Meal slot<select value={draft.slot} onChange={e=>setDraft(d=>({...d,slot:e.target.value as Meal['slot']}))}>{['Breakfast','Lunch','Dinner'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <label className="field">Servings<input type="number" min="1" max="20" value={draft.servings} onChange={e=>setDraft(d=>({...d,servings:Number(e.target.value)}))}/></label>
 <label className="field">Replace recipe<select value={draft.recipeId} onChange={e=>setDraft(d=>({...d,recipeId:e.target.value}))}>{recipes.map(r=><option key={r.id} value={r.id}>{recipeName(s.settings.language,r)}</option>)}</select></label>
 <h3>Find an alternative</h3><div className="actions">{(['stock','time','cost'] as const).map(x=><button key={x} className={mode===x?'primary':'secondary'} aria-pressed={mode===x} onClick={()=>setMode(x)}>{x==='stock'?'Use my stock':x==='time'?'15 minutes':'Recorded cost'}</button>)}</div>
 {mode==='cost'&&<small>Only comparable known costs in {s.settings.currency}; missing or mixed-currency costs are excluded. Not a current market quote.</small>}
 {picks.map(({r,m,cost})=><button className="secondary meal-alternative" key={r.id} aria-pressed={draft.recipeId===r.id} onClick={()=>setDraft(d=>({...d,recipeId:r.id}))}><b>{recipeName(s.settings.language,r)}</b><small>{r.quick?'Quick meal':r.time+' min'} · {m.missing.length} missing{mode==='cost'?' · '+money(cost.totals[s.settings.currency],s.settings.currency):''}</small></button>)}
 {!picks.length&&<p className="note">No reliably matching options in this category. Choose a recipe manually.</p>}
 {swap&&<p className="note">{swap.completedAt?'The destination meal is already cooked. Choose another slot.':'This slot is occupied. The two meals will swap dates and slots.'}</p>}
 <div className="box"><h3>Purchase needs after change</h3>{delta.length?delta.map(n=><div className="line" key={n.name+'-'+n.unit}><span>{n.name}</span><b>{n.change>0?'+':''}{n.change} {n.unit}</b></div>):<small>No change to total planned purchase needs.</small>}<small>Manual shopping entries remain intact. Quantities account for other planned meals.</small></div>
 {result.error&&<p role="alert" className="note red">{result.error}</p>}<button className="primary" disabled={!result.next||!changed} onClick={()=>result.next&&onConfirm(result.next)}>Confirm meal change</button></div>
}
