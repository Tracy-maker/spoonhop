import {useState} from 'react';
import {assetUrl} from './buildInfo.ts';
import {ingredientIllustration,type VisualAsset} from './visualAssets.ts';
/** Render nothing if an illustration has not been approved or fails to load. */
export function FoodIllustration({asset,className='',decorative=false}:{asset:VisualAsset|undefined;className?:string;decorative?:boolean}){const [failed,setFailed]=useState<string>();return asset&&failed!==asset.path?<img className={className} src={assetUrl(asset.path)} alt={decorative?'':asset.alt} loading="lazy" decoding="async" onError={()=>setFailed(asset.path)}/>:null;}
export function IngredientIllustration({name,category,className=''}:{name:string;category?:string;className?:string}){return <FoodIllustration asset={ingredientIllustration(name,category)} className={className} decorative/>}
