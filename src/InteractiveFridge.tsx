import type React from "react";
import {useId,useMemo,useState,useEffect,useRef} from 'react';
import {Archive,DoorClosed,DoorOpen,List,Minus,Package,Plus,Refrigerator,Search,Snowflake} from 'lucide-react';
import {expired,soon,overdue,key,type Batch} from './model.ts';
import {batchDisplayName} from './food-names.ts';
import {foodSearch} from './food.ts';
import {chinese} from './i18n.ts';
import {groupFridgeBatches,batchPriority} from './fridgeGroups.ts';
import {X} from 'lucide-react';
import {ingredientIllustration,sceneIllustration} from './visualAssets.ts';
import {IngredientIllustration,FoodIllustration} from './FoodIllustration.tsx';

type Storage=Batch['storage'];
const storages:Storage[]=['Fridge','Freezer','Pantry'];
const storageText:Record<Storage,string>={Fridge:'冷藏',Freezer:'冷冻',Pantry:'储藏柜'};
const storageIcons={Fridge:Refrigerator,Freezer:Snowflake,Pantry:Archive};
function IngredientArt({batch,className=''}:{batch:Batch;className?:string}){return ingredientIllustration(batch.name,batch.food?.category)?<span className={'fridge-ingredient-art '+className}><IngredientIllustration name={batch.name} category={batch.food?.category}/></span>:null}
function stateFor(b:Batch){return expired(b)?'expired':overdue(b)?'overdue':soon(b)?'soon':'normal'}
export function QuickEditor({batch,zh,onSave,onDetails,onRestock}:{batch:Batch;zh:boolean;onSave:(qty:number,storage:Storage)=>void;onDetails:()=>void;onRestock?:()=>void}){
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
   <div className="fridge-editor-actions"><button className="fridge-more-details textbtn" type="button" onClick={onDetails}>{tr('More details','更多详情')}</button>{onRestock&&<button className="textbtn" type="button" onClick={onRestock}>{tr('Quick restock','快捷补货')}</button>}</div>
 </form>
}
export function InteractiveFridge({batches,onEdit,onAdd,onList,onQuickEdit,onMobileQuick,language='English',storage,onStorageChange}:{batches:Batch[];onEdit:(b:Batch)=>void;onAdd:()=>void;onList?:()=>void;onQuickEdit?:(batch:Batch,qty:number,storage:Storage)=>void;onMobileQuick?:(batch:Batch)=>void;language?:string;storage?:Storage;onStorageChange?:(s:Storage)=>void}){
 const zh=chinese(language),tr=(en:string,cn:string)=>zh?cn:en,id=useId();
 const [searchOpen,setSearchOpen]=useState(false);const [open,setOpen]=useState(true),[chosen,setChosen]=useState<Storage>('Fridge'),[q,setQ]=useState(''),[selectedId,setSelectedId]=useState<string>(''),[shelfPage,setShelfPage]=useState(0),[groupId,setGroupId]=useState<string|null>(null);const groupDialog=useRef<HTMLDialogElement>(null);
 const current=storage||chosen;
 const stored=batches.filter(b=>b.storage===current),count=(s:Storage)=>batches.filter(b=>b.storage===s).length;
 const shown=useMemo(()=>{const query=key(q);return batches.filter(b=>b.storage===current&&foodSearch(b,query))},[batches,current,q]);
 const groups=useMemo(()=>groupFridgeBatches(shown),[shown]);const activeGroup=groups.find(g=>g.id===groupId);const selected=shown.find(b=>b.id===selectedId)||shown[0];
useEffect(()=>{const el=groupDialog.current;if(activeGroup&&el&&!el.open)el.showModal();else if(!activeGroup&&el?.open)el.close()},[activeGroup]);
 const scene=sceneIllustration(({Fridge:'fridge-interior',Freezer:'freezer-interior',Pantry:'pantry-cabinet'} as const)[current]);const hasArt=!!scene;const door=sceneIllustration(({Fridge:'fridge-door',Freezer:'freezer-door',Pantry:'pantry-door'} as const)[current]);const pages=Math.max(1,Math.ceil(groups.length/12));const page=Math.min(shelfPage,pages-1);const visible=groups.slice(page*12,page*12+12);const columns=visible.length>8?3:2;useEffect(()=>{setShelfPage(0)},[current,q]);
 const choose=(s:Storage)=>{setChosen(s);onStorageChange?.(s);setOpen(true);setSelectedId('');setQ('')};
 const statusText=(b:Batch)=>{const status=stateFor(b);return status==='expired'?tr('Expired use-by','已过食用期限'):status==='overdue'?tr('Check now','立即检查'):status==='soon'?tr('Use soon','尽快使用'):''};
 const labelText=(b:Batch)=>[statusText(b),b.date?b.label+' '+b.date:'',b.reminder?tr('Check ','检查 ')+b.reminder:''].filter(Boolean).join(' · ')||tr('Date not recorded','日期未记录');
 const edit=(b:Batch)=>{setSelectedId(b.id);onEdit(b)};
 const selectBatch=(b:Batch)=>{setSelectedId(b.id);if(!window.matchMedia('(min-width:761px)').matches){(onMobileQuick||onEdit)(b)}else if(!onQuickEdit)onEdit(b)};
 return <section className={'redesign-fridge'+(hasArt?'':' text-shelves')} aria-label={tr('Interactive fridge','互动食材柜')}>
   <div className="fridge-scene-toolbar">
    <div className="fridge-storage-switch" aria-label={tr('Storage area','储存位置')}>{storages.map(s=><button key={s} type="button" onClick={()=>choose(s)} aria-pressed={current===s} aria-label={(zh?storageText[s]:s)+' '+count(s)}>{zh?storageText[s]:s}<small className="fridge-zone-count">{count(s)}</small></button>)}</div>
    <button type="button" className="fridge-list-switch shelf-search-toggle" onClick={()=>setSearchOpen(x=>!x)} aria-expanded={searchOpen} aria-label={tr("Open search","打开搜索")}><Search size={21}/></button><div className={"shelf-search "+(searchOpen||q?"search-visible":"")}><Search size={17} aria-hidden="true"/><input type="search" aria-label={tr('Search storage area','搜索当前储存位置')} placeholder={tr('Search ingredients','搜索食材')} value={q} onChange={e=>{setQ(e.target.value);setOpen(true)}}/></div>
    {onList&&<button type="button" className="fridge-list-switch" onClick={onList} aria-label={tr('List view','列表视图')} title={tr('List view','列表视图')}><List size={20} strokeWidth={1.5}/></button>}
    <button type="button" className="fridge-list-switch virtual-door-btn living-door-toolbar" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(x=>!x)} aria-label={open?tr('Close door','关闭柜门'):tr('Open door','打开柜门')} title={open?tr('Close door','关闭柜门'):tr('Open door','打开柜门')}>{open?<DoorOpen size={19}/>:<DoorClosed size={19}/>}</button>
   </div>
   <div className="fridge-scene-layout">
    <div className="living-storage">
     <div className={'living-storage-space '+(open?'door-open':'door-closed')} id={id}>
      {scene&&<FoodIllustration asset={scene} className="living-storage-background" decorative/>}
      <div className="living-storage-items" data-columns={columns} aria-label={tr('Ingredient shelves','食材置物架')} hidden={!open}>
       {visible.map((g,i)=>{const b=g.batches[0],alert=[...g.batches].sort((a,b)=>batchPriority(b)-batchPriority(a))[0];return <button type="button" key={g.id} className={'living-shelf-item '+(!ingredientIllustration(b.name,b.food?.category)?'text-only':'')} style={{'--shelf-row':Math.floor(i/columns),'--shelf-column':i%columns} as React.CSSProperties} aria-label={tr('Edit batch: ','编辑批次：')+batchDisplayName(language,b)+' '+g.quantity+' '+g.unit+(g.batches.length>1?', '+g.batches.length+' '+tr('batches','批'):'')+(statusText(alert)?', '+statusText(alert):'')} title={g.batches.length>1?tr('Choose a batch','选择批次'):labelText(b)} onClick={()=>g.batches.length>1?setGroupId(g.id):selectBatch(b)}>
        <IngredientArt batch={b}/><span className="living-stock-label">{batchDisplayName(language,b)} · {g.batches.length===1&&b.food?.stockLevel?tr(b.food.stockLevel,b.food.stockLevel==='Low'?'快用完':'充足'):g.quantity+' '+g.unit}{g.batches.length>1&&<small>{g.batches.length} {tr('batches','批')}{g.batches.some(b=>b.openedDate)?' · '+tr('Opened','已开封'):''}{g.batches.some(b=>b.food?.stockLevel==='Low')?' · '+tr('Low','快用完'):''}</small>}{g.batches.length===1&&b.openedDate&&<small>{tr('Opened','已开封')}</small>}{statusText(alert)&&<small className={stateFor(alert)}>{statusText(alert)}</small>}</span>
       </button>})}
       {!visible.length&&<div className="living-empty-storage"><h3>{q?tr('No matching ingredients.','未找到匹配食材。'):tr('A fresh start.','开启新的厨房生活。')}</h3><p>{q?'':tr('Nothing stored here yet.','这里暂时没有食材。')}</p>{!q&&<button className="primary" onClick={onAdd}>{tr('Add groceries','添加食材')}</button>}</div>}
      </div>
      <button className="living-door" type="button" aria-hidden={open} tabIndex={open?-1:0} aria-label={tr('Open storage door','打开柜门')} onClick={()=>setOpen(true)}>{door&&<FoodIllustration asset={door} decorative/>}<span>{tr('Tap to open','点击开启')} · {stored.length} {tr('batches','批')}</span></button>
     </div>
     <div className="living-storage-controls">
     {open&&pages>1&&<div className="living-shelf-pagination"><button type="button" className="iconbtn" aria-label={tr('Previous shelf','上一组')} disabled={!page} onClick={()=>setShelfPage(page-1)}>‹</button><span>{page+1}/{pages}</span><button type="button" className="iconbtn" aria-label={tr('Next shelf','下一组')} disabled={page+1>=pages} onClick={()=>setShelfPage(page+1)}>›</button></div>}</div>
    </div>
    <aside className="fridge-selection" aria-label={tr('Selected ingredient','当前食材')}>
      {selected?<>{ingredientIllustration(selected.name,selected.food?.category)&&<div className="fridge-selection-photo"><IngredientArt batch={selected}/></div>}<h3>{selected.name}</h3><p className="fridge-selection-meta">{labelText(selected)} · {selected.qty} {selected.unit}</p>{onQuickEdit&&<QuickEditor key={selected.id+'|'+selected.qty+'|'+selected.storage} batch={selected} zh={zh} onSave={(qty,storage)=>onQuickEdit(selected,qty,storage)} onDetails={()=>edit(selected)}/>}<button type="button" className={'primary fridge-full-editor '+(onQuickEdit?'mobile-only':'')} onClick={()=>onMobileQuick?onMobileQuick(selected):edit(selected)}>{tr('View / adjust ingredient','查看或调整食材')}</button></>:<p className="fridge-empty-detail">{tr('Choose an ingredient to adjust or move it.','选择食材后即可调整或移动。')}</p>}
    </aside>
   </div>
   <dialog ref={groupDialog} className="dialog batch-selection-sheet" aria-label={tr('Choose a batch','选择批次')} onCancel={e=>{e.preventDefault();setGroupId(null)}}><div className="dialoghead"><h2>{tr('Choose a batch','选择批次')}</h2><button className="iconbtn" onClick={()=>setGroupId(null)} aria-label={tr('Close','关闭')}><X size={20}/></button></div>{activeGroup&&<><p className="muted">{tr('Different purchases stay separate. Select the exact batch to change.','不同购买批次分别保存。请选择要操作的批次。')}</p>{activeGroup.batches.map(b=><button className="batch-select-row" key={b.id} onClick={()=>{groupDialog.current?.close();setGroupId(null);selectBatch(b)}}><IngredientArt batch={b}/><span><b>{b.qty} {b.unit} · {batchDisplayName(language,b)}</b><small>{tr('Purchased','购买日期')} {b.purchaseDate}</small><small>{labelText(b)}{b.openedDate?' · '+tr('Opened','已开封')+' '+b.openedDate:''}</small></span><span>›</span></button>)}</>}</dialog>
   <p className="fridge-scene-footnote">{tr('Tap food to manage.','点击食材即可管理。')}</p>
 </section>
}
