// Synthetic acceptance fixture only. Never bundled into the real kitchen or published as actual user data.
import {initial,addBatch,localDate,dayOffset,scaled} from '../../src/model.ts';
import {recipes} from '../../src/recipes.ts';
import {putMeal,addManualShopping,finishMeal} from '../../src/business.ts';
import {emptyFood} from '../../src/food.ts';
import {validWritableState} from '../../src/model.ts';
let s=initial();s.settings={...s.settings,country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2};s.demo=true;
let index=0;function add(name,qty,unit,paid,storage='Fridge',label='Unknown',date='',food){s=addBatch(s,{id:'visual-qa-'+(++index),name,qty,unit,storage,date,label,paid,original:null,currency:'AUD',store:'Synthetic QA fixture',purchaseDate:dayOffset(-3),...(food?{food}:{})} as any)}
// Actual business functions create real fixture purchase and cook records, not a static screenshot overlay.
for(const id of ['jp','mx','cn-tofu']){const r=recipes.find(r=>r.id===id)!;for(const n of scaled(r,2))add(n.name,n.qty,n.unit,n.name==='egg'?null:2);s=finishMeal(s,r,scaled(r,2),0,'visual-cook-'+id,2,recipes);}
add('egg',6,'pcs',null);add('cheese',1,'pack',5);add('milk',1,'L',3.8,'Fridge','Best before',dayOffset(2));add('yogurt',2,'pcs',4.5);add('tomato',4,'pcs',2,'Fridge','Best before',dayOffset(1));add('broccoli',1,'pcs',4.4,'Fridge','Best before',dayOffset(1));add('carrot',3,'pcs',1.5);add('kimchi',1,'pack',6);
add('Frozen dumplings',2,'pack',12,'Freezer','Unknown','',{...emptyFood('AU'),category:'Frozen foods',processing:'Frozen / unprepared',packLabel:'500 g / pack',preparation:{method:'Pan / other',instructions:'Pan-fry according to the confirmed package directions. Check the product label and cook as directed.',confirmed:true}});
add('rice',600,'g',4,'Pantry');
const demoDumpling={id:'fixture-dumpling-recipe',name:'Pan-fried dumplings',region:'Chinese',emoji:'',time:12,servings:2,ingredients:[{name:'Frozen dumplings',qty:1,unit:'pack' as const}],steps:['Check the actual package instructions.','Pan-fry the dumplings according to the package directions.','Continue cooking according to the directions.','Serve when cooked as instructed.']};s={...s,customRecipes:[demoDumpling]};const fullRecipes=[...recipes,demoDumpling];
for(const [slot,id] of [['Breakfast','ch-egg'],['Lunch','th'],['Dinner','fixture-dumpling-recipe']])s=putMeal(s,{id:'visual-'+slot,date:localDate(),slot:slot as any,recipeId:id,servings:2},fullRecipes)
for(const [name,qty,unit] of [['milk',1,'L'],['broccoli',1,'pcs'],['egg',6,'pcs']])s=addManualShopping(s,{name:name as string,qty:qty as number,unit:unit as any},fullRecipes);
if(!validWritableState(s))throw Error('Invalid isolated visual fixture');
console.log(JSON.stringify(s));
