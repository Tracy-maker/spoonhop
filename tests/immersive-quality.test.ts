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
