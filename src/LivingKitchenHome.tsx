import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowUpRight,ChevronLeft,ChevronRight,Refrigerator,Archive,Utensils} from 'lucide-react';
import {assetUrl} from './buildInfo.ts';
import {dailyTableNote} from './dailyTableNote.ts';
import {useWorkspaceLayout} from './DeviceCapture.tsx';
import {immersiveEnabled} from './immersive/assets.ts';
import {useOriginalKitchenArt} from './immersive/originalKitchenArt.tsx';
import type {Batch} from './model.ts';

const fallbackArt=assetUrl('/art/scenes/kitchen-counter.webp');
/** The approved B phone close-ups use only the reviewed static home image.
 * Desktop Classic View remains the actual ordinary menu and direct controls;
 * the superseded layered desktop sprites are not a production fallback. */
export function LivingKitchenHome({zh,language,today,batches,children,onFridge,onPantry}:{zh:boolean;language:string;today:string;batches:Batch[];children:ReactNode;onFridge:()=>void;onPantry:()=>void}){
 const copy=(en:string,cn:string)=>zh?cn:en,menu=useRef<HTMLDivElement>(null),rail=useRef<HTMLDivElement>(null);
 const compact=!useWorkspaceLayout(701),phone=compact||(matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<600);
 const [slide,setSlide]=useState(0),[reduced,setReduced]=useState(()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 const {url:mobileArt,status:artStatus,markUnavailable}=useOriginalKitchenArt();
 // Keep legacy non-immersive builds unchanged. The approved immersive/Classic
 // experience never substitutes the old blue illustration for the original B.
 const art=mobileArt||(!immersiveEnabled?fallbackArt:null);
 const fridge=batches.filter(b=>b.storage==='Fridge'&&b.qty>0).length,pantry=batches.filter(b=>b.storage==='Pantry'&&b.qty>0).length;
 const goMenu=()=>menu.current?.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
 function jump(next:number){const el=rail.current;if(!el)return;const target=Math.max(0,Math.min(2,next));setSlide(target);const child=el.children[target] as HTMLElement;el.scrollTo({left:child.offsetLeft-el.offsetLeft,behavior:reduced?'instant':'smooth'})}
 const scenes=[{key:'table',name:copy('At the table','在餐桌'),hint:copy('Today’s menu','今日餐单'),action:goMenu,Icon:Utensils},{key:'fridge',name:copy('Open the fridge','打开冰箱'),hint:copy(`${fridge} recorded batches`,`${fridge} 批食材`),action:onFridge,Icon:Refrigerator},{key:'pantry',name:copy('Into the pantry','走进储藏柜'),hint:copy(`${pantry} recorded batches`,`${pantry} 批食材`),action:onPantry,Icon:Archive}];
 return <section className="lived-editorial-home" data-layout="panorama" data-art-status={artStatus} data-art-mode={mobileArt?(phone?'verified-mobile':'verified-original'):immersiveEnabled?'original-unavailable':'existing-art-fallback'} aria-label={copy('The daily table','每日餐桌')}>
  <header className="meal-home-intro lived-editorial-masthead"><div><p className="lived-edition">{copy('THE DAILY TABLE','每日餐桌')} <span>· {new Date(today+'T12:00:00').toLocaleDateString(zh?'zh-CN':'en-AU',{day:'numeric',month:'long'})}</span></p><h1>{dailyTableNote(today,language)}</h1></div><span className="lived-motto">{copy('Eat well. Spend wisely. Waste less.','好好吃饭，理性采购，减少浪费。')}</span></header>
  <div className="lived-editorial-grid"><div className="lived-room-desktop"><div className="lived-room-stage lived-fallback"><div className="lived-room-plane"><img hidden={!art} className="lived-room-background" src={art||undefined} alt={copy('Illustrated Australian kitchen','澳洲家庭厨房插画')} onError={markUnavailable} decoding="async"/></div></div>
  <div className="lived-fallback-links">{scenes.map(({key,name,action,Icon})=><button type="button" key={key} onClick={action}><Icon size={18}/>{name}<ArrowUpRight size={14}/></button>)}</div><div className="lived-room-footer"><small>{immersiveEnabled&&!art?(artStatus==='loading'?copy('Opening the original illustration · choose a place to explore.','正在加载原始插画 · 仍可选择区域探索。'):copy('Original illustration unavailable · choose a place to explore.','原始插画暂不可用 · 仍可选择区域探索。')):copy('An illustrated Australian home · choose a place to explore.','澳洲家庭厨房插画 · 选择区域探索。')}</small><span>{copy('Real stock, real meals.','真实库存，真实餐单。')}</span></div></div>
  <div className="lived-mobile-scenes"><div className="lived-mobile-rail" ref={rail} onScroll={e=>{const el=e.currentTarget;if(el.clientWidth>0)setSlide(Math.max(0,Math.min(2,Math.round(el.scrollLeft/Math.max(1,el.children[0]?.getBoundingClientRect().width||1)))))}} aria-label={copy('Swipe to explore kitchen close-ups','滑动探索厨房近景')}>{scenes.map(({key,name,hint,action,Icon})=><button className={'lived-mobile-scene close-'+key} type="button" key={key} aria-label={name+' · '+hint} onClick={action}><img hidden={!art} src={art||undefined} onError={markUnavailable} alt="" aria-hidden="true"/><span className="mobile-scene-caption"><Icon size={18}/><span><b>{name}</b><small>{hint}</small></span><ArrowUpRight size={16}/></span></button>)}</div><div className="lived-mobile-controls"><button type="button" aria-label={copy('Previous kitchen close-up','上一个厨房近景')} disabled={slide===0} onClick={()=>jump(slide-1)}><ChevronLeft size={18}/></button><div aria-label={copy('Kitchen close-up selection','厨房近景选择')}>{scenes.map((s,i)=><button type="button" key={s.key} aria-label={s.name+' · '+copy('look closer','查看近景')} aria-pressed={i===slide} onClick={()=>jump(i)}/>)}</div><button type="button" aria-label={copy('Next kitchen close-up','下一个厨房近景')} disabled={slide===2} onClick={()=>jump(slide+1)}><ChevronRight size={18}/></button></div></div>
  <div ref={menu} className="lived-editorial-menu">{children}</div></div>
 </section>
}
