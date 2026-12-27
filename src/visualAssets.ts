import {key,ownValue} from './model.ts';

/** A single registry for explicitly approved SpoonHop illustration assets.
 * No default stock photography, generic dish substitution, or unreviewed
 * generated images. Missing artwork is a normal, intentionally text-only state.
 * User-supplied photos/receipt images are handled independently by their flows.
 */
export type VisualAsset={path:`/art/${string}.webp`;alt:string;style:'semi-realistic-food';source:'original-illustration';reviewed:true};
function asset(kind:string,id:string):VisualAsset{return {path:`/art/${kind}/${id}.webp`,alt:id.replace(/-/g,' '),style:'semi-realistic-food',source:'original-illustration',reviewed:true}}
export const visualLibrary:{ingredients:Record<string,VisualAsset>;dishes:Record<string,VisualAsset>;scenes:Record<string,VisualAsset>;processes:Record<string,VisualAsset>}={

 ingredients:{"egg":asset('ingredients','egg'),"apple":asset('ingredients','apple'),"banana":asset('ingredients','banana'),"milk":asset('ingredients','milk'),"broccoli":asset('ingredients','broccoli'),"carrot":asset('ingredients','carrot'),"tomato":asset('ingredients','tomato'),"yogurt":asset('ingredients','yogurt'),'potato':asset('ingredients','potato'),'onion':asset('ingredients','onion'),'garlic':asset('ingredients','garlic'),'rice':asset('ingredients','rice'),'bread':asset('ingredients','bread'),'cheese':asset('ingredients','cheese'),'chicken':asset('ingredients','chicken'),'beef':asset('ingredients','beef'),'pork':asset('ingredients','pork'),'tofu':asset('ingredients','tofu'),'dumplings':asset('ingredients','dumplings'),'steamed bun':asset('ingredients','steamed-bun'),"butter":asset('ingredients','butter'),"wontons":asset('ingredients','wontons'),"tangyuan":asset('ingredients','tangyuan'),"red bean bun":asset('ingredients','red-bean-bun'),"baozi":asset('ingredients','baozi'),"marinated chicken wings":asset('ingredients','marinated-chicken-wings'),"chicken nuggets":asset('ingredients','chicken-nuggets'),"frozen pizza":asset('ingredients','frozen-pizza'),"cream":asset('ingredients','cream'),"biscuit":asset('ingredients','biscuit'),"canned fish":asset('ingredients','canned-fish'),"kimchi":asset('ingredients','kimchi')},
 dishes:{"ch-egg":asset('dishes','ch-egg'),"jp":asset('dishes','jp'),"th":asset('dishes','th'),"it":asset('dishes','it'),"global":asset('dishes','global'),"kr":asset('dishes','kr')},
 scenes:{"kitchen-counter":asset('scenes','kitchen-counter'),"fridge-interior":asset('scenes','fridge-interior'),"freezer-interior":asset('scenes','freezer-interior'),"pantry-cabinet":asset('scenes','pantry-cabinet'),"fridge-door":asset('scenes','fridge-door'),"freezer-door":asset('scenes','freezer-door'),"pantry-door":asset('scenes','pantry-door'),"food-passport-cover":asset('scenes','food-passport-cover')},
 processes:{'beat-eggs':asset('processes','beat-eggs'),'wash-produce':asset('processes','wash-produce'),'chop-vegetables':asset('processes','chop-vegetables'),'saute-vegetables':asset('processes','saute-vegetables'),'boil':asset('processes','boil'),'pan-fry':asset('processes','pan-fry'),'steam':asset('processes','steam'),'simmer':asset('processes','simmer'),'bake':asset('processes','bake'),'roast':asset('processes','roast')}

};
const aliases:Record<string,string>={courgette:'zucchini',courgettes:'zucchini',zucchinis:'zucchini',西葫芦:'zucchini',aubergine:'eggplant',aubergines:'eggplant',eggplants:'eggplant',茄子:'eggplant',饺子:'dumplings',速冻饺子:'dumplings','frozen dumplings':'dumplings',馄饨:'wontons',汤圆:'tangyuan',馒头:'steamed bun',豆包:'red bean bun',包子:'baozi',花卷:'flower roll',烧卖:'siu mai',春卷:'spring roll',酸奶:'yogurt',奶酪:'cheese',黄油:'butter',奶油:'cream',饼干:'biscuit',巧克力:'chocolate',薯片:'chips',泡菜:'kimchi',咖啡:'coffee',茶:'tea',饮料:'soft drink',食用油:'cooking oil',方便面:'instant noodles'};
function approved(asset:VisualAsset|undefined,kind:string){return asset?.reviewed&&asset.style==='semi-realistic-food'&&asset.source==='original-illustration'&&asset.path.startsWith('/art/'+kind+'/')&&/^\/art\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(asset.path)?asset:undefined;}
export function ingredientIllustration(name:string,category?:string){const canonical=key(name);return approved(ownValue(visualLibrary.ingredients,ownValue(aliases,canonical)||canonical),'ingredients')||(category?approved(ownValue(visualLibrary.ingredients,'category:'+category.trim().toLowerCase()),'ingredients'):undefined)}
export function dishIllustration(id:string){return approved(ownValue(visualLibrary.dishes,id),'dishes')}
export function sceneIllustration(id:string){return approved(ownValue(visualLibrary.scenes,id),'scenes')}
export function processIllustration(id:string){return approved(ownValue(visualLibrary.processes,id),'processes')}

const tabletopLibrary:Record<string,VisualAsset>={'ch-egg':asset('tabletop','ch-egg'),'jp':asset('tabletop','jp'),'th':asset('tabletop','th'),'it':asset('tabletop','it'),'global':asset('tabletop','global'),'kr':asset('tabletop','kr')};
export function tabletopIllustration(id:string){return approved(ownValue(tabletopLibrary,id),'tabletop')}
