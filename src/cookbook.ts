import type {Recipe} from './model.ts';
/** Categories are derived from the actual bundled and user recipes, not a country whitelist.
 * Keep precise recipe region identities intact. Only the catalogue filter is grouped. */
export function cuisineGroup(region:string){return region.split(' · ')[0].trim().replace(/-inspired$/i,'')||'Unclassified'}
export function cookbookGroups(recipes:Recipe[]){const groups=new Map<string,number>();for(const r of recipes){if(r.quick)continue;const c=cuisineGroup(r.region);groups.set(c,(groups.get(c)||0)+1)}return [...groups].sort(([a],[b])=>a.localeCompare(b))}
export function matchesCuisine(r:Recipe,choice:string){if(!choice||choice==='Any cuisine')return true;if(choice.startsWith('group:'))return cuisineGroup(r.region)===choice.slice(6);return r.region.toLowerCase().includes(choice.toLowerCase())}
