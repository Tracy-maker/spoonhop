import {useId,useMemo,useState} from 'react';
import {Archive,DoorClosed,DoorOpen,List,Minus,Package,Plus,Refrigerator,Search,Snowflake} from 'lucide-react';
import {expired,soon,overdue,key,type Batch} from './model.ts';
import {batchDisplayName} from './food-names.ts';
import {foodSearch} from './food.ts';
import {chinese} from './i18n.ts';
import './fridge-redesign.css';
import {ingredientIllustration,sceneIllustration} from './visualAssets.ts';
import {IngredientIllustration,FoodIllustration} from './FoodIllustration.tsx';

type Storage=Batch['storage'];
const storages:Storage[]=['Fridge','Freezer','Pantry'];
const storageText:Record<Storage,string>={Fridge:'冷藏',Freezer:'冷冻',Pantry:'储藏柜'};
const storageIcons={Fridge:Refrigerator,Freezer:Snowflake,Pantry:Archive};
function IngredientArt({batch,className=''}:{batch:Batch;className?:string}){return ingredientIllustration(batch.name,batch.food?.category)?<span className={'fridge-ingredient-art '+className}><IngredientIllustration name={batch.name} category={batch.food?.category}/></span>:null}
function stateFor(b:Batch){return expired(b)?'expired':overdue(b)?'overdue':soon(b)?'soon':'normal'}
export function QuickEditor({batch,zh,onSave,onDetails}:{batch:Batch;zh:boolean;onSave:(qty:number,storage:Storage)=>void;onDetails:()=>void}){
 const tr=(en:string,cn:string)=>zh?cn:en,quantityId=useId(),storageId=useId();
 const [qty,setQty]=useState(String(batch.qty)),[storage,setStorage]=useState<Storage>(batch.storage);
 const value=Number(qty),valid=qty.trim()!==''&&Number.isFinite(value)&&value>=.00001&&value<=1e9;
 const step=(batch.unit==='kg'||batch.unit==='L') ? .1 : 1,changed=valid&&(value!==batch.qty||storage!==batch.storage);
 const adjust=(n:number)=>setQty(String(Math.round(n*100000)/100000));
 return <form className="fridge-quick-editor" onSubmit={e=>{e.preventDefault();if(changed)onSave(value,storage)}}>
   <label htmlFor={quantityId} className="fridge-quantity-label">{tr('Quantity','数量')}</label>
   <div className="fridge-quantity-control"><button type="button" aria-label={tr('Decrease quantity','减少数量')} onClick={()=>adjust(value-step)} disabled={!valid||value-step<.00001}><Minus size={18}/></button><div><input id={quantityId} type="number" inputMode="decimal" min=".00001" max="1000000000" step="any" value={qty} onChange={e=>setQty(e.target.value)} aria-label={tr('Quick quantity','快速调整数量')} required/><span>{batch.unit}</span></div><button type="button" aria-label={tr('Increase quantity','增加数量')} onClick={()=>adjust(value+step)} disabled={!valid||value+step>1e9}><Plus size={18}/></button></div>
   <label htmlFor={storageId}>{tr('Storage','储存位置')}</label>
   <select id={storageId} aria-label={tr('Quick storage','快速调整储存位置')} value={storage} onChange={e=>setStorage(e.target.value as Storage)}>{storages.map(s=><option value={s} key={s}>{zh?storageText[s]:s}</option>)}</select>
   {!valid&&<small className="fridge-quantity-error">{tr('Enter a positive quantity. Use the full editor to discard food.','请输入大于零的数量。丢弃食材请使用完整编辑器。')}</small>}
   <button className="primary" type="submit" disabled={!changed}>{tr('Done','完成')}</button>
   <button className="fridge-more-details textbtn" type="button" onClick={onDetails}>{tr('More details','更多详情')}</button>
 </form>
}
export function InteractiveFridge({batches,onEdit,onAdd,onList,onQuickEdit,onMobileQuick,language='English',storage,onStorageChange}:{batches:Batch[];onEdit:(b:Batch)=>void;onAdd:()=>void;onList?:()=>void;onQuickEdit?:(batch:Batch,qty:number,storage:Storage)=>void;onMobileQuick?:(batch:Batch)=>void;language?:string;storage?:Storage;onStorageChange?:(s:Storage)=>void}){
 const zh=chinese(language),tr=(en:string,cn:string)=>zh?cn:en,id=useId();
 const [open,setOpen]=useState(true),[chosen,setChosen]=useState<Storage>('Fridge'),[q,setQ]=useState(''),[selectedId,setSelectedId]=useState<string>('');
 const current=storage||chosen;
 const stored=batches.filter(b=>b.storage===current),count=(s:Storage)=>batches.filter(b=>b.storage===s).length;
 const shown=useMemo(()=>{const query=key(q);return batches.filter(b=>b.storage===current&&foodSearch(b,query))},[batches,current,q]);
 const selected=shown.find(b=>b.id===selectedId)||shown[0];
 const scene=sceneIllustration(({Fridge:'fridge-interior',Freezer:'freezer-interior',Pantry:'pantry-cabinet'} as const)[current]);const hasArt=shown.some(b=>ingredientIllustration(b.name,b.food?.category))||!!scene;const shelves=Array.from({length:Math.ceil(shown.length/2)},(_,i)=>shown.slice(i*2,i*2+2));
 const choose=(s:Storage)=>{setChosen(s);onStorageChange?.(s);setOpen(true);setSelectedId('');setQ('')};
 const statusText=(b:Batch)=>{const status=stateFor(b);return status==='expired'?tr('Expired use-by','已过食用期限'):status==='overdue'?tr('Check now','立即检查'):status==='soon'?tr('Use soon','尽快使用'):''};
 const labelText=(b:Batch)=>[statusText(b),b.date?b.label+' '+b.date:'',b.reminder?tr('Check ','检查 ')+b.reminder:''].filter(Boolean).join(' · ')||tr('Date not recorded','日期未记录');
 const edit=(b:Batch)=>{setSelectedId(b.id);onEdit(b)};
 const selectBatch=(b:Batch)=>{setSelectedId(b.id);if(!window.matchMedia('(min-width:761px)').matches){(onMobileQuick||onEdit)(b)}else if(!onQuickEdit)onEdit(b)};
 return <section className={'redesign-fridge'+(hasArt?'':' text-shelves')} aria-label={tr('Interactive fridge','互动食材柜')}>
   <div className="fridge-scene-toolbar">
    <div className="fridge-storage-switch" aria-label={tr('Storage area','储存位置')}>{storages.map(s=><button key={s} type="button" onClick={()=>choose(s)} aria-pressed={current===s} aria-label={(zh?storageText[s]:s)+' '+count(s)}>{zh?storageText[s]:s}<small className="fridge-zone-count">{count(s)}</small></button>)}</div>
    <div className="shelf-search"><Search size={17} aria-hidden="true"/><input type="search" aria-label={tr('Search storage area','搜索当前储存位置')} placeholder={tr('Search ingredients','搜索食材')} value={q} onChange={e=>{setQ(e.target.value);setOpen(true)}}/></div>
    {onList&&<button type="button" className="fridge-list-switch" onClick={onList} aria-label={tr('List view','列表视图')} title={tr('List view','列表视图')}><List size={20} strokeWidth={1.5}/></button>}
   </div>
   <div className="fridge-scene-layout">
    <div className={'virtual-fridge-shell storage-'+current.toLowerCase()+(open?' is-open':' is-closed')}>
      <div className="virtual-interior" id={id} hidden={!open}>
        {scene&&<FoodIllustration asset={scene} className="fridge-scene-art" decorative/>}<div className="fridge-light-strip" aria-hidden="true"/>
        <div className="virtual-shelves" aria-label={tr('Ingredient shelves','食材置物架')} tabIndex={shown.length>6?0:undefined}>
          {shelves.map((row,i)=><div key={i} className={'virtual-shelf '+(i===shelves.length-1?'fridge-crisper':'')}>{row.map(b=><button key={b.id} className={'shelf-batch '+(b.id===selected?.id?'is-selected':'')+(!ingredientIllustration(b.name,b.food?.category)?' no-art':'')} type="button" aria-label={tr('Edit batch: ','编辑批次：')+batchDisplayName(language,b)+' '+b.qty+' '+b.unit+(statusText(b)?', '+statusText(b):'')} title={labelText(b)} onClick={()=>selectBatch(b)}>
             <IngredientArt batch={b}/>
             {stateFor(b)!=='normal'&&<span aria-hidden="true" className={'fridge-status-dot '+stateFor(b)}/>}
             <span className="fridge-batch-name"><b>{batchDisplayName(language,b)}</b> · {b.food?.stockLevel?tr(b.food.stockLevel,b.food.stockLevel==='Low'?'快用完':'充足'):b.qty+' '+b.unit}</span>
           </button>)}</div>)}
          {!shown.length&&<div className="fridge-empty-shelves"><p>{q?tr('No matching ingredients.','未找到匹配食材。'):tr('Nothing stored here yet.','这里暂时没有食材。')}</p>{!q&&<button className="secondary" type="button" onClick={onAdd}><Plus size={17}/>{tr('Add groceries','添加食材')}</button>}</div>}
        </div>
      </div>
      {!open&&<button type="button" className="fridge-closed-panel" onClick={()=>setOpen(true)} aria-label={tr('Open storage door','打开柜门')}><span className="fridge-closed-inset"><i aria-hidden="true"/>{(()=>{const Icon=storageIcons[current];return <Icon size={25} strokeWidth={1.3} aria-hidden="true"/>})()}<span>{tr('Tap to open','点击开启')}</span><small>{stored.length} {tr('batches','批')}</small></span></button>}
      <button type="button" className="virtual-door-btn" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(x=>!x)}><span className="fridge-handle-bar" aria-hidden="true"/><span>{open?<DoorOpen size={15} aria-hidden="true"/>:<DoorClosed size={15} aria-hidden="true"/>}{open?tr('Close door','关闭柜门'):tr('Open door','打开柜门')}</span></button>
    </div>
    <aside className="fridge-selection" aria-label={tr('Selected ingredient','当前食材')}>
      {selected?<>{ingredientIllustration(selected.name,selected.food?.category)&&<div className="fridge-selection-photo"><IngredientArt batch={selected}/></div>}<h3>{selected.name}</h3><p className="fridge-selection-meta">{labelText(selected)} · {selected.qty} {selected.unit}</p>{onQuickEdit&&<QuickEditor key={selected.id+'|'+selected.qty+'|'+selected.storage} batch={selected} zh={zh} onSave={(qty,storage)=>onQuickEdit(selected,qty,storage)} onDetails={()=>edit(selected)}/>}<button type="button" className={'primary fridge-full-editor '+(onQuickEdit?'mobile-only':'')} onClick={()=>onMobileQuick?onMobileQuick(selected):edit(selected)}>{tr('View / adjust ingredient','查看或调整食材')}</button></>:<p className="fridge-empty-detail">{tr('Choose an ingredient to adjust or move it.','选择食材后即可调整或移动。')}</p>}
    </aside>
   </div>
   <p className="fridge-scene-footnote">{tr('Tap an ingredient to adjust or move it. Quantities reflect your recorded batches. Approved illustrations appear when available.','点击食材可调整或移动。数量来自实际批次记录，有合适插画时才显示。')}</p>
 </section>
}
