import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseKitchenQuality,nextKitchenPixelRatio,rendererKitchenQuality} from '../src/immersive/quality.ts';
test('desktop without optional hints stays full-quality; tablet, weak and data-saving devices choose compact room',()=>{
 assert.equal(chooseKitchenQuality({width:1440,coarse:false}),'desktop');
 assert.equal(chooseKitchenQuality({width:1440,coarse:false,memory:8,cores:8}),'desktop');
 for(const hint of [{width:768,coarse:false},{width:1440,coarse:true},{width:1440,coarse:false,memory:2},{width:1440,coarse:false,cores:4},{width:1440,coarse:false,saveData:true}])assert.equal(chooseKitchenQuality(hint),'tablet');
 assert.equal(chooseKitchenQuality({width:1440,coarse:false,memory:0,cores:0}),'desktop');
});
test('render resolution adaptation is bounded and never raises a slow device tier',()=>{assert.equal(nextKitchenPixelRatio(1.5),1.2);assert.equal(nextKitchenPixelRatio(.85),.68);assert.equal(nextKitchenPixelRatio(.68),.65);assert.equal(nextKitchenPixelRatio(.65),.65);assert.equal(nextKitchenPixelRatio(.6),.6)});

test('measured software WebGL uses compact before a fetch, capable hardware desktop retains the full model',()=>{assert.equal(rendererKitchenQuality('desktop',true),'tablet');assert.equal(rendererKitchenQuality('desktop',false),'desktop');assert.equal(rendererKitchenQuality('tablet',false),'tablet')});

import {initialRenderTier,kitchenTiers,nextRenderTier,canPrepareOptionalAsset} from '../src/immersive/quality.ts';
import {KitchenProfiler,quantile} from '../src/immersive/profiling.ts';
test('Auto tiers use measured sustained active delivery with hysteresis and caps',()=>{
 assert.equal(initialRenderTier('desktop',false),'High');assert.equal(initialRenderTier('tablet',false),'Balanced');assert.equal(initialRenderTier('desktop',true),'Performance');
 assert.equal(nextRenderTier('High',[180],'High'),'High');assert.equal(nextRenderTier('High',Array(30).fill(35),'High'),'Balanced');
 assert.equal(nextRenderTier('Balanced',Array(30).fill(70),'High'),'Performance');assert.equal(nextRenderTier('Performance',Array(30).fill(14),'High'),'Performance');
 assert.equal(nextRenderTier('Performance',Array(96).fill(14),'High'),'Balanced');assert.equal(nextRenderTier('Balanced',Array(96).fill(14),'Balanced'),'Balanced');
 assert.ok(kitchenTiers.High.shadowSize>kitchenTiers.Performance.shadowSize);assert.equal(kitchenTiers.Performance.shadowInterval,Infinity);assert.ok(kitchenTiers.Performance.quietIdleMs>kitchenTiers.High.quietIdleMs);assert.ok(kitchenTiers.Performance.liveIdleMs<kitchenTiers.High.liveIdleMs);
});
test('local profiler excludes sleeping frames from active percentile and does not pretend missing GPU timings are zero',()=>{
 const p=new KitchenProfiler(0);p.markReady(2000);p.markPrewarm(120);
 for(const ms of [16,20,32,50])p.record(ms,3,null,true);p.record(8000,2,null,false);
 const s=p.snapshot('Balanced','local renderer',{calls:55,triangles:2000,textures:9,geometries:7,programs:6});
 assert.equal(s.firstRoomMs,2000);assert.equal(s.prewarmMs,120);assert.equal(s.frameP50,20);assert.equal(s.frameP95,32);assert.equal(s.gpuP95,null);assert.equal(s.cpuP95,3);p.resetFrames();assert.equal(p.snapshot('Balanced','local renderer',{calls:1,triangles:1,textures:1,geometries:1,programs:1}).fps,null);
 assert.equal(quantile([],0.5),null);
});

test('optional scene decode yields to interaction and true playback, then resumes in a quiet gap',()=>{
 assert.equal(canPrepareOptionalAsset(true,false,10000),false);assert.equal(canPrepareOptionalAsset(false,true,10000),false);assert.equal(canPrepareOptionalAsset(false,false,350),false);assert.equal(canPrepareOptionalAsset(false,false,351),true);
});
