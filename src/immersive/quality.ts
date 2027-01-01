import type {SceneQuality} from './kitchenScene.ts';
export type DeviceHints={width:number;coarse:boolean;memory?:number;cores?:number;saveData?:boolean};
/** Browser hints are optional: never confuse an absent device value with a weak device. */
export function chooseKitchenQuality(h:DeviceHints):SceneQuality{
 return h.coarse||h.width<1024||h.saveData===true||(typeof h.memory==='number'&&h.memory>0&&h.memory<=4)||(typeof h.cores==='number'&&h.cores>0&&h.cores<=4)?'tablet':'desktop';
}
/** Actual software WebGL is a stronger weak-device signal than CPU/RAM hints. */
export function rendererKitchenQuality(requested:SceneQuality,software:boolean):SceneQuality{return software?'tablet':requested}
export function localKitchenQuality():SceneQuality{
 const hints=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
 return chooseKitchenQuality({width:innerWidth,coarse:matchMedia('(pointer: coarse)').matches,memory:hints.deviceMemory,cores:navigator.hardwareConcurrency,saveData:hints.connection?.saveData});
}
/** A slow run lowers render resolution only; it never changes data or model geometry. */
export function nextKitchenPixelRatio(current:number){return Math.min(current,Math.max(.65,Math.round(current*.8*100)/100))}
