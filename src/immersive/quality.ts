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

export type RenderTier='High'|'Balanced'|'Performance';
export type QualityPreference='Auto'|RenderTier;
export type TierConfig={frameInterval:number;idleInterval:number;pixelScale:number;shadowSize:number;shadowInterval:number;liveIdleMs:number;quietIdleMs:number};
export const kitchenTiers:Record<RenderTier,TierConfig>={
 High:{frameInterval:1000/60,idleInterval:1000/24,pixelScale:1.5,shadowSize:2048,shadowInterval:66,liveIdleMs:4000,quietIdleMs:3500},
 Balanced:{frameInterval:1000/40,idleInterval:1000/16,pixelScale:1.15,shadowSize:1024,shadowInterval:180,liveIdleMs:3000,quietIdleMs:5000},
 Performance:{frameInterval:1000/30,idleInterval:1000/12,pixelScale:.9,shadowSize:512,shadowInterval:Infinity,liveIdleMs:1200,quietIdleMs:12000}
};
/** All tiers default to demand rendering; these optional ambient life intervals apply only after opt-in. */
export const initialRenderTier=(model:SceneQuality,software:boolean):RenderTier=>software?'Performance':model==='tablet'?'Balanced':'High';
/** Sustained poor ACTIVE frame delivery reduces tier, not an isolated stall.
 * Idle throttling, prewarm, hidden time and long pauses are not sampled. */
export function nextRenderTier(tier:RenderTier,activeFrameMs:readonly number[],maxTier:RenderTier):RenderTier{
 if(activeFrameMs.length<12)return tier;
 const sorted=[...activeFrameMs].sort((a,b)=>a-b);const p50=sorted[Math.floor((sorted.length-1)*.5)],p95=sorted[Math.floor((sorted.length-1)*.95)];
 const i=['Performance','Balanced','High'].indexOf(tier),max=['Performance','Balanced','High'].indexOf(maxTier);
 const down=(tier==='High'&&(p50>27||p95>65))||(tier==='Balanced'&&(p50>43||p95>100));
 if(down)return (['Performance','Balanced','High'] as const)[Math.max(0,i-1)];
 // Elevate only after a long run of genuinely fast active frames; hysteresis
 // and the hardware/model cap prevent a repeated expensive shadow resize.
 if(activeFrameMs.length>=96&&p95<24&&p50<18&&i<max)return (['Performance','Balanced','High'] as const)[i+1];
 return tier;
}

/** Give active user input and real pose playback priority over optional
 * environment/wildlife decode. Idle scenes continue incremental loading. */
export function canPrepareOptionalAsset(moving:boolean,replaying:boolean,sinceInputMs:number):boolean{return !moving&&!replaying&&sinceInputMs>350;}
