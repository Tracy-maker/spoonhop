import {initial,addBatch,type Batch,type Log,type Recipe,type State} from '../../src/model.ts';
import type {WeekPreferences} from '../../src/weeklyPlanner.ts';
import {recipes} from '../../src/recipes.ts';
export const decisionToday='2030-01-07';
const kitchen=():State=>({...initial(),settings:{...initial().settings,country:'Australia',city:'Melbourne',currency:'AUD',household:2,groceryBudget:{currency:'AUD',amount:500},weeklyGroceryBudget:{currency:'AUD',amount:100}}});
const stock=(id:string,name:string,qty:number,unit:Batch['unit'],date='',label:Batch['label']='Unknown'):Batch=>({id,name,qty,unit,date,label,storage:'Fridge',paid:null,original:null,currency:'AUD',store:'Synthetic fixture',purchaseDate:'2030-01-05'});
const pantry=():State=>{
 let s=kitchen();
 for(const b of [stock('eggs','egg',6,'pcs','2030-01-09','Use by'),stock('oats','oats',800,'g'),stock('milk','milk',1000,'ml','2030-01-10','Use by'),stock('apple','apple',500,'g'),stock('spinach','spinach',400,'g','2030-01-08','Best before'),stock('rice','rice',800,'g'),stock('tomato','tomato',500,'g'),stock('chicken','chicken',400,'g','2030-01-08','Use by'),stock('tofu','tofu',400,'g','2030-01-07','Use by'),stock('onion','onion',350,'g'),stock('expired','chicken',2000,'g','2030-01-06','Use by'),stock('quality','milk',2000,'ml','2030-01-06','Best before')])s=addBatch(s,b);
 const unpurchasedPrevious=s.logs.map(row=>({...row,amount:undefined===row.amount?null:row.amount}));
 const purchase=(name:string,quantity:number,unit:Batch['unit'],amount:number):Log=>({id:'history-'+name,date:'2030-01-01',type:'Purchase',name,amount,currency:'AUD',store:'Synthetic fixture',items:[{name,qty:quantity,unit}],food:{country:'AU',category:'Fixture',tags:[],processing:'Fresh / raw',package:{kind:'pack',count:1,perPack:quantity,unit}}});
 // Deliberately incomplete price coverage. All prices are made-up fixture inputs,
 // not Australian retailer quotations or current market data.
 return {...s,logs:[...unpurchasedPrevious,purchase('egg',12,'pcs',6),purchase('rice',1000,'g',4),purchase('oats',1000,'g',3),purchase('milk',1000,'ml',2),purchase('chicken',500,'g',8),purchase('tofu',400,'g',4),purchase('tomato',500,'g',3),purchase('onion',500,'g',2)],meals:[{id:'locked',date:'2030-01-07',slot:'Breakfast',recipeId:'au-eggs',servings:2,locked:true},{id:'done',date:'2030-01-07',slot:'Lunch',recipeId:'jp',servings:2,completedAt:decisionToday},{id:'rest',date:'2030-01-09',slot:'Dinner',recipeId:'',servings:2,intent:'dine-out'}]};
};
const eggRecipe=(id:string,count:number):Recipe=>({id,name:id,region:'Australian',time:10,servings:1,ingredients:[{name:'egg',qty:count,unit:'pcs'}],steps:['Cook until set.'],emoji:''});
export type DecisionFixture={name:string;state:State;recipes:Recipe[];prefs:WeekPreferences};
export function decisionHouseholds():DecisionFixture[]{
 const s=pantry();const opts:WeekPreferences={date:decisionToday,servings:2,goal:'balanced',budget:100,allowRepeats:false,replaceUnlocked:true};
 const small={...kitchen(),batches:[stock('six','egg',6,'pcs','2030-01-13','Use by')]};
 return [
  {name:'mixed pantry, incomplete prices',state:s,recipes,prefs:opts},
  {name:'budget constrained family',state:{...s,settings:{...s.settings,household:3}},recipes,prefs:{...opts,goal:'budget',servings:3,budget:50}},
  {name:'empty household',state:kitchen(),recipes,prefs:{...opts,goal:'balanced'}},
  {name:'six-egg competition',state:small,recipes:[eggRecipe('a',2),eggRecipe('b',3),eggRecipe('c',2)],prefs:{...opts,servings:1,goal:'inventory',slotOverrides:{a:['Breakfast'],b:['Lunch'],c:['Dinner']}}},
  {name:'explicit allergy review required',state:{...s,settings:{...s.settings,allergens:'egg'}},recipes,prefs:opts}
 ];
}
