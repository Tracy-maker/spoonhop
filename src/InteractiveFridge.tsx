import type React from "react";
import {useId,useMemo,useState,useEffect,useRef} from 'react';
import {CalendarDays,ChevronLeft,DoorClosed,DoorOpen,List,Minus,Plus,ScanLine,Search,ShoppingBasket,X} from 'lucide-react';
import {expired,soon,overdue,key,type Batch} from './model.ts';
import {batchDisplayName} from './food-names.ts';
import {foodSearch} from './food.ts';
import {chinese,tr as translate} from './i18n.ts';
import {groupFridgeBatches,batchPriority} from './fridgeGroups.ts';
import {ingredientIllustration,sceneIllustration} from './visualAssets.ts';
import {SketchArt} from './GroceryAssist.tsx';
import {IngredientIllustration,FoodIllustration} from './FoodIllustration.tsx';
import './design/fridge-unified.css';
import {useWorkspaceLayout,useHandheldCapture} from './DeviceCapture.tsx';
import {FridgeSetup,ProfileCabinet,SetupLink} from './FridgeSetup.tsx';
import {visualStorageRows,visualPositions,type FridgeProfile} from './fridgeProfile.ts';

type Storage=Batch['storage'];
const storages:Storage[]=['Fridge','Freezer','Pantry'];
const storageText:Record<Storage,string>={Fridge:'冷藏',Freezer:'冷冻',Pantry:'储藏柜'};
const hasBatchArt=(b:Batch)=>!!(b.sketch||ingredientIllustration(b.name,b.food?.category));
function IngredientArt({batch,className=''}:{batch:Batch;className?:string}){return hasBatchArt(batch)?<span className={'fridge-ingredient-art '+className}>{batch.sketch?<SketchArt value={batch.sketch}/>:<IngredientIllustration name={batch.name} category={batch.food?.category}/>}</span>:null}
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
   <div className="fridge-editor-actions"><button className="fridge-more-details textbtn" type="button" onClick={onDetails}><CalendarDays size={17} strokeWidth={1.7}/>{tr('More details','更多详情')}</button>{onRestock&&<button className="textbtn" type="button" onClick={onRestock}><ShoppingBasket size={17} strokeWidth={1.7}/>{tr('Quick restock','快捷补货')}</button>}</div>
 </form>
}
export function InteractiveFridge({categoryControl,batches,onEdit,onAdd,onList,onQuickEdit,onMobileQuick,onBack,onScan,onUse,desktopDetails,desktopRenderDetails,desktopDetailId,onDesktopClear,detailOpen=false,language='English',storage,onStorageChange,profile,onProfileChange}:{categoryControl?:React.ReactNode;batches:Batch[];onEdit:(b:Batch)=>void;onAdd:()=>void;onList?:()=>void;onQuickEdit?:(batch:Batch,qty:number,storage:Storage)=>void;onMobileQuick?:(batch:Batch)=>void;onBack?:()=>void;onScan?:()=>void;onUse?:(batch:Batch,amount:number)=>void;desktopDetails?:React.ReactNode;desktopRenderDetails?:(b:Batch)=>React.ReactNode;desktopDetailId?:string|null;onDesktopClear?:()=>void;detailOpen?:boolean;language?:string;storage?:Storage;onStorageChange?:(s:Storage)=>void;profile?:FridgeProfile;onProfileChange?:(profile:FridgeProfile|undefined)=>void}){
 const capture=useHandheldCapture(),desktop=useWorkspaceLayout(768),wide=useWorkspaceLayout(),zh=chinese(language),tr=(en:string,cn:string)=>zh?cn:en,id=useId();
 const [setupOpen,setSetupOpen]=useState(false);
 const [searchOpen,setSearchOpen]=useState(false),[dockDismissed,setDockDismissed]=useState(false);const [open,setOpen]=useState(true),[chosen,setChosen]=useState<Storage>('Fridge'),[q,setQ]=useState(''),[selectedId,setSelectedId]=useState<string>(''),[shelfPage,setShelfPage]=useState(0),[groupId,setGroupId]=useState<string|null>(null);const groupDialog=useRef<HTMLDialogElement>(null);
 const current=storage||chosen;const storageFrame=useRef<HTMLDivElement>(null),[frameHeight,setFrameHeight]=useState(0);
 useEffect(()=>{const el=storageFrame.current;if(!el||!desktop)return;const update=()=>setFrameHeight(Math.round(el.getBoundingClientRect().height));update();const observer=new ResizeObserver(update);observer.observe(el);return()=>observer.disconnect()},[desktop,current,profile]);
 useEffect(()=>{if(!desktop||!desktopDetailId)return;const b=batches.find(x=>x.id===desktopDetailId);if(b&&b.qty>0&&b.id!==selectedId){if(b.storage!==current){setChosen(b.storage);onStorageChange?.(b.storage);setQ('')}setSelectedId(b.id);setOpen(true)}},[desktop,desktopDetailId]);
 const stored=batches.filter(b=>b.storage===current&&b.qty>0),count=(s:Storage)=>batches.filter(b=>b.storage===s&&b.qty>0).length;
 const shown=useMemo(()=>{const query=key(q);return batches.filter(b=>b.storage===current&&b.qty>0&&foodSearch(b,query))},[batches,current,q]);
 const groups=useMemo(()=>groupFridgeBatches(shown),[shown]);const activeGroup=groups.find(g=>g.id===groupId);
useEffect(()=>{const el=groupDialog.current;if(activeGroup&&el&&!el.open)el.showModal();else if(!activeGroup&&el?.open)el.close()},[activeGroup]);
 const scene=sceneIllustration(({Fridge:'fridge-interior',Freezer:'freezer-interior',Pantry:'pantry-cabinet'} as const)[current]);const hasArt=!!scene;const door=sceneIllustration(({Fridge:'fridge-door',Freezer:'freezer-door',Pantry:'pantry-door'} as const)[current]);// The illustration has three broad shelves and exactly two bottom bins. Keep the
 // physical geometry separate from real inventory; crowded pages never cross a bin divider.
 // Density is a visual viewport choice, never a storage limit. A full desktop cabinet can display four objects per shelf and two per drawer.
 const customRows=profile?visualStorageRows(profile,current,desktop):undefined,customPositions=customRows?visualPositions(customRows):undefined;
 const dense=desktop&&groups.length>11, pageSize=customPositions?customPositions.length:dense?16:11,pages=Math.max(1,Math.ceil(groups.length/pageSize)),page=Math.min(shelfPage,pages-1),visible=groups.slice(page*pageSize,page*pageSize+pageSize);
 const columns=dense&&visible.length>11?4:visible.length>8?3:2;
 const positions=customPositions?customPositions.slice(0,visible.length):visible.map((_,i)=>{const shelf=Math.floor(i/columns),bin=shelf>=3;return {row:bin?3:shelf,col:bin?i-columns*3:i%columns,cols:bin?(columns===4?4:2):columns}});
 useEffect(()=>{setShelfPage(0);setDockDismissed(false)},[current,q,profile]);
 useEffect(()=>{if(!desktop||!selectedId)return;const i=groups.findIndex(g=>g.batches.some(b=>b.id===selectedId));if(i>=0)setShelfPage(Math.floor(i/pageSize))},[desktop,groups,selectedId,pageSize]);
 const visibleBatches=visible.flatMap(g=>g.batches),selected=visibleBatches.find(b=>b.id===selectedId)||[...visibleBatches].sort((a,b)=>batchPriority(b)-batchPriority(a)||(a.date||a.reminder||'9999').localeCompare(b.date||b.reminder||'9999'))[0];
 const selectedGroup=visible.find(g=>g.batches.some(b=>b.id===selected?.id));
 // A grouped quantity must not be corrected until the exact purchase batch is chosen.
 const exactDock=!!selected&&!!selectedGroup&&(selectedGroup.batches.length===1||selected.id===selectedId);
 const step=selected&&(selected.unit==='kg'||selected.unit==='L') ? .1 : 1;
 const oneUnit=selected&&['pcs','pack','portion'].includes(selected.unit)&&selected.qty>=1&&!expired(selected);
 const choose=(s:Storage)=>{onDesktopClear?.();setChosen(s);onStorageChange?.(s);setOpen(true);setSelectedId('');setQ('');setShelfPage(0);setDockDismissed(false)};
 const statusText=(b:Batch)=>{const status=stateFor(b);return status==='expired'?tr('Expired use-by','已过食用期限'):status==='overdue'?tr('Check now','立即检查'):status==='soon'?(b.date&&b.date<=new Date(Date.now()+3*86400000).toISOString().slice(0,10)?tr('Use soon','尽快使用'):tr('Check soon','近期检查')):''};
 const labelText=(b:Batch)=>[statusText(b),b.date?translate(language,b.label)+' '+b.date:'',b.reminder?tr('Check ','检查 ')+b.reminder:''].filter(Boolean).join(' · ')||tr('Date not recorded','日期未记录');
 const edit=(b:Batch)=>{setSelectedId(b.id);onEdit(b)};
 const selectBatch=(b:Batch)=>{setSelectedId(b.id);setDockDismissed(false);if(!window.matchMedia('(min-width:761px)').matches){(onMobileQuick||onEdit)(b)}else if(desktop&&onMobileQuick)onMobileQuick(b);else if(!onQuickEdit)onEdit(b)};
 return <section className={'redesign-fridge fridge-unified'+(desktop?' desktop-fridge-studio':'')+(hasArt?'':' text-shelves')} aria-label={tr('Interactive fridge','互动食材柜')} data-detail-open={detailOpen||undefined} data-storage={current.toLowerCase()}>
   <div className="fridge-room-header pagehead fresh-head scene-page-head editorial-fridge-heading">
    {onBack&&<button type="button" className="iconbtn fridge-back" onClick={onBack} aria-label={tr('Back to Today','返回今日')}><ChevronLeft size={22} strokeWidth={1.6}/></button>}
    <div className="editorial-surface-title"><p className="meal-eyebrow">{tr('THE FOOD STORE','家中食材')}</p><h1>{detailOpen?tr('Food details','食材详情'):tr('My fridge','我的冰箱')}</h1><p>{tr('Know what you have. Make room for what you need.','了解已有食材，合理补货。')}</p></div>
    <div className="page-icon-actions">
     {capture&&onScan&&<button className="secondary editorial-fridge-scan" type="button" onClick={onScan} aria-label={tr('Scan groceries','扫描食材')}><ScanLine size={20}/><span>{tr('Scan','扫描')}</span></button>}
     <button className="primary studio-add-groceries" type="button" onClick={onAdd} aria-label={tr('Add groceries','添加食材')}><Plus size={22} strokeWidth={1.6}/><span>{desktop?tr('Add groceries','添加食材'):tr('Add','添加')}</span></button>
     {!wide&&<button type="button" className="iconbtn shelf-search-toggle" onClick={()=>setSearchOpen(x=>!x)} aria-expanded={searchOpen||!!q} aria-controls={id+'-search'} aria-label={tr('Open search','打开搜索')}><Search size={21} strokeWidth={1.7}/></button>}
    </div>
   </div>
   <div className="fridge-scene-toolbar">
    <div className="editorial-storage-tools"><div className="fridge-storage-switch" aria-label={tr('Storage area','储存位置')}>{storages.map(s=><button key={s} type="button" onClick={()=>choose(s)} aria-pressed={current===s} aria-label={(zh?storageText[s]:s)+' '+count(s)}>{zh?storageText[s]:s}<small className="fridge-zone-count">{count(s)}</small></button>)}</div>{onList&&<button className="fridge-list-switch editorial-list-toggle" type="button" onClick={onList} aria-label={tr('List view','列表视图')}><List size={19}/><span>{tr('List','列表')}</span></button>}</div>
    {!wide&&<div id={id+'-search'} className={"shelf-search "+(searchOpen||q?"search-visible":"")} hidden={wide||(!searchOpen&&!q)}>
     <Search size={19} aria-hidden="true"/><input type="search" aria-label={tr('Search storage area','搜索当前储存位置')} placeholder={tr('Search ingredients','搜索食材')} value={q} onChange={e=>{setQ(e.target.value);setOpen(true)}}/>
     <button type="button" className="fridge-search-close iconbtn" aria-label={tr('Close search','关闭搜索')} onClick={()=>{setQ('');setSearchOpen(false)}}><X size={18}/></button>
    </div>}
   </div>
   {categoryControl&&<div className="editorial-fridge-category">{categoryControl}</div>}
   {onProfileChange&&<details className="workspace-storage-config"><summary>{tr("Storage settings","储藏设置")}</summary><SetupLink profile={profile} language={language} onClick={()=>setSetupOpen(true)}/></details>}
   {setupOpen&&onProfileChange&&<FridgeSetup profile={profile} language={language} onSave={p=>{setShelfPage(0);setSelectedId('');onDesktopClear?.();onProfileChange(p)}} onClose={()=>setSetupOpen(false)}/>}
   <div className="editorial-storage-heading"><h2>{zh?storageText[current]:current}</h2><p>{stored.length?tr(stored.length+' recorded batches',stored.length+' 批已记录食材'):tr('Nothing stored here yet.','这里暂时没有食材。')}</p></div>
   <div className="fridge-scene-layout" style={frameHeight?{'--storage-frame-height':frameHeight+'px'} as React.CSSProperties:undefined}>
    {desktop&&<aside className="studio-food-directory" aria-label={tr('Food directory','食材目录')}>
     <header><h2>{tr('Food directory','食材目录')}</h2><span>{groups.length} {tr('items','项')}</span></header>
     <label className="studio-directory-search"><Search size={17}/><input type="search" aria-label={tr('Search storage area','搜索当前储存位置')} placeholder={tr('Search ingredients','搜索食材')} value={q} onChange={e=>{setQ(e.target.value);setSelectedId('');onDesktopClear?.();setOpen(true)}}/></label>
     <div className="studio-directory-items">{groups.map((g,i)=>{const b=g.batches[0],picked=selectedGroup?.id===g.id;return <button className={'studio-directory-row'+(!hasBatchArt(b)?' directory-no-art':'')} key={g.id} aria-pressed={picked} onClick={()=>{setShelfPage(Math.floor(i/pageSize));setOpen(true);if(g.batches.length>1)setGroupId(g.id);else selectBatch(b)}}><IngredientArt batch={b}/><span><b>{batchDisplayName(language,b)}</b><small>{g.quantity} {g.unit}{g.batches.length>1?' · '+g.batches.length+' '+tr('batches','批'):''}</small>{statusText([...g.batches].sort((a,b)=>batchPriority(b)-batchPriority(a))[0])&&<small className="studio-directory-status">{statusText([...g.batches].sort((a,b)=>batchPriority(b)-batchPriority(a))[0])}</small>}</span><span aria-hidden="true">›</span></button>})}{!groups.length&&<p>{q?tr('No matching ingredients.','未找到匹配食材。'):tr('Nothing stored here yet.','这里暂时没有食材。')}</p>}</div>
    </aside>}

    <div className="living-storage">
     <div ref={storageFrame} className={'living-storage-space '+(open?'door-open':'door-closed')+(customRows?' profile-storage-space':'')} id={id} data-appliance={profile?.type} style={customRows?{'--profile-rows':customRows.length,'--profile-aspect':Math.max(1.15,customRows.length*.28)} as React.CSSProperties:undefined}>
      {customRows?<ProfileCabinet rows={customRows}/>:scene&&<FoodIllustration asset={scene} className="living-storage-background" decorative/>}
      <div className="living-storage-items" data-columns={columns} data-dense={!customRows&&columns===4||undefined} aria-label={tr('Ingredient shelves','食材置物架')} hidden={!open}>
       {visible.map((g,i)=>{const b=g.batches[0],alert=[...g.batches].sort((a,b)=>batchPriority(b)-batchPriority(a))[0];return <button type="button" key={g.id} className={'living-shelf-item '+(!hasBatchArt(b)?'text-only':'')} style={{'--shelf-row':positions[i].row,'--shelf-column':positions[i].col,'--shelf-columns':positions[i].cols} as React.CSSProperties} data-shelf-row={positions[i].row} aria-label={tr('Edit batch: ','编辑批次：')+batchDisplayName(language,b)+' '+g.quantity+' '+g.unit+(g.batches.length>1?', '+g.batches.length+' '+tr('batches','批'):'')+(statusText(alert)?', '+statusText(alert):'')} title={g.batches.length>1?tr('Choose a batch','选择批次'):labelText(b)} onClick={()=>g.batches.length>1?setGroupId(g.id):selectBatch(b)}>
        <IngredientArt batch={b}/><span className="living-stock-label"><span className="fridge-object-name">{batchDisplayName(language,b)}</span>{' · '}{g.batches.length===1&&b.food?.stockLevel?tr(b.food.stockLevel,b.food.stockLevel==='Low'?'快用完':'充足'):g.quantity+' '+g.unit}{g.batches.length>1&&<small>{g.batches.length} {tr('batches','批')}{g.batches.some(b=>b.openedDate)?' · '+tr('Opened','已开封'):''}{g.batches.some(b=>b.food?.stockLevel==='Low')?' · '+tr('Low','快用完'):''}</small>}{g.batches.length===1&&b.openedDate&&<small>{tr('Opened','已开封')}</small>}{statusText(alert)&&<small className={stateFor(alert)}>{statusText(alert)}</small>}</span>
       </button>})}
       {!visible.length&&<div className="living-empty-storage"><h3>{q?tr('No matching ingredients.','未找到匹配食材。'):tr('A fresh start.','开启新的厨房生活。')}</h3><p>{q?'':tr('Nothing stored here yet.','这里暂时没有食材。')}</p>{!q&&<button className="primary" onClick={onAdd}>{tr('Add groceries','添加食材')}</button>}</div>}
      </div>
      <button className="living-door" type="button" aria-hidden={open} tabIndex={open?-1:0} aria-label={tr('Open storage door','打开柜门')} onClick={()=>setOpen(true)}>{customRows?<span className="profile-door-handle" aria-hidden="true"/>:door&&<FoodIllustration asset={door} decorative/>}<span>{tr('Tap to open','点击开启')} · {stored.length} {tr('batches','批')}</span></button>
     </div>
     {!desktop&&open&&!detailOpen&&selected&&!dockDismissed&&<aside className="fridge-mobile-dock" aria-label={tr('Selected ingredient','当前食材')}>
      {hasBatchArt(selected)&&<button type="button" className="fridge-dock-art" onClick={()=>{if(!exactDock&&selectedGroup)setGroupId(selectedGroup.id);else selectBatch(selected)}} aria-label={tr('View ingredient','查看食材')}><IngredientArt batch={selected}/></button>}
      <div className="fridge-dock-body">
       <button type="button" className="fridge-dock-close iconbtn" aria-label={tr('Dismiss selection','收起食材预览')} onClick={()=>setDockDismissed(true)}><X size={18}/></button>
       <button type="button" className="fridge-dock-title" onClick={()=>{if(!exactDock&&selectedGroup)setGroupId(selectedGroup.id);else selectBatch(selected)}}><h2>{batchDisplayName(language,selected)}</h2></button>
       <p>{exactDock?selected.qty+' '+selected.unit:selectedGroup?.quantity+' '+selectedGroup?.unit+' · '+selectedGroup?.batches.length+' '+tr('batches','批')} · {zh?storageText[current]:current}</p>
       {exactDock&&statusText(selected)&&<small className={'fridge-dock-status '+stateFor(selected)}>{statusText(selected)}</small>}
       {exactDock&&onQuickEdit?<div className="fridge-dock-actions">
         <button type="button" className="fridge-dock-step" aria-label={tr('Correct quantity down','减少库存数量（纠正）')} disabled={selected.qty-step<.00001} onClick={()=>onQuickEdit(selected,Math.round((selected.qty-step)*1e5)/1e5,current)}><Minus size={17}/></button>
         <span aria-live="polite">{selected.qty}</span>
         <button type="button" className="fridge-dock-step" aria-label={tr('Correct quantity up','增加库存数量（纠正）')} disabled={selected.qty+step>1e9} onClick={()=>onQuickEdit(selected,Math.round((selected.qty+step)*1e5)/1e5,current)}><Plus size={17}/></button>
         <button type="button" className="primary fridge-dock-use" onClick={()=>oneUnit&&onUse?onUse(selected,1):selectBatch(selected)}>{oneUnit&&onUse?tr('Use one','食用一个'):tr('Details','详情')}</button>
       </div>:<button type="button" className="secondary fridge-dock-choose" onClick={()=>{if(selectedGroup)setGroupId(selectedGroup.id)}}>{tr('Choose a batch','选择批次')}</button>}
      </div>
     </aside>}
     <div className="storage-space-guide" aria-live="polite"><div><strong>{q?groupFridgeBatches(stored).length:groups.length} {tr('food types','种食品')} · {stored.length} {tr('batches','批')}</strong><span>{tr('Shelf view','层架视图')} {page+1}/{pages}</span></div><small>{tr((customRows?pageSize:desktop?16:11)+' groups per view · '+Math.max(0,(customRows?pageSize:desktop?16:11)-visible.length)+' display positions open. More views as needed.','每个视图可展示 '+(customRows?pageSize:desktop?16:11)+' 组食材 · 当前还有 '+Math.max(0,(customRows?pageSize:desktop?16:11)-visible.length)+' 个展示位，超出后自动增加视图。')}</small>{profile&&<small>{profile.zones[current].shelves} {tr('shelves','层架')} · {profile.zones[current].drawers} {tr('drawers','抽屉')}{current!=='Pantry'&&(current==='Fridge'?profile.fridgeLitres:profile.freezerLitres)!==undefined?' · '+(current==='Fridge'?profile.fridgeLitres:profile.freezerLitres)+' L '+tr('declared volume','标称容量'):''}</small>}<small>{tr('Display space only · physical volume not measured.','仅为画面展示空间，并非实测容积。')}</small></div>
     <div className="living-storage-controls">

       <button type="button" className="fridge-list-switch virtual-door-btn living-door-toolbar" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(x=>!x)} aria-label={open?tr('Close door','关闭柜门'):tr('Open door','打开柜门')} title={open?tr('Close door','关闭柜门'):tr('Open door','打开柜门')}>{open?<DoorOpen size={19}/>:<DoorClosed size={19}/>}<span>{open?tr('Close door','关门'):tr('Open door','开门')}</span></button>
     {open&&pages>1&&<div className="living-shelf-pagination"><button type="button" className="iconbtn" aria-label={tr('Previous shelf','上一组')} disabled={!page} onClick={()=>setShelfPage(page-1)}>‹</button><span aria-live="polite">{desktop?tr('Showing','显示')+' '+(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,groups.length)+' / '+groups.length:page+1+'/'+pages}</span><button type="button" className="iconbtn" aria-label={tr('Next shelf','下一组')} disabled={page+1>=pages} onClick={()=>setShelfPage(page+1)}>›</button></div>}</div>
    </div>
    <aside className="fridge-selection" aria-label={tr('Selected ingredient','当前食材')}>
      {desktop&&selected&&exactDock&&desktopRenderDetails?<>{desktopRenderDetails(selected)}</>:desktopDetails&&desktopDetailId===selected?.id?<>{desktopDetails}</>:selected?<>{hasBatchArt(selected)&&<div className="fridge-selection-photo"><IngredientArt batch={selected}/></div>}<h3>{batchDisplayName(language,selected)}</h3><p className="fridge-selection-meta">{labelText(selected)} · {selected.qty} {selected.unit}</p>{exactDock&&onQuickEdit&&<QuickEditor key={selected.id+'|'+selected.qty+'|'+selected.storage} batch={selected} zh={zh} onSave={(qty,storage)=>onQuickEdit(selected,qty,storage)} onDetails={()=>edit(selected)}/>}<button type="button" className={'primary fridge-full-editor '+(exactDock&&onQuickEdit?'mobile-only':'')} onClick={()=>{if(!exactDock&&selectedGroup)setGroupId(selectedGroup.id);else onMobileQuick?onMobileQuick(selected):edit(selected)}}>{exactDock?tr('View / adjust ingredient','查看或调整食材'):tr('Choose a batch','选择批次')}</button></>:<p className="fridge-empty-detail">{tr('Choose an ingredient to adjust or move it.','选择食材后即可调整或移动。')}</p>}
    </aside>
   </div>
   <dialog ref={groupDialog} className="dialog batch-selection-sheet" aria-label={tr('Choose a batch','选择批次')} onCancel={e=>{e.preventDefault();setGroupId(null)}}><div className="dialoghead"><h2>{tr('Choose a batch','选择批次')}</h2><button className="iconbtn" onClick={()=>setGroupId(null)} aria-label={tr('Close','关闭')}><X size={20}/></button></div>{activeGroup&&<><p className="muted">{tr('Different purchases stay separate. Select the exact batch to change.','不同购买批次分别保存。请选择要操作的批次。')}</p>{activeGroup.batches.map(b=><button className="batch-select-row" key={b.id} onClick={()=>{groupDialog.current?.close();setGroupId(null);selectBatch(b)}}><IngredientArt batch={b}/><span><b>{b.qty} {b.unit} · {batchDisplayName(language,b)}</b><small>{tr('Purchased','购买日期')} {b.purchaseDate}</small><small>{labelText(b)}{b.openedDate?' · '+tr('Opened','已开封')+' '+b.openedDate:''}</small></span><span>›</span></button>)}</>}</dialog>
   <p className="fridge-scene-footnote">{tr('Tap food to manage.','点击食材即可管理。')}</p>
 </section>
}
