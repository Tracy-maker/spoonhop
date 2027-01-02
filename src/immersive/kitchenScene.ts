import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {readImmersiveAsset,immersiveBlobURL,immersiveArtRevision,type ImmersiveAssetName} from './assets.ts';
import {initialRenderTier,kitchenTiers,nextRenderTier,rendererKitchenQuality,canPrepareOptionalAsset,type QualityPreference,type RenderTier} from './quality.ts';
import {KitchenProfiler,type KitchenProfile} from './profiling.ts';
import {physicalLightmapFragment,validPhysicalLightmaps,type PhysicalLightmapMetadata} from './physicalLightmap.ts';
import {nativeArtCalibration,nativeLutExposure,nativeMoverIndirect,nativeShadowRadius} from './nativeArtCalibration.ts';

export type KitchenPlace='Fridge'|'Freezer'|'Pantry'|'Table'|'Cooktop';
export type KitchenObject=KitchenPlace|'Window';
import type {LightPhase} from './lighting.ts';
export type SceneQuality='desktop'|'tablet';
type Callbacks={onReady:()=>void;onError:(reason:string)=>void;onSelect:(place:KitchenObject)=>void;onAnimals:(loaded:number)=>void;onQuality:(quality:SceneQuality)=>void;onTier?:(tier:RenderTier)=>void;onProfile?:(profile:KitchenProfile)=>void};
const roomRoots=['fridge_body','fridge_door','freezer_door','pantry_body','pantry_left_door','pantry_right_door','dining_table','cooktop','window_sash'] as const;
const doors=['fridge_door','freezer_door','pantry_left_door','pantry_right_door','window_sash'] as const;
type Door=typeof doors[number];
const rootPlace:Record<string,KitchenObject>={fridge_body:'Fridge',fridge_door:'Fridge',freezer_door:'Freezer',pantry_body:'Pantry',pantry_left_door:'Pantry',pantry_right_door:'Pantry',dining_table:'Table',cooktop:'Cooktop',window_sash:'Window'};
const focusRoots:Record<KitchenPlace,typeof roomRoots[number]>={Fridge:'fridge_body',Freezer:'freezer_door',Pantry:'pantry_body',Table:'dining_table',Cooktop:'cooktop'};
const defaultPosition=new THREE.Vector3(0,1.43,0),defaultTarget=new THREE.Vector3(0,1.43,-4);
const nativeWidth=1672,nativeHeight=941,nativeFocal=1100,shiftX=-49,shiftY=115.5;
const artCalibration=nativeArtCalibration(immersiveArtRevision);
const animalSpecs=[
 {name:'cat',file:'cat.glb',size:.42,at:[-1.75,.058,-2.9],rotation:artCalibration.catYaw,idle:'Sleep',replay:'Stretch'},
 {name:'cockatoo',file:'cockatoo.glb',size:.39,at:[-2.3673,1.092,-3.9786],rotation:1.5,idle:'Idle',replay:'Call'},
 {name:'dove',file:'dove.glb',size:.33,at:[-2.48,1.116,-3.67],rotation:.1,idle:'PerchLook_30fps',replay:'FlightFlap_30fps'},
 {name:'miner',file:'miner.glb',size:.25,at:[-3.05184,2.21832,-4.30461],rotation:.65,idle:'PerchLook_30fps',replay:'FlightFlap_30fps'},
 {name:'lorikeet',file:'lorikeet.glb',size:.27,at:[-5.04239,2.42647,-7.65789],rotation:.45,idle:'Idle',replay:'Call'}
] as const;
type Animal={root:THREE.Group;mixer:THREE.AnimationMixer;idle:THREE.AnimationAction;replay:THREE.AnimationAction;name:string;origin:THREE.Vector3;elapsed:number;actions:THREE.AnimationAction[];sequence?:THREE.AnimationAction[];active?:THREE.AnimationAction;step?:number;folded?:{mesh:THREE.Mesh;index:number}[];flightDuration?:number};
type DoorTrack={root:THREE.Object3D;action:THREE.AnimationAction;openTime:number;progress:number;target:number;initial:THREE.Quaternion};
const isV7Art=immersiveArtRevision.startsWith('v7-');
// The original AgX LUT was authored at EV .22. Apply only the actual source
// exposure delta in linear space, not a second display curve.
const nativeExposureScale=nativeLutExposure(artCalibration);
const phases:Record<LightPhase,{sky:string;ground:string;sun:string;hemisphere:number;sunIntensity:number;room:number;environment:number;exposure:number}>={
 Dawn:{sky:'#ffe8ce',ground:'#6c5749',sun:'#ffc994',hemisphere:1.4,sunIntensity:2.25,room:8,environment:.72,exposure:1.04},
 Day:{sky:'#fff0d3',ground:'#645241',sun:'#ffedc4',hemisphere:.72,sunIntensity:artCalibration.sunEnergy,room:2,environment:.32,exposure:1},
 Dusk:{sky:'#f3bd90',ground:'#705249',sun:'#ffb47a',hemisphere:1.15,sunIntensity:1.65,room:13,environment:.6,exposure:1.02},
 Night:{sky:'#7c9bb9',ground:'#594d4a',sun:'#91b4d9',hemisphere:.42,sunIntensity:.22,room:22,environment:.37,exposure:1.03}
};

function disposeObject(root:THREE.Object3D){
 const geometry=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(obj=>{const mesh=obj as THREE.Mesh;if(mesh.geometry)geometry.add(mesh.geometry);const mm=mesh.material;if(!mm)return;for(const m of Array.isArray(mm)?mm:[mm]){materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v)}});
 const images=new Set<ImageBitmap>();textures.forEach(t=>{const img=t.source?.data;if(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap)images.add(img);t.dispose()});images.forEach(img=>img.close());materials.forEach(m=>m.dispose());geometry.forEach(g=>g.dispose());
}
async function fetchModel(loader:GLTFLoader,file:ImmersiveAssetName,signal:AbortSignal,visible?:()=>Promise<boolean>):Promise<GLTF>{
 const {bytes}=await readImmersiveAsset(file,signal);
 if(bytes.byteLength<20||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('The 3D asset was not valid.');
 if(visible&&!await visible())throw new DOMException('Scene no longer available','AbortError');signal.throwIfAborted();
 return loader.parseAsync(bytes,new URL('/',location.href).href);
}

/** A private-review renderer: one genuine room model, four sampled source
 * hinge clips, real mesh raycasts, bounded camera and independent skin mixers.
 * No stock, account, prices or meal writes; only immutable verified gallery assets. */
export class KitchenScene{
 private renderer:THREE.WebGLRenderer;
 private scene=new THREE.Scene();
 private camera=new THREE.PerspectiveCamera(46.3,1,.06,60);
 private controls:OrbitControls;
 private room:GLTF|null=null;
 private mixer:THREE.AnimationMixer|null=null;
 private doorTracks=new Map<Door,DoorTrack>();
 private roots=new Map<string,THREE.Object3D>();
 private animals:Animal[]=[];
 private controller=new AbortController();
 private resizeObserver:ResizeObserver;
 private frame=0;private previous=0;private lastDraw=0;private lastShadowDraw=0;private destroyed=false;
 private reduced=false;private pausedAnimals=false;private ambientLife=false;private phase:LightPhase='Day';
 private dirty=true;private firstRoomDraw=false;private pendingRoomDraw=false;private renderedFrames=0;private pixelRatio=1;private selected:KitchenPlace|null=null;
 private preference:QualityPreference='Auto';private tier:RenderTier='Balanced';private maxTier:RenderTier='Balanced';private frameSamples:number[]=[];private lastTierChange=0;private idleEpoch=0;private animationTailUntil=0;private wakeTimer=0;private graphicsName='Unknown';private profiler=new KitchenProfiler();private diagnostics=false;private gpuTimer:WebGLQuery|null=null;private gpuExt:{TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}|null=null;
 private cameraMove:{from:THREE.Vector3;to:THREE.Vector3;fromTarget:THREE.Vector3;toTarget:THREE.Vector3;fromShift:number;toShift:number;elapsed:number;length:number}|null=null;
 private calibration=1;private w=1;private h=1;private lastInteraction=0;private controlActive=false;
 private hemi=new THREE.HemisphereLight(0xfff3de,0x8f7a61,1.75);
 private sun=new THREE.DirectionalLight(0xfff0d5,2.8);
 private fill=new THREE.DirectionalLight(0xffe5c7,.25);
 private lamp=new THREE.PointLight(0xffc88a,4,8,2);
 private environment:THREE.WebGLRenderTarget|null=null;
 private exterior:THREE.DataTexture|null=null;
 private hasRoomReflection=false;
 private nativeLook:THREE.Data3DTexture|null=null;
 private nativeLooked=new WeakSet<THREE.Material>();
 private lightMaps:THREE.Texture[]=[];
 private lightMaterials:{material:THREE.MeshStandardMaterial;scale:number}[]=[];
 private moverIndirectUniforms=new Map<Door,{value:number}>();
 private dynamicLight={value:0};
 private software=false;private softwareFence:WebGLSync|null=null;
 private pointer:{x:number;y:number;id:number}|null=null;
 private raycaster=new THREE.Raycaster();
 private onLost=(e:Event)=>{e.preventDefault();if(!this.destroyed)this.callbacks.onError('The 3D graphics context was interrupted. Classic View remains available.')};
 private onPointerDown=(e:PointerEvent)=>{if(e.isPrimary)this.pointer={x:e.clientX,y:e.clientY,id:e.pointerId}};
 private onPointerUp=(e:PointerEvent)=>{const p=this.pointer;this.pointer=null;if(!p||p.id!==e.pointerId||Math.hypot(e.clientX-p.x,e.clientY-p.y)>8||!this.room)return;
  const rect=this.renderer.domElement.getBoundingClientRect();
  this.raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),this.camera);
  const hits=this.raycaster.intersectObject(this.room.scene,true);
  for(const hit of hits){let cur:THREE.Object3D|null=hit.object;while(cur){const place=rootPlace[cur.name];if(place){this.callbacks.onSelect(place);return;}cur=cur.parent}
   // A visible non-interactive surface can be in front of an appliance.
   // Do not pick through it.
   if((hit.object as THREE.Mesh).isMesh)return;
  }
 };
 private onPointerCancel=()=>{this.pointer=null};
 private onVisibility=()=>{this.previous=0;this.lastDraw=0;this.profiler.resetFrames();this.frameSamples=[];if(this.wakeTimer)clearTimeout(this.wakeTimer);this.wakeTimer=0;if(document.hidden){this.controlActive=false;if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.renderer.domElement.dataset.renderScheduled='false';return}this.invalidate()};
 private onControlChange=()=>{if(this.controlActive)this.lastInteraction=performance.now();this.invalidate()};
 private onControlStart=()=>{this.controlActive=true;this.lastInteraction=performance.now();if(this.cameraMove){this.cameraMove=null;this.invalidate()}};
 private onControlEnd=()=>{this.controlActive=false;this.lastInteraction=performance.now()};
 private schedule(){if(this.wakeTimer)clearTimeout(this.wakeTimer);this.wakeTimer=0;if(this.destroyed||document.hidden||this.frame)return;this.frame=requestAnimationFrame(this.tick);this.renderer.domElement.dataset.renderScheduled='true'}
 private invalidate(){this.dirty=true;this.schedule()}
 /** The actual SwiftShader/llvmpipe context may accept many submissions
  * before displaying any of them. Keep one completed-frame fence on that
  * software path only; hardware retains its existing quality and cadence.
  * Poll only when there is pending user/asset/animation work, never idle. */
 private softwareFrameReady(){
  if(!this.softwareFence)return true;
  const gl=this.renderer.getContext() as WebGL2RenderingContext;
  const status=gl.clientWaitSync(this.softwareFence,0,0);
  if(status===gl.TIMEOUT_EXPIRED){
   if(!this.wakeTimer){this.renderer.domElement.dataset.renderScheduled='true';this.wakeTimer=window.setTimeout(()=>{this.wakeTimer=0;this.schedule()},16);}
   return false;
  }
  gl.deleteSync(this.softwareFence);this.softwareFence=null;return true;
 }
 private markSoftwareFrame(){
  if(!this.software||!this.renderer.capabilities.isWebGL2)return;
  const gl=this.renderer.getContext() as WebGL2RenderingContext;
  if(this.softwareFence)gl.deleteSync(this.softwareFence);
  this.softwareFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(this.softwareFence)gl.flush();
  this.renderer.domElement.dataset.softwareBackpressure=this.softwareFence?'one-in-flight':'unavailable';
 }

 private async visibleForOptionalAssets(){
  if(this.destroyed||this.controller.signal.aborted)return false;
  if(!document.hidden)return true;
  return new Promise<boolean>(resolve=>{const done=()=>{document.removeEventListener('visibilitychange',wake);this.controller.signal.removeEventListener('abort',done);resolve(!this.destroyed&&!this.controller.signal.aborted&&!document.hidden)};const wake=()=>{if(!document.hidden)done()};document.addEventListener('visibilitychange',wake);this.controller.signal.addEventListener('abort',done,{once:true})});
 }
 constructor(private mount:HTMLElement,private quality:SceneQuality,private callbacks:Callbacks){
  this.renderer=new THREE.WebGLRenderer({alpha:false,antialias:quality==='desktop',powerPreference:'low-power'});
  const gl=this.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const graphics=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):String(gl.getParameter(gl.RENDERER));
  this.software=/swiftshader|llvmpipe|software/i.test(graphics);this.graphicsName=graphics.slice(0,180);this.diagnostics=new URLSearchParams(location.search).get('kitchen-diagnostics')==='1';
  // CPU/RAM hints can look capable even when WebGL is a software renderer.
  // Detect the actual context BEFORE any model request; use the verified
  // compact room and inexpensive non-MSAA context on software, never on a
  // capable hardware desktop. The original illustration remains interactive.
  const effective=rendererKitchenQuality(quality,this.software);
  if(effective!==quality){this.renderer.dispose();this.renderer.forceContextLoss();this.renderer=new THREE.WebGLRenderer({alpha:false,antialias:false,powerPreference:'low-power'});this.quality=effective;}
  this.callbacks.onQuality(this.quality);
  this.maxTier=initialRenderTier(this.quality,this.software);this.tier=this.maxTier;this.pixelRatio=this.tierPixelRatio(this.tier);this.renderer.setPixelRatio(this.pixelRatio);this.renderer.domElement.dataset.pixelRatio=String(this.pixelRatio);this.renderer.domElement.dataset.renderTier=this.tier;this.callbacks.onTier?.(this.tier);if(this.diagnostics&&this.renderer.capabilities.isWebGL2){this.gpuExt=this.renderer.getContext().getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.gpuExt;}
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;
  this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
  // Static receivers already use physically baked direct+indirect diffuse.
  // The runtime shadow map supplies real soft window/door shadows only to
  // the unbaked moving surfaces and live specular/dynamic terms. Never bake twice.
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
  this.scene.background=new THREE.Color('#e8d8bd');
  this.camera.position.copy(defaultPosition);this.camera.lookAt(defaultTarget);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);
  this.controls.target.copy(defaultTarget);this.controls.enablePan=false;
  this.controls.enableDamping=true;this.controls.dampingFactor=.12;this.controls.rotateSpeed=.5;
  this.controls.zoomSpeed=.65;this.controls.minDistance=1.3;this.controls.maxDistance=4.7;
  this.controls.minAzimuthAngle=-.42;this.controls.maxAzimuthAngle=.42;
  this.controls.minPolarAngle=1.14;this.controls.maxPolarAngle=1.77;
  this.controls.update();
  this.controls.addEventListener('change',this.onControlChange);this.controls.addEventListener('start',this.onControlStart);this.controls.addEventListener('end',this.onControlEnd);
  // Exact corrected Blender source ray, transformed to Y-up.
  this.sun.target.position.set(0,1.1,-3.5);this.sun.position.copy(this.sun.target.position).addScaledVector(new THREE.Vector3(...artCalibration.sunRay).normalize(),-12);this.sun.castShadow=true;
  const shadowSize=kitchenTiers[this.tier].shadowSize;this.sun.shadow.mapSize.set(shadowSize,shadowSize);this.renderer.domElement.dataset.shadowMapSize=String(shadowSize);
  Object.assign(this.sun.shadow.camera,{left:-5,right:5,top:4,bottom:-4,near:1,far:24});this.sun.shadow.camera.updateProjectionMatrix();
  this.sun.shadow.normalBias=.015;this.sun.shadow.bias=-.00015;this.sun.shadow.radius=nativeShadowRadius(immersiveArtRevision,shadowSize);
  this.fill.position.set(0,2.2,.3);this.fill.target.position.set(0,1.15,-3.9);
  this.lamp.position.set(.1,2.23,-3.8);
  this.scene.add(this.hemi,this.sun,this.sun.target,this.fill,this.fill.target,this.lamp);
  // Local lighting only. The procedural environment is a reflection map,
  // not a displayed scene or a replacement for the real room model.
  const pmrem=new THREE.PMREMGenerator(this.renderer),environment=new RoomEnvironment();
  this.environment=pmrem.fromScene(environment,.04);this.scene.environment=this.environment.texture;
  environment.dispose();pmrem.dispose();
  const canvas=this.renderer.domElement;canvas.setAttribute('aria-label','Interactive three-dimensional kitchen');canvas.setAttribute('role','img');canvas.dataset.quality=this.quality;canvas.dataset.artRevision=immersiveArtRevision;canvas.dataset.graphics=this.software?'software':'hardware-or-browser';canvas.dataset.modelReady='false';
  canvas.addEventListener('webglcontextlost',this.onLost);canvas.addEventListener('pointerdown',this.onPointerDown);canvas.addEventListener('pointerup',this.onPointerUp);canvas.addEventListener('pointercancel',this.onPointerCancel);
  mount.appendChild(canvas);this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(mount);this.resize();
  document.addEventListener('visibilitychange',this.onVisibility);this.setLight('Day');
  this.invalidate();void this.load();
 }
 private tierPixelRatio(tier:RenderTier){return Math.min(window.devicePixelRatio||1,this.software ? (tier==='Performance'?.65:.85):this.quality==='tablet'?1.1:1.5,kitchenTiers[tier].pixelScale)}
 setQualityPreference(preference:QualityPreference){this.preference=preference;this.frameSamples=[];this.applyTier(preference==='Auto'?this.maxTier:preference);}
 private applyTier(tier:RenderTier){
  if(this.tier===tier)return;this.tier=tier;this.frameSamples=[];this.lastTierChange=performance.now();this.profiler.resetFrames();
  this.pixelRatio=this.tierPixelRatio(tier);this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setSize(this.w,this.h,false);
  const size=kitchenTiers[tier].shadowSize;
  if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.mapSize.set(size,size);this.sun.shadow.radius=nativeShadowRadius(immersiveArtRevision,size);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.renderer.shadowMap.needsUpdate=true;}
  const canvas=this.renderer.domElement;canvas.dataset.pixelRatio=String(this.pixelRatio);canvas.dataset.renderTier=tier;canvas.dataset.shadowMapSize=String(size);
  this.callbacks.onTier?.(tier);this.invalidate();
 }
 private scheduleIdle(now:number){
  if(this.destroyed||document.hidden||this.reduced||this.pausedAnimals||!this.ambientLife||!this.animals.length)return;
  const tier=kitchenTiers[this.tier];if(!tier.liveIdleMs)return;const elapsed=(now-this.idleEpoch)%(tier.liveIdleMs+tier.quietIdleMs);
  const delay=Math.max(100,tier.liveIdleMs+tier.quietIdleMs-elapsed);
  this.previous=0;this.lastDraw=0;this.wakeTimer=window.setTimeout(()=>{this.wakeTimer=0;this.invalidate()},delay);
 }
 private optionalAssetIdle():Promise<boolean>{
  return new Promise(resolve=>{const signal=this.controller.signal;if(signal.aborted||this.destroyed){resolve(false);return}
   let id=0;const finish=()=>{signal.removeEventListener('abort',abort);resolve(!signal.aborted&&!this.destroyed)};const abort=()=>{clearTimeout(id);finish()};signal.addEventListener('abort',abort,{once:true});id=window.setTimeout(finish,250);
  });
 }
 private async optionalAssetWindow(){
  while(await this.visibleForOptionalAssets()){
   const moving=this.controlActive||!!this.cameraMove||[...this.doorTracks.values()].some(d=>Math.abs(d.progress-d.target)>.001);
   const replaying=!this.reduced&&!this.pausedAnimals&&this.animals.some(a=>a.active!==a.idle);
   if(canPrepareOptionalAsset(moving,replaying,performance.now()-this.lastInteraction))return true;
   if(!await this.optionalAssetIdle())return false;
  }
  return false;
 }
 private resize(){
  if(this.destroyed)return;this.w=Math.max(1,this.mount.clientWidth);this.h=Math.max(1,this.mount.clientHeight);
  this.renderer.setSize(this.w,this.h,false);this.project();this.invalidate();
 }
 private project(){
  // Native calibrated frame is retained; on portrait iPad the complete
  // horizontal composition fits rather than cutting off the appliances.
  const scale=Math.min(this.w/nativeWidth,this.h/nativeHeight);
  const f=nativeFocal*scale;this.camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(this.h/(2*f)));
  this.camera.aspect=this.w/this.h;
  this.camera.setViewOffset(this.w,this.h,shiftX*scale*this.calibration,shiftY*scale*this.calibration,this.w,this.h);
  this.camera.updateProjectionMatrix();
 }
 private async load(){
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  try{
   const model=await fetchModel(loader,this.quality==='tablet'?'kitchen-tablet.glb':'kitchen.glb',this.controller.signal);
   if(this.destroyed){disposeObject(model.scene);return}
   for(const name of roomRoots){const node=model.scene.getObjectByName(name);if(!node)throw Error('The room is missing its verified '+name+' object.');this.roots.set(name,node);}
   this.room=model;
   await this.attachPhysicalLightmaps(model.scene);
   this.calibrateNativeMovers(model.scene);
   await this.loadNativeLook();this.attachNativeLook(model.scene);
   if(this.destroyed){disposeObject(model.scene);return}
   this.mixer=new THREE.AnimationMixer(model.scene);
   for(const name of doors){
    const clip=model.animations.find(c=>c.name===name+'_open_close');
    if(!clip||clip.duration<2.4||clip.duration>2.6)throw Error('The room is missing its verified '+name+' animation.');
    const root=this.roots.get(name)!;
    const action=this.mixer.clipAction(clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;action.time=0;
    this.doorTracks.set(name,{root,action,openTime:clip.duration/2,progress:0,target:0,initial:root.quaternion.clone()});
   }
   model.scene.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh){const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mesh.castShadow=mats.every(m=>!m.transparent);mesh.receiveShadow=true}});
   // Preserve authored quantized geometry and transforms exactly. Runtime
   // merging can change integer position ranges and produce visible artifacts.
   this.renderer.domElement.dataset.batchedMeshes='0';
   this.scene.add(model.scene);this.mixer.update(0);this.renderer.shadowMap.needsUpdate=true;
   this.renderer.domElement.dataset.modelReady='true';
   this.renderer.domElement.dataset.roots=String(this.roots.size);
   this.renderer.domElement.dataset.doorClips=String(this.doorTracks.size);
   this.setLight(this.phase);
   // Hardware prewarms material variants while the original interactive image remains visible. Software paths avoid duplicate GL shader polling.
   if(!this.software&&await this.visibleForOptionalAssets()){const start=performance.now();try{await this.renderer.compileAsync(this.scene,this.camera)}catch{/* first draw is the authoritative fallback */}this.profiler.markPrewarm(performance.now()-start);if(this.destroyed)return;}
   this.pendingRoomDraw=true;this.invalidate();
   // Give the actual room its first draw before optional probes and wildlife
   // can consume CPU, texture upload or shader compilation time.
   while(!this.firstRoomDraw){if(!await this.visibleForOptionalAssets()||!await this.optionalAssetIdle())return;}
   if(!await this.optionalAssetIdle())return;
   await this.loadReflections();
   // Independently exported true scanned-bark/3D-leaf grove. A failure
   // leaves the original physical window/garden geometry intact.
   if(!await this.optionalAssetWindow())return;
   try{const grove=await fetchModel(loader,'grove.glb',this.controller.signal,()=>this.optionalAssetWindow());
    if(!await this.optionalAssetWindow()){disposeObject(grove.scene);return}
    const trees=Array.from({length:4},(_,i)=>grove.scene.getObjectByName('garden_sway_gum_'+i));
    if(trees.every(Boolean)){this.attachNativeLook(grove.scene);this.scene.add(grove.scene);this.renderer.domElement.dataset.grove='4';this.invalidate();}else disposeObject(grove.scene);
   }catch{/* room remains usable without optional outdoor geometry */}
   // Animals are independently loaded after the room. A missing animal does
   // not block the real kitchen or fabricate a sprite.
   for(const spec of animalSpecs){
    if(!await this.optionalAssetIdle()||!await this.optionalAssetWindow())break;
    try{const gltf=await fetchModel(loader,spec.file,this.controller.signal,()=>this.optionalAssetWindow());if(!await this.optionalAssetWindow()){disposeObject(gltf.scene);return}this.addAnimal(gltf,spec);}
    catch{if(!this.destroyed)this.callbacks.onAnimals(this.animals.length);}
   }
  }catch(e){if(!this.destroyed&&!this.controller.signal.aborted)this.callbacks.onError(e instanceof Error?e.message:'Unable to load the 3D kitchen.')}
 }

 /** V7 daylight probe adaptation only on actual moving enamel/olive door
  * primitives. Separate material uniforms by hinge so opening restores the
  * uncalibrated pose response. Geometry, albedo, textures and specular remain. */
 private calibrateNativeMovers(room:THREE.Object3D){
  if(!isV7Art)return;
  const replaced=new Set<THREE.Material>();let clonedCount=0;
  for(const door of doors){
   if(nativeMoverIndirect(immersiveArtRevision,door,'Day',0)===1)continue;
   const root=this.roots.get(door),uniform={value:nativeMoverIndirect(immersiveArtRevision,door,this.phase,0)};
   if(!root)continue;const cloned=new Map<THREE.Material,THREE.MeshStandardMaterial>();
   const materialFor=(original:THREE.Material):THREE.Material=>{
    if(!(original instanceof THREE.MeshStandardMaterial)||original.lightMap||!/retro cream enamel|olive painted cabinetry|olive shaker recessed field/.test(original.name))return original;
    const old=cloned.get(original);if(old)return old;
    const material=original.clone(),previous=original.onBeforeCompile.bind(original),key=original.customProgramCacheKey.bind(original);
    material.onBeforeCompile=(shader,renderer)=>{
     previous(shader,renderer);shader.uniforms.SpoonLocalIndirect=uniform;
     shader.fragmentShader='uniform float SpoonLocalIndirect;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= SpoonLocalIndirect;');
    };
    material.customProgramCacheKey=()=>key()+'-spoon-v7-native-mover-indirect';material.needsUpdate=true;
    cloned.set(original,material);replaced.add(original);clonedCount++;return material;
   };
   root.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh)mesh.material=Array.isArray(mesh.material)?mesh.material.map(materialFor):materialFor(mesh.material)});
   if(cloned.size)this.moverIndirectUniforms.set(door,uniform);
  }
  // An olive decoration may still share the original material; keep it intact.
  room.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])replaced.delete(m)});
  replaced.forEach(m=>m.dispose());this.renderer.domElement.dataset.moverCalibrationMaterials=String(clonedCount);
 }
 private updateNativeMovers(){
  for(const [door,uniform] of this.moverIndirectUniforms)uniform.value=nativeMoverIndirect(immersiveArtRevision,door,this.phase,this.doorTracks.get(door)?.progress??0);
 }

 private async loadNativeLook(){
  try{const asset=await readImmersiveAsset('native-agx-lut.rgba',this.controller.signal);const data=new Uint8Array(asset.bytes),size=49;if(this.destroyed||data.length!==size*size*size*4)return;
   const lut=new THREE.Data3DTexture(data,size,size,size);lut.format=THREE.RGBAFormat;lut.type=THREE.UnsignedByteType;lut.minFilter=THREE.LinearFilter;lut.magFilter=THREE.LinearFilter;lut.unpackAlignment=1;lut.generateMipmaps=false;lut.colorSpace=THREE.NoColorSpace;lut.needsUpdate=true;this.nativeLook=lut;this.renderer.domElement.dataset.nativeLook='AgX Medium High Contrast';
  }catch{/* retain existing safe ACES display transform */}
 }
 private attachNativeLook(root:THREE.Object3D){
  const lut=this.nativeLook;if(!lut)return;
  // Calibrated native AgX Medium High Contrast at EV .22, stored as a
  // linear-HDR→sRGB lookup. The direct canvas path writes the already calibrated sRGB LUT once.
  // A linear/offscreen target retains the original inverse conversion.
  // No global shader mutation or second display curve; exterior retains ACES.
  root.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh)return;for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){if(this.nativeLooked.has(m))continue;this.nativeLooked.add(m);const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey.bind(m);
   m.onBeforeCompile=(shader,renderer)=>{previous(shader,renderer);shader.uniforms.SpoonNativeLook={value:lut};shader.uniforms.SpoonNativeExposure={value:nativeExposureScale};shader.fragmentShader='uniform highp sampler3D SpoonNativeLook;\nuniform float SpoonNativeExposure;\n'+shader.fragmentShader;
    const direct=renderer.getRenderTarget()===null&&renderer.outputColorSpace===THREE.SRGBColorSpace;
    shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`vec3 coord=clamp(log2(1.0+max(vec3(0.0),gl_FragColor.rgb)*SpoonNativeExposure*32.0)/11.0007042690,0.0,1.0); coord=(coord*48.0+0.5)/49.0;vec3 c=texture(SpoonNativeLook,coord).rgb;${direct?'gl_FragColor.rgb=c;':'gl_FragColor.rgb=mix(pow((c+0.055)/1.055,vec3(2.4)),c/12.92,lessThanEqual(c,vec3(0.04045)));'}`);
    if(direct)shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>','');
   };m.customProgramCacheKey=()=>key()+'-native-agx-lut49-direct-'+nativeExposureScale;m.needsUpdate=true;
  }});
 }

 private async loadReflections(){
  if(!await this.optionalAssetWindow())return;
  const loader=new RGBELoader();
  // A distant verified exterior panorama is only a background. Indoor
  // highlights use the actual local room probe rather than unoccluded sky IBL.
  try{const url=await immersiveBlobURL('garden-world.hdr',this.controller.signal);let hdri:THREE.DataTexture;try{if(!await this.optionalAssetWindow())return;hdri=await loader.loadAsync(url)}finally{URL.revokeObjectURL(url)};if(!await this.optionalAssetWindow()){hdri.dispose();return;}hdri.mapping=THREE.EquirectangularReflectionMapping;this.exterior=hdri;this.setLight(this.phase);this.renderer.domElement.dataset.exteriorHdr='true';}catch{/* retain existing local color sky */}
  if(!await this.optionalAssetWindow())return;
  try{const url=await immersiveBlobURL('room-reflection.hdr',this.controller.signal);let probe:THREE.DataTexture;try{if(!await this.optionalAssetWindow())return;probe=await loader.loadAsync(url)}finally{URL.revokeObjectURL(url)};if(!await this.optionalAssetWindow()){probe.dispose();return;}probe.mapping=THREE.EquirectangularReflectionMapping;const pmrem=new THREE.PMREMGenerator(this.renderer),env=pmrem.fromEquirectangular(probe);pmrem.dispose();probe.dispose();this.environment?.dispose();this.environment=env;this.scene.environment=env.texture;this.scene.environmentRotation.y=Math.PI/2;this.hasRoomReflection=true;this.setLight(this.phase);this.renderer.domElement.dataset.roomReflection='true';}catch{/* retain existing local RoomEnvironment */}
 }

 private async attachPhysicalLightmaps(root:THREE.Object3D){
  const data=await readImmersiveAsset('lightmaps/lightmap-pack.json',this.controller.signal);
  const report=JSON.parse(new TextDecoder().decode(data.bytes)) as Record<string,PhysicalLightmapMetadata>;
  const groups=['floor','kitchen','fridge_body','pantry_body','envelope','dining_table','dining'];
  if(!validPhysicalLightmaps(groups,report,isV7Art))throw Error('Verified room lighting metadata is incomplete.');
  const loader=new THREE.TextureLoader();const maps=new Map<string,THREE.Texture>();
  await Promise.all(groups.map(async group=>{
   const url=await immersiveBlobURL(('lightmaps/'+group+'-lightmap.webp') as ImmersiveAssetName,this.controller.signal);let texture:THREE.Texture;try{texture=await loader.loadAsync(url)}finally{URL.revokeObjectURL(url)};
   if(this.destroyed){texture.dispose();return}
   texture.flipY=false;texture.colorSpace=THREE.NoColorSpace;texture.channel=1;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
   this.lightMaps.push(texture);maps.set(group,texture)
  }));
  if(this.destroyed)return;
  const assigned=new Map(groups.map(group=>[group,0]));
  const shared=new Map<string,THREE.MeshStandardMaterial>();const sourceMaterials=new Set<THREE.Material>();
  root.traverse(o=>{
   const mesh=o as THREE.Mesh;
   if(!mesh.isMesh)return;
   let parent:THREE.Object3D|null=o;while(parent&&!parent.userData.lightmap_group&&!parent.name.startsWith('Lightmapped_'))parent=parent.parent;
   if(!parent)return;
   const group=String(parent.userData.lightmap_group||parent.name.replace('Lightmapped_','')),map=maps.get(group);
   if(!map)return;
   if(!mesh.geometry.attributes.uv1)throw Error('A physical lightmap receiver is missing its UV coordinates.');
   if(Array.isArray(mesh.material)||!(mesh.material instanceof THREE.MeshStandardMaterial))throw Error('Unexpected physical lightmap material.');
   // The source RGBM atlas is baked direct+indirect irradiance. At daytime
   // use the genuine bake, at dusk/night reduce it and reintroduce local
   // dynamic lighting to simulate the selected Australian household illumination.
   const source=mesh.material,key=group+'|'+source.uuid,scale=report[group].linear_scale*Math.PI;sourceMaterials.add(source);
   const existing=shared.get(key);if(existing){mesh.material=existing;assigned.set(group,(assigned.get(group)??0)+1);return}
   const material=source.clone();shared.set(key,material);
   material.lightMap=map;material.lightMapIntensity=scale;
   material.onBeforeCompile=shader=>{
    shader.uniforms.spoonDynamic=this.dynamicLight;
    shader.fragmentShader='uniform float spoonDynamic;\n'+shader.fragmentShader;
    const chunk=physicalLightmapFragment(THREE.ShaderChunk.lights_fragment_maps,isV7Art);
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_maps>',chunk);
   };
   material.customProgramCacheKey=()=>isV7Art?'SpoonHopPhysicalRGBM-v3-validity':'SpoonHopPhysicalRGBM-v2-daynight';material.needsUpdate=true;mesh.material=material;
   this.lightMaterials.push({material,scale});assigned.set(group,(assigned.get(group)??0)+1);
  });
  root.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])sourceMaterials.delete(m)});sourceMaterials.forEach(m=>m.dispose());
  if([...assigned.values()].some(n=>n<1))throw Error('The physical room lighting receivers were incomplete.');
  this.renderer.domElement.dataset.lightmapValidity=isV7Art?'native-validity-sentinel':'legacy-rgbm';this.renderer.domElement.dataset.lightmaps=String(maps.size);this.renderer.domElement.dataset.lightReceivers=String([...assigned.values()].reduce((a,b)=>a+b,0));this.renderer.domElement.dataset.lightMaterials=String(this.lightMaterials.length);
 }
 private addAnimal(gltf:GLTF,spec:typeof animalSpecs[number]){
  const idleClip=gltf.animations.find(a=>a.name===spec.idle),replayClip=gltf.animations.find(a=>a.name===spec.replay);
  if(!idleClip||!replayClip){disposeObject(gltf.scene);return}
  // Sample the actual rig before measuring. A skinned bind-pose box is
  // not a reliable foot/ground reference (the cat would intersect furniture).
  const mixer=new THREE.AnimationMixer(gltf.scene),idle=mixer.clipAction(idleClip),replay=mixer.clipAction(replayClip);
  const getUp=gltf.animations.find(a=>a.name==='Get Up'),lieDown=gltf.animations.find(a=>a.name==='Lie Down');
  const bird=spec.name==='dove'||spec.name==='miner',landing=gltf.animations.find(a=>a.name==='LandingPreparation_30fps');
  const folded:{mesh:THREE.Mesh;index:number}[]=[];if(bird)gltf.scene.traverse(o=>{const mesh=o as THREE.Mesh,index=mesh.morphTargetDictionary?.FoldedPerch;if(mesh.isMesh&&index!==undefined&&mesh.morphTargetInfluences){mesh.morphTargetInfluences[index]=1;folded.push({mesh,index})}});
  if(bird&&(!landing||!folded.length)){disposeObject(gltf.scene);return}
  const sequence=spec.name==='cat'&&getUp&&lieDown?[mixer.clipAction(getUp),replay,mixer.clipAction(lieDown)]:bird&&landing?[replay,mixer.clipAction(landing)]:undefined;
  if(spec.name==='cat'&&!sequence){disposeObject(gltf.scene);return}
  const actions=[idle,...(sequence||[replay])];
  for(const a of sequence||[]){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;}
  idle.setLoop(THREE.LoopRepeat,Infinity).play();replay.setLoop(bird?THREE.LoopRepeat:THREE.LoopOnce,bird?8:1);replay.clampWhenFinished=!!sequence;
  mixer.update(0);gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o=>{if((o as THREE.SkinnedMesh).isSkinnedMesh)(o as THREE.SkinnedMesh).skeleton.update()});
  const bounds=new THREE.Box3().setFromObject(gltf.scene,true),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());
  const longest=Math.max(size.x,size.z,size.y);if(!Number.isFinite(longest)||longest<=0){disposeObject(gltf.scene);return}
  const scale=spec.size/longest,root=new THREE.Group(),pivot=new THREE.Group();root.name='animal-'+spec.name;
  pivot.add(gltf.scene);pivot.scale.setScalar(scale);pivot.position.set(-centre.x*scale,-bounds.min.y*scale,-centre.z*scale);root.add(pivot);
  root.position.set(spec.at[0],spec.at[1],spec.at[2]);root.rotation.y=spec.rotation;
  gltf.scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh){m.castShadow=false;m.receiveShadow=true}});
  this.attachNativeLook(root);this.scene.add(root);root.updateMatrixWorld(true);
  const posed=new THREE.Box3().setFromObject(root,true);
  this.renderer.domElement.setAttribute('data-animal-'+spec.name+'-bounds',[...posed.min.toArray(),...posed.max.toArray()].map(v=>v.toFixed(3)).join(','));
  if(this.reduced||this.pausedAnimals)idle.paused=true;
  const animal:Animal={root,mixer,idle,replay,name:spec.name,origin:root.position.clone(),elapsed:0,actions,sequence,active:idle,folded:bird?folded:undefined,flightDuration:bird&&landing?replayClip.duration*8+landing.duration:undefined};
  mixer.addEventListener('finished',event=>{
   this.animationTailUntil=performance.now()+1000;
   if(animal.sequence&&event.action===animal.active){
    const step=(animal.step??-1)+1,next=animal.sequence[step]??idle;
    animal.step=next===idle?undefined:step;animal.active=next;
    next.reset().play().crossFadeFrom(event.action,bird ? .15 : .8,false);next.paused=this.reduced||this.pausedAnimals;
    if(bird&&next===idle){animal.root.position.copy(animal.origin);for(const {mesh,index} of folded)mesh.morphTargetInfluences![index]=1;this.renderer.domElement.setAttribute('data-animal-'+spec.name+'-perch','1');}
   }else if(!animal.sequence&&event.action===replay){replay.stop();idle.reset().fadeIn(.2).play();idle.paused=this.reduced||this.pausedAnimals;animal.active=idle;}
  });
  this.animals.push(animal);this.idleEpoch=performance.now();
  if(bird)this.renderer.domElement.setAttribute('data-animal-'+spec.name+'-perch','1');
  this.renderer.domElement.dataset.animals=this.animals.map(a=>a.name).join(',');this.callbacks.onAnimals(this.animals.length);this.invalidate();
 }
 setReduced(reduced:boolean){this.reduced=reduced;this.controls.enableDamping=!reduced;for(const animal of this.animals)for(const action of animal.actions)action.paused=reduced||this.pausedAnimals;if(reduced){this.finishCamera();/* tick samples the final hinges and invalidates the shadow map */}this.invalidate();}
 setAmbientLife(enabled:boolean){this.ambientLife=enabled;this.idleEpoch=performance.now();this.invalidate();}
 setAnimalsPaused(paused:boolean){this.pausedAnimals=paused;this.idleEpoch=performance.now();for(const animal of this.animals)for(const action of animal.actions)action.paused=paused||this.reduced;this.invalidate();}
 replayAnimals(){if(this.reduced||this.pausedAnimals)return;this.lastInteraction=performance.now();this.idleEpoch=performance.now();for(const animal of this.animals){if(animal.active!==animal.idle)continue;const first=animal.sequence?.[0]??animal.replay;animal.step=animal.sequence?0:undefined;animal.active=first;animal.elapsed=0;first.reset().play().crossFadeFrom(animal.idle,animal.folded ? .15 : animal.sequence ? .8 : .15,false);first.paused=false;}this.invalidate();}
 setLight(phase:LightPhase){
  this.phase=phase;const l=phases[phase];
  const daylight=phase==='Day'?1:phase==='Dawn'?.58:phase==='Dusk'?.32:.045;
  this.dynamicLight.value=phase==='Day'?0:phase==='Dawn'?.32:phase==='Dusk'?.62:1;
  for(const entry of this.lightMaterials)entry.material.lightMapIntensity=entry.scale*daylight;
  if(phase==='Day'&&this.exterior){this.scene.background=this.exterior;this.scene.backgroundIntensity=1;this.scene.backgroundRotation.y=Math.PI/2;}else{this.scene.background=new THREE.Color(phase==='Night'?'#29465d':phase==='Dusk'?'#d3a78d':phase==='Dawn'?'#d7d5df':'#d4e4e5');this.scene.backgroundIntensity=1;}
  this.hemi.color.set(l.sky);this.hemi.groundColor.set(l.ground);this.hemi.intensity=l.hemisphere;this.sun.color.set(l.sun);if(phase==='Day')this.sun.color.setRGB(...artCalibration.sunColor);this.sun.intensity=l.sunIntensity;this.lamp.intensity=l.room;this.scene.environmentIntensity=this.hasRoomReflection?(phase==='Day'?1:phase==='Dawn'?.55:phase==='Dusk'?.30:.05):l.environment;this.renderer.toneMappingExposure=l.exposure;
  // The native sun direction and caster geometry did not change.
  // Preserve the existing shadow map for colour/intensity/probe changes.
  this.updateNativeMovers();this.renderer.domElement.dataset.light=phase;this.invalidate();
 }
 select(place:KitchenPlace|null){
  if(!this.room)return;this.lastInteraction=performance.now();this.selected=place;
  for(const [name,d] of this.doorTracks)if(name!=='window_sash')d.target=place==='Fridge'&&name==='fridge_door'||place==='Freezer'&&name==='freezer_door'||place==='Pantry'&&name.startsWith('pantry_')?1:0;
  let to=defaultPosition.clone(),target=defaultTarget.clone(),shift=1;
  if(place){const root=this.roots.get(focusRoots[place])!,box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3());target=box.getCenter(new THREE.Vector3());
   const distance=place==='Table'?2.45:place==='Cooktop'?2.25:Math.max(2.7,size.y*1.55);
   // Move from the calibrated entrance toward the selected real fixture,
   // not through a wall. Default viewing vector points into the room.
   const direction=defaultPosition.clone().sub(target).normalize();to=target.clone().addScaledVector(direction,distance);shift=0;
  }
  this.cameraMove={from:this.camera.position.clone(),to,fromTarget:this.controls.target.clone(),toTarget:target,fromShift:this.calibration,toShift:shift,elapsed:0,length:.65};
  if(this.reduced)this.finishCamera();
  this.invalidate();
 }
 setWindow(open:boolean){const track=this.doorTracks.get('window_sash');if(track){this.lastInteraction=performance.now();track.target=open?1:0;this.invalidate();}}
 reset(){this.select(null);}
 private finishCamera(){if(!this.cameraMove)return;const m=this.cameraMove;this.camera.position.copy(m.to);this.controls.target.copy(m.toTarget);this.calibration=m.toShift;this.cameraMove=null;this.camera.lookAt(this.controls.target);this.controls.update();this.project();}
 private tick=(now:number)=>{
  this.frame=0;this.renderer.domElement.dataset.renderScheduled='false';
  if(this.destroyed||document.hidden){this.previous=0;return;}
  // No GPU work before a complete room, or after the tab is hidden. The
  // verified illustration remains visible until the first actual room frame.
  if(!this.pendingRoomDraw&&!this.firstRoomDraw)return;
  if(!this.softwareFrameReady())return;
  const replaying=!this.reduced&&!this.pausedAnimals&&this.animals.some(a=>a.active!==a.idle);
  const moving=!!this.cameraMove||[...this.doorTracks.values()].some(d=>Math.abs(d.progress-d.target)>.001);
  const config=kitchenTiers[this.tier];
  const idleWindow=this.ambientLife&&config.liveIdleMs>0&&(now-this.idleEpoch)%(config.liveIdleMs+config.quietIdleMs)<config.liveIdleMs;
  // Default scene stays still during appliance/camera activity. Explicit
  // wildlife replay/ambient life retains the genuine clips and poses.
  const motion=!this.reduced&&!this.pausedAnimals&&this.animals.length>0&&(replaying||idleWindow||now<this.animationTailUntil);
  const active=moving||replaying||this.dirty;
  const interval=active?config.frameInterval:config.idleInterval;
  if(this.lastDraw&&now-this.lastDraw<interval*.9){this.schedule();return;}
  const elapsed=this.previous?now-this.previous:0;
  // Use actual elapsed visible time: a slow software frame must not make
  // a .75s hinge take ten seconds. Hidden-tab periods reset the clock.
  const dt=Math.min(1,Math.max(0,elapsed/1000));this.previous=now;
  if(this.firstRoomDraw&&this.preference==='Auto'&&(moving||replaying)&&elapsed>0&&elapsed<5000){
   this.frameSamples.push(elapsed);if(this.frameSamples.length>96)this.frameSamples.shift();
   if(now-this.lastTierChange>12000){const next=nextRenderTier(this.tier,this.frameSamples,this.maxTier);if(next!==this.tier)this.applyTier(next);}
  }
  let changing=false;
  if(this.cameraMove){
   const m=this.cameraMove;m.elapsed+=dt;const t=Math.min(1,m.elapsed/m.length),e=t*t*(3-2*t);
   this.camera.position.lerpVectors(m.from,m.to,e);this.controls.target.lerpVectors(m.fromTarget,m.toTarget,e);this.calibration=THREE.MathUtils.lerp(m.fromShift,m.toShift,e);this.camera.lookAt(this.controls.target);this.project();changing=true;
   if(t>=1)this.finishCamera();
  }else changing=this.controls.update(dt)||changing;
  let doorsChanged=false;
  for(const [name,d] of this.doorTracks){
   const prev=d.progress;
   if(this.reduced)d.progress=d.target;else if(Math.abs(d.progress-d.target)>.001)d.progress=d.target>d.progress?Math.min(d.target,d.progress+dt/.75):Math.max(d.target,d.progress-dt/.75);
   else d.progress=d.target;
   d.action.time=d.openTime*d.progress;
   if(prev!==d.progress){changing=true;doorsChanged=true;
    if(d.progress===d.target||now-this.lastShadowDraw>config.shadowInterval){this.renderer.shadowMap.needsUpdate=true;this.lastShadowDraw=now;}
   }
  }
  // A still hinge never needs five redundant mixer/DOM updates during orbit.
  if(doorsChanged||!this.firstRoomDraw){this.updateNativeMovers();this.mixer?.update(0);
  for(const [name,d] of this.doorTracks){
   const angle=d.initial.angleTo(d.root.quaternion);
   this.renderer.domElement.setAttribute('data-door-'+name.replaceAll('_','-')+'-angle',angle.toFixed(4));
  }}
  const animalMotion=motion;
  if(animalMotion)for(const animal of this.animals){
   animal.mixer.update(dt);animal.elapsed+=dt;
   // True folded-perch geometry, skeletal flight/landing and a short
   // outward arc. Never float at rest; return to the actual support point.
   if(animal.folded&&animal.flightDuration&&animal.active!==animal.idle){
    const p=THREE.MathUtils.clamp(animal.elapsed/animal.flightDuration,0,1),arc=Math.sin(Math.PI*p);
    const fold=p<.15?1-p/.15:p>.78?(p-.78)/.22:0;
    for(const {mesh,index} of animal.folded)mesh.morphTargetInfluences![index]=fold;
    animal.root.position.copy(animal.origin).add(new THREE.Vector3(-.25*arc,.28*arc,.14*Math.sin(2*Math.PI*p)*arc));
    this.renderer.domElement.setAttribute('data-animal-'+animal.name+'-perch',fold.toFixed(3));
   }
  }
  if(this.dirty||changing||animalMotion){
   let gpuMs:number|null=null;const gl=this.renderer.getContext() as WebGL2RenderingContext,ext=this.gpuExt;
   if(ext&&this.gpuTimer){if(gl.getQueryParameter(this.gpuTimer,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpuMs=gl.getQueryParameter(this.gpuTimer,gl.QUERY_RESULT)/1e6;gl.deleteQuery(this.gpuTimer);this.gpuTimer=null;}}
   let timing=false;if(ext&&!this.gpuTimer){const q=gl.createQuery();if(q){this.gpuTimer=q;gl.beginQuery(ext.TIME_ELAPSED_EXT,q);timing=true}}
   const cpuStart=performance.now();
   try{this.renderer.render(this.scene,this.camera)}catch{this.callbacks.onError('The 3D graphics renderer could not continue. The illustrated kitchen remains available.');return}finally{if(timing&&ext)gl.endQuery(ext.TIME_ELAPSED_EXT)}
   const cpuMs=performance.now()-cpuStart;this.markSoftwareFrame();this.profiler.record(elapsed,cpuMs,gpuMs,moving||replaying);
   this.dirty=false;this.lastDraw=now;this.renderer.domElement.dataset.frameActive=String(moving||replaying||changing);this.renderer.domElement.dataset.renderCount=String(++this.renderedFrames);
   if(this.pendingRoomDraw){this.pendingRoomDraw=false;this.firstRoomDraw=true;this.profiler.markReady();this.callbacks.onReady()}
   this.renderer.domElement.dataset.camera=[...this.camera.position.toArray(),...this.controls.target.toArray()].map(v=>v.toFixed(3)).join(',');
   this.renderer.domElement.dataset.triangles=String(this.renderer.info.render.triangles);
   if(this.diagnostics&&this.profiler.shouldPublish(performance.now())){const info=this.renderer.info,profile=this.profiler.snapshot(this.tier,this.graphicsName,{calls:info.render.calls,triangles:info.render.triangles,textures:info.memory.textures,geometries:info.memory.geometries,programs:info.programs?.length??0});this.renderer.domElement.dataset.profile=JSON.stringify(profile);this.callbacks.onProfile?.(profile);}
  }
  // No permanent 60 Hz callback loop for a still/reduced-motion scene.
  // Any later input, resize, lighting or verified asset arrival invalidates it.
  if(this.dirty||changing||animalMotion||this.cameraMove)this.schedule();else{this.previous=0;this.scheduleIdle(now);}
 };
 destroy(){
  if(this.destroyed)return;this.destroyed=true;this.controller.abort();if(this.softwareFence){(this.renderer.getContext() as WebGL2RenderingContext).deleteSync(this.softwareFence);this.softwareFence=null;}cancelAnimationFrame(this.frame);if(this.wakeTimer)clearTimeout(this.wakeTimer);if(this.gpuTimer)(this.renderer.getContext() as WebGL2RenderingContext).deleteQuery(this.gpuTimer);this.resizeObserver.disconnect();document.removeEventListener('visibilitychange',this.onVisibility);
  const canvas=this.renderer.domElement;canvas.removeEventListener('webglcontextlost',this.onLost);canvas.removeEventListener('pointerdown',this.onPointerDown);canvas.removeEventListener('pointerup',this.onPointerUp);canvas.removeEventListener('pointercancel',this.onPointerCancel);
  this.controls.removeEventListener('change',this.onControlChange);this.controls.removeEventListener('start',this.onControlStart);this.controls.removeEventListener('end',this.onControlEnd);this.controls.dispose();this.mixer?.stopAllAction();for(const a of this.animals)a.mixer.stopAllAction();if(this.room&&!this.room.scene.parent)disposeObject(this.room.scene);disposeObject(this.scene);this.environment?.dispose();this.exterior?.dispose();this.nativeLook?.dispose();this.lightMaps.forEach(t=>t.dispose());this.renderer.renderLists.dispose();this.renderer.dispose();this.renderer.forceContextLoss();canvas.remove();
 }
}
