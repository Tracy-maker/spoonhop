/** New grocery illustrations live in separate cloud object storage, not /public.
 * Only an actually uploaded, visually reviewed asset with a versioned key may be enabled.
 * Empty by design until originals and the authorised object storage are available.
 */
type CloudArt={key:string;alt:string;sha256:string};
export const reviewedCatalogueArt:Readonly<Record<string,CloudArt>>=Object.freeze({});
export function approvedCatalogueAsset(name:string){
 const a=Object.hasOwn(reviewedCatalogueArt,name)?reviewedCatalogueArt[name]:undefined;
 if(!a||!/^au\/[a-z0-9-]+\/[a-f0-9]{16}\.webp$/.test(a.key)||!/^([a-f0-9]{64})$/.test(a.sha256)||!a.key.endsWith('/'+a.sha256.slice(0,16)+'.webp'))return undefined;
 return {path:('/catalogue-art/'+a.key) as `/catalogue-art/${string}.webp`,alt:a.alt,style:'semi-realistic-food' as const,source:'original-illustration' as const,reviewed:true as const};
}
export function approvedCatalogueObject(key:string){
 return Object.keys(reviewedCatalogueArt).some(name=>approvedCatalogueAsset(name)?.path==='/catalogue-art/'+key);
}
