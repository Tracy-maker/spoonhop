import {initial,addBatch,dayOffset,type State,type Batch,type Recipe} from '../../src/model.ts';
import {recipes} from '../../src/recipes.ts';
import {scaled} from '../../src/model.ts';
let s=initial(), index=0;
s.settings={...s.settings,country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2};
function add(name:string,qty:number,unit:Batch['unit'],date='',storage:Batch['storage']='Fridge'){s=addBatch(s,{id:'today-qa-'+(++index),name,qty,unit,storage,date,label:date?'Best before':'Unknown',paid:null,original:null,currency:'AUD',store:'Isolated test',purchaseDate:dayOffset(-2)})}
const mode=process.argv[2];
if(mode==='tabletop'){
 for(const n of scaled(recipes.find(r=>r.id==='ch-egg')!,2))add(n.name,n.qty,n.unit,n.name==='tomato'?dayOffset(1):'');
 add('broccoli',1,'pcs',dayOffset(2));s.favorites=['ch-egg'];
}else if(mode==='editorial'){
 add('frozen dumplings',2,'pack',dayOffset(1),'Freezer');
 const r:Recipe={id:'qa-frozen-dumpling',name:'Pan-fried dumplings',region:'Chinese',emoji:'',time:12,servings:2,ingredients:[{name:'frozen dumplings',qty:1,unit:'pack'}],steps:['Pan-fry dumplings according to the package instructions.']};s.customRecipes=[r];s.favorites=[r.id];
}else if(mode==='text'){
 add('unillustrated test food',2,'pcs',dayOffset(1));const r:Recipe={id:'qa-no-image',name:'A very long family recipe title with ingredients from our kitchen for a busy evening',region:'Custom',emoji:'',time:18,servings:2,ingredients:[{name:'unillustrated test food',qty:1,unit:'pcs'}],steps:['Prepare according to your confirmed recipe.']};s.customRecipes=[r];s.favorites=[r.id];
}
console.log(JSON.stringify(s));
