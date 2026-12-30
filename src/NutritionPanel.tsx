import {chinese,recipeSteps} from './i18n.ts';
import {afcdSource,nutritionEstimate,recipeIngredientSignals,nutrientUnits,type FoodGroup} from './nutrition.ts';
import {reviewedDefinition} from './reviewedRecipes.ts';
import type {Recipe,Meal} from './model.ts';
type Lang={language:string};
const signalsZh:Record<string,string>={oats:'燕麦',milk:'乳类',egg:'蛋',soy:'大豆',wheat:'小麦','wheat (check label)':'小麦（核对标签）',peanut:'花生',fish:'鱼类',barley:'大麦',almond:'杏仁',walnut:'核桃','tree nuts':'树坚果',sesame:'芝麻',crustacean:'甲壳类'};
const groups:Record<FoodGroup,[string,string]>={vegetables:['Vegetables','蔬菜'],fruit:['Fruit','水果'],grains:['Grains','谷物'],protein:['Protein foods','蛋白质类食物'],dairy:['Dairy','乳制品'],other:['Other','其他']};
export function NutritionSources({language}:Lang){
 const zh=chinese(language);
 return <details className="note"><summary>{afcdSource.author}</summary><p>{afcdSource.title}. {zh?'筛选并转换为小型离线数据集；不代表机构认可。':'Subset adapted for offline recipe estimates; no endorsement implied.'} <a href={afcdSource.source} target="_blank" rel="noreferrer">{zh?'官方数据':'Official data'}</a> · <a href='./afcd-notice.txt' target='_blank' rel='noreferrer'>{zh?'完整数据鸣谢及限制':'Full data attribution and limits'}</a> · <a href={afcdSource.licence} target="_blank" rel="noreferrer">{zh?'数据使用许可':'Data User Licence'}</a></p><p>{zh?'数据基于澳洲食品，不一定适用于其他国家；品牌、批次、处理方式及烹调都会造成差异。':'Australian food data may not apply outside Australia. Nutrient values vary by sample, brand, processing and season.'}</p><a href={afcdSource.guide} target="_blank" rel="noreferrer">{zh?'澳大利亚健康饮食指南：五类食物':'Australian Guide to Healthy Eating: five food groups'}</a></details>;
}
export function RecipeNutrition({recipe,servings,language}:{recipe:Recipe;servings:number;language:string}){
 const zh=chinese(language),n=nutritionEstimate(recipe,servings),signals=recipeIngredientSignals(recipe);
 const labels={energyKJ:zh?'能量':'Energy',proteinG:zh?'蛋白质':'Protein',fatG:zh?'脂肪':'Fat',carbsG:zh?'可利用碳水':'Available carbohydrates',fibreG:zh?'膳食纤维':'Fibre',sugarsG:zh?'总糖':'Total sugars',sodiumMg:zh?'钠':'Sodium'};
 return <details className="calm-disclosure nutrition-panel"><summary>{zh?'营养估算与配料说明':'Nutrition estimate & ingredient notes'}</summary>{n?<><p>{zh?'每份约值；按食谱指定的可食称重食材计算，不是成品检测。购买重量与可食重量可能不同；请按实际使用量记录。':'Approximate per serving, using specified weighed edible ingredients, not an analysis of the cooked dish. Purchased weight can differ from edible weight; confirm actual use separately.'}</p>
 <div className="nutrition-values">{Object.entries(n.perServing).map(([k,v])=><div className="line" key={k}><span>{labels[k as keyof typeof labels]}</span><b>{v===null?(zh?'未知':'Unknown'):Math.round(v*(k==='energyKJ'||k==='sodiumMg'?1:10))/(k==='energyKJ'||k==='sodiumMg'?1:10)+' '+nutrientUnits[k as keyof typeof nutrientUnits]}</b></div>)}</div>
 {!n.complete&&<p className="note">{zh?'部分营养数据缺失，未知不等于零。':'Some nutrient values are missing; unknown does not mean zero.'}</p>}
 <p><strong>{zh?'食物类别（不代表标准份数）：':'Food groups present (not standard serves):'}</strong> {n.groups.map(g=>groups[g][zh?1:0]).join(' · ')}</p>
 <p><strong>{zh?'配料提示：':'Ingredient signals:'}</strong> {signals?.length?signals.map(x=>zh?signalsZh[x]||x:x).join(', '):(zh?'未列出常见信号，仍须核对。':'No common signal listed; still check all labels.')}</p>
 <details><summary>{zh?'查看用于计算的实际食材形式及数据编号':'See exact reference food forms & IDs'}</summary>{n.items.map((i,j)=><p key={j}><small>{i.reference.description} · {i.reference.key} · {i.quantity*servings/recipe.servings} {i.reference.basis} · {i.reference.analysedPortion}</small></p>)}</details>
 </>:<p className="note">{zh?'缺少可靠的食材形式、重量或完整配料，暂不提供营养数值。':'Nutrition unavailable: the ingredient form, weight or recipe completeness is not verified.'}</p>}
 <p>{zh?'请核对每种食材的包装和交叉接触风险。营养与配料提示不能保证过敏原安全，不能代替专业饮食或医疗建议。':'Check ingredient labels and cross-contact risk every time. These estimates and ingredient signals are not an allergy-safety guarantee or personalised medical/dietary advice.'} <a href={afcdSource.allergenSource} target="_blank" rel="noreferrer">{zh?'过敏原标签':'Allergen labelling'}</a></p><NutritionSources language={language}/></details>;
}
export function ReviewedRecipeSteps({recipe,language}:{recipe:Recipe;language:string}){
 if(!reviewedDefinition(recipe))return null;
 return <details className="calm-disclosure"><summary>{chinese(language)?'烹饪步骤':'Cooking method'}</summary><ol>{recipeSteps(language,recipe).map((step,index)=><li key={index}>{step}</li>)}</ol></details>
}
export function WeeklyVariety({meals,recipes,language}:{meals:Meal[];recipes:Recipe[];language:string}){
 const zh=chinese(language),days=[...new Set(meals.map(m=>m.date))].sort();
 const rows=meals.filter(m=>!m.intent),mapped=rows.filter(m=>recipes.some(r=>r.id===m.recipeId&&nutritionEstimate(r)));
 return <details className="calm-disclosure"><summary>{zh?'食物多样性 · 一般参考':'Food-group variety · general guidance'}</summary><p>{mapped.length}/{rows.length} {zh?'安排的菜谱具有可估算数据；其余不计入。':'recipe meals have reviewed ingredient estimate data; other meals are not counted.'}</p>{days.map(date=>{const all=rows.filter(m=>m.date===date),estimates=all.map(m=>{const r=recipes.find(r=>r.id===m.recipeId);return r?nutritionEstimate(r):null});const known=[...new Set(estimates.flatMap(x=>x?.groups||[]))];return <p key={date}><strong>{date}</strong> · {known.length?known.map(g=>groups[g][zh?1:0]).join(', '):(zh?'暂无可靠类别':'No reviewed groups yet')} <small>({estimates.filter(Boolean).length}/{all.length})</small></p>})}<p>{zh?'不同食物类别可分布在一天内；类别出现不代表足量或营养均衡，不提供个人营养目标。':'Different food groups can be enjoyed across a day, not necessarily at every meal. Presence is not a measure of sufficient quantities or nutritional adequacy.'}</p><NutritionSources language={language}/></details>;
}
