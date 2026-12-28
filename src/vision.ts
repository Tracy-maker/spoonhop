export type FoodSuggestion={name:string;quantity:number;confidence:number};
type Detection={class:string;score:number;bbox:readonly number[]};
const recognized=new Set(['banana','apple','orange','broccoli','carrot','sandwich','hot dog','pizza','donut','cake']);
export function foodSuggestions(detections:Detection[]):FoodSuggestion[]{
 const result=new Map<string,FoodSuggestion>();
 for(const d of detections){if(!recognized.has(d.class)||!Number.isFinite(d.score)||d.score<0.55||d.score>1)continue;
 const existing=result.get(d.class);if(existing){existing.quantity++;existing.confidence=Math.min(existing.confidence,d.score)}else result.set(d.class,{name:d.class,quantity:1,confidence:d.score})}
 return [...result.values()].sort((a,b)=>b.confidence-a.confidence);
}
let modelPromise:Promise<import('@tensorflow-models/coco-ssd').ObjectDetection>|null=null;
export async function detectFood(file:File,status:(s:string)=>void):Promise<FoodSuggestion[]>{
 if(file.size>12_000_000||!file.type.startsWith('image/'))throw Error('Choose a photo under 12 MB.');
 status('Loading the on-device recognition model (first use may take a moment)…');
 if(!modelPromise)modelPromise=(async()=>{const tf=await import('@tensorflow/tfjs');await tf.ready();const coco=await import('@tensorflow-models/coco-ssd');return coco.load({base:'lite_mobilenet_v2',modelUrl:'/spoonhop/vision/model.json'})})().catch(e=>{modelPromise=null;throw e});
 const url=URL.createObjectURL(file);
 try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas'),scale=Math.min(1,768/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image canvas unavailable');ctx.drawImage(image,0,0,canvas.width,canvas.height);const model=await modelPromise;status('Checking visible items…');const output=await model.detect(canvas,20,.55);return foodSuggestions(output)}finally{URL.revokeObjectURL(url)}
}
