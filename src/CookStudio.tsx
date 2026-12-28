import {Camera,ChevronLeft,ChevronRight,Clock,Heart,Play,Refrigerator,Search,Snowflake,Package,BookOpenCheck} from 'lucide-react';
import {FoodIllustration} from './FoodIllustration.tsx';
import {batchDisplayName} from './food-names.ts';
import {confirmedPrep} from './food.ts';
import {match,type Batch,type Recipe,type State} from './model.ts';
import {chinese,recipeName,tr} from './i18n.ts';
import {quickDishIllustration,recipeDishIllustration} from './visualAssets.ts';
import './design/cook-unified.css';

export function CookStudioHeader({language,onBack,onSearch,onPhoto,searchOpen,query,onQuery}:{language:string;onBack:()=>void;onSearch:()=>void;onPhoto:()=>void;searchOpen:boolean;query:string;onQuery:(q:string)=>void}){
 const t=(x:string)=>tr(language,x);
 return <>
  <header className="studio-header">
   <button className="studio-icon" onClick={onBack} aria-label={chinese(language)?'返回今日':'Back to Today'}><ChevronLeft size={24}/></button>
   <h1>{t('What shall we eat?')}</h1>
   <button className="studio-icon" onClick={onSearch} aria-expanded={searchOpen||!!query} aria-controls="studio-search" aria-label={t('Find a recipe or ingredient')}><Search size={24}/></button>
  </header>
  {(searchOpen||query)&&<div className="studio-search" id="studio-search">
    <div className="recipe-search"><Search size={20} aria-hidden="true"/><input aria-label={t('Find a recipe or ingredient')} value={query} onChange={e=>onQuery(e.target.value)} placeholder={t('Find a dish, ingredient or cuisine')}/></div>
    <button className="studio-icon" onClick={onPhoto} aria-label={t('Find a dish')} title={t('Find a dish')}><Camera size={23}/></button>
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
   <button className="primary lead-cook-action studio-start" onClick={onStart}><Play fill="currentColor" size={19}/>{t('Start cooking')}</button>
  </div>
 </article>
}

export function CookStudioCard({r,s,servings,lead=false,onOpen,onStart,onFavorite}:{r:Recipe;s:State;servings:number;lead?:boolean;onOpen:()=>void;onStart:()=>void;onFavorite:()=>void}){
 const t=(x:string)=>tr(s.settings.language,x),title=recipeName(s.settings.language,r);
 const m=match(s.batches,r,servings),asset=recipeDishIllustration(r),fav=s.favorites.includes(r.id),status=m.missing.length?m.missing.length+' '+t('ingredient(s) missing'):t('Listed ingredients in stock');
 const urgent=m.urgency>0?' · '+t('Use soon'):'';
 const favorite=<button className="studio-favorite" aria-label={t('Favorite')+' '+title} aria-pressed={fav} onClick={onFavorite}><Heart size={19} fill={fav?'currentColor':'none'}/></button>;
 return lead?<article className={'studio-feature recipe-card studio-lead'+(!asset?' studio-text-only':'')} data-match={m.missing.length?'missing':'ready'}>
   <button className="recipe-open studio-feature-open" aria-label={t('View recipe')} onClick={onOpen}>
    {asset&&<FoodIllustration asset={asset} decorative className="studio-dish-art"/>}
    <div className="studio-feature-copy">
      <em className="studio-kicker">{t(m.missing.length?'Taste the world':'Cook what I have')}</em>
      <h2>{title}</h2>
      <div className="studio-metadata">{r.time>0&&<span><Clock size={18}/>{r.time} {t('min')}</span>}<span>{status}{urgent}</span></div>
    </div>
   </button>
   <div className="studio-feature-actions"><button className="primary lead-cook-action studio-start" onClick={onStart}><Play fill="currentColor" size={19}/>{t('Start cooking')}</button>{favorite}</div>
 </article>:<article className={'recipe-card studio-recipe-row'+(!asset?' studio-text-only':'')} data-match={m.missing.length?'missing':'ready'}>
   <button className="recipe-open studio-row-open" aria-label={t('View recipe')} onClick={onOpen}>
    {asset&&<FoodIllustration asset={asset} decorative className="studio-row-art"/>}
    <div className="studio-row-copy">
      <h3>{title}</h3>
      <div className="studio-row-meta">{r.time>0&&<span><Clock size={15}/>{r.time} {t('min')}</span>}<span>{status}{urgent}</span></div>
    </div>
    <ChevronRight size={20} className="studio-chevron" aria-hidden="true"/>
   </button>{favorite}
 </article>
}
