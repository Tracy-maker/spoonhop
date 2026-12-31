import {useEffect,useState,type ReactNode} from 'react';
import {Refrigerator,CookingPot} from 'lucide-react';
import {chinese} from './i18n.ts';
import type {State,Recipe} from './model.ts';
import {sceneIllustration,recipeTabletopIllustration} from './visualAssets.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
function lightForHour(hour:number){return hour>=5&&hour<9?'dawn':hour>=9&&hour<17?'day':hour>=17&&hour<20?'dusk':'night'}
export function LivingKitchen({state,children,onFridge,onCook,featured,onFeatured}:{state:State;children:ReactNode;onFridge:()=>void;onCook:()=>void;featured?:Recipe;onFeatured?:()=>void}){
 const zh=chinese(state.settings.language),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const update=()=>setNow(new Date());const id=window.setInterval(update,60_000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',update)}},[]);
 const asset=sceneIllustration('kitchen-counter'),tabletop=featured?recipeTabletopIllustration(featured):undefined;
 return <section className="living-kitchen" aria-label={zh?'生活厨房':'Living kitchen'}>
  {asset&&<div className="living-kitchen-scene" data-light={lightForHour(now.getHours())}>
   <FoodIllustration asset={asset} decorative className="living-kitchen-art"/>
   <span className="living-light" aria-hidden="true"/>{tabletop&&onFeatured&&<button className="living-counter-dish" type="button" onClick={onFeatured} aria-label={zh?'查看推荐菜品':'View recommended dish'}><FoodIllustration asset={tabletop} decorative/></button>}
   <button className="living-hotspot fridge-hotspot" type="button" onClick={onFridge}><Refrigerator size={18}/>{zh?'冰箱':'Fridge'} ›</button>
   <button className="living-hotspot cook-hotspot" type="button" onClick={onCook}><CookingPot size={18}/>{zh?'烹饪':'Cook'} ›</button>
  </div>}
  {children}
 </section>
}
