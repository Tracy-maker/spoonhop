import React,{useState} from 'react';
import {BookOpen,ChefHat,Globe2,Heart,MapPin,Utensils} from 'lucide-react';
import {chinese,recipeName} from './i18n.ts';
import {dayOffset,localDate,money,type CookingFeedback,type Recipe,type State,type Log} from './model.ts';
import {passport} from './companion.ts';
import './companion.css';

type Props={s:State;recipes:Recipe[];onRecipe:(recipe:Recipe,servings:number)=>void;imageFor?:(recipe:Recipe)=>string;onClearFeedback?:()=>void;onFeedback?:(id:string,feedback:CookingFeedback|undefined)=>void};
export default function KitchenStory({s,recipes,onRecipe,imageFor,onClearFeedback,onFeedback}:Props){
 const en=!chinese(s.settings.language),t=(a:string,b:string)=>en?a:b;
 const story=passport(s,recipes);const unknownOrigins=story.cooked.filter(x=>!x.recipe||!x.recipe.region||x.recipe.region==='Any cuisine'||x.recipe.region==='Custom cuisine').length;
 const feedback=story.cooked.filter(x=>x.log.feedback);
 const [feedbackLimit,setFeedbackLimit]=useState(8);
 const week=story.cooked.filter(x=>x.log.date>=dayOffset(-6)&&x.log.date<=localDate());
 const month=story.cooked.filter(x=>x.log.date>=localDate().slice(0,7)+'-01'&&x.log.date<=localDate());
 return <section className="kitchen-story" aria-label={t('My kitchen story and food passport','我的厨房故事与美食护照')}>
  <div className="story-header"><span className="spoon-emblem"><BookOpen size={23} aria-hidden="true"/></span><div><span className="eyebrow">{t('LITTLE KITCHEN, BIG WORLD','小厨房，大世界')}</span><h2>{t('My kitchen story','我的厨房故事')}</h2><p>{t('The dishes you really made, and the flavours still to discover.','记录亲手做过的美味，也期待下一次探索。')}</p></div></div>
  <div className="story-passport"><header><Globe2 size={23} aria-hidden="true"/><div><h3>{t('Food passport','全球美食护照')}</h3><p>{t('Each stamp comes from a recorded cooking event.','每枚印记都来自已记录完成的烹饪。')}</p></div></header>
   <div className="story-counts"><div><b>{story.stamps.length}</b><span>{t('Culinary regions / traditions','已探索菜系与地区')}</span></div><div><b>{story.cooked.length}</b><span>{t('Cooked dishes recorded','已完成烹饪记录')}</span></div><div><b>{story.wishlist.length}</b><span>{t('Saved, not cooked yet','收藏待尝试')}</span></div></div>
   {story.stamps.length?<div className="passport-stamps">{story.stamps.map(stamp=><article key={stamp.region} className="passport-stamp"><div className="stamp-mark"><MapPin size={17} aria-hidden="true"/><span>{t('COOKED','已烹饪')}</span></div><h4>{stamp.region}</h4><p>{stamp.recipes.length} {t('distinct dish(es)','种菜品')} · {stamp.count} {t('cooking record(s)','次烹饪')}</p><small>{t('Last: ','最近：')}{stamp.latest}</small></article>)}</div>:<p className="story-empty">{t('No culinary region stamped yet. Complete your first regional dish to begin.','还没有菜系印记。完成一道有明确菜系的菜即可开启护照。')}</p>}
   {unknownOrigins>0&&<p className="spoon-caption">{t(`${unknownOrigins} cooking record(s) have no identifiable culinary region and are not stamped.`,`${unknownOrigins} 条烹饪记录无明确菜系，因此不计入护照。`)}</p>}
  </div>
  <p className="story-rhythm">{t('Last 7 days','过去7天')}: <strong>{week.length} {t('recorded meals','次烹饪')}</strong> · {t('This month','本月')}: <strong>{month.length} {t('recorded meals','次烹饪')}</strong></p>
  <h3 className="story-subheading"><ChefHat size={21} aria-hidden="true"/>{t('From my stove','我的灶台回忆')}</h3>
  {story.cooked.length?<div className="story-cooked">{story.cooked.slice(0,6).map(({log,recipe})=><article className="story-entry" key={log.id}>
    {recipe&&imageFor?.(recipe)?<img src={imageFor(recipe)} loading="lazy" alt={t('Recipe serving suggestion (not your own photo)','食谱示意图（非用户实拍）')}/>:<div className="story-icon"><Utensils size={24} aria-hidden="true"/></div>}
    <div><h4>{recipe?recipeName(s.settings.language,recipe):log.name}</h4><small>{log.date}{log.servings?' · '+log.servings+' '+t('servings','份'):''}</small>
    {!!log.costs&&Object.entries(log.costs).map(([c,v])=><small key={c}>{t('Ingredient cost estimate: ','食材成本估算：')}{money(v,c)}</small>)}
    {log.costUnknown&&<small>{t('Some costs unknown','部分成本未知')}</small>}
    {log.feedback&&<small>{log.feedback.like==='like'?t('Liked','喜欢'):log.feedback.like==='dislike'?t('Not my taste','不合口味'):t('Neutral feedback','普通')}{log.feedback.again===true?' · '+t('Would cook again','愿意再做'):log.feedback.again===false?' · '+t('Would not cook again','暂不想再做'):''}{log.feedback.minutes?' · '+log.feedback.minutes+' '+t('actual min','实际分钟'):''}</small>}
    {recipe&&<button className="textbtn" onClick={()=>onRecipe(recipe,log.servings??s.settings.household)}>{t('Make again','再做一次')}</button>}</div>
  </article>)}</div>:<p className="story-empty">{t('Your first completed recipe will create a memory here.','完成第一次烹饪后，这里就会留下记忆。')}</p>}
  <h3 className="story-subheading"><Heart size={20} aria-hidden="true"/>{t('Saved for another day','收藏待尝试')}</h3>
  <div className="story-wishlist">{story.wishlist.slice(0,8).map(recipe=><button key={recipe.id} className="secondary" onClick={()=>onRecipe(recipe,s.settings.household)}>{recipeName(s.settings.language,recipe)}</button>)}</div>
  {!story.wishlist.length&&<p className="story-empty">{t('Save a dish you haven’t cooked yet to build your tasting wishlist.','收藏尚未做过的菜，建立下一次美食探索清单。')}</p>}
  {(feedback.length>0&&onClearFeedback||story.cooked.length>0&&onFeedback)&&<details className="story-feedback"><summary>{t('Manage cooking feedback','管理烹饪反馈')}</summary><p>{t(`${feedback.length} record(s) include personal feedback. Clear these to reset learnt cooking preferences without removing cooking history or favourites.`,`${feedback.length} 条记录包含个人反馈。清除后会重置学习到的烹饪偏好，但保留烹饪记录和收藏。`)}</p>{onFeedback&&story.cooked.slice(0,feedbackLimit).map(({log,recipe})=><FeedbackEditor key={log.id} log={log} name={recipe?recipeName(s.settings.language,recipe):log.name} t={t} onFeedback={onFeedback}/>)}{onFeedback&&story.cooked.length>feedbackLimit&&<button className="textbtn" onClick={()=>setFeedbackLimit(n=>n+12)}>{t('Show older records','查看更多记录')}</button>}{onClearFeedback&&feedback.length>0&&<button className="secondary" onClick={()=>{if(confirm(t('Clear all personal feedback? Cooking history stays unchanged.','清除所有个人反馈？烹饪历史不会改变。')))onClearFeedback()}}>{t('Clear all feedback','清除全部反馈')}</button>}</details>}
 </section>
}

function FeedbackEditor({log,name,t,onFeedback}:{log:Log;name:string;t:(a:string,b:string)=>string;onFeedback:NonNullable<Props['onFeedback']>}){
 const [editing,setEditing]=useState(false);
 const [v,setV]=useState<CookingFeedback>(log.feedback??{like:'neutral'});
 const change=(next:Partial<CookingFeedback>)=>setV(old=>({...old,...next}));
 return <div className="story-feedback-row"><div><b>{name}</b><small>{log.date} · {log.feedback?(log.feedback.like==='like'?t('Liked','喜欢'):log.feedback.like==='dislike'?t('Not my taste','不合口味'):t('Neutral','普通')):t('No feedback','暂无反馈')}</small></div>
  {!editing&&<button className="textbtn" onClick={()=>{setV(log.feedback??{like:'neutral'});setEditing(true)}}>{log.feedback?t('Edit feedback','修改反馈'):t('Add feedback','添加反馈')}</button>}
  {editing&&<form className="story-feedback-editor" onSubmit={e=>{e.preventDefault();if(v.minutes!==undefined&&(!Number.isFinite(v.minutes)||v.minutes<1||v.minutes>1440))return;onFeedback(log.id,v);setEditing(false)}}>
  <label>{t('Taste','口味')}<select value={v.like} onChange={e=>change({like:e.target.value as CookingFeedback['like']})}><option value="like">{t('Liked','喜欢')}</option><option value="neutral">{t('Neutral','普通')}</option><option value="dislike">{t('Not my taste','不合口味')}</option></select></label>
  <label>{t('Make again?','愿意再做吗？')}<select value={v.again===undefined?'':String(v.again)} onChange={e=>change({again:e.target.value===''?undefined:e.target.value==='true'})}><option value="">{t('Not answered','未选择')}</option><option value="true">{t('Yes','是')}</option><option value="false">{t('No','否')}</option></select></label>
  <label>{t('Difficulty','难度')}<select value={v.difficulty??''} onChange={e=>change({difficulty:e.target.value?(e.target.value as NonNullable<CookingFeedback['difficulty']>):undefined})}><option value="">{t('Not answered','未选择')}</option><option value="easy">{t('Easy','简单')}</option><option value="right">{t('Just right','合适')}</option><option value="hard">{t('Hard','困难')}</option></select></label>
  <label>{t('Actual minutes','实际用时（分钟）')}<input type="number" min="1" max="1440" step="1" value={v.minutes??''} onChange={e=>change({minutes:e.target.value===''?undefined:Number(e.target.value)})}/></label>
  <div className="story-feedback-actions"><button className="primary">{t('Save feedback','保存反馈')}</button><button type="button" className="secondary" onClick={()=>setEditing(false)}>{t('Cancel editing','取消编辑')}</button>{log.feedback&&<button type="button" className="textbtn" onClick={()=>{if(confirm(t('Remove feedback for this cooking record?','清除本次烹饪反馈？'))){onFeedback(log.id,undefined);setEditing(false)}}}>{t('Remove feedback','清除本次反馈')}</button>}</div></form>}
 </div>
}
