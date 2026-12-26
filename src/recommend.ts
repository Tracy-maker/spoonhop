import {estimatedCost,key,match,scaled,dayOffset,type State,type Recipe} from './model.ts';
export type RecommendationMode='Cook what I have'|'Use it before you lose it'|'Taste the world';
export function recommend(s:State,recipes:Recipe[],servings:number,mode:RecommendationMode,limit=3){
 const avoid=s.settings.allergens.split(',').map(key).filter(Boolean);
 const cuisine=s.settings.cuisine==='Custom cuisine'?s.settings.customCuisine:s.settings.cuisine;
 const recent=new Set(s.logs.filter(l=>l.type==='Cook'&&l.date>=dayOffset(-7)).map(l=>l.name));
 const ranked=recipes.filter(r=>!r.quick&&r.ingredients.length&&!r.ingredients.some(n=>avoid.includes(key(n.name)))).map(r=>{
  const m=match(s.batches,r,servings),cost=estimatedCost(s.batches,scaled(r,servings)),preferred=cuisine!=='Any cuisine'&&cuisine&&r.region.toLowerCase().includes(cuisine.toLowerCase());
  const knownCost=!cost.unknown&&Object.keys(cost.totals).length===1?cost.totals[s.settings.currency]:undefined;
  const score=m.available/m.total*100-m.missing.length*5-r.time*.15+(preferred?8:0)+(s.favorites.includes(r.id)?4:0)-(recent.has(r.name)?20:0)+(knownCost===undefined?0:Math.max(0,5-knownCost*.2))+(mode==='Use it before you lose it'?m.urgency*30:0);
  return {r,m,score};
 }).filter(x=>mode==='Cook what I have'?!x.m.missing.length:mode==='Use it before you lose it'?x.m.urgency>0:true).sort((a,b)=>b.score-a.score||a.r.name.localeCompare(b.r.name));
 if(mode!=='Taste the world')return ranked.slice(0,limit).map(x=>x.r);
 const chosen:Recipe[]=[],regions=new Set<string>();
 for(const x of ranked){const region=x.r.region.split(' · ')[0];if(regions.has(region))continue;regions.add(region);chosen.push(x.r);if(chosen.length===limit)return chosen}
 for(const x of ranked)if(!chosen.includes(x.r)){chosen.push(x.r);if(chosen.length===limit)break}
 return chosen;
}
