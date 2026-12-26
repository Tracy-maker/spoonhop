import {key,ownValue} from './model.ts';

/** A single registry for explicitly approved SpoonHop illustration assets.
 * No default stock photography, generic dish substitution, or unreviewed
 * generated images. Missing artwork is a normal, intentionally text-only state.
 * User-supplied photos/receipt images are handled independently by their flows.
 */
export type VisualAsset={path:`/art/${string}.webp`;alt:string;style:'semi-realistic-food';source:'original-illustration';reviewed:true};
export const visualLibrary:{ingredients:Record<string,VisualAsset>;dishes:Record<string,VisualAsset>;scenes:Record<string,VisualAsset>;processes:Record<string,VisualAsset>}={
 ingredients:{},dishes:{},scenes:{},processes:{}
};
const aliases:Record<string,string>={courgette:'zucchini',courgettes:'zucchini',zucchinis:'zucchini',西葫芦:'zucchini',aubergine:'eggplant',aubergines:'eggplant',eggplants:'eggplant',茄子:'eggplant',饺子:'dumplings',速冻饺子:'dumplings','frozen dumplings':'dumplings',馄饨:'wontons',汤圆:'tangyuan',馒头:'steamed bun',豆包:'red bean bun',包子:'baozi',花卷:'flower roll',烧卖:'siu mai',春卷:'spring roll',酸奶:'yogurt',奶酪:'cheese',黄油:'butter',奶油:'cream',饼干:'biscuit',巧克力:'chocolate',薯片:'chips',泡菜:'kimchi',咖啡:'coffee',茶:'tea',饮料:'soft drink',食用油:'cooking oil',方便面:'instant noodles'};
function approved(asset:VisualAsset|undefined,kind:string){return asset?.reviewed&&asset.style==='semi-realistic-food'&&asset.source==='original-illustration'&&asset.path.startsWith('/art/'+kind+'/')&&/^\/art\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(asset.path)?asset:undefined;}
export function ingredientIllustration(name:string,category?:string){const canonical=key(name);return approved(ownValue(visualLibrary.ingredients,ownValue(aliases,canonical)||canonical),'ingredients')||(category?approved(ownValue(visualLibrary.ingredients,'category:'+category.trim().toLowerCase()),'ingredients'):undefined)}
export function dishIllustration(id:string){return approved(ownValue(visualLibrary.dishes,id),'dishes')}
export function sceneIllustration(id:string){return approved(ownValue(visualLibrary.scenes,id),'scenes')}
export function processIllustration(id:string){return approved(ownValue(visualLibrary.processes,id),'processes')}
