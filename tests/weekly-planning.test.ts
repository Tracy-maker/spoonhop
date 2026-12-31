import test from 'node:test';import assert from 'node:assert/strict';
import {initial,validWritableState,type Batch,type Recipe} from '../src/model.ts';
import {calendarWeek,householdDate,weeklyBudgetSnapshot,estimatePlannedPurchase} from '../src/weeklyFinance.ts';
import {createWeekDraft,applyWeekDraft,reservationView,type WeekPreferences} from '../src/weeklyPlanner.ts';
import {planDemand,purchaseGroceries} from '../src/business.ts';
const today='2027-01-04';
const start=()=>({...initial(),settings:{...initial().settings,country:'Australia',city:'Melbourne',currency:'AUD',groceryBudget:{currency:'AUD',amount:500}}});
const egg:Batch={id:'egg',name:'egg',qty:6,unit:'pcs',storage:'Fridge',date:'2027-01-10',label:'Use by',paid:4,original:null,currency:'AUD',store:'Coles',purchaseDate:'2027-01-04'};
const meal=(id:string,count:number):Recipe=>({id,name:id,region:'Australian',time:10,servings:1,ingredients:[{name:'egg',qty:count,unit:'pcs'}],steps:['Cook until set.'],emoji:''});
const recipes=[meal('a',2),meal('b',3),meal('c',2)];
const prefs:WeekPreferences={date:today,servings:1,goal:'inventory',budget:100,allowRepeats:false,slotOverrides:{a:['Breakfast'],b:['Lunch'],c:['Dinner']}};
const snapshot=(s:ReturnType<typeof start>)=>JSON.stringify(s);
test('AU Monday calendar, Perth delay and Melbourne DST civil dates',()=>{
 assert.equal(householdDate({city:'Melbourne'},new Date('2027-01-03T14:00:00Z')).date,'2027-01-04');
 assert.equal(householdDate({city:'Perth'},new Date('2027-01-03T14:00:00Z')).date,'2027-01-03');
 assert.deepEqual(calendarWeek('2027-01-03').days,['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
});
test('weekly basket pays whole confirmed pack while stock use is not new cash spend',()=>{
 const s=purchaseGroceries(start(),[{...egg,id:'pack',name:'flour',qty:500,unit:'g',paid:4,food:{category:'Pantry',tags:[],processing:'Shelf-stable',country:'AU',package:{kind:'bag',count:1,perPack:500,unit:'g'}}}],[]);
 const need={name:'flour',qty:300,unit:'g'} as const;assert.deepEqual(estimatePlannedPurchase(s,need,today),{need,buyQty:500,amount:4,basis:'whole pack',packageQty:500,sourceType:'historical',region:'Australia',store:'Coles',date:today});
 const budget=weeklyBudgetSnapshot(s,today,[need,{name:'unknown food',qty:1,unit:'pcs'}],100,today);assert.equal(budget.actual,4);assert.equal(budget.knownPlanned,4);assert.equal(budget.projectedRemainingKnown,92);assert.equal(budget.unknownPlanned,1);assert.equal(budget.complete,false);assert.equal(s.settings.groceryBudget?.amount,500);
});
test('one inventory reservation ledger prevents six eggs from being consumed three times; apply preserves actual stock and manual shopping',()=>{
 const s={...start(),batches:[egg],shopping:[{id:'manual',name:'bread',qty:1,unit:'pack' as const,bought:false,source:'manual' as const}]};const before=snapshot(s);
 const draft=createWeekDraft(s,recipes,prefs,today);assert.equal(draft.cells.length,21);assert.equal(draft.meals.length,3);assert.equal(draft.reservations[0].reserved,6);assert.equal(draft.reservations[0].available,0);assert.equal(draft.missing[0].qty,1);assert.equal(snapshot(s),before);
 const next=applyWeekDraft(s,recipes,draft,today);assert.deepEqual(next.batches,s.batches);assert.deepEqual(next.logs,s.logs);assert.equal(next.shopping.filter(x=>x.source==='manual').length,1);assert.equal(next.shopping.filter(x=>x.source==='plan')[0].qty,1);assert.equal(next.settings.weeklyGroceryBudget?.amount,100);assert.equal(next.settings.groceryBudget?.amount,500);assert(validWritableState(JSON.parse(JSON.stringify(next))));
 assert.throws(()=>applyWeekDraft({...s,batches:[{...egg,qty:5}]},recipes,draft,today),/kitchen changed/);
});
test('locked and completed meals survive regeneration, expired and quality-review stock not reserved',()=>{
 const s={...start(),batches:[{...egg,date:'2027-01-03',label:'Use by' as const},{...egg,id:'old',date:'2027-01-02',label:'Best before' as const}],meals:[{id:'locked',date:today,slot:'Breakfast' as const,recipeId:'a',servings:1,locked:true},{id:'done',date:today,slot:'Lunch' as const,recipeId:'b',servings:1,completedAt:today}]};
 const d=createWeekDraft(s,recipes,{...prefs,replaceUnlocked:true},today);const n=applyWeekDraft(s,recipes,d,today);assert.deepEqual(n.meals.find(m=>m.id==='locked'),s.meals[0]);assert.deepEqual(n.meals.find(m=>m.id==='done'),s.meals[1]);assert(d.reservations.every(x=>x.reserved===0));assert(planDemand(n.meals,recipes,n.batches,today).length>0);
});
test('allergy preference cannot be silently ignored; unreviewed library yields an honest partial plan',()=>{
 const s={...start(),settings:{...start().settings,allergens:'egg'},batches:[egg]};const d=createWeekDraft(s,recipes,prefs,today);assert.equal(d.cells.filter(x=>x.status==='suggested').length,0);assert(d.cells.every(x=>x.status==='open'));assert(d.cells[0].reason?.includes('Allergen review'));assert.equal(reservationView(s.batches,[],recipes,today)[0].available,6);
});
test('intentional skipped and restaurant meals stay protected without fake recipes or demand',()=>{
 const s={...start(),meals:[{id:'out',date:today,slot:'Breakfast' as const,recipeId:'',servings:1,intent:'dine-out' as const},{id:'skip',date:today,slot:'Lunch' as const,recipeId:'',servings:1,intent:'skip' as const}]};
 assert(validWritableState(s));assert.deepEqual(planDemand(s.meals,recipes,[],today),[]);
 const draft=createWeekDraft(s,recipes,{...prefs,replaceUnlocked:true,preserveCells:[today+'|Dinner']},today);const next=applyWeekDraft(s,recipes,draft,today);assert.deepEqual(next.meals.find(x=>x.id==='out'),s.meals[0]);assert.deepEqual(next.meals.find(x=>x.id==='skip'),s.meals[1]);assert(!next.meals.some(x=>x.date===today&&x.slot==='Dinner'));
 assert(validWritableState(start()));assert(!validWritableState({...start(),settings:{...start().settings,weeklyGroceryBudget:{currency:'USD',amount:100}}}));
});
test('user can replace a suggested dish without mutating actual stock or skipping constraints',()=>{
 const r=[...recipes,meal('other',1)];const s={...start(),batches:[egg]};const opts={...prefs,slotOverrides:{...prefs.slotOverrides,other:['Breakfast' as const]}};const d=createWeekDraft(s,r,{...opts,forcedRecipes:{[today+'|Breakfast']:'other'}},today);assert.equal(d.cells[0].meal?.recipeId,'other');const next=applyWeekDraft(s,r,d,today);assert.equal(next.meals.find(m=>m.date===today&&m.slot==='Breakfast')?.recipeId,'other');assert.deepEqual(next.batches,s.batches);
});
