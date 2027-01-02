import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Archive,ArrowUpRight,BookOpen,CalendarDays,ChefHat,ChevronDown,DoorOpen,Globe2,Home,Maximize2,Pause,Play,RefreshCw,Refrigerator,ShoppingBasket,Snowflake,Sparkles,Utensils,X} from 'lucide-react';
import type {Batch,Recipe,State} from '../model.ts';
import {batchDisplayName} from '../food-names.ts';
import {chinese,recipeName,tr} from '../i18n.ts';
import {householdDate} from '../weeklyFinance.ts';
import {IngredientIllustration} from '../FoodIllustration.tsx';
import type {KitchenScene,KitchenPlace,KitchenObject} from './kitchenScene.ts';
import {localKitchenQuality,type QualityPreference,type RenderTier} from './quality.ts';
import type {KitchenProfile} from './profiling.ts';
import {useOriginalKitchenArt} from './originalKitchenArt.tsx';
import {householdLighting,type LightPhase} from './lighting.ts';
import './immersive-kitchen.css';

type Storage=Batch['storage'];
type Props={state:State;recipes:Recipe[];sample:boolean;syncNotice?:string;syncWarning:boolean;onBackup:()=>void;onClassic:()=>void;onStorage:(storage:Storage,batch?:Batch)=>void;onAdd:(storage:Storage)=>void;onToday:()=>void;onPlan:()=>void;onCook:()=>void;onShopping:()=>void;onSettings:()=>void;onMonthly?:()=>void;monthlyLabel?:string};
const locations=[['Fridge',Refrigerator],['Freezer',Snowflake],['Pantry',Archive],['Table',Utensils],['Cooktop',ChefHat]] as const;
const storagePlace=(p:KitchenPlace|null):p is Storage=>p==='Fridge'||p==='Freezer'||p==='Pantry';
const labels:Record<KitchenPlace,[string,string]>={Fridge:['Fridge','冷藏室'],Freezer:['Freezer','冷冻室'],Pantry:['Pantry','储藏柜'],Table:['Dining table','餐桌'],Cooktop:['Cooktop','炉灶']};
const phases:Record<LightPhase,[string,string]>={Dawn:['Dawn','清晨'],Day:['Daylight','白天'],Dusk:['Dusk','黄昏'],Night:['Evening light','夜晚']};
const hotspots:Record<KitchenPlace,[number,number]>={Fridge:[80,34],Freezer:[80,65],Pantry:[93,38],Table:[52,63],Cooktop:[45,47]};

export default function ImmersiveKitchen({state,recipes,sample,syncNotice,syncWarning,onBackup,onClassic,onStorage,onAdd,onToday,onPlan,onCook,onShopping,onSettings,onMonthly,monthlyLabel}:Props){
 const zh=chinese(state.settings.language),copy=(en:string,cn:string)=>zh?cn:en,t=(en:string)=>tr(state.settings.language,en);
 const mount=useRef<HTMLDivElement>(null),scene=useRef<KitchenScene|null>(null),root=useRef<HTMLElement>(null);
 const [selected,setSelected]=useState<KitchenPlace|null>(null),[ready,setReady]=useState(false),[error,setError]=useState(''),[animals,setAnimals]=useState(0);
 const [lighting,setLighting]=useState(()=>householdLighting(state.settings)),[ambient,setAmbient]=useState(false),[reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [quality,setQuality]=useState(localKitchenQuality),[renderQuality,setRenderQuality]=useState(quality),[illustrated,setIllustrated]=useState(false);
 const [preference,setPreference]=useState<QualityPreference>('Auto'),[renderTier,setRenderTier]=useState<RenderTier>('Balanced'),[profile,setProfile]=useState<KitchenProfile|null>(null);
 const original=useOriginalKitchenArt();
 const [attempt,setAttempt]=useState(0),[windowOpen,setWindowOpen]=useState(false);
 const onSelectRef=useRef((p:KitchenObject)=>{if(p==='Window')setWindowOpen(v=>!v);else setSelected(old=>old===p?null:p)});
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;
  const oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
  root.current?.focus({preventScroll:true});
  return()=>{document.body.style.overflow=oldOverflow;if(previous?.isConnected)previous.focus({preventScroll:true});}
 },[]);
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);
  media.addEventListener('change',change);return()=>media.removeEventListener('change',change)
 },[]);
 useEffect(()=>{
  const update=()=>setLighting(householdLighting(state.settings));update();const timer=setInterval(update,60_000);
  document.addEventListener('visibilitychange',update);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[state.settings.city,state.settings.stateOrTerritory]);
 useEffect(()=>{
  const element=mount.current;if(!element||illustrated)return;
  setReady(false);setError('');setAnimals(0);setWindowOpen(false);setRenderQuality(quality);
  let alive=true,runtime:KitchenScene|undefined;
  // The illustrated controls are rendered without importing Three.js. A
  // renderer-chunk failure, no WebGL, or a model error all stays usable here.
  void import('./kitchenScene.ts').then(({KitchenScene})=>{
   if(!alive)return;
   runtime=new KitchenScene(element,quality,{
    onReady:()=>{if(alive)setReady(true)},onError:reason=>{if(alive)setError(reason)},
    onSelect:place=>onSelectRef.current(place),onAnimals:count=>{if(alive)setAnimals(count)},onQuality:actual=>{if(alive)setRenderQuality(actual)},onTier:actual=>{if(alive)setRenderTier(actual)},onProfile:data=>{if(alive)setProfile(data)}
   });scene.current=runtime;runtime.setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches);runtime.setLight(householdLighting(state.settings).phase)
  }).catch(()=>{if(alive)setError(copy('3D graphics are unavailable on this device.','此设备暂不支持 3D 图形。'))});
  return()=>{alive=false;runtime?.destroy();if(scene.current===runtime)scene.current=null}

 },[quality,attempt,illustrated]);
 useEffect(()=>{if(error||illustrated){scene.current?.destroy();scene.current=null;setReady(false)}},[error,illustrated]);
 useEffect(()=>{scene.current?.setReduced(reduced)},[reduced]);
 useEffect(()=>{if(ready)scene.current?.setQualityPreference(preference)},[ready,preference]);
 useEffect(()=>{scene.current?.setLight(lighting.phase)},[lighting.phase]);
 useEffect(()=>{if(ready)scene.current?.setAmbientLife(ambient)},[ambient,ready]);
 useEffect(()=>{if(ready)scene.current?.select(selected)},[selected,ready]);
 useEffect(()=>{if(ready)scene.current?.setWindow(windowOpen)},[windowOpen,ready]);
 useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();if(selected)setSelected(null);else onClassic()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[selected,onClassic]);
 const rows=useMemo(()=>storagePlace(selected)?state.batches.filter(b=>b.storage===selected&&b.qty>0):[],[selected,state.batches]);
 const date=householdDate(state.settings).date,meals=state.meals.filter(m=>m.date===date);
 const count=(where:Storage)=>state.batches.filter(b=>b.storage===where&&b.qty>0).length;
 const select=(p:KitchenPlace)=>setSelected(old=>old===p?null:p);
 const reset=()=>{setSelected(null);setWindowOpen(false);scene.current?.reset()};
 return <main ref={root} tabIndex={-1} className="immersive-kitchen" aria-label={ready?copy('Immersive Living Kitchen','沉浸式生活厨房'):copy('Illustrated Living Kitchen','插画生活厨房')} data-render-mode={ready&&!illustrated?'real-webgl':error||illustrated?'original-illustration':'loading'} data-quality={renderQuality} data-render-tier={renderTier} data-light-zone={lighting.timeZone} data-light-source={lighting.source} data-ready={ready} data-selected={selected||''}>
  <div ref={mount} className="immersive-canvas" aria-hidden={!ready}/>
  <header className="immersive-head">
   <div className="immersive-identity"><strong>SpoonHop</strong><span>{copy('The Living Kitchen','生活厨房')}</span>{sample&&<small>{copy('Design sample · simulated records','设计示例 · 模拟数据')}</small>}</div>
   <div className="immersive-header-tools">
    <span className="immersive-phase" role="status"><span aria-hidden="true" className={'immersive-light-dot light-'+lighting.phase.toLowerCase()}/>{lighting.source==='city'?lighting.label:lighting.source==='state'?copy(lighting.label+' local time',lighting.label+' 当地时间'):lighting.source==='device'?copy('Australia · device time','澳洲 · 设备时间'):copy('Australia · eastern fallback','澳洲 · 东部时间备用')} · {copy(...phases[lighting.phase])}</span>
    {onMonthly&&<button className="immersive-control immersive-monthly" onClick={onMonthly}>{monthlyLabel||copy("Monthly goal","月度目标")}</button>}
    <button className="immersive-control immersive-classic" type="button" onClick={onClassic}><BookOpen size={18}/>{copy('Classic View','经典界面')}</button>
   </div>
  </header>
  {!!syncNotice&&<div className={'immersive-sync '+(syncWarning?'immersive-sync-warning':'')} role={syncWarning?'alert':'status'}><span>{syncNotice}</span><button className="immersive-control" onClick={onBackup}>{t('Backup & sync')}</button></div>}
  {!ready&&<>
   <div className="immersive-original" data-art-status={original.status} aria-label={copy('Original illustrated kitchen','原始厨房插画')}>
    {original.url&&<div className="immersive-original-frame"><img src={original.url} onError={original.markUnavailable} alt={copy('Sunlit Australian kitchen with a table, fridge and pantry','阳光下的澳大利亚家庭厨房，带餐桌、冰箱和储藏柜')}/>{locations.map(([place,Icon])=><button type="button" key={place} className="immersive-hotspot" style={{left:hotspots[place][0]+'%',top:hotspots[place][1]+'%'}} aria-label={copy('Explore '+labels[place][0]+' in illustration','从插画探索'+labels[place][1])} onClick={()=>select(place)}><Icon size={17}/></button>)}</div>}
   </div>
   <section className="immersive-illustration-status" aria-label={copy('Kitchen status','厨房状态')}>
    <div><h1>{error||illustrated?copy('Illustrated kitchen','插画厨房'):copy('Opening your 3D kitchen','正在打开 3D 厨房')}</h1><p role={error?'alert':'status'}>{illustrated?copy('Faster illustrated view. Your kitchen controls still work.','更流畅的插画界面，厨房功能保持不变。'):error?copy('3D is unavailable on this device. Your kitchen controls still work.','此设备暂时无法显示 3D，厨房功能仍可使用。'):copy('You can explore the kitchen while the real model loads.','真实模型加载期间也可探索厨房。')}</p>{original.status==='unavailable'&&<small>{copy('The original illustration could not load. Use the controls below.','原始插画暂不可用，请使用下方功能。')}</small>}</div>
    <div className="immersive-illustration-actions">{(error||illustrated)&&<button className="immersive-primary" onClick={()=>{setIllustrated(false);if(original.status==='unavailable')original.retry();if(quality==='desktop'&&/graphics|renderer|context|memory|webgl/i.test(error))setQuality('tablet');setAttempt(n=>n+1)}}>{illustrated?copy('Return to real 3D','返回真实 3D'):copy('Retry 3D','重试 3D')}</button>}<button className="immersive-control" onClick={onClassic}>{copy('Open Classic View','打开经典界面')}</button></div>
   </section>
  </>}
  {ready&&<>
   <div className="immersive-view-tools" aria-label={copy('Camera and animation controls','视角与动画')}>
    <details className="immersive-quality-control"><summary className="immersive-control" aria-label={copy('Graphics quality','画质')}><span>{copy('Quality','画质')} · {copy(renderTier,renderTier==='High'?'高清':renderTier==='Balanced'?'均衡':'流畅')}</span><ChevronDown size={16}/></summary><div className="immersive-quality-options"><label htmlFor="immersive-quality">{copy('Graphics quality','画质设置')}</label><select id="immersive-quality" value={preference} onChange={e=>setPreference(e.target.value as QualityPreference)}><option value="Auto">{copy('Auto (recommended)','自动（推荐）')}</option><option value="High">{copy('High','高清')}</option><option value="Balanced">{copy('Balanced','均衡')}</option><option value="Performance">{copy('Performance','流畅')}</option></select><small>{copy('The scene rests between interactions. Ambient life is optional.','场景在操作间隙静息，可自选环境动画。')}</small><button type="button" className="immersive-control" onClick={()=>setIllustrated(true)}>{copy('Faster illustrated view','更流畅的插画界面')}</button></div></details>
    <button className="immersive-control" type="button" onClick={reset} aria-label={copy('Reset kitchen view','重置视角')}><RefreshCw size={19}/><span>{copy('Reset view','重置视角')}</span></button>
    <button className="immersive-control" type="button" onClick={()=>setWindowOpen(v=>!v)} aria-pressed={windowOpen} aria-label={windowOpen?copy('Close kitchen window','关闭厨房窗户'):copy('Open kitchen window','打开厨房窗户')}><DoorOpen size={19}/><span>{windowOpen?copy('Close window','关闭窗户'):copy('Open window','打开窗户')}</span></button>
    {!reduced&&animals>0&&<button className="immersive-control" type="button" onClick={()=>setAmbient(v=>!v)} aria-pressed={ambient} aria-label={ambient?copy('Pause ambient life','暂停环境动画'):copy('Enable ambient life','开启环境动画')}>{ambient?<Pause size={18}/>:<Play size={18}/>}<span>{ambient?copy('Pause ambient life','暂停环境动画'):copy('Ambient life','环境动画')}</span></button>}
    {!reduced&&animals>0&&<button className="immersive-control" type="button" onClick={()=>scene.current?.replayAnimals()} aria-label={copy('Replay real animal motion','播放动物动画')}><Sparkles size={18}/><span>{copy('A little life','小小生机')}</span></button>}
   </div>
  </>}
   {ready&&profile&&<details className="immersive-diagnostics"><summary>{copy('Local graphics diagnostics','本机图形诊断')} · {profile.tier}</summary><code>{profile.fps??'—'} FPS (active samples) · p50 {profile.frameP50??'—'} ms · p95 {profile.frameP95??'—'} ms<br/>CPU render p95 {profile.cpuP95??'—'} ms · GPU p95 {profile.gpuP95??'unavailable'} ms<br/>{profile.calls} calls · {profile.triangles} tris · {profile.textures} textures · {profile.geometries} geometries<br/>{profile.renderer}</code></details>}
   {ready&&!selected&&<div className="immersive-hint"><span>{copy('Drag to look around · choose a place to explore','拖动探索 · 选择厨房里的物品')}</span></div>}
   {selected&&<aside className={'immersive-panel '+(storagePlace(selected)?'immersive-panel-storage':'immersive-panel-dining')} aria-label={copy(...labels[selected])} aria-live="polite">
    <div className="immersive-panel-heading"><div><span>{copy('YOUR LIVING KITCHEN','你的生活厨房')}</span><h2>{copy(...labels[selected])}</h2></div><button className="immersive-close" type="button" aria-label={copy('Close kitchen detail','关闭详情')} onClick={()=>setSelected(null)}><X size={22}/></button></div>
    {storagePlace(selected)?<>
     <p className="immersive-panel-lead">{copy(rows.length+' recorded ingredient batches',rows.length+' 批已记录食材')}</p>
     {rows.length?<div className="immersive-stock-list">{rows.slice(0,5).map(b=><button type="button" key={b.id} onClick={()=>onStorage(selected,b)}><IngredientIllustration name={b.name} className="immersive-food-thumb"/><span><b>{batchDisplayName(state.settings.language,b)}</b><small>{b.qty} {b.unit}</small></span><ArrowUpRight size={15}/></button>)}</div>:<p className="immersive-empty">{copy('This space is empty. Add groceries to see your real stock here.','这里暂时空着。入库食材后会显示你的真实库存。')}</p>}
     {rows.length>5&&<small>{copy('+'+(rows.length-5)+' more in your inventory','还有 '+(rows.length-5)+' 批食材')}</small>}
     <div className="immersive-actions"><button className="immersive-primary" onClick={()=>onStorage(selected)}>{copy('View inventory','查看库存')} <ArrowUpRight size={17}/></button><button className="immersive-control" onClick={()=>onAdd(selected)}>{t('Add groceries')}</button></div>
    </>:selected==='Table'?<>
     <p className="immersive-panel-lead">{copy('Today’s meal plan','今日餐单')}</p>
     {meals.length?<div className="immersive-meals">{['Breakfast','Lunch','Dinner'].map(slot=>{const meal=meals.find(m=>m.slot===slot);if(!meal)return null;const recipe=recipes.find(r=>r.id===meal.recipeId);return <div key={meal.id}><span>{t(slot)}</span><b>{recipe?recipeName(state.settings.language,recipe):copy('Recorded meal','已记录餐食')}</b>{meal.completedAt&&<small>{copy('Completed','已完成')}</small>}</div>})}</div>:<p className="immersive-empty">{copy('No meals are planned for today yet. Explore ideas or plan your next meal.','今天还没有安排餐食，可以探索菜品或开始计划。')}</p>}
     <div className="immersive-actions"><button className="immersive-primary" onClick={onToday}>{copy('Today’s menu','今日菜单')}<ArrowUpRight size={17}/></button><button className="immersive-control" onClick={onPlan}><CalendarDays size={17}/>{copy('Plan meals','饮食计划')}</button></div>
    </>:<>
     <p className="immersive-panel-lead">{copy('What would you like to eat?','今天想吃什么？')}</p><p className="immersive-empty">{copy('Explore recipes and choose a meal based on your actual ingredients. Your inventory changes only when you confirm what you used.','探索菜谱，结合真实食材选择餐食。只有确认实际使用后，库存才会更新。')}</p>
     <div className="immersive-actions"><button className="immersive-primary" onClick={onCook}>{copy('Explore recipes','探索菜谱')}<ArrowUpRight size={17}/></button><button className="immersive-control" onClick={onPlan}>{copy('Plan meals','饮食计划')}</button></div>
    </>}
   </aside>}
   <nav className="immersive-dock" aria-label={ready?copy('Explore the 3D kitchen','探索 3D 厨房'):copy('Explore the illustrated kitchen','探索插画厨房')}>
    {locations.map(([place,Icon])=><button key={place} type="button" aria-pressed={selected===place} className={selected===place?'selected':''} onClick={()=>select(place)} aria-label={copy(...labels[place])}><Icon size={22} strokeWidth={1.7}/><span>{copy(...labels[place])}</span>{storagePlace(place)&&<small>{count(place)}</small>}</button>)}
    <span className="immersive-dock-divider" aria-hidden="true"/>
    <button type="button" onClick={onShopping} aria-label={copy('Shopping list','购物清单')}><ShoppingBasket size={22}/><span>{copy('Shopping','购物')}</span></button>
    <button type="button" onClick={onSettings} aria-label={copy('Kitchen settings','厨房设置')}><Globe2 size={21}/><span>{copy('Settings','设置')}</span></button>
   </nav>
  <details className="immersive-credits"><summary>{copy('Model & wildlife credits','模型与动物来源')}</summary><div><p>{copy('Room designed for SpoonHop. Materials and plants: Poly Haven, CC0.','SpoonHop 厨房自制。材质及植物：Poly Haven，CC0。')}</p><a href="https://polyhaven.com/" target="_blank" rel="noreferrer">Poly Haven</a><p>{copy('Orange tabby, sulphur-crested cockatoo and rainbow lorikeet by vinish.dev, CC BY 4.0; adapted materials and reduced geometry for this kitchen.','橘猫、黄冠凤头鹦鹉与彩虹吸蜜鹦鹉：vinish.dev，CC BY 4.0；为本厨房调整材质及简化网格。')}</p><a href="https://vinish.dev/free-3d-models/" target="_blank" rel="noreferrer">vinish.dev</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a><p>{copy('Spotted dove and noisy miner: original SpoonHop geometry and rig, with CC0 anatomical reference.','斑鸠与黄脚小鸟：SpoonHop 原创几何与骨骼，使用 CC0 解剖参考。')}</p><a href="https://commons.wikimedia.org/wiki/File:Spotted_dove_(Spilopelia_chinensis)_perched_on_dark_metal_railing.jpg" target="_blank" rel="noreferrer">Gkm563 (dove)</a> · <a href="https://commons.wikimedia.org/wiki/File:Noisy_miner_catching_an_ant.jpg" target="_blank" rel="noreferrer">Glaubradu (miner)</a></div></details>
 </main>
}
