import {key} from './model.ts';

/** A single registry for explicitly approved SpoonHop illustration assets.
 * No default stock photography, generic dish substitution, or unreviewed
 * generated images. Missing artwork is a normal, intentionally text-only state.
 * User-supplied photos/receipt images are handled independently by their flows.
 */
export type VisualAsset={path:`/art/${string}.webp`;alt:string;style:'semi-realistic-food';source:'original-illustration';reviewed:true};
export const visualLibrary:{ingredients:Record<string,VisualAsset>;dishes:Record<string,VisualAsset>;scenes:Record<string,VisualAsset>;processes:Record<string,VisualAsset>}={
 ingredients:{},dishes:{},scenes:{},processes:{}
};
const aliases:Record<string,string>={courgette:'zucchini',courgettes:'zucchini',zucchinis:'zucchini',西葫芦:'zucchini',aubergine:'eggplant',aubergines:'eggplant',eggplants:'eggplant',茄子:'eggplant'};
function approved(asset:VisualAsset|undefined,kind:string){return asset?.reviewed&&asset.style==='semi-realistic-food'&&asset.source==='original-illustration'&&asset.path.startsWith('/art/'+kind+'/')&&/^\/art\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(asset.path)?asset:undefined;}
export function ingredientIllustration(name:string){const canonical=key(name);return approved(visualLibrary.ingredients[aliases[canonical]||canonical],'ingredients')}
export function dishIllustration(id:string){return approved(visualLibrary.dishes[id],'dishes')}
export function sceneIllustration(id:string){return approved(visualLibrary.scenes[id],'scenes')}
export function processIllustration(id:string){return approved(visualLibrary.processes[id],'processes')}
