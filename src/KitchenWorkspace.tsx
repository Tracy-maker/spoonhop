import React, {type ReactNode} from 'react';
import {Home,Refrigerator,CookingPot,CalendarDays,BookOpen,MapPin,UserRound,ShoppingBasket,Archive,Box} from 'lucide-react';
import {useWorkspaceLayout} from './DeviceCapture.tsx';
import {tr,chinese} from './i18n.ts';
import {KitchenMark} from './KitchenMarks.tsx';
import {regionLabel} from './locale.ts';
import type {State} from './model.ts';

const navigation=[['Today',Home],['Fridge',Refrigerator],['Cook',CookingPot],['Plan',CalendarDays],['Kitchen',BookOpen]] as const;
export type KitchenTab=typeof navigation[number][0];
type Props={state:State;tab:KitchenTab;onTab:(tab:KitchenTab)=>void;onSettings:()=>void;onImmersive?:()=>void;onBackup:()=>void;onShopping:()=>void;syncStatus:string;children:ReactNode;build:string;surface:string;surfaceLabel?:string};
export function KitchenWorkspace({state,tab,onTab,onSettings,onImmersive,onBackup,onShopping,syncStatus,children,build,surface,surfaceLabel}:Props){
 const desktop=useWorkspaceLayout();
 // Design direction approved: all five primary destinations now share it.
 const editorial=true;
 const t=(label:string)=>tr(state.settings.language,label);
 const location=regionLabel(state.settings);
 const outstanding=state.shopping.filter(x=>!x.bought).length;
 const links=(name:string)=><nav className="workspace-navigation" aria-label={name}>{navigation.map(([name],i)=><button key={name} type="button" aria-current={tab===name?'page':undefined} aria-label={t(name)} className={tab===name?'active':''} onClick={()=>onTab(name)}><KitchenMark kind={name} width={24} height={24}/><span>{t(name)}</span><small className="chapter-number" aria-hidden="true">0{i+1}</small></button>)}</nav>;
 const brand=<button className="workspace-wordmark" onClick={()=>onTab('Today')}>SpoonHop<svg viewBox="0 0 51 9" aria-hidden="true"><path d="M2 3 Q12 8 24 5 L49 1 Q48 4 44 4 L24 8 Q11 10 2 5Z" fill="currentColor"/></svg></button>;
 return <div className="app redesign-app living-app kitchen-workspace" data-build={build} data-surface={surface} data-editorial={editorial}>
  {desktop&&!editorial&&<aside className="workspace-rail">{brand}<small className="workspace-brand-caption">{t('Your living kitchen')}</small>{links(t('Main navigation'))}<div className="workspace-rail-bottom"><button onClick={onShopping} aria-label={t('Shopping list')+' · '+t('Your kitchen')}><ShoppingBasket size={19}/>{t('Shopping list')}{outstanding>0&&<b>{outstanding}</b>}</button><button onClick={onSettings}><UserRound size={19}/>{t('Settings')}</button></div></aside>}
  <div className="workspace-content">
   <header className="workspace-header editorial-masthead">{desktop&&<div className="masthead-edition"><KitchenMark kind="sprig" width={28} height={28}/><span>{chinese(state.settings.language)?'家的味道':'The household edition'}<small>{chinese(state.settings.language)?'澳大利亚 · 每日餐桌':'AUSTRALIA · EVERYDAY FOOD'}</small></span></div>}<div className="workspace-mobile-brand">{brand}{desktop&&<small className="masthead-tagline">{chinese(state.settings.language)?'好好吃饭，合理消费，减少浪费':'Eat well. Spend wisely. Waste less.'}</small>}</div><div className="workspace-breadcrumb">{t('Your living kitchen')} <span> / </span><strong>{t(surfaceLabel??(surface==='Shopping'?'Shopping list':tab))}</strong></div><div className="workspace-utils">{onImmersive&&<button className="workspace-icon" onClick={onImmersive} aria-label={chinese(state.settings.language)?'返回 3D 厨房':'Explore 3D kitchen'} title={chinese(state.settings.language)?'返回 3D 厨房':'Explore 3D kitchen'}><Box size={22}/></button>}<button className="workspace-region" onClick={onSettings} aria-label={[location,state.settings.currency].filter(Boolean).join(' · ')}><MapPin size={17}/><span>{state.settings.city.trim()||location}</span>{state.settings.city.trim()&&state.settings.stateOrTerritory&&<small className="workspace-region-state">{state.settings.stateOrTerritory}</small>}<small>{state.settings.currency}</small></button><button className="workspace-icon workspace-shopping" onClick={onShopping} aria-label={t('Shopping list')+' · '+t('Your kitchen')}><ShoppingBasket size={20}/>{outstanding>0&&<b>{outstanding}</b>}</button><button className="workspace-icon workspace-cloud" aria-label={t('Backup & sync')} title={syncStatus} onClick={onBackup}><Archive size={19}/></button>{(!desktop||editorial)&&<button className="workspace-icon" onClick={onSettings} aria-label={t('Settings')}><UserRound size={22}/></button>}</div>{desktop&&<div className="editorial-top-nav">{links(t('Main navigation'))}</div>}</header>
   {children}
  </div>
  {!desktop&&<div className="workspace-bottom">{links(t('Main navigation'))}</div>}
 </div>
}
