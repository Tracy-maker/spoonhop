import {useId,useRef,useState} from 'react';
import {auCatalogue,catalogueGroups,searchCatalogue,type CatalogueEntry} from './auCatalogue.ts';
import {IngredientIllustration} from './FoodIllustration.tsx';
import {chinese} from './i18n.ts';
import './design/catalogue.css';
const groupZh:Record<string,string>={'Fruit':'水果','Leafy greens & Asian greens':'叶菜与亚洲蔬菜','Roots, potatoes & onions':'根茎、土豆与葱蒜','Salad & cooking vegetables':'沙拉及烹饪蔬菜','Mushrooms':'菌菇','Herbs, chillies & sprouts':'香草、辣椒与芽菜','Nuts & dried fruit':'坚果与果干','Meat & seafood':'肉类与海鲜','Dairy & eggs':'奶制品与鸡蛋','Frozen & heat-and-eat':'冷冻与加热食品','Convenience & deli':'方便食品与熟食','Bakery':'烘焙食品','Canned & preserved':'罐头食品','Pickled & preserved':'腌制食品','Snacks & sweets':'零食与糖果','Pantry staples':'干粮主食','Seasonings & oils':'调味品与食用油','Plant-based':'植物性食品','Drinks':'饮料'};
/** Progressive, keyboard- and touch-friendly; always permits original custom text. */
export function CataloguePicker({query,language,onChoose}:{query:string;language:string;onChoose:(entry:CatalogueEntry)=>void}){
 const zh=chinese(language),id=useId(),toggle=useRef<HTMLButtonElement>(null),[open,setOpen]=useState(false),[group,setGroup]=useState(''),[term,setTerm]=useState(''),[limit,setLimit]=useState(12);
 const results=open?searchCatalogue(term,group||undefined,limit+1):[];
 return <div className="au-catalogue-picker">
  <button ref={toggle} type="button" className="textbtn au-catalogue-toggle" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>{setOpen(!open);if(!open){setTerm(query);setGroup('');setLimit(12)}}}>{zh?'浏览澳洲食品目录':'Browse Australian groceries'}</button>
  {open&&<section id={id} className="au-catalogue-panel" aria-label={zh?'澳洲食品目录':'Australian grocery catalogue'}>
   <div className="au-catalogue-controls"><label>{zh?'搜索食品':'Search groceries'}<input type="search" value={term} onChange={e=>{setTerm(e.target.value);setLimit(12)}} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation()}}} placeholder={zh?'例如：香菇、苹果':'e.g. shiitake, apple'}/></label><label>{zh?'分类':'Category'}<select value={group} onChange={e=>{setGroup(e.target.value);setLimit(12)}}><option value="">{zh?'全部分类':'All categories'} ({auCatalogue.length})</option>{catalogueGroups.map(g=><option key={g} value={g}>{zh?groupZh[g]||g:g}</option>)}</select></label></div>
   <div className="au-catalogue-results">{results.slice(0,limit).map(item=><button type="button" key={item.name} className="au-catalogue-item" onClick={()=>{onChoose(item);setOpen(false);toggle.current?.focus({preventScroll:true})}}><IngredientIllustration name={item.name} className="au-catalogue-art"/><span><strong>{zh?item.zh:item.name}</strong><small>{zh?item.name:item.group}</small></span></button>)}</div>
   {!results.length&&<p role="status">{zh?'未找到匹配食品。仍可手动录入。':'No matching food. You can still enter a custom name.'}</p>}
   {results.length>limit&&<button type="button" className="secondary" onClick={()=>setLimit(n=>n+12)}>{zh?'显示更多':'Show more groceries'}</button>}
   <button type="button" className="textbtn" onClick={()=>{setOpen(false);toggle.current?.focus({preventScroll:true})}}>{zh?'关闭目录':'Close catalogue'}</button>
  </section>}
 </div>;
}
