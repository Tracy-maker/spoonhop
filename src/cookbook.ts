import type {Recipe} from './model.ts';
/** Categories are derived from the actual bundled and user recipes, not a country whitelist.
 * Keep precise recipe region identities intact. Only the catalogue filter is grouped. */
export function cuisineGroup(region:string){return region.split(' · ')[0].trim().replace(/-inspired$/i,'')||'Unclassified'}
export function cookbookGroups(recipes:Recipe[]){const groups=new Map<string,number>();for(const r of recipes){if(r.quick)continue;const c=cuisineGroup(r.region);groups.set(c,(groups.get(c)||0)+1)}return [...groups].sort(([a],[b])=>a.localeCompare(b))}
export function matchesCuisine(r:Recipe,choice:string){if(!choice||choice==='Any cuisine')return true;if(choice.startsWith('family:'))return cuisineFamily(r.region)===choice.slice(7);if(choice.startsWith('group:'))return cuisineGroup(r.region)===choice.slice(6);return r.region.toLowerCase().includes(choice.toLowerCase())}
/** Broad cuisine choices for quick browsing; keep fine-grained region labels
 * and the original group filter available under regional styles. */
export const cuisineFamilies=['Chinese','Indian','Japanese & Korean','Southeast Asian','Western','Middle Eastern & African','Latin American & Caribbean','Everyday & other'] as const;
export function cuisineFamily(region:string):typeof cuisineFamilies[number]{
 const group=cuisineGroup(region);
 if(group==='Chinese')return 'Chinese';
 if(group==='Indian')return 'Indian';
 if(['Japanese','Korean'].includes(group))return 'Japanese & Korean';
 if(['Thai','Vietnamese','Indonesian','Singaporean','Filipino','Malaysian'].includes(group))return 'Southeast Asian';
 if(['Australian','American','Italian','French','German','Greek','Spanish','Portuguese','British','European'].includes(group))return 'Western';
 if(['Middle Eastern','North African','East African','West African','Moroccan','Turkish','Lebanese'].includes(group))return 'Middle Eastern & African';
 if(['Mexican','Brazilian','Peruvian','Caribbean'].includes(group))return 'Latin American & Caribbean';
 return 'Everyday & other';
}
export function familyCounts(recipes:Recipe[]){return cuisineFamilies.map(f=>[f,recipes.filter(r=>!r.quick&&cuisineFamily(r.region)===f).length] as const).filter(([,n])=>n>0)}
