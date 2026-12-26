import {useEffect,useState,type ReactNode} from 'react';
import {Sunrise,Sun,Sunset,MoonStar} from 'lucide-react';
import {chinese} from './i18n.ts';
import type {State} from './model.ts';
import {sceneIllustration} from './visualAssets.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
const lights={dawn:{icon:Sunrise,en:'Morning light',zh:'晨光'},day:{icon:Sun,en:'Daylight',zh:'日间'},dusk:{icon:Sunset,en:'Golden hour',zh:'黄昏'},night:{icon:MoonStar,en:'Evening light',zh:'夜色'}};
function lightForHour(hour:number):keyof typeof lights{return hour>=5&&hour<9?'dawn':hour>=9&&hour<17?'day':hour>=17&&hour<20?'dusk':'night'}
/** The existing real meal recommendation, inventory attention and shopping tasks occupy one worktop.
 * No duplicated navigation map or substitute food images. */
export function LivingKitchen({state,children}:{state:State;children:ReactNode}){
 const zh=chinese(state.settings.language),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const update=()=>setNow(new Date());const id=window.setInterval(update,60_000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',update)}},[]);
 const light=lightForHour(now.getHours()),info=lights[light],Icon=info.icon;
 const asset=sceneIllustration('kitchen-counter');
 return <section className="studio-worktop" data-light={light} aria-label={zh?'厨房工作台':'Kitchen studio'}>
 {asset&&<FoodIllustration asset={asset} decorative/>}
 <header className="studio-worktop-heading">{zh?'厨房工作台':'THE KITCHEN STUDIO'}<span><Icon size={16} aria-hidden="true"/>{zh?info.zh:info.en}</span></header>
 {children}</section>
}
