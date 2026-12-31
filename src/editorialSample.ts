// Synthetic editorial design sample. Only the explicit review build may mount this in memory.
import {initial,addBatch,validWritableState,type State} from './model.ts';
import {recipes} from './recipes.ts';
import {addManualShopping,reconcileShopping} from './business.ts';
import {calendarWeek,householdDate,civilAdd} from './weeklyFinance.ts';
export function editorialSample():State{
let s:State=initial();
s.settings={...s.settings,city:'Melbourne',country:'Australia',currency:'AUD',language:'English',household:2,weeklyGroceryBudget:{amount:120,currency:'AUD'}};
const today=householdDate(s.settings).date,week=calendarWeek(today);
const goods=[['egg',12,'pcs',6,'Fridge'],['tomato',6,'pcs',4.5,'Fridge'],['rice',900,'g',3.2,'Pantry'],['chicken',600,'g',9,'Fridge'],['tofu',400,'g',4.5,'Fridge'],['milk',2,'L',4.2,'Fridge'],['broccoli',2,'pcs',5,'Fridge'],['carrot',6,'pcs',2.6,'Fridge'],['bread',1,'pack',3.5,'Pantry'],['yogurt',4,'pcs',5.5,'Fridge']] as const;
for(const [i,[name,qty,unit,paid,storage]] of goods.entries())s=addBatch(s,{id:'editorial-stock-'+i,name,qty,unit,paid,original:null,currency:'AUD',store:'Synthetic review shop',purchaseDate:today,storage,label:'Unknown',date:''});
const slots=['Breakfast','Lunch','Dinner'] as const;
const breakfast=['au-eggs','p3-berry-yogurt','ch-egg','p3-berry-yogurt','ch-egg','au-eggs','p3-berry-yogurt'];
const lunch=['jp','th','kr','it','jp','mx','th'],dinner=['cn-tofu','it','mx','cn-tofu','kr','jp','it'];
for(const [i,date] of week.days.entries()){
 for(const [slot,j] of slots.map((v,i)=>[v,i] as const)){
  const id=j===0?(date===today?'ch-egg':breakfast[i]):j===1?lunch[i]:dinner[i]; if(!recipes.some(r=>r.id===id))throw Error(id);
  s.meals.push({id:'editorial-'+date+'-'+slot,date,slot,recipeId:id,servings:2,...(date===today&&slot==='Breakfast'?{locked:true}:{})});
 }
}
s=addManualShopping(s,{name:'tea',qty:1,unit:'pack'},recipes);s=reconcileShopping(s,recipes);s.demo=true;
if(!validWritableState(s))throw Error('Invalid fixture');
return s;
}
