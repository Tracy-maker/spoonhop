import {useEffect,useRef,useState,type ReactNode,type PointerEvent} from 'react';
import {ArrowUpRight,ChevronLeft,ChevronRight,Refrigerator,Archive,Utensils,Sparkles} from 'lucide-react';
import {assetUrl} from './buildInfo.ts';
import {dailyTableNote} from './dailyTableNote.ts';
import type {Batch} from './model.ts';

// The owner-approved original assets are private-review-only while the
// non-destructive $0 gallery publication gate is unresolved. Public builds
// fall back to the existing reviewed scene and direct navigation, never a
// speculative public URL or the review-only asset paths.
const reviewIllustration=import.meta.env.VITE_EDITORIAL_REVIEW==='1';
const reviewArt=(name:string)=>assetUrl('/art/scenes/living-kitchen-review/'+name+'.webp');
const fallbackArt=assetUrl('/art/scenes/kitchen-counter.webp');

/** Original illustration and separate transparency layers, with CSS spatial
 * camera movement. Illustrations are not volumetric models or food stock.
 * A finite entrance and user-triggered replay avoid continuous motion. */
function SceneAnimals(){return <div className="lived-animals" aria-hidden="true">
 <span className="lived-animal lived-cat"><img className="cat-body" src={reviewArt('cat')} alt=""/><img className="cat-ear" src={reviewArt('cat')} alt=""/></span>
 <span className="lived-animal lived-bird dove"><img src={reviewArt('dove')} alt=""/></span>
 <span className="lived-animal lived-bird cockatoo"><img src={reviewArt('cockatoo')} alt=""/></span>
 <span className="lived-animal lived-bird noisy-miner"><img src={reviewArt('noisy-miner')} alt=""/></span>
 </div>}

export function LivingKitchenHome({zh,language,today,batches,children,onFridge,onPantry}:{zh:boolean;language:string;today:string;batches:Batch[];children:ReactNode;onFridge:()=>void;onPantry:()=>void}){
 const copy=(en:string,cn:string)=>zh?cn:en,stage=useRef<HTMLDivElement>(null),menu=useRef<HTMLDivElement>(null),rail=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;id:number;moved:boolean}|null>(null);
 const [slide,setSlide]=useState(0),[artAvailable,setArtAvailable]=useState(reviewIllustration),[replay,setReplay]=useState(0),[reduced,setReduced]=useState(()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const art=artAvailable?reviewArt('home'):fallbackArt;
 const fridge=batches.filter(b=>b.storage==='Fridge'&&b.qty>0).length,pantry=batches.filter(b=>b.storage==='Pantry'&&b.qty>0).length;
 const goMenu=()=>menu.current?.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
 const animateAnimals=()=>{if(artAvailable&&!reduced)setReplay(n=>n+1)};
 useEffect(()=>{const el=stage.current;if(!el)return;const motion=matchMedia('(prefers-reduced-motion: reduce)');let frame=0;const render=()=>{frame=0;if(motion.matches){el.style.setProperty('--depth-scroll','0px');el.dataset.scrollFrame='0';return}const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const t=Math.max(-1,Math.min(1,(innerHeight*.45-r.top)/Math.max(1,r.height)));el.style.setProperty('--depth-scroll',`${t*19}px`);el.dataset.scrollFrame=t.toFixed(3)};const request=()=>{if(!frame)frame=requestAnimationFrame(render)};const preference=()=>{setReduced(motion.matches);request()};window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request,{passive:true});motion.addEventListener('change',preference);render();return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',request);window.removeEventListener('resize',request);motion.removeEventListener('change',preference)}},[]);
 function move(e:PointerEvent<HTMLDivElement>){if(reduced||!artAvailable)return;const el=e.currentTarget,r=el.getBoundingClientRect();if(e.pointerType==='touch'){const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)){d.moved=true;el.style.setProperty('--depth-x',`${Math.max(-18,Math.min(18,dx*.13))}px`);el.style.setProperty('--depth-y',`${Math.max(-8,Math.min(8,dy*.06))}px`);el.dataset.pointerFrame=`touch:${dx.toFixed(0)},${dy.toFixed(0)}`}return}if(!matchMedia('(pointer:fine)').matches)return;const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.setProperty('--depth-x',`${x*22}px`);el.style.setProperty('--depth-y',`${y*15}px`);el.dataset.pointerFrame=`${x.toFixed(3)},${y.toFixed(3)}`}
 function down(e:PointerEvent<HTMLDivElement>){if(!artAvailable||reduced||(e.target instanceof Element&&e.target.closest('button')))return;if(e.pointerType==='touch'){drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}else animateAnimals()}
 function up(e:PointerEvent<HTMLDivElement>){const d=drag.current;if(d?.id===e.pointerId){if(!d.moved&&e.type==='pointerup')animateAnimals();drag.current=null;leave();if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}
 function leave(){stage.current?.style.removeProperty('--depth-x');stage.current?.style.removeProperty('--depth-y')}
 function jump(next:number){const el=rail.current;if(!el)return;const target=Math.max(0,Math.min(2,next));setSlide(target);const child=el.children[target] as HTMLElement;el.scrollTo({left:child.offsetLeft-el.offsetLeft,behavior:reduced?'instant':'smooth'})}
 const scenes=[{key:'table',name:copy('At the table','在餐桌'),hint:copy('Today’s menu','今日餐单'),action:goMenu,Icon:Utensils},{key:'fridge',name:copy('Open the fridge','打开冰箱'),hint:copy(`${fridge} recorded batches`,`${fridge} 批食材`),action:onFridge,Icon:Refrigerator},{key:'pantry',name:copy('Into the pantry','走进储藏柜'),hint:copy(`${pantry} recorded batches`,`${pantry} 批食材`),action:onPantry,Icon:Archive}];
 return <section className="lived-editorial-home" data-layout="panorama" data-art-mode={artAvailable?'owner-reviewed-preview':'existing-art-fallback'} aria-label={copy('The daily table','每日餐桌')}>
  <header className="meal-home-intro lived-editorial-masthead"><div><p className="lived-edition">{copy('THE DAILY TABLE','每日餐桌')} <span>· {new Date(today+'T12:00:00').toLocaleDateString(zh?'zh-CN':'en-AU',{day:'numeric',month:'long'})}</span></p><h1>{dailyTableNote(today,language)}</h1></div><span className="lived-motto">{copy('Eat well. Spend wisely. Waste less.','好好吃饭，理性采购，减少浪费。')}</span></header>
  <div className="lived-editorial-grid"><div className="lived-room-desktop"><div className={'lived-room-stage '+(!artAvailable?'lived-fallback':'')} ref={stage} onPointerMove={move} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave}>
   <div className="lived-room-plane"><img className="lived-room-background" src={art} onError={()=>setArtAvailable(false)} alt={artAvailable?copy('Illustrated sunlit Australian kitchen with flowers, an orange cat on the rug, and a sulphur-crested cockatoo, spotted dove and noisy miner outside the window','阳光厨房插画：鲜花、地毯上的橘猫、窗外黄冠凤头鹦鹉、斑鸠和黄脚小鸟'):copy('Illustrated kitchen','厨房插画')} decoding="async"/>
    {artAvailable&&<><SceneAnimals key={replay}/><img className="lived-room-foreground" src={art} alt="" aria-hidden="true" decoding="async"/>{scenes.map(({key,name,action})=><button className={'lived-room-pin pin-'+key} type="button" key={key} aria-label={copy('Explore ','探索')+name} onClick={action}><i aria-hidden="true"/><span>{name}</span><ArrowUpRight size={14}/></button>)}</>}
   </div></div>{!artAvailable&&<div className="lived-fallback-links">{scenes.map(({key,name,action,Icon})=><button key={key} onClick={action}><Icon size={18}/>{name}<ArrowUpRight size={14}/></button>)}</div>}<div className="lived-room-footer"><small>{copy('An illustrated Australian home · choose a place to explore.','澳洲家庭厨房插画 · 选择区域探索。')}</small>{artAvailable&&!reduced&&<button type="button" className="lived-motion-replay" onClick={animateAnimals}><Sparkles size={15}/>{copy('A little life','看一看小动物')}</button>}<span>{copy('Real stock, real meals.','真实库存，真实餐单。')}</span></div></div>
  <div className="lived-mobile-scenes"><div className="lived-mobile-rail" ref={rail} onScroll={e=>{const el=e.currentTarget;if(el.clientWidth>0)setSlide(Math.max(0,Math.min(2,Math.round(el.scrollLeft/Math.max(1,el.children[0]?.getBoundingClientRect().width||1)))))}} aria-label={copy('Swipe to explore kitchen close-ups','滑动探索厨房近景')}>{scenes.map(({key,name,hint,action,Icon})=><button className={'lived-mobile-scene close-'+key} type="button" key={key} aria-label={name+' · '+hint} onClick={action}><img src={art} onError={()=>setArtAvailable(false)} alt="" aria-hidden="true"/><span className="mobile-scene-caption"><Icon size={18}/><span><b>{name}</b><small>{hint}</small></span><ArrowUpRight size={16}/></span></button>)}</div><div className="lived-mobile-controls"><button type="button" aria-label={copy('Previous kitchen close-up','上一个厨房近景')} disabled={slide===0} onClick={()=>jump(slide-1)}><ChevronLeft size={18}/></button><div aria-label={copy('Kitchen close-up selection','厨房近景选择')}>{scenes.map((s,i)=><button type="button" key={s.key} aria-label={s.name+' · '+copy('look closer','查看近景')} aria-pressed={i===slide} onClick={()=>jump(i)}/>)}</div><button type="button" aria-label={copy('Next kitchen close-up','下一个厨房近景')} disabled={slide===2} onClick={()=>jump(slide+1)}><ChevronRight size={18}/></button></div></div>
  <div ref={menu} className="lived-editorial-menu">{children}</div></div>
 </section>
}
