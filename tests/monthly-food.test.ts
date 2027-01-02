import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,validState,validWritableState,type State,type MonthlyFoodGoal,type Recipe,type Batch} from '../src/model.ts';
import {monthBounds,calendarWeek} from '../src/calendarFinance.ts';
import {apportionCents,monthBudgetStatus,saveMonthlyGoal,skipMonthlyGoal,monthPromptNeeded,weekBudgetAdvice,setWeekBudget,clearWeekOverride} from '../src/monthlyBudget.ts';
import {monthlyFoodIntelligence,plannedWeekAdvice,weeklyPlanFinancials} from '../src/monthlyFinance.ts';
import {recordFoodExpense,refundFoodExpense,refundableFoodRecords,deleteFoodExpense} from '../src/foodExpenses.ts';
import {finance} from '../src/finance.ts';
import {purchaseGroceries} from '../src/business.ts';
import {createWeekDraft} from '../src/weeklyPlanner.ts';
import {parsePublicRow,validatePublicWrite} from '../src/publicFirestore.ts';
const start=():State=>({...initial(),settings:{...initial().settings,country:'Australia',city:'Melbourne',currency:'AUD',language:'English'}});
const goal=(month:string,amountCents:number|null=50000,scope:MonthlyFoodGoal['scope']='groceries'):MonthlyFoodGoal=>({month,amountCents,scope,household:2,cuisine:'Any cuisine',decision:'saved',updatedOn:month+'-01'});
const set=(s:State,month:string,cents:number|null=50000,scope:MonthlyFoodGoal['scope']='groceries')=>saveMonthlyGoal(s,goal(month,cents,scope),month+'-01');
test('all Gregorian month lengths, integer-cent apportionment and natural weeks are exact',()=>{
 for(const [month,days]of [['2027-02',28],['2028-02',29],['2027-04',30],['2027-01',31]] as const){
  const s=set(start(),month,50001),r=monthBudgetStatus(s,month,month+'-01');
  assert.equal(monthBounds(month).days.length,days);assert.equal(r.weeks.reduce((a,w)=>a+w.days,0),days);assert.equal(r.weeks.reduce((a,w)=>a+w.initialCents!,0),50001);assert.equal(r.weeks.reduce((a,w)=>a+w.remainingAdviceCents!,0),50001);assert(r.weeks.every(w=>new Date(w.start+'T12:00Z').getUTCDay()===1));assert(r.weeks.some(w=>w.days<7)||month==='2027-02');
 }
 assert.deepEqual(apportionCents(1,[1,1,1]),[1,0,0]);assert.deepEqual(apportionCents(50001,[4,7,7,7,6]).reduce((a,b)=>a+b,0),50001);
 assert.deepEqual(calendarWeek('2027-01-03').days,['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
});
test('month-specific prompts, skip, carry and editing cannot overwrite older month',()=>{
 let s=set(start(),'2026-12',50000);assert(!monthPromptNeeded(s,'2026-12'));assert(monthPromptNeeded(s,'2027-01'));
 const before=structuredClone(s.monthlyGoals![0]);s=skipMonthlyGoal(s,'2027-01-15');assert.equal(s.version,2);assert(!monthPromptNeeded(s,'2027-01'));assert.equal(s.monthlyGoals![1].amountCents,null);assert.equal(weekBudgetAdvice(s,'2027-01-18','2027-01-15').limit,null);
 s=saveMonthlyGoal(s,{...goal('2027-01',65000,'all-food'),household:3},'2027-01-19');assert.deepEqual(s.monthlyGoals![0],before);assert.equal(s.settings.household,3);assert.equal(s.monthlyGoals![1].amountCents,65000);
 assert.throws(()=>saveMonthlyGoal(s,goal('2026-12',10),'2027-01-19'));assert(validWritableState(JSON.parse(JSON.stringify(s))));
});
test('cross-year weeks combine only configured month day portions; partial target and no-budget are never full cap',()=>{
 let s=set(start(),'2026-12',31000);let p=weekBudgetAdvice(s,'2027-01-03','2026-12-28');assert.equal(p.segments.length,2);assert.equal(p.complete,false);assert.equal(p.limit,null);assert(p.partialCents>0);
 s=set(s,'2027-01',31000);p=weekBudgetAdvice(s,'2027-01-03','2026-12-28');assert.equal(p.complete,true);assert.equal(p.suggestedCents,p.segments.reduce((n,x)=>n+x.row.suggestedTotalCents!,0));assert.equal(p.limit, p.suggestedCents!/100);
 const monday=weekBudgetAdvice(s,'2027-01-04','2027-01-04');assert.equal(monday.segments.length,1);assert.equal(monday.week.start,'2027-01-04');
 const changed=setWeekBudget(s,'2027-01-03',80,'2027-01-02');assert.equal(weekBudgetAdvice(changed,'2027-01-03','2027-01-02').limit,80);assert.deepEqual(changed.monthlyGoals,s.monthlyGoals);assert.equal(weekBudgetAdvice(clearWeekOverride(changed,'2027-01-03'),'2027-01-03','2027-01-02').override,undefined);
});
test('midmonth actual spend and budget changes reallocate only remaining dates, retain historic initial split',async()=>{
 let s=set(start(),'2027-01',50000,'all-food');s=await recordFoodExpense(s,{id:'cafe',date:'2027-01-10',kind:'cafe',merchant:'Coffee',description:'Coffee',paid:123.45},'2027-01-15');s.logs.push({id:'food',type:'Purchase',date:'2027-01-14',name:'rice',amount:76.55,currency:'AUD'});
 let r=monthBudgetStatus(s,'2027-01','2027-01-15');assert.equal(r.knownActualCents,20000);assert.equal(r.remainingCents,30000);assert.equal(r.weeks.reduce((a,w)=>a+w.remainingAdviceCents!,0),30000);assert.equal(r.weeks.reduce((a,w)=>a+w.initialCents!,0),50000);assert(r.weeks.filter(w=>w.segmentEnd<'2027-01-15').every(w=>w.remainingDays===0&&w.remainingAdviceCents===0));
 s=saveMonthlyGoal(s,goal('2027-01',15000,'all-food'),'2027-01-15');r=monthBudgetStatus(s,'2027-01','2027-01-15');assert.equal(r.remainingCents,-5000);assert.equal(r.weeks.reduce((a,w)=>a+w.remainingAdviceCents!,0),0);
});
test('actual food scope, receipt dedup, nonfood, discounts, refunds and historic food-use never double count',async()=>{
 let s=set(start(),'2027-01',50000,'all-food');
 const grocery={id:'groceries',date:'2027-01-05',kind:'groceries' as const,merchant:'Coles',description:'Mixed receipt',paid:80,nonFood:20,discount:5,printedReceipt:'123-ABC'};
 s=await recordFoodExpense(s,grocery,'2027-01-10');assert.equal(s.batches.length,0);assert.equal(await recordFoodExpense(s,grocery,'2027-01-10'),s);
 await assert.rejects(()=>recordFoodExpense(s,{...grocery,id:'dup'},'2027-01-10'),/already recorded/);
 await assert.rejects(()=>recordFoodExpense(s,{...grocery,id:'bad',printedReceipt:'',paid:5,nonFood:6},'2027-01-10'));
 s=await recordFoodExpense(s,{id:'out',date:'2027-01-06',kind:'restaurant',merchant:'Bistro',description:'Dinner',paid:32},'2027-01-10');
 s=await recordFoodExpense(s,{id:'take',date:'2027-01-06',kind:'takeaway',merchant:'Delivery',description:'Lunch',paid:18},'2027-01-10');
 s.logs.push({id:'cook',date:'2027-01-06',type:'Cook',name:'Dinner',currency:'AUD',amount:12},{id:'waste',date:'2027-01-06',type:'Waste',name:'Broccoli',currency:'AUD',amount:4},{id:'foreign',date:'2027-01-06',type:'Purchase',name:'Old import',currency:'JPY',amount:1000});
 s=refundFoodExpense(s,'refund','out',32,'2027-01-08','2027-01-10');assert(!refundableFoodRecords(s).some(x=>x.id==='out'));assert.throws(()=>refundFoodExpense(s,'refund2','out',.01,'2027-01-08','2027-01-10'));assert.throws(()=>deleteFoodExpense(s,'out'));
 const report=finance(s.logs,'2027-01-01','2027-01-31',s.foodExpenses);assert.equal(report.spending.AUD,78);assert.equal(report.purchases.AUD,60);assert.equal(report.purchases.JPY,1000);assert.equal(report.discounts.AUD,5);assert.equal(report.refunds.AUD,32);assert.equal(report.cooking.AUD,12);assert.equal(report.waste.AUD,4);
 assert.equal(monthBudgetStatus(s,'2027-01','2027-01-10').knownActualCents,7800);const g=saveMonthlyGoal(s,goal('2027-01',50000,'groceries'),'2027-01-10');assert.equal(monthBudgetStatus(g,'2027-01','2027-01-10').knownActualCents,6000);
 const scanned:Batch={id:'scanned',name:'food',qty:1,unit:'pcs',storage:'Pantry',date:'',label:'Unknown',paid:60,original:null,currency:'AUD',store:'Coles',purchaseDate:'2027-01-05',receipt:s.foodExpenses![0].receipt};assert.throws(()=>purchaseGroceries(s,[scanned],[]),/already recorded/);
 assert(validWritableState(s));assert(!validWritableState({...s,foodExpenses:[...s.foodExpenses!,{...s.foodExpenses!.at(-1),id:'excess',paidCents:1}]}));
});
test('same whole pack across a calendar-year boundary is forecast once, unknown prices honest, dated advice equals weeks',()=>{
 const today='2026-12-29';let s=set(set(start(),'2026-12',10000),'2027-01',10000);
 const batch:Batch={id:'flour',name:'flour',qty:500,unit:'g',storage:'Pantry',date:'',label:'Unknown',paid:4,original:null,currency:'AUD',store:'Coles',purchaseDate:'2026-12-05',food:{category:'Pantry',tags:[],processing:'Shelf-stable',country:'AU',package:{kind:'bag',count:1,perPack:500,unit:'g'}}};
 s=purchaseGroceries(s,[batch],[]);s.batches=[];
 const recipe:Recipe={id:'test',name:'Test meal',region:'Australian',time:10,servings:1,ingredients:[{name:'flour',qty:250,unit:'g'}],steps:['Cook.'],emoji:''};
 const unknown:Recipe={...recipe,id:'unknown',ingredients:[{name:'Unknown ingredient',qty:1,unit:'pcs'}]};
 s.meals=[{id:'one',date:'2026-12-31',slot:'Dinner',recipeId:'test',servings:1},{id:'two',date:'2027-01-01',slot:'Dinner',recipeId:'test',servings:1},{id:'three',date:'2027-01-02',slot:'Lunch',recipeId:'unknown',servings:1}];
 const dec=monthlyFoodIntelligence(s,[recipe,unknown],'2026-12',today),jan=monthlyFoodIntelligence(s,[recipe,unknown],'2027-01',today);
 assert.equal(dec.knownPlannedCents,400);assert.equal(jan.knownPlannedCents,0);assert.equal(jan.unknownPlanned,1);assert.equal(jan.complete,false);assert.equal(dec.projectedKnownCents,800);
 const w=plannedWeekAdvice(s,[recipe,unknown],'2027-01-01',today),snap=weeklyPlanFinancials(s,[recipe,unknown],'2027-01-01',w.limit,today);assert.equal(snap.knownPlanned,4);assert.equal(snap.unknownPlanned,1);assert.equal(snap.knownPlanned*100,dec.knownPlannedCents+jan.knownPlannedCents);assert.equal(snap.complete,false);
 assert.equal(JSON.stringify(s.meals).includes('skip'),false);
});
test('budget advice does not erase necessary eligible meal suggestions when target exhausted',()=>{
 const today='2027-01-04';let s=set(start(),'2027-01',0);
 const history:Batch={id:'pack',name:'rice',qty:500,unit:'g',storage:'Pantry',date:'',label:'Unknown',paid:4,original:null,currency:'AUD',store:'Coles',purchaseDate:'2027-01-02',food:{category:'Pantry',tags:[],processing:'Shelf-stable',country:'AU',package:{kind:'bag',count:1,perPack:500,unit:'g'}}};
 s=purchaseGroceries(s,[history],[]);s.batches=[];
 const r:Recipe={id:'known',name:'Rice meal',servings:1,region:'Australian',time:10,ingredients:[{name:'rice',qty:250,unit:'g'}],steps:['Cook.'],emoji:''};
 const draft=createWeekDraft(s,[r],{date:today,servings:1,goal:'budget',budget:0,allowRepeats:true,slotOverrides:{known:['Breakfast','Lunch','Dinner']}},today);
 assert(draft.cells.some(c=>c.status==='suggested'));assert(draft.meals.every(m=>!m.intent));assert(draft.budget.knownTotal>0);assert(draft.notes.some(x=>x.includes('exceeds')));
});
test('v2 envelope is strict and public adapter protects version marker, size and scope',()=>{
 const s=set(start(),'2027-01'),scope='a'.repeat(64),stamp={toMillis:()=>1700000000123};
 assert(validState(s));assert(validWritableState(s));assert(!validWritableState({...s,version:1}));assert(!validWritableState({...s,monthlyGoals:[s.monthlyGoals![0],s.monthlyGoals![0]]}));
 const serialized=validatePublicWrite(s,1,scope,scope);
 assert.deepEqual(parsePublicRow({state:serialized,revision:2,updatedAt:stamp,schemaVersion:2}).state,s);
 assert.throws(()=>parsePublicRow({state:serialized,revision:2,updatedAt:stamp}));assert.throws(()=>parsePublicRow({state:serialized,revision:2,updatedAt:stamp,schemaVersion:1}));assert.throws(()=>validatePublicWrite(s,1,scope,'b'.repeat(64)));
 let large={...s,foodExpenses:[] as NonNullable<State['foodExpenses']>};
 for(let i=0;i<1800;i++)large.foodExpenses.push({id:'e'+i,date:'2027-01-01',kind:'other',merchant:'M'.repeat(120),description:'D'.repeat(200),paidCents:100,nonFoodCents:0});
 assert(validWritableState(large));assert.throws(()=>validatePublicWrite(large,1,scope,scope),{status:413});
 while(new TextEncoder().encode(JSON.stringify(large)).length>600000)large.foodExpenses.pop();
 assert.doesNotThrow(()=>validatePublicWrite(large,1,scope,scope));
});
