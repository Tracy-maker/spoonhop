import {chinese} from './i18n.ts';
export type PlanWorkspace='week'|'alternatives'|'basket';
/** Shared internal Plan sections. The global five-destination navigation
 * remains separate; switching workspace abandons only unconfirmed previews. */
export function PlanWorkspaceTabs({language,view,onSelect}:{language:string;view:PlanWorkspace;onSelect:(view:PlanWorkspace)=>void}){
 const zh=chinese(language);
 const labels:Record<PlanWorkspace,string>={week:zh?'我的一周':'My Week',alternatives:zh?'探索替代方案':'Explore Alternatives',basket:zh?'智能采购':'Smart Basket'};
 return <div className="plan-workspace-tabs" role="group" aria-label={zh?'规划工作区':'Plan workspace'}>{(['week','alternatives','basket'] as const).map(id=><button key={id} type="button" aria-pressed={view===id} onClick={()=>onSelect(id)}>{labels[id]}</button>)}</div>;
}
