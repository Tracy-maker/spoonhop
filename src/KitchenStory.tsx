import React,{useEffect,useId,useRef,useState} from 'react';
import {KitchenMark} from './KitchenMarks.tsx';
import {Heart,CalendarDays,Coins,X,ChevronRight} from 'lucide-react';
import {chinese,recipeName} from './i18n.ts';
import {dayOffset,localDate,money,key,type CookingFeedback,type Recipe,type State,type Log} from './model.ts';
import {passport} from './companion.ts';
import {sceneIllustration,recipeDishIllustration} from './visualAssets.ts';
import './design/kitchen-unified.css';
import {useWorkspaceLayout} from './DeviceCapture.tsx';
import {FoodIllustration} from './FoodIllustration.tsx';

type Props={s:State;recipes:Recipe[];onRecipe:(recipe:Recipe,servings:number)=>void;onClearFeedback?:()=>void;onFeedback?:(id:string,feedback:CookingFeedback|undefined)=>void;preferencesOpen?:boolean;onPreferencesClose?:()=>void};
type Sheet='passport'|'memories'|'preferences';
type Cooked=ReturnType<typeof passport>['cooked'][number];
type Stamp=ReturnType<typeof passport>['stamps'][number];

export default function KitchenStory({s,recipes,onRecipe,onClearFeedback,onFeedback,preferencesOpen,onPreferencesClose}:Props){
 const desktop=useWorkspaceLayout(),en=!chinese(s.settings.language),t=(a:string,b:string)=>en?a:b;
 const story=passport(s,recipes),knownRegion=(r:Recipe|undefined)=>!!r&&!!r.region.trim()&&!['any cuisine','custom cuisine'].includes(key(r.region));
 const unknownOrigins=story.cooked.filter(x=>!knownRegion(x.recipe)).length;
 const feedback=story.cooked.filter(x=>x.log.feedback);
 const [sheet,setSheet]=useState<Sheet|null>(null);
 const [feedbackLimit,setFeedbackLimit]=useState(8),[memoryLimit,setMemoryLimit]=useState(12),[stampLimit,setStampLimit]=useState(15),[savedLimit,setSavedLimit]=useState(12);
 const dialog=useRef<HTMLDialogElement>(null),sheetTitle=useId();
 const week=story.cooked.filter(x=>x.log.date>=dayOffset(-6)&&x.log.date<=localDate());
 const month=story.cooked.filter(x=>x.log.date>=localDate().slice(0,7)+'-01'&&x.log.date<=localDate());
 const wishlistIds=new Set(story.wishlist.map(r=>r.id));
 useEffect(()=>{
  if(preferencesOpen!==undefined)setSheet(current=>preferencesOpen?'preferences':current==='preferences'?null:current);
 },[preferencesOpen]);
 useEffect(()=>{
  const el=dialog.current;if(!el)return;
  if(sheet&&!el.open)el.showModal();else if(!sheet&&el.open)el.close();
 },[sheet]);
 const closeSheet=()=>{if(dialog.current?.open)dialog.current.close();if(sheet==='preferences')onPreferencesClose?.();setSheet(null)};
 const openRecipe=(r:Recipe,servings:number)=>{if(sheet)closeSheet();onRecipe(r,servings)};
 const titleOf=(r:Recipe)=>recipeName(s.settings.language,r);
 const dateOf=(date:string)=>{if(!date)return t('Date not recorded','未记录日期');const d=new Date(date+'T12:00:00');return Number.isNaN(d.getTime())?date:d.toLocaleDateString(en?'en-GB':'zh-CN',{day:'numeric',month:'short'})};
 const stampRecord=(stamp:Stamp)=>story.cooked.find(x=>!!x.recipe&&stamp.recipes.includes(x.recipe.id)&&x.recipe.region.trim()===stamp.region&&!x.log.quickMeal&&!x.recipe.quick);
 const stampArt=(stamp:Stamp)=>{
  const record=stampRecord(stamp),[tradition,...sub]=stamp.region.split(' · ');
  return <div className="passport-stamp" key={stamp.region} title={stamp.region}><small>{t('COOKED','已烹饪')}</small><strong>{tradition}</strong>{sub.length>0&&<small>{sub.join(' · ')}</small>}<small>{record?.recipe?titleOf(record.recipe):record?.log.name}</small></div>
 };
 const memory=({log,recipe}:Cooked,full=false)=>{
  const name=recipe?titleOf(recipe):log.name,art=recipe?recipeDishIllustration(recipe):undefined;
  const costs=log.costs?Object.entries(log.costs):log.amount!==null?[[log.currency,log.amount] as [string,number]]:[];
  const unknown=!!log.costUnknown||!costs.length;
  const feedbackText=log.feedback?[log.feedback.like==='like'?t('Liked','喜欢'):log.feedback.like==='dislike'?t('Not my taste','不合口味'):t('Neutral feedback','普通'),log.feedback.again===true?t('Would cook again','愿意再做'):log.feedback.again===false?t('Would not cook again','暂不想再做'):'',log.feedback.minutes?log.feedback.minutes+' '+t('actual min','实际分钟'):''].filter(Boolean).join(' · '):'';
  const contents=<>
   <FoodIllustration asset={art} className="story-memory-art" decorative/>
   <span className="story-entry-info"><span className="story-memory-name">{name}</span>
    <span className="story-memory-meta"><CalendarDays size={16} aria-hidden="true"/><span>{dateOf(log.date)}{log.servings?' · '+log.servings+' '+t('servings','份'):''}</span></span>
    {(costs.length>0||unknown)&&<span className="story-memory-meta"><Coins size={16} aria-hidden="true"/><span>{costs.length?t('Est. ','估算 ')+costs.map(([c,v])=>money(v,c)).join(' · '):t('Cost unknown','成本未知')}{costs.length>0&&unknown?' · '+t('Partial','部分未知'):''}</span></span>}
    {full&&knownRegion(recipe)&&<small className="story-memory-feedback">{recipe!.region}</small>}
    {feedbackText&&<small className="story-memory-feedback">{feedbackText}</small>}
   </span>
   {recipe&&<ChevronRight size={20} className="story-memory-chevron" aria-hidden="true"/>}
  </>;
  return <article className="story-entry" key={log.id}>{recipe?<button type="button" className="story-memory-row story-cook-again" onClick={()=>openRecipe(recipe,log.servings??s.settings.household)} aria-label={t('Cook again: ','再做一次：')+name}>{contents}</button>:<div className="story-memory-row story-memory-record">{contents}</div>}</article>;
 };
 const coverScene=sceneIllustration('food-passport-cover');
 return <section className={"kitchen-story kitchen-journal"+(desktop?" desktop-kitchen-journal":"")} aria-label={t('My kitchen story and food passport','我的厨房故事与美食护照')}>
  <div className="story-memory-head"><h2>{t('Cooking memories','厨房烹饪记忆')}</h2>{story.cooked.length>0&&<button className="textbtn" onClick={()=>{setMemoryLimit(12);setSheet('memories')}} aria-haspopup="dialog" aria-label={t('View all cooking memories','查看所有烹饪记忆')}>{t('View all','查看全部')}</button>}</div>
  {story.cooked.length?<div className="story-cooked">{story.cooked.slice(0,desktop?4:2).map(x=>memory(x))}</div>:<p className="story-empty">{t('Your first completed recipe will create a memory here.','完成第一次烹饪后，这里就会留下记忆。')}</p>}
  <button type="button" className="story-pass-entry" onClick={()=>setSheet('passport')} aria-haspopup="dialog" aria-label={t('Open food passport','打开美食护照')}>
   {(!desktop||story.stamps.length>0)&&<FoodIllustration asset={coverScene} className="passport-entry-art" decorative/>}
   <span><b>{t('Food Passport','全球美食护照')}</b><small>{story.stamps.length?t(`${story.stamps.length} culinary tradition${story.stamps.length===1?'':'s'} explored`,`已探索 ${story.stamps.length} 个菜系或地区`):t('Your first stamp awaits.','等待第一枚印记。')}</small></span><ChevronRight size={18} aria-hidden="true"/>
  </button>
  {preferencesOpen===undefined&&<button className="story-preferences-entry textbtn" onClick={()=>setSheet('preferences')} aria-haspopup="dialog"><Heart size={18} aria-hidden="true"/>{t('Saved recipes & preferences','收藏菜谱与偏好')}<ChevronRight size={17} aria-hidden="true"/></button>}
  <dialog className="story-sheet" ref={dialog} aria-labelledby={sheetTitle} onCancel={e=>{e.preventDefault();closeSheet()}}>
   {sheet&&<><header className="story-sheet-head"><div className="notebook-sheet-heading"><span className="notebook-sheet-kicker"><KitchenMark kind="Kitchen" width={18} height={18}/>{t('THE KITCHEN JOURNAL','厨房生活手账')}</span><h2 id={sheetTitle}>{sheet==='passport'?t('Food Passport','全球美食护照'):sheet==='memories'?t('Cooking memories','厨房记忆'):t('Saved recipes & preferences','收藏菜谱与偏好')}</h2></div><button type="button" className="iconbtn" onClick={closeSheet} aria-label={t('Close kitchen story','关闭厨房故事')} autoFocus><X size={22}/></button></header>
    {sheet==='passport'&&<>  <div className="story-pass-layout">
   <div className="story-pass-cover">
    <FoodIllustration asset={coverScene} className="passport-cover-art" decorative/>
    <span className="living-passport-page"><span className="story-pass-title">{t('Food Passport','全球美食护照')}</span><span className="passport-inkline" aria-hidden="true"/><small>{t(`${story.stamps.length} culinary tradition${story.stamps.length===1?'':'s'} explored`,`已探索 ${story.stamps.length} 个菜系或地区`)}</small>{story.stamps.length===0&&<small className="passport-awaiting">{t('Your first stamp awaits.','等待第一枚印记。')}</small>}</span>
    {story.stamps.length>0&&<span className="living-passport-stamps">{story.stamps.slice(0,3).map(stamp=>{
     const record=stampRecord(stamp),tradition=stamp.region.split(' · ')[0],art=record?.recipe?recipeDishIllustration(record.recipe):undefined;
     return <span className="living-earned-stamp" key={stamp.region} title={stamp.region}><b>{tradition.length>36?tradition.slice(0,33)+'…':tradition}</b><FoodIllustration asset={art} className="passport-stamp-art" decorative/>{!art&&<small>{t('COOKED','已烹饪')}</small>}</span>
    })}</span>}
   </div>
  </div>
<p className="story-sheet-intro">{t('A stamp records the recipe’s culinary tradition, not a place you visited. Only confirmed cooking records count.','印记表示菜谱的菜系或地区，并不代表你到访过该地。仅统计已确认的烹饪记录。')}</p>
     {story.stamps.length?<div className="story-full-stamps">{story.stamps.slice(0,stampLimit).map(stamp=><article className="story-full-stamp" key={stamp.region}>{stampArt(stamp)}<div><h3>{stamp.region}</h3><small>{stamp.recipes.length} {t('distinct dish(es)','种菜品')} · {stamp.count} {t('cooking record(s)','次烹饪')}{stamp.latest?' · '+t('Last: ','最近：')+stamp.latest:''}</small><ul>{stamp.recipes.map(id=>{const r=recipes.find(x=>x.id===id);return r?<li key={id}><button className="textbtn" onClick={()=>openRecipe(r,s.settings.household)}>{titleOf(r)}</button></li>:null;})}</ul></div></article>)}</div>:<p className="story-empty">{t('No culinary tradition stamped yet. Complete your first regional dish to begin.','还没有菜系印记。完成一道有明确菜系的菜即可开启护照。')}</p>}
     {unknownOrigins>0&&<p className="story-sheet-intro">{t(`${unknownOrigins} cooking record(s) have no identifiable culinary region and are not stamped.`,`${unknownOrigins} 条烹饪记录无明确菜系，因此不计入护照。`)}</p>}
     {story.stamps.length>stampLimit&&<button className="secondary" onClick={()=>setStampLimit(n=>n+15)}>{t('Show more stamps','查看更多印记')}</button>}
    </>}
    {sheet==='memories'&&<><p className="story-rhythm">{t('Last 7 days','过去7天')}: <strong>{week.length} {t('recorded meals','次烹饪')}</strong> · {t('This month','本月')}: <strong>{month.length} {t('recorded meals','次烹饪')}</strong></p><div className="story-cooked">{story.cooked.slice(0,memoryLimit).map(x=>memory(x,true))}</div>{!story.cooked.length&&<p className="story-empty">{t('No cooking memories yet.','暂无烹饪记忆。')}</p>}{story.cooked.length>memoryLimit&&<button className="secondary" onClick={()=>setMemoryLimit(n=>n+12)}>{t('Show older memories','查看更多记忆')}</button>}</>}
    {sheet==='preferences'&&<><p className="story-sheet-intro">{t('Your saved dishes and cooking feedback shape Spoon’s suggestions.','你的收藏与烹饪反馈帮助 Spoon 提供更贴心的建议。')}</p><h3 className="story-subheading">{t('Recipe book','收藏菜谱')} · {story.favorites.length}</h3>
     {story.favorites.length?<div className="story-wishlist">{story.favorites.slice(0,savedLimit).map(r=><button className="story-saved" key={r.id} onClick={()=>openRecipe(r,s.settings.household)}><Heart size={18} aria-hidden="true"/><span><b>{titleOf(r)}</b><small>{wishlistIds.has(r.id)?t('Saved for another day','收藏待尝试'):t('Cooked before','做过了')}</small></span><ChevronRight size={17} aria-hidden="true"/></button>)}</div>:<p className="story-empty">{t('Save a dish to build your recipe book.','收藏喜欢的美食，建立你的菜谱书。')}</p>}
     {story.favorites.length>savedLimit&&<button className="secondary" onClick={()=>setSavedLimit(n=>n+12)}>{t('Show more saved recipes','查看更多收藏')}</button>}
     {(feedback.length>0&&onClearFeedback||story.cooked.length>0&&onFeedback)&&<div className="story-feedback"><h3 className="story-subheading">{t('Manage cooking feedback','管理烹饪反馈')}</h3><p>{t(`${feedback.length} record(s) include personal feedback. Clear these to reset learnt cooking preferences without removing cooking history or favourites.`,`${feedback.length} 条记录包含个人反馈。清除后会重置学习到的烹饪偏好，但保留烹饪记录和收藏。`)}</p>{onFeedback&&story.cooked.slice(0,feedbackLimit).map(({log,recipe})=><FeedbackEditor key={log.id} log={log} name={recipe?titleOf(recipe):log.name} t={t} onFeedback={onFeedback}/>)}{onFeedback&&story.cooked.length>feedbackLimit&&<button className="textbtn" onClick={()=>setFeedbackLimit(n=>n+12)}>{t('Show older records','查看更多记录')}</button>}{onClearFeedback&&feedback.length>0&&<button className="secondary" onClick={()=>{if(confirm(t('Clear all personal feedback? Cooking history stays unchanged.','清除所有个人反馈？烹饪历史不会改变。')))onClearFeedback()}}>{t('Clear all feedback','清除全部反馈')}</button>}</div>}
    </>}
   </>}
  </dialog>
 </section>
}

function FeedbackEditor({log,name,t,onFeedback}:{log:Log;name:string;t:(a:string,b:string)=>string;onFeedback:NonNullable<Props['onFeedback']>}){
 const [editing,setEditing]=useState(false);
 const [v,setV]=useState<CookingFeedback>(log.feedback??{like:'neutral'});
 const change=(next:Partial<CookingFeedback>)=>setV(old=>({...old,...next}));
 return <div className="story-feedback-row"><div><b>{name}</b><small>{log.date} · {log.feedback?(log.feedback.like==='like'?t('Liked','喜欢'):log.feedback.like==='dislike'?t('Not my taste','不合口味'):t('Neutral','普通')):t('No feedback','暂无反馈')}</small></div>
  {!editing&&<button className="textbtn" onClick={()=>{setV(log.feedback??{like:'neutral'});setEditing(true)}}>{log.feedback?t('Edit feedback','修改反馈'):t('Add feedback','添加反馈')}</button>}
  {editing&&<form className="story-feedback-editor" onSubmit={e=>{e.preventDefault();if(v.minutes!==undefined&&(!Number.isFinite(v.minutes)||v.minutes<1||v.minutes>1440))return;onFeedback(log.id,v);setEditing(false)}}>
  <label>{t('Taste','口味')}<select aria-label={t('Taste','口味')} value={v.like} onChange={e=>change({like:e.target.value as CookingFeedback['like']})}><option value="like">{t('Liked','喜欢')}</option><option value="neutral">{t('Neutral','普通')}</option><option value="dislike">{t('Not my taste','不合口味')}</option></select></label>
  <label>{t('Make again?','愿意再做吗？')}<select aria-label={t('Make again?','愿意再做吗？')} value={v.again===undefined?'':String(v.again)} onChange={e=>change({again:e.target.value===''?undefined:e.target.value==='true'})}><option value="">{t('Not answered','未选择')}</option><option value="true">{t('Yes','是')}</option><option value="false">{t('No','否')}</option></select></label>
  <label>{t('Difficulty','难度')}<select aria-label={t('Difficulty','难度')} value={v.difficulty??''} onChange={e=>change({difficulty:e.target.value?(e.target.value as NonNullable<CookingFeedback['difficulty']>):undefined})}><option value="">{t('Not answered','未选择')}</option><option value="easy">{t('Easy','简单')}</option><option value="right">{t('Just right','合适')}</option><option value="hard">{t('Hard','困难')}</option></select></label>
  <label>{t('Actual minutes','实际用时（分钟）')}<input aria-label={t('Actual minutes','实际用时（分钟）')} type="number" min="1" max="1440" step="1" value={v.minutes??''} onChange={e=>change({minutes:e.target.value===''?undefined:Number(e.target.value)})}/></label>
  <div className="story-feedback-actions"><button className="primary">{t('Save feedback','保存反馈')}</button><button type="button" className="secondary" onClick={()=>setEditing(false)}>{t('Cancel editing','取消编辑')}</button>{log.feedback&&<button type="button" className="textbtn" onClick={()=>{if(confirm(t('Remove feedback for this cooking record?','清除本次烹饪反馈？'))){onFeedback(log.id,undefined);setEditing(false)}}}>{t('Remove feedback','清除本次反馈')}</button>}</div></form>}
 </div>
}
