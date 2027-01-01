import type {RenderTier} from './quality.ts';
export type KitchenProfile={tier:RenderTier;renderer:string;frameCount:number;fps:number|null;frameP50:number|null;frameP95:number|null;cpuP50:number|null;cpuP95:number|null;gpuP50:number|null;gpuP95:number|null;calls:number;triangles:number;textures:number;geometries:number;programs:number;firstRoomMs:number|null;prewarmMs:number|null};
export function quantile(values:readonly number[],p:number):number|null{
 if(!values.length)return null;const s=[...values].sort((a,b)=>a-b);return Math.round(s[Math.floor((s.length-1)*p)]*10)/10;
}
export class KitchenProfiler{
 private frames:number[]=[];private cpu:number[]=[];private gpu:number[]=[];private start:number;private frameCount=0;private firstRoomMs:number|null=null;private prewarmMs:number|null=null;private lastPublish=0;
 constructor(start=performance.now()){this.start=start}
 markReady(now=performance.now()){this.firstRoomMs=Math.round(now-this.start)}
 markPrewarm(ms:number){this.prewarmMs=Math.round(ms)}
 record(frameMs:number,cpuMs:number,gpuMs:number|null,active:boolean){this.frameCount++;if(active&&frameMs>0&&Number.isFinite(frameMs)){this.frames.push(frameMs);if(this.frames.length>120)this.frames.shift()}if(Number.isFinite(cpuMs)){this.cpu.push(cpuMs);if(this.cpu.length>120)this.cpu.shift()}if(gpuMs!==null&&Number.isFinite(gpuMs)){this.gpu.push(gpuMs);if(this.gpu.length>120)this.gpu.shift()}}
 resetFrames(){this.frames=[]}
 shouldPublish(now:number){if(now-this.lastPublish<1000&&this.frameCount!==1)return false;this.lastPublish=now;return true}
 snapshot(tier:RenderTier,renderer:string,stats:{calls:number;triangles:number;textures:number;geometries:number;programs:number}):KitchenProfile{
  const total=this.frames.reduce((a,b)=>a+b,0);
  return {...stats,tier,renderer,frameCount:this.frameCount,fps:total?Math.round(this.frames.length*10000/total)/10:null,frameP50:quantile(this.frames,.5),frameP95:quantile(this.frames,.95),cpuP50:quantile(this.cpu,.5),cpuP95:quantile(this.cpu,.95),gpuP50:quantile(this.gpu,.5),gpuP95:quantile(this.gpu,.95),firstRoomMs:this.firstRoomMs,prewarmMs:this.prewarmMs};
 }
}
