import {useState,useRef,type PointerEvent} from 'react';
import {Leaf,Pencil} from 'lucide-react';
import {auCatalogue,searchCatalogue,type CatalogueEntry} from './auCatalogue.ts';
import {foodCare,storageGuide,suggestedCheckDate} from './storage.ts';
import {IngredientIllustration} from './FoodIllustration.tsx';
import {validFoodSketch,SKETCH_LIMIT} from './foodSketch.ts';
import {key,foodProductKey,type Batch,type FoodProfile} from './model.ts';
import {chinese,tr} from './i18n.ts';

export function GrocerySuggestions({query,storage,context,language,onChoose,batches=[]}:{batches?:Batch[];query:string;storage:Batch['storage'];context?:Batch['storage'];language:string;onChoose:(entry:CatalogueEntry)=>void}){
 const zh=chinese(language),[selected,setSelected]=useState(''),[all,setAll]=useState(false);
 const term=query.trim(),ready=Array.from(term).length>=(/\p{Script=Han}/u.test(term)?1:3),contextual=context&&!term;
 if(term&&(!ready||term===selected))return null;
 if(!ready&&!contextual)return null;
 const matches=ready?searchCatalogue(term,undefined,auCatalogue.length):auCatalogue;
 const preferred=matches.filter(x=>foodCare(x.name).recommended===storage);
 const others=matches.filter(x=>foodCare(x.name).recommended!==storage);
 const priority=(entry:CatalogueEntry)=>storage==='Pantry'?(['Pantry staples','Seasonings & oils','Canned & preserved','Snacks & sweets'].includes(entry.group)?0:1):storage==='Freezer'?(entry.group==='Frozen & heat-and-eat'?0:1):0;
 const results=ready?(preferred.length?[...preferred,...others]:others).slice(0,all?24:6):[...preferred].sort((a,b)=>priority(a)-priority(b)).slice(0,6);
 const choose=(e:CatalogueEntry)=>{setSelected(e.name);setAll(false);onChoose(e)};
 return <section className="grocery-suggest" aria-label={zh?'食材建议':'Suggested groceries'}>
  <div className="grocery-suggest-head"><b>{zh?(ready?'匹配食材':'适合当前储藏区'):(ready?'Matching groceries':'Common foods for this space')}</b>{ready&&matches.length>6&&<button type="button" className="textbtn" onClick={()=>setAll(v=>!v)}>{zh?(all?'收起':'更多'):(all?'Show less':'More')}</button>}</div>
  {results.length?<div className="grocery-suggest-list">{results.map(item=><button type="button" className="grocery-suggest-item" key={item.name} onClick={()=>choose(item)}><IngredientIllustration name={item.name} className="grocery-suggest-art"/><span><strong>{zh?item.zh:item.name}</strong><small>{tr(language,foodCare(item.name).recommended||'Storage')} {foodCare(item.name).recommended!==storage&&(zh?'· 其他储藏区':'· Other space')}</small>{batches.some(b=>key(b.name)===key(item.name)&&b.qty>0)&&<small className="grocery-in-stock">{zh?'已有：':'In your kitchen: '}{batches.filter(b=>key(b.name)===key(item.name)&&b.qty>0).map(b=>b.qty+' '+b.unit).join(' + ')}</small>}</span></button>)}</div>:<p role="status">{zh?'没有匹配食材，可以保留手动名称并画一个小图。':'No match. Keep your own name and optionally sketch it.'}</p>}
 </section>
}
/** A non-blocking duplicate-purchase cue; no claim about remaining safety. */
export function ExistingStock({name,food,batches,language}:{name:string;food?:FoodProfile;batches:readonly Batch[];language:string}){
 if(!name.trim())return null;
 const product=food?.barcode?foodProductKey({name,food}):undefined;
 const matches=batches.filter(b=>b.qty>0&&(product?foodProductKey(b)===product:key(b.name)===key(name)));
 if(!matches.length)return null;
 const zh=chinese(language);const groups=new Map<string,{qty:number;unit:Batch['unit'];storage:Batch['storage']}>();
 for(const b of matches){const id=b.unit+'|'+b.storage,old=groups.get(id);groups.set(id,{qty:(old?.qty||0)+b.qty,unit:b.unit,storage:b.storage});}
 const entries=[...groups.values()];
 return <p className="grocery-existing-stock" role="status"><strong>{zh?'采购前看一看：':'Already in your kitchen: '}</strong>{entries.slice(0,3).map(g=>`${Math.round(g.qty*1000)/1000} ${g.unit} · ${tr(language,g.storage)}`).join(' / ')}{entries.length>3?' + '+(entries.length-3):''}<small>{zh?'请检查现有食品，再决定是否补货。':'Check what you have before buying more.'}</small></p>;
}

export function CareCard({batch,language,onStorage,onReminder,openGuidance=false}:{batch:Batch;language:string;onStorage?:(s:Batch['storage'])=>void;onReminder?:(date:string)=>void;openGuidance?:boolean}){
 if(!batch.name.trim())return null;
 const zh=chinese(language),g=storageGuide(batch.name,batch.storage,!!batch.openedDate),suggestion=suggestedCheckDate(batch.name,batch.storage,batch.purchaseDate,batch.date,batch.openedDate);
 const different=g.recommended&&g.recommended!==batch.storage;
 return <section className="grocery-care"><Leaf size={20} aria-hidden="true"/><div>
  <strong>{zh?'如何保鲜':'Keep it fresh'}</strong>
  {g.recommended&&<p className="grocery-care-place">{zh?'通常建议：':'Usually best in: '}<b>{tr(language,g.recommended)}</b>{different&&onStorage&&<button type="button" className="textbtn" onClick={()=>onStorage(g.recommended!)}>{zh?'改用建议位置':'Use suggested space'}</button>}</p>}
  {different&&<small>{zh?'仍可保留所选位置；如果是不同包装或处理方式，请遵循实际标签。':'You can keep your choice. Follow the actual label and preparation.'}</small>}
  <p>{zh?g.zh:g.body}</p>
  {suggestion&&<p className="grocery-care-check"><b>{zh?'建议检查：':'Check around: '}{batch.reminder||suggestion.date}</b><small>{zh?'提前检查提醒，不是食用期限。':'An early review reminder, not an expiry date.'}</small>{onReminder&&batch.reminder!==suggestion.date&&<button type="button" className="textbtn" onClick={()=>onReminder(suggestion.date)}>{zh?'采用建议日期':'Use suggested date'}</button>}</p>}
  {!suggestion&&<small>{zh?'没有可靠统一日期时，以真实包装为准。':'No reliable common date; follow the actual label.'}</small>}
  <details open={openGuidance||undefined}><summary>{zh?'来源及注意事项':'Source & limitations'}</summary><small>{zh?'冷藏保持低于 5°C。真实储存条件和包装食用期限优先；检查提醒不保证食品安全。':'Keep your fridge below 5°C. Actual storage and printed use-by instructions take priority; a check does not establish safety.'}</small> <a href={g.source} target="_blank" rel="noreferrer">{zh?'澳洲储存指引':'Australian storage guidance'}</a></details>
 </div></section>
}
export function SketchArt({value,className=''}:{value?:string;className?:string}){
 if(!validFoodSketch(value))return null;
 return <svg className={className} viewBox="0 0 100 100" role="img" aria-label="Your food sketch"><g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{value.split(';').map((s,i)=><polyline key={i} points={s.split(' ').length===1?s+' '+s:s}/>)}</g></svg>
}
export function FoodSketchEditor({name,value,onChange,language}:{name:string;value?:string;onChange:(v?:string)=>void;language:string}){
 const zh=chinese(language),[open,setOpen]=useState(false),active=useRef<number|null>(null),draft=useRef(value||'');
 if(!name.trim())return null;
 const coordinate=(e:PointerEvent<SVGSVGElement>)=>{const r=e.currentTarget.getBoundingClientRect();return [Math.max(0,Math.min(99,Math.round((e.clientX-r.left)/r.width*99))),Math.max(0,Math.min(99,Math.round((e.clientY-r.top)/r.height*99)))].join(',')};
 const update=(v:string)=>{if(v.length<=SKETCH_LIMIT){draft.current=v;onChange(v||undefined)}};
 return <div className="grocery-sketch"><button type="button" className="secondary" onClick={()=>{draft.current=value||'';setOpen(!open)}} aria-expanded={open}><Pencil size={17}/>{zh?(value?'编辑个人手绘':'画个食材小图（可选）'):(value?'Edit your sketch':'Sketch your food (optional)')}</button>
 {open&&<div className="grocery-sketch-panel"><p>{zh?'画出食材的样子，方便下次认出来。':'Draw a quick reminder of what this food looks like.'}</p><svg viewBox="0 0 100 100" role="img" aria-label={zh?'手绘画板':'Food drawing pad'} onPointerDown={e=>{if(active.current!==null)return;e.currentTarget.setPointerCapture(e.pointerId);active.current=e.pointerId;const next=(draft.current?draft.current+';':'')+coordinate(e);update(next)}} onPointerMove={e=>{if(active.current!==e.pointerId)return;const p=coordinate(e);if(draft.current.split(/[ ;]/).at(-1)!==p)update(draft.current+' '+p)}} onPointerUp={()=>{active.current=null}} onPointerCancel={()=>{active.current=null}}><rect width="100" height="100" fill="transparent"/><g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{(value||'').split(';').filter(Boolean).map((s,i)=><polyline points={s.includes(' ')?s:s+' '+s} key={i}/>)}</g></svg><div className="grocery-sketch-actions"><button type="button" className="textbtn" onClick={()=>update(draft.current.split(';').slice(0,-1).join(';'))}>{zh?'撤销一笔':'Undo stroke'}</button><button type="button" className="textbtn" onClick={()=>update('')}>{zh?'清空':'Clear'}</button><button type="button" className="secondary" onClick={()=>setOpen(false)}>{zh?'完成':'Done'}</button></div>{(value?.length||0)>1100&&<small>{zh?'已接近手绘长度上限，可撤销一笔。':'Drawing limit is near; undo a stroke to continue.'}</small>}</div>}
 </div>
}
