/** User-declared appliance details. No brand lookup, estimated occupied litres,
 * or physical capacity enforcement. Pantry is deliberately independent. */
export const fridgeTypes=['Compact / single door','Top freezer','Bottom freezer','Side by side','French door','Separate fridge & freezer','Other / not sure'] as const;
export type FridgeType=typeof fridgeTypes[number];
export type StorageZone='Fridge'|'Freezer'|'Pantry';
export type ZoneLayout={shelves:number;drawers:number};
export type FridgeProfile={type:FridgeType;brand?:string;model?:string;litres?:number;fridgeLitres?:number;freezerLitres?:number;zones:Record<StorageZone,ZoneLayout>};
export const storageZones:StorageZone[]=['Fridge','Freezer','Pantry'];
function typeLayout(type:FridgeType):Record<StorageZone,ZoneLayout>{
 const pantry={shelves:4,drawers:2};
 switch(type){
 case 'Compact / single door':return {Fridge:{shelves:2,drawers:1},Freezer:{shelves:1,drawers:0},Pantry:pantry};
 case 'Top freezer':return {Fridge:{shelves:3,drawers:2},Freezer:{shelves:2,drawers:0},Pantry:pantry};
 case 'Bottom freezer':return {Fridge:{shelves:3,drawers:2},Freezer:{shelves:0,drawers:3},Pantry:pantry};
 case 'Side by side':return {Fridge:{shelves:4,drawers:2},Freezer:{shelves:4,drawers:1},Pantry:pantry};
 case 'French door':return {Fridge:{shelves:3,drawers:2},Freezer:{shelves:0,drawers:2},Pantry:pantry};
 case 'Separate fridge & freezer':return {Fridge:{shelves:4,drawers:2},Freezer:{shelves:2,drawers:3},Pantry:pantry};
 default:return {Fridge:{shelves:3,drawers:2},Freezer:{shelves:3,drawers:2},Pantry:pantry};
 }
}
/** A starting suggestion only. User may override every count; actual models vary. */
export function suggestedLayout(type:FridgeType,declaredLitres?:number):Record<StorageZone,ZoneLayout>{
 const base=typeLayout(type);
 if(declaredLitres!==undefined&&declaredLitres<200){base.Fridge={shelves:Math.max(1,base.Fridge.shelves-1),drawers:Math.min(1,base.Fridge.drawers)}}
 if(declaredLitres!==undefined&&declaredLitres>=500&&type!=='Compact / single door'){base.Fridge={...base.Fridge,shelves:Math.min(6,base.Fridge.shelves+1)}}
 return base;
}
const record=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const fields=(x:Record<string,unknown>,allowed:string[])=>Object.keys(x).every(k=>allowed.includes(k));
const capacity=(x:unknown)=>x===undefined||typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=5000;
export function validFridgeProfile(x:unknown):x is FridgeProfile{
 if(!record(x)||!fields(x,['type','brand','model','litres','fridgeLitres','freezerLitres','zones'])||!fridgeTypes.includes(x.type as FridgeType)||!record(x.zones)||!fields(x.zones,storageZones))return false;
 if(![x.brand,x.model].every(v=>v===undefined||typeof v==='string'&&v.length<=100&&v.trim().length>0)||![x.litres,x.fridgeLitres,x.freezerLitres].every(capacity))return false;
 if(typeof x.litres==='number'&&((typeof x.fridgeLitres==='number'?x.fridgeLitres:0)+(typeof x.freezerLitres==='number'?x.freezerLitres:0)>x.litres+.000001))return false;
 return storageZones.every(z=>{const v=(x.zones as Record<string,unknown>)[z];return record(v)&&fields(v,['shelves','drawers'])&&Number.isInteger(v.shelves)&&Number.isInteger(v.drawers)&&Number(v.shelves)>=0&&Number(v.shelves)<=6&&Number(v.drawers)>=0&&Number(v.drawers)<=4&&Number(v.shelves)+Number(v.drawers)>0});
}
export type VisualRow={kind:'shelf'|'drawer';drawers:number;columns:number};
/** Visual positions only; all food groups beyond these positions get further views.
 * Each drawer gets its own cell(s), never crosses the physical dividing line. */
export function visualStorageRows(p:FridgeProfile,zone:StorageZone,wide:boolean):VisualRow[]{
 const layout=p.zones[zone],narrow=zone!=='Pantry'&&(p.type==='Compact / single door'||p.type==='Side by side');
 const cols=wide?(narrow?3:4):(narrow?2:3);
 const rows:VisualRow[]=Array.from({length:layout.shelves},()=>({kind:'shelf',drawers:0,columns:cols}));
 for(let d=0;d<layout.drawers;d+=2){const count=Math.min(2,layout.drawers-d);rows.push({kind:'drawer',drawers:count,columns:count*(wide?2:1)})}
 return rows;
}
export const visualPositions=(rows:VisualRow[])=>rows.flatMap((r,row)=>Array.from({length:r.columns},(_,col)=>({row,col,cols:r.columns})));
