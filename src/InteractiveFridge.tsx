import {useId,useMemo,useState} from 'react';
import {Archive,Carrot,ChevronDown,ChevronRight,DoorClosed,DoorOpen,Egg,Fish,Leaf,Milk,Package,Plus,Refrigerator,Salad,Search,Snowflake,ShoppingBasket} from 'lucide-react';
import {expired,soon,overdue,key,type Batch} from './model.ts';
import {chinese} from './i18n.ts';
import './immersive-scene.css';

type Storage=Batch['storage'];
type Group='Produce'|'Protein'|'Dairy'|'Staples'|'Other';
const storages:Storage[]=['Fridge','Freezer','Pantry'];
const categories:Group[]=['Produce','Protein','Dairy','Staples','Other'];
const groups:Record<Group,string[]>={Produce:['tomato','potato','onion','carrot','broccoli','spinach','garlic','ginger','mushroom','apple','banana','orange','cucumber','lettuce','pepper','cabbage','zucchini','lemon','lime','avocado','celery','coriander','basil'],Protein:['egg','chicken','fish','beef','pork','lamb','tofu','salmon','tuna','shrimp','prawn','beans','lentils'],Dairy:['milk','cheese','yogurt','yoghurt','butter','cream'],Staples:['rice','noodles','pasta','bread','flour','oats','oil','salt','sugar','cereal'],Other:[]};
const icons={Produce:Carrot,Protein:Egg,Dairy:Milk,Staples:Package,Other:ShoppingBasket};
const storageIcons={Fridge:Refrigerator,Freezer:Snowflake,Pantry:Archive};
function groupOf(b:Batch):Group{const name=key(b.name);return categories.find(g=>groups[g].includes(name))||'Other'}
const translateGroup:Record<Group,string>={Produce:'蔬果',Protein:'蛋白质食材',Dairy:'乳制品',Staples:'主食与常备品',Other:'其他食材'};
const storageText:Record<Storage,string>={Fridge:'冷藏',Freezer:'冷冻',Pantry:'储藏柜'};
export function InteractiveFridge({batches,onEdit,onAdd,onList,language='English',storage,onStorageChange}:{batches:Batch[];onEdit:(b:Batch)=>void;onAdd:()=>void;onList?:()=>void;language?:string;storage?:Storage;onStorageChange?:(s:Storage)=>void}){
 const zh=chinese(language),tr=(en:string,cn:string)=>zh?cn:en,id=useId();
 const [open,setOpen]=useState(true),[chosen,setChosen]=useState<Storage>('Fridge'),[q,setQ]=useState(''),[collapsed,setCollapsed]=useState<Set<Group>>(new Set());
 const current=storage||chosen;
 const selected=batches.filter(b=>b.storage===current), count=(s:Storage)=>batches.filter(b=>b.storage===s).length;
 const categorized=useMemo(()=>{const query=key(q);const result=new Map<Group,Batch[]>();for(const b of batches){if(b.storage!==current||(query&&!key(b.name).includes(query)))continue;const group=groupOf(b);result.set(group,[...(result.get(group)||[]),b])}for(const list of result.values())list.sort((a,b)=>Number(expired(b))-Number(expired(a))||Number(soon(b))-Number(soon(a))||(a.date||a.reminder||'9999').localeCompare(b.date||b.reminder||'9999')||a.name.localeCompare(b.name));return result},[batches,current,q]);
 const choose=(s:Storage)=>{setChosen(s);onStorageChange?.(s);setOpen(true);setCollapsed(new Set());setQ('')};
 const toggle=(g:Group)=>setCollapsed(previous=>{const next=new Set(previous);if(next.has(g))next.delete(g);else next.add(g);return next});
 return <section className="interactive-fridge" aria-label={tr('Interactive fridge','互动食材柜')}>
   <div className="interactive-fridge-top"><div><span className="eyebrow">{tr('YOUR REAL KITCHEN','你的真实厨房')}</span><h2>{tr('Look inside','打开食材柜')}</h2></div>{onList&&<button type="button" className="secondary" onClick={onList}>{tr('List view','列表视图')}</button>}</div>
   <div className="fridge-storage-switch" aria-label={tr('Storage area','储存位置')}>{storages.map(s=>{const Icon=storageIcons[s];return <button key={s} type="button" onClick={()=>choose(s)} aria-pressed={current===s}><Icon size={19} aria-hidden="true"/><span>{zh?storageText[s]:s}</span><small>{count(s)}</small></button>})}</div>
   <div className={'virtual-fridge-shell storage-'+current.toLowerCase()+(open?' is-open':' is-closed')}>
     <button type="button" className="virtual-door-btn" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(x=>!x)}>{open?<DoorOpen size={20}/>:<DoorClosed size={20}/>}<span>{tr(open?'Close door':'Open door',open?'关闭柜门':'打开柜门')}</span><small>{selected.length} {tr('batches','批')}</small></button>
     <div className="virtual-fridge-door-space" aria-hidden="true"><div className="virtual-fridge-door"><i/><div><Refrigerator size={31}/><span>SpoonHop</span></div></div></div>
     <div className="virtual-interior" id={id} hidden={!open}>
       <div className="shelf-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label={tr('Search storage area','搜索当前储存位置')} placeholder={tr('Search these shelves','搜索当前储存位置')} value={q} onChange={e=>setQ(e.target.value)}/></div>
       <div className="virtual-shelves" aria-live="polite">
       {categories.map(group=>{const list=categorized.get(group)||[];const Icon=icons[group];if(!list.length)return null;return <section key={group} className="virtual-shelf">
         <button className="shelf-heading" type="button" aria-expanded={!collapsed.has(group)} onClick={()=>toggle(group)}><Icon size={19} aria-hidden="true"/><b>{zh?translateGroup[group]:group}</b><small>{list.length}</small>{collapsed.has(group)?<ChevronRight size={16}/>:<ChevronDown size={16}/>}</button>
         {!collapsed.has(group)&&<div className="shelf-batches">{list.map(b=>{const status=expired(b)?'expired':overdue(b)?'overdue':soon(b)?'soon':'normal';const tone=status==='expired'?'red':status!=='normal'?'amber':'';const Ingredient=key(b.name)==='fish'?Fish:key(b.name)==='broccoli'?Salad:key(b.name)==='spinach'?Leaf:Icon;return <button className="shelf-batch" key={b.id} type="button" aria-label={tr('Edit batch: ','编辑批次：')+b.name+' '+b.qty+' '+b.unit} onClick={()=>onEdit(b)}>
          <span className="shelf-ingredient"><Ingredient size={23} strokeWidth={1.55} aria-hidden="true"/></span>
          <span className="shelf-batch-content"><b>{b.name}</b><small>{b.qty} {b.unit}</small>{(b.date||b.reminder)&&<small>{b.date?b.label+' '+b.date:tr('Check ','检查 ')+b.reminder}</small>}{status!=='normal'&&<span className={'chip '+tone}>{status==='expired'?tr('Expired use-by','已过食用期限'):status==='overdue'?tr('Check now','立即检查'):tr('Use soon','尽快使用')}</span>}</span>
         </button>})}</div>}
       </section>})}
       {!categorized.size&&<div className="shelf-empty"><p>{q?tr('No matching ingredients on these shelves.','未找到匹配食材。'):tr('Room for something delicious. This storage area is empty.','准备装点好吃的。这个储存区还是空的。')}</p>{!q&&<button className="secondary" type="button" onClick={onAdd}><Plus size={17}/>{tr('Add groceries','添加食材')}</button>}</div>}
       </div>
       <p className="shelf-help">{tr('Each card is a real batch. Open it to edit amounts, move it, record use or discard.','每张卡对应真实食材批次。打开后可编辑数量、移动位置、记录使用或丢弃。')}</p>
     </div>
     {!open&&<p className="virtual-door-message">{tr('The door is closed. Your food records are unchanged.','柜门已关闭，食材记录不变。')}</p>}
   </div>
 </section>
}
