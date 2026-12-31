import {useState} from 'react';
import {assetUrl} from './buildInfo.ts';
import {hostedCatalogueUrl} from './catalogueArt.ts';
import {ingredientIllustration,type VisualAsset} from './visualAssets.ts';
/** Render nothing if an illustration has not been approved or fails to load. */
export function FoodIllustration({asset,className='',decorative=false}:{asset:VisualAsset|undefined;className?:string;decorative?:boolean}){
 const [failed,setFailed]=useState<string>();
 const remote=asset&&hostedCatalogueUrl(asset.path);
 const src=asset&&(remote||assetUrl(asset.path));
 return asset&&src&&failed!==src?<img className={className} src={src} alt={decorative?'':asset.alt} loading="lazy" decoding="async" {...(remote?{crossOrigin:'anonymous' as const,referrerPolicy:'no-referrer' as const}:{})} onError={()=>setFailed(src)}/>:null;
}
export function IngredientIllustration({name,category,className=''}:{name:string;category?:string;className?:string}){return <FoodIllustration asset={ingredientIllustration(name,category)} className={className} decorative/>}
