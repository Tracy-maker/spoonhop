import React,{useEffect,useId,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Check,Clock,Pause,Play} from 'lucide-react';
import {scaled,type Recipe,type Need,type CookingFeedback} from './model.ts';
import {substitutes} from './substitutions.ts';
import {chinese} from './i18n.ts';
import {CookingStep,stepAction} from './CookingStep.tsx';

export type CookSessionProps={r:Recipe;servings:number;avoid:string;language:string;reviewOnly?:boolean;onFinish:(n:Need[],leftovers:number,feedback?:CookingFeedback)=>void};

function Field({label,children}:{label:string;children:React.ReactElement<{id?:string}>}){
 const id=useId();
 return <div className="field"><label htmlFor={id}>{label}</label>{React.cloneElement(children,{id})}</div>;
}

function contextualTimer(text:string){return stepAction(text)==='Cook'||/\b(?:minute|minutes|mins?|seconds?|rest|marinate|soak|chill|rise|proof|bake|simmer)\b|分钟|秒|静置|腌制|冷藏|浸泡|发酵/.test(text.toLowerCase())}

export function CookSession({r,servings,onFinish,avoid,language,reviewOnly=false}:CookSessionProps){
 const zh=chinese(language);
 const t=(en:string,cn:string)=>zh?cn:en;
 const steps=r.steps.length?r.steps:[t('Follow your own recipe.','请按照自己的食谱制作。')];
 const [step,setStep]=useState(0);
 const [review,setReview]=useState(reviewOnly);
 const [seconds,setSeconds]=useState(0);
 const [running,setRunning]=useState(false);
 const [deadline,setDeadline]=useState<number|null>(null);
 const [duration,setDuration]=useState(5);
 const [timerOpen,setTimerOpen]=useState(()=>contextualTimer(steps[0]||''));
 const [timerFinished,setTimerFinished]=useState(false);
 const [used,setUsed]=useState(()=>scaled(r,servings));
 const [leftovers,setLeftovers]=useState(0);
 const [feedback,setFeedback]=useState<CookingFeedback|undefined>();
 const [busy,setBusy]=useState(false);
 const finishing=useRef(false),guard=useRef<ReturnType<typeof setTimeout>|null>(null);
 const stageHeading=useRef<HTMLHeadingElement>(null),firstRender=useRef(true);
 const activeStep=Math.min(step,steps.length-1),last=activeStep===steps.length-1;
 const startTimer=(value:number)=>{
  const s=Math.max(0,Math.round(value));
  setTimerFinished(false);setSeconds(s);setDeadline(s?Date.now()+s*1000:null);setRunning(s>0);setTimerOpen(true);
 };
 const toggleTimer=()=>{
  if(running){setSeconds(Math.max(0,Math.ceil(((deadline||Date.now())-Date.now())/1000)));setDeadline(null);setRunning(false)}
  else if(seconds)startTimer(seconds);else setTimerOpen(true);
 };
 const addMinute=()=>{if(running&&deadline){setDeadline(deadline+60000);setSeconds(n=>n+60)}else{setSeconds(n=>n+60);setTimerFinished(false)}};
 const resetTimer=()=>{setSeconds(0);setDeadline(null);setRunning(false);setTimerFinished(false)};
 useEffect(()=>{
  if(!running||!deadline)return;
  const tick=()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));setSeconds(left);if(!left){setRunning(false);setDeadline(null);setTimerFinished(true)}};
  tick();const interval=setInterval(tick,250);return()=>clearInterval(interval);
 },[running,deadline]);
 useEffect(()=>{if(firstRender.current){firstRender.current=false;return}stageHeading.current?.focus({preventScroll:true});stageHeading.current?.closest('dialog')?.scrollTo({top:0,behavior:'auto'})},[activeStep,review]);
 useEffect(()=>()=>{if(guard.current)clearTimeout(guard.current)},[]);
 function navigate(next:number){
  const target=Math.max(0,Math.min(steps.length-1,next));
  setStep(target);setReview(false);setTimerOpen(contextualTimer(steps[target]||''));
 }
 function showReview(){setReview(true);setTimerOpen(running||seconds>0||timerFinished)}
 function submit(){
  if(finishing.current)return;
  finishing.current=true;setBusy(true);
  try{onFinish(used.filter(n=>n.qty>0),leftovers,feedback)}
  finally{guard.current=setTimeout(()=>{finishing.current=false;setBusy(false)},700)}
 }
 const showTimer=!reviewOnly&&(timerOpen||running||seconds>0||timerFinished);
 const timer=<section className={'session-timer'+(running||seconds>0||timerFinished?' session-timer-live':'')} aria-label={t('Kitchen timer','厨房计时器')}>
  <div className="session-timer-heading">
   <Clock size={18} aria-hidden="true"/><h3>{t('Manual timer','手动计时')}</h3>
   {!running&&!seconds&&!timerFinished&&<button className="textbtn session-hide-timer" onClick={()=>setTimerOpen(false)}>{t('Hide','隐藏')}</button>}
  </div>
  <div className="session-timer-display">
   <strong role="timer" aria-label={t('Time remaining','剩余时间')}>{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</strong>
   <button className="timer-play" disabled={!seconds&&!running} aria-label={running?t('Pause','暂停'):seconds?t('Continue','继续'):t('Start','开始')} onClick={toggleTimer}>{running?<Pause size={24}/>:<Play size={24}/>}</button>
  </div>
  {timerFinished&&<p className="session-timer-finished" role="status">{t('Timer finished. Check your food.','计时结束，请检查食物。')}</p>}
  {(running||seconds>0||timerFinished)&&<div className="session-timer-tools"><button className="textbtn session-add-minute" onClick={addMinute}>{t('+ 1 min','+ 1 分钟')}</button><button className="textbtn session-reset" onClick={resetTimer}>{t('Reset','重置')}</button></div>}
  <details className="session-timer-settings" open={!running&&seconds===0?true:undefined}><summary>{t('Set your own time','设置自己的时间')}</summary><small>{t('Use the recipe or package instructions to choose a time.','请根据菜谱或包装说明选择计时长度。')}</small><div className="session-timer-presets">
   <button className="secondary" onClick={()=>startTimer(120)}>{t('2 min','2 分钟')}</button>
   <button className="secondary" onClick={()=>startTimer(300)}>{t('5 min','5 分钟')}</button>
  </div>
  <div className="session-timer-custom">
   <Field label={t('Custom timer (minutes)','自定义计时（分钟）')}><input type="number" min="1" max="180" value={duration} onChange={e=>setDuration(Math.max(1,Math.min(180,Number(e.target.value)||1)))}/></Field>
   <button className="secondary" onClick={()=>startTimer(Math.round(duration*60))}>{t('Set custom timer','设置计时')}</button>
  </div></details>
 </section>;
 return <div className="cook-session" data-phase={review?'review':'step'}>
  {!reviewOnly&&<><div className="session-progress-head"><span className="session-recipe-name">{r.name}</span><span>{review?t('Review','确认'):t('Step '+(activeStep+1)+' of '+steps.length,'第 '+(activeStep+1)+' 步，共 '+steps.length+' 步')}</span></div>
  <progress className="session-progress sr-only" value={review?steps.length:activeStep+1} max={steps.length} aria-label={t('Cooking progress','烹饪进度')}/><div className="session-progress-dots" data-many={steps.length>10} aria-hidden="true">{steps.length>10?<span className="session-progress-track"><span style={{width:((review?steps.length:activeStep+1)/steps.length*100)+'%'}}/></span>:steps.map((_,i)=><i key={i} data-completed={review||i<=activeStep}/>)}</div></>}
  {!review?<section className="session-step">
   <h3 ref={stageHeading} tabIndex={-1} className="session-stage-heading sr-only">{t('Step '+(activeStep+1),'第 '+(activeStep+1)+' 步')}</h3>
   <CookingStep key={activeStep} text={steps[activeStep]} language={language}>
   {showTimer?timer:<button className="secondary session-timer-open" onClick={()=>setTimerOpen(true)}><Clock size={18} aria-hidden="true"/> {t('Kitchen timer','厨房计时器')}</button>}</CookingStep>
   <div className="session-navigation">
    <button className="secondary" disabled={activeStep===0} onClick={()=>navigate(activeStep-1)}><ChevronLeft size={18} aria-hidden="true"/>{t('Previous','上一步')}</button>
    <button className="primary" onClick={()=>last?showReview():navigate(activeStep+1)}>{last?t('Review & finish','确认并完成'):t('Next step','下一步')}{last?<Check size={17} aria-hidden="true"/>:<ChevronRight size={18} aria-hidden="true"/>}</button>
   </div>
   {!last&&<button className="textbtn session-review-shortcut" onClick={showReview}>{t('Review & finish','确认并完成')}</button>}
  </section>:<section className="session-review">
   <h3 ref={stageHeading} tabIndex={-1} className="session-stage-heading">{t('Confirm actual amounts','确认实际用量')}</h3>
   <p>{t('Change quantities to match what you actually used. Missing stock must be added first or enter zero if you skipped it.','请按实际用量修改。库存不足时先补充食材；未使用的食材请填写零。')}</p>
   {showTimer&&timer}
   <div className="session-used">
    {used.map((n,i)=>{
     const original=r.ingredients[i],options=original?substitutes(original,avoid):[];
     return <div key={i} className="session-ingredient">
      {options.length>0&&<Field label={t('Actual ingredient for '+original.name,'实际使用的食材：'+original.name)}><select value={n.name} onChange={e=>setUsed(x=>x.map((z,j)=>i===j?{...z,name:e.target.value,qty:0}:z))}><option>{original.name}</option>{options.map(o=><option key={o}>{o}</option>)}</select></Field>}
      <Field label={n.name+' ('+n.unit+')'}><input type="number" min="0" step="any" value={n.qty} onChange={e=>setUsed(x=>x.map((z,j)=>i===j?{...z,qty:Math.max(0,Number(e.target.value))}:z))}/></Field>
      {n.name!==original?.name&&<small>{t('Substitution changes taste and possibly allergens. Enter the actual quantity, not an automatic conversion.','替换可能改变口味和过敏原。请输入实际用量，不会自动换算。')}</small>}
     </div>;
    })}
   </div>
   <Field label={t('Leftover portions (optional)','剩余份数（可选）')}><input type="number" min="0" step="1" value={leftovers} onChange={e=>setLeftovers(Number(e.target.value))}/></Field>
   <details className="session-feedback">
    <summary>{t('How did it go? (optional)','做得怎么样？（可选）')}</summary>
    <div className="session-feedback-choices">{(['like','neutral','dislike'] as const).map(like=><button key={like} className={feedback?.like===like?'primary':'secondary'} aria-pressed={feedback?.like===like} onClick={()=>setFeedback(f=>({...f,like}))}>{like==='like'?t('Loved it','很喜欢'):like==='neutral'?t('It was okay','还不错'):t('Not for me','不适合我')}</button>)}</div>
    {feedback&&<>
     <Field label={t('Would cook again','还会做吗')}><select value={feedback.again===undefined?'':String(feedback.again)} onChange={e=>setFeedback(f=>f&&({...f,again:e.target.value===''?undefined:e.target.value==='true'}))}><option value="">{t('Not sure','不确定')}</option><option value="true">{t('Yes','会')}</option><option value="false">{t('No','不会')}</option></select></Field>
     <Field label={t('Difficulty','难度')}><select value={feedback.difficulty||''} onChange={e=>setFeedback(f=>f&&({...f,difficulty:(e.target.value||undefined) as CookingFeedback['difficulty']}))}><option value="">{t('Not rated','未评分')}</option><option value="easy">{t('Easy','简单')}</option><option value="right">{t('Just right','刚刚好')}</option><option value="hard">{t('Hard','困难')}</option></select></Field>
     <Field label={t('Actual cooking minutes','实际烹饪分钟数')}><input type="number" min="0" max="1440" value={feedback.minutes??''} onChange={e=>setFeedback(f=>f&&({...f,minutes:e.target.value===''?undefined:Math.max(0,Math.min(1440,Number(e.target.value)))}))}/></Field>
     <button className="textbtn" onClick={()=>setFeedback(undefined)}>{t('Clear feedback','清除反馈')}</button>
    </>}
   </details>
   <div className="session-confirm">
    <button className="primary" disabled={busy} aria-busy={busy} onClick={submit}><Check size={18} aria-hidden="true"/>{t('Confirm cooking & update fridge','确认烹饪并扣减库存')}</button>
    {!reviewOnly&&<button className="textbtn" disabled={busy} onClick={()=>navigate(activeStep)}><ChevronLeft size={17} aria-hidden="true"/>{t('Back to steps','返回烹饪步骤')}</button>}
   </div>
  </section>}
 </div>;
}

export default CookSession;
