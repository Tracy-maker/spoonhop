import React,{useEffect,useRef,useState} from 'react';
import {Camera,ChevronLeft,ChevronRight,Clock,Heart,Play,Refrigerator,Search,Snowflake,Package,BookOpenCheck,Upload} from 'lucide-react';
import {openDishWithMotion} from './KitchenMotion.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
import {batchDisplayName} from './food-names.ts';
import {confirmedPrep} from './food.ts';
import {match,estimatedCost,scaled,money,type Batch,type Recipe,type State} from './model.ts';
import {chinese,recipeName,tr} from './i18n.ts';
import {quickDishIllustration,recipeDishIllustration} from './visualAssets.ts';
import './design/cook-unified.css';
import {useHandheldCapture} from './DeviceCapture.tsx';
import {mealOverview} from './mealOverview.ts';

export function CookStudioHeader({language,onBack,onSearch,onPhoto,searchOpen,query,onQuery,desktop=false}:{language:string;onBack:()=>void;onSearch:()=>void;onPhoto:()=>void;searchOpen:boolean;query:string;onQuery:(q:string)=>void;desktop?:boolean}){
 const t=(x:string)=>tr(language,x),capture=useHandheldCapture();
 if(desktop)return <header className="studio-header desktop-cook-header"><div className="editorial-surface-title"><p className="meal-eyebrow">{chinese(language)?'美食画册':'THE RECIPE EDITION'}</p><h1>{t('What shall we eat?')}</h1><p>{chinese(language)?'从家常菜到世界风味，发现适合今天的餐食。':'Find something delicious, from everyday meals to world cuisines.'}</p></div><div className="studio-search" id="studio-search"><div className="recipe-search"><Search size={20}/><input aria-label={t('Find a recipe or ingredient')} value={query} onChange={e=>onQuery(e.target.value)} placeholder={t('Find a dish, ingredient or cuisine')}/></div>{capture&&<button className="secondary studio-upload-dish" onClick={onPhoto}><Camera size={19}/>{t('Find a dish')}</button>}</div></header>;
 return <>
  <header className="studio-header">
   <button className="studio-icon" onClick={onBack} aria-label={chinese(language)?'返回今日':'Back to Today'}><ChevronLeft size={24}/></button>
   <div className="editorial-surface-title"><p className="meal-eyebrow">{chinese(language)?'美食画册':'THE RECIPE EDITION'}</p><h1>{t('What shall we eat?')}</h1></div>
   <button className="studio-icon" onClick={onSearch} aria-expanded={searchOpen||!!query} aria-controls="studio-search" aria-label={t('Find a recipe or ingredient')}><Search size={24}/></button>
  </header>
  {(searchOpen||query)&&<div className="studio-search" id="studio-search">
    <div className="recipe-search"><Search size={20} aria-hidden="true"/><input aria-label={t('Find a recipe or ingredient')} value={query} onChange={e=>onQuery(e.target.value)} placeholder={t('Find a dish, ingredient or cuisine')}/></div>
    {capture&&<button className="studio-icon" onClick={onPhoto} aria-label={t('Find a dish')} title={t('Find a dish')}><Camera size={23}/></button>}
  </div>}
 </>
}

export function CookStudioQuickLead({batch,language,onStart}:{batch:Batch;language:string;onStart:()=>void}){
 const prep=confirmedPrep(batch);if(!prep)return null;
 const t=(x:string)=>tr(language,x),zh=chinese(language);
 const asset=quickDishIllustration(batch.name,prep.method,prep.instructions);
 const title=/dumplings|饺子/i.test(batch.name)&&/pan[- ]?fry|pan[- ]?fried|煎/i.test(prep.instructions)?(zh?'煎饺':'Pan-fried dumplings'):batchDisplayName(language,batch);
 const StorageIcon=batch.storage==='Freezer'?Snowflake:batch.storage==='Fridge'?Refrigerator:Package;
 const storage=batch.storage==='Freezer'?(zh?'来自冷冻室':'From your freezer'):batch.storage==='Fridge'?(zh?'来自冷藏室':'From your fridge'):(zh?'来自储藏柜':'From your pantry');
 return <article className="studio-feature culinary-lead quick-culinary-lead">
  {asset&&<FoodIllustration asset={asset} decorative className="studio-dish-art"/>}
  <div className="studio-feature-copy">
   <em className="studio-kicker">{t('Quick meals')}</em>
   <h2>{title}</h2>
   {/* Package metadata has a separate confirmed source, not a synthetic cook time. */}
   <div className="studio-metadata"><span><BookOpenCheck size={18}/>{prep.source==='Confirmed ready-to-eat'?t('Ready to eat'):t('Confirmed package directions')}</span><span><StorageIcon size={18}/>{storage} · {batch.qty} {batch.unit}</span></div>
   <button className="primary lead-cook-action studio-start" onClick={onStart}><BookOpenCheck size={19}/>{t('View meal')}</button>
  </div>
 </article>
}

export function CookStudioCard({r,s,servings,lead=false,desktop=false,onOpen,onStart,onFavorite}:{r:Recipe;s:State;servings:number;lead?:boolean;desktop?:boolean;onOpen:()=>void;onStart:()=>void;onFavorite:()=>void}){
 const t=(x:string)=>tr(s.settings.language,x),title=recipeName(s.settings.language,r);
 const m=match(s.batches,r,servings),asset=recipeDishIllustration(r),fav=s.favorites.includes(r.id),status=m.missing.length?m.missing.length+' '+t('ingredient(s) missing'):t('Listed ingredients in stock');
 const urgent=m.urgency>0?' · '+t('Use soon'):'';
 const cost=estimatedCost(s.batches,scaled(r,servings)),totals=Object.entries(cost.totals),zh=chinese(s.settings.language);
 const recordedCost=cost.unknown?(totals.length?(zh?'已知成本不完整':'Recorded cost incomplete'):(zh?'成本未知':'Cost unknown')):totals.length?(zh?'记录成本估算 ':'Recorded estimate ')+totals.map(([c,v])=>money(v,c)).join(' · '):(zh?'成本未知':'Cost unknown');
 const favorite=<button className="studio-favorite" aria-label={t('Favorite')+' '+title} aria-pressed={fav} onClick={onFavorite}><Heart size={19} fill={fav?'currentColor':'none'}/></button>;
 if(desktop&&lead)return <article className={'studio-feature recipe-card studio-lead studio-desktop-recipe'+(!asset?' studio-text-only':'')} data-dish-card={r.id} data-match={m.missing.length?'missing':'ready'}>
   {asset&&<FoodIllustration asset={asset} decorative className="studio-dish-art"/>}
   <div className="studio-feature-copy"><em className="studio-kicker">{t(m.missing.length?'Taste the world':'Cook what I have')}</em><h2>{title}</h2><p className="editorial-recipe-summary">{mealOverview(r,s.settings.language)}</p><div className="studio-metadata">{r.time>0&&<span><Clock size={18}/>{r.time} {t('min')}</span>}<span>{status}{urgent}</span><span className="editorial-recipe-cost">{recordedCost}</span></div>
    <div className="studio-desktop-hero-actions"><button className="primary studio-start" onClick={()=>openDishWithMotion(r.id,onOpen)} aria-label={t('View recipe')}><BookOpenCheck size={19}/>{t('View meal')}</button>{favorite}</div>
   </div>
  </article>;
 return lead?<article className={'studio-feature recipe-card studio-lead'+(!asset?' studio-text-only':'')} data-dish-card={r.id} data-match={m.missing.length?'missing':'ready'}>
   <button className="recipe-open studio-feature-open" aria-label={t('View recipe')} onClick={()=>openDishWithMotion(r.id,onOpen)}>
    {asset&&<FoodIllustration asset={asset} decorative className="studio-dish-art"/>}
    <div className="studio-feature-copy">
      <em className="studio-kicker">{t(m.missing.length?'Taste the world':'Cook what I have')}</em>
      <h2>{title}</h2>
      <p className="editorial-recipe-summary">{mealOverview(r,s.settings.language)}</p><div className="studio-metadata">{r.time>0&&<span><Clock size={18}/>{r.time} {t('min')}</span>}<span>{status}{urgent}</span><span className="editorial-recipe-cost">{recordedCost}</span></div>
    </div>
   </button>
   <div className="studio-feature-actions"><button className="primary lead-cook-action studio-start" onClick={()=>openDishWithMotion(r.id,onOpen)}><BookOpenCheck size={19}/>{t('View meal')}</button>{favorite}</div>
 </article>:<article className={'recipe-card studio-recipe-row'+(!asset?' studio-text-only':'')} data-dish-card={r.id} data-match={m.missing.length?'missing':'ready'}>
   <button className="recipe-open studio-row-open" aria-label={t('View recipe')} onClick={()=>openDishWithMotion(r.id,onOpen)}>
    {asset&&<FoodIllustration asset={asset} decorative className="studio-row-art"/>}
    <div className="studio-row-copy">
      <h3>{title}</h3>
      <div className="studio-row-meta">{r.time>0&&<span><Clock size={15}/>{r.time} {t('min')}</span>}<span>{status}{urgent}</span><span className="editorial-recipe-cost">{recordedCost}</span></div>
    </div>
    <ChevronRight size={20} className="studio-chevron" aria-hidden="true"/>
   </button>{favorite}
 </article>
}

/** Keep the cookbook easy to scan. Additional batches appear on normal page
 * scrolling, with an explicit button that works without IntersectionObserver. */
export function CookRecipeGallery({children,total,desktop,language}:{children:React.ReactNode[];total:number;desktop:boolean;language:string}){
 const size=desktop?5:4,[limit,setLimit]=useState(size),more=useRef<HTMLButtonElement>(null),remaining=Math.max(0,children.length-limit),zh=chinese(language);
 useEffect(()=>{const target=more.current;if(!target||!remaining||typeof IntersectionObserver==='undefined')return;const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();setLimit(n=>Math.min(children.length,n+size))}},{rootMargin:'0px 0px 60px 0px'});observer.observe(target);return()=>observer.disconnect()},[remaining,children.length,size]);
 return <div className="studio-catalogue"><div className="studio-recipe-list">{children.slice(0,limit)}</div>{remaining>0&&<button ref={more} type="button" className="secondary studio-catalogue-more" onClick={()=>setLimit(n=>Math.min(children.length,n+size))}>{zh?'查看更多菜谱':'Show more recipes'} · {remaining}</button>}<small className="studio-catalogue-count" aria-live="polite">{zh?`显示 ${Math.min(limit,children.length)} / ${children.length} 道其他菜谱`:`Showing ${Math.min(limit,children.length)} of ${children.length} more recipes`}{total>0?' · '+total+' '+tr(language,'recipes'):''}</small></div>
}
