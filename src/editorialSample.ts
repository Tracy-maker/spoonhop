// Synthetic editorial design sample. Only the explicit review build may mount this in memory.
import {initial,addBatch,validWritableState,scaled,type State} from './model.ts';
import {recipes} from './recipes.ts';
import {addManualShopping,reconcileShopping,finishMeal,adjustBatch} from './business.ts';
import {monthBounds,monthOffset} from './calendarFinance.ts';
import {calendarWeek,householdDate,civilAdd} from './weeklyFinance.ts';
export function editorialSample(monthlyReview=false):State{
let s:State=initial();
s.settings={...s.settings,city:'Melbourne',country:'Australia',currency:'AUD',language:'English',household:2,weeklyGroceryBudget:{amount:120,currency:'AUD'}};
const today=householdDate(s.settings).date,week=calendarWeek(today);
const goods=[['egg',12,'pcs',6,'Fridge'],['tomato',6,'pcs',4.5,'Fridge'],['rice',900,'g',3.2,'Pantry'],['chicken',600,'g',9,'Fridge'],['tofu',400,'g',4.5,'Fridge'],['milk',2,'L',4.2,'Fridge'],['broccoli',2,'pcs',5,'Fridge'],['carrot',6,'pcs',2.6,'Fridge'],['bread',1,'pack',3.5,'Pantry'],['yogurt',4,'pcs',5.5,'Fridge'],['apple',4,'pcs',3.4,'Fridge'],['cheese',200,'g',4.5,'Fridge'],['frozen pizza',1,'pack',6,'Freezer'],['dumplings',2,'pack',8,'Freezer'],['chicken nuggets',1,'pack',5.5,'Freezer'],['tangyuan',1,'pack',null,'Freezer'],['pasta',500,'g',2.5,'Pantry'],['canned fish',2,'pcs',4.5,'Pantry'],['oats',500,'g',3.8,'Pantry'],['tea',1,'pack',null,'Pantry']] as const;
for(const [i,[name,qty,unit,paid,storage]] of goods.entries())s=addBatch(s,{id:'editorial-stock-'+i,name,qty,unit,paid,original:null,currency:'AUD',store:'Synthetic review shop',purchaseDate:today,storage,label:name==='chicken'?'Use by':name==='milk'||name==='yogurt'?'Best before':'Unknown',date:name==='chicken'?civilAdd(today,2):name==='milk'||name==='yogurt'?civilAdd(today,4):''});
for(const [index,recipeId] of ['jp','it','cn-tofu'].entries()){
 const recipe=recipes.find(r=>r.id===recipeId)!;const needs=scaled(recipe,2);
 // Every recorded synthetic consumption has a corresponding synthetic batch.
 for(const [j,n] of needs.entries())s=addBatch(s,{id:'editorial-history-'+index+'-'+j,name:n.name,qty:n.qty,unit:n.unit,paid:j===0?2:null,original:null,currency:'AUD',store:'Synthetic review shop',purchaseDate:today,storage:'Fridge',label:'Unknown',date:''});
 s=finishMeal(s,recipe,needs,0,'editorial-cook-'+index,2,recipes,undefined,index===0?{like:'like',again:true}:undefined);
}
const waste=s.batches.find(b=>b.id==='editorial-stock-7');if(waste&&waste.qty>1)s=adjustBatch(s,waste.id,1,'Synthetic sample waste',recipes,'Waste');
s.favorites=['ch-egg','jp','p3-berry-yogurt'];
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
if(monthlyReview){const month=monthOffset(today.slice(0,7),-1),p=monthBounds(month);s={...s,version:2,monthlyGoals:[{month,amountCents:50000,household:2,cuisine:'Any cuisine',scope:'all-food',decision:'saved',updatedOn:p.start}],foodExpenses:[{id:'private-sample-previous-market',date:p.start,kind:'groceries',merchant:'Fictional market',description:'Sample family groceries',paidCents:8525,nonFoodCents:0},{id:'private-sample-previous-dinner',date:civilAdd(p.start,4),kind:'restaurant',merchant:'Fictional bistro',description:'Sample dinner',paidCents:3400,nonFoodCents:0},{id:'private-sample-coffee',date:today,kind:'cafe',merchant:'Fictional café',description:'Sample coffee',paidCents:650,nonFoodCents:0}]};}
if(!validWritableState(s))throw Error('Invalid fixture');
return s;
}
