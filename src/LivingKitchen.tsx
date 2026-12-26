import {useEffect,useState} from 'react';
import {Refrigerator,Utensils,ChefHat,ShoppingBasket,BookOpen,Sunrise,Sun,Sunset,MoonStar,ArrowUpRight} from 'lucide-react';
import {expired,soon,localDate,type State} from './model.ts';
import {chinese} from './i18n.ts';
import './immersive-scene.css';
import {sceneIllustration} from './visualAssets.ts';
import {FoodIllustration} from './FoodIllustration.tsx';

type Room='Fridge'|'Plan'|'Cook'|'Kitchen';
type Atmosphere='dawn'|'day'|'dusk'|'night';
const lightForHour=(hour:number):Atmosphere=>hour>=5&&hour<9?'dawn':hour>=9&&hour<17?'day':hour>=17&&hour<20?'dusk':'night';
const lights={dawn:{icon:Sunrise,en:'Morning light',zh:'晨光'},day:{icon:Sun,en:'Daylight',zh:'日间'},dusk:{icon:Sunset,en:'Golden hour',zh:'黄昏'},night:{icon:MoonStar,en:'Evening light',zh:'夜色'}};
export function LivingKitchen({state,onNavigate,onShopping,language=state.settings.language}:{state:State;onNavigate:(room:Room)=>void;onShopping?:()=>void;language?:string}){
 const zh=chinese(language);
 const label=(en:string,cn:string)=>zh?cn:en;
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const update=()=>setNow(new Date());const interval=window.setInterval(update,60_000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(interval);document.removeEventListener('visibilitychange',update)}},[]);
 const day=localDate(now),lighting=lightForHour(now.getHours()),light=lights[lighting],LightIcon=light.icon;
 const attention=state.batches.filter(b=>expired(b,day)||soon(b,day)).length;
 const planned=state.meals.filter(m=>m.date===day&&!m.completedAt).length;
 const shopping=state.shopping.filter(i=>!i.bought).length;
 const cooked=state.logs.filter(l=>l.type==='Cook').length;
 const actions=[
  {id:'fridge',Icon:Refrigerator,title:label('Fridge','冰箱'),hint:attention?label(attention+' to check',attention+' 项需检查'):label(state.batches.length+' batches',state.batches.length+' 批食材'),open:()=>onNavigate('Fridge')},
  {id:'table',Icon:Utensils,title:label('Table','餐桌'),hint:label(planned+' meals today','今日 '+planned+' 餐'),open:()=>onNavigate('Plan')},
  {id:'stove',Icon:ChefHat,title:label('Cook','烹饪台'),hint:label('Find a dish','寻找菜谱'),open:()=>onNavigate('Cook')},
  {id:'basket',Icon:ShoppingBasket,title:label('Basket','购物篮'),hint:label(shopping+' to buy',shopping+' 项待购'),open:onShopping||(()=>onNavigate('Plan'))},
  {id:'journal',Icon:BookOpen,title:label('Diary','厨房日记'),hint:label(cooked+' meals cooked',cooked+' 次烹饪'),open:()=>onNavigate('Kitchen')},
 ];
 return <section className="living-kitchen" aria-label={label('Living kitchen','我的厨房场景')}>
  <header className="living-kitchen-heading"><div><span className="eyebrow">{label('YOUR HOME, YOUR RHYTHM','你的厨房，你的节奏')}</span><h2>{label('A little kitchen to explore','探索你的厨房')}</h2></div><span className="living-light"><LightIcon size={17} aria-hidden="true"/>{zh?light.zh:light.en}</span></header>
  <p className="living-caption">{label('Choose a part of your kitchen. Every shortcut leads to your real records.','点击厨房的一角，直达你的真实厨房记录。')}</p>
  <div className={'living-room light-'+lighting}>
    <div className="living-backdrop" aria-hidden="true">
      <div className="living-wall-window"><span/><span/><span/><span/></div>
      <div className="living-sunlight"/>
      <div className="living-wall-shelf"><i/><i/><i/></div>
      <div className="living-counter"><div className="living-cupboard"/><div className="living-cupboard"/></div>
      <div className="living-appliance"><span/><span/></div>
      <div className="living-stove"><i/><i/><i/><i/></div>
      <div className="living-floor"/>
      <div className="living-dining"><FoodIllustration asset={sceneIllustration('dining-table')} decorative/></div>
      <div className="living-basket"/><div className="living-journal"/>
    </div>
    <div className="living-room-links">{actions.map(({id,Icon,title,hint,open})=><button key={id} className={'living-hotspot spot-'+id} onClick={open} type="button"><span className="living-hotspot-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true"/></span><span className="living-hotspot-label"><b>{title}</b><small>{hint}</small></span><ArrowUpRight size={14} aria-hidden="true" className="living-go"/></button>)}</div>
  </div>
 </section>
}
