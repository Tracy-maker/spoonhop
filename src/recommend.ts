import {key,type State,type Recipe} from './model.ts';
import {companionSuggestions,type CompanionMode} from './companion.ts';
export type RecommendationMode='Cook what I have'|'Use it before you lose it'|'Taste the world';
// Shared score/eligibility and explanations. Only exploration diversifies the presentation.
export function recommend(s:State,recipes:Recipe[],servings:number,mode:RecommendationMode,limit=3){
 const modes:Record<RecommendationMode,CompanionMode>={'Cook what I have':'stock','Use it before you lose it':'fresh','Taste the world':'world'};
 const ranked=companionSuggestions(s,recipes,modes[mode],servings,undefined,recipes.length).map(x=>x.recipe);
 if(mode!=='Taste the world')return ranked.slice(0,limit);
 const chosen:Recipe[]=[],regions=new Set<string>();
 for(const r of ranked){const region=key(r.region.split(' · ')[0]);if(regions.has(region))continue;regions.add(region);chosen.push(r);if(chosen.length===limit)return chosen}
 for(const r of ranked)if(!chosen.includes(r)){chosen.push(r);if(chosen.length===limit)break}
 // General home-cooking recipes remain discoverable even without a cuisine label.
 if(chosen.length<limit){for(const x of companionSuggestions(s,recipes,'tonight',servings,undefined,recipes.length)){if(!chosen.includes(x.recipe))chosen.push(x.recipe);if(chosen.length===limit)break}}
 return chosen;
}
