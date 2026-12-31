/** External public catalogue artwork, enabled only after an independent
 * HTTPS origin and every content-addressed file have been verified.
 * The checked-in empty registry is intentional until hosting is authorised. */
import registry from './catalogue-art-registry.json' with {type:'json'};
import type {Recipe} from './model.ts';

type CloudArt={key:string;alt:string;sha256:string;bytes:number};
type RecipeArt=CloudArt&{signature:string};
export const reviewedCatalogueArt:Readonly<Record<string,CloudArt>>=Object.freeze(registry.assets);
const origin=registry.origin as string|null;
const validKey=(a:CloudArt)=>/^au\/[a-z0-9-]+\/[a-f0-9]{16}\.webp$/.test(a.key)&&/^[a-f0-9]{64}$/.test(a.sha256)&&a.key.endsWith('/'+a.sha256.slice(0,16)+'.webp')&&Number.isInteger(a.bytes)&&a.bytes>=12&&a.bytes<=1_000_000;
export function approvedCatalogueAsset(name:string){
 const a=Object.hasOwn(reviewedCatalogueArt,name)?reviewedCatalogueArt[name]:undefined;
 if(!origin||!a||!validKey(a))return undefined;
 return {path:('/catalogue-art/'+a.key) as `/catalogue-art/${string}.webp`,alt:a.alt,style:'semi-realistic-food' as const,source:'original-illustration' as const,reviewed:true as const};
}
const reviewedRecipeArt:Readonly<Record<string,RecipeArt>>=Object.freeze(registry.recipes||{});
const validRecipeKey=(id:string,a:RecipeArt)=>/^[a-z0-9-]+$/.test(id)&&a.key===`recipes/${id}/${a.sha256.slice(0,16)}.webp`&&/^[a-f0-9]{64}$/.test(a.sha256)&&Number.isInteger(a.bytes)&&a.bytes>=12&&a.bytes<=1_000_000&&typeof a.signature==='string';
/** A reviewed dish may represent only the exact original recipe, never an edited
 * or internally cloned/custom dish that happened to reuse its identifier. */
export function recipeArtSignature(r:Recipe){return JSON.stringify([r.id,r.name,r.ingredients.map(n=>[n.name,n.qty,n.unit]),r.steps])}
export function approvedRecipeAsset(r:Recipe){
 const a=Object.hasOwn(reviewedRecipeArt,r.id)?reviewedRecipeArt[r.id]:undefined;
 if(!origin||!a||r.quick||!validRecipeKey(r.id,a)||a.alt!==r.name||a.signature!==recipeArtSignature(r))return undefined;
 return {path:('/catalogue-art/'+a.key) as `/catalogue-art/${string}.webp`,alt:a.alt,style:'semi-realistic-food' as const,source:'original-illustration' as const,reviewed:true as const};
}
const hostedKeys=new Set([...Object.values(reviewedCatalogueArt).filter(validKey).map(a=>a.key),...Object.entries(reviewedRecipeArt).filter(([id,a])=>validRecipeKey(id,a)).map(([,a])=>a.key)]);
/** Never turn an arbitrary URL or a product-supplied string into a remote image. */
export function hostedCatalogueUrl(path:string):string|undefined{
 const key=path.startsWith('/catalogue-art/')?path.slice('/catalogue-art/'.length):'';
 return origin&&hostedKeys.has(key)?origin+'/'+key:undefined;
}
/** This integration does not authorise any R2 access. */
export function approvedCatalogueObject(_key:string){return false;}
