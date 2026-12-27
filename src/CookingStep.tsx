import {appLocale,chinese,tr} from './i18n.ts';
import {FoodIllustration} from './FoodIllustration.tsx';
import {processIllustration} from './visualAssets.ts';
import React,{useEffect,useState} from 'react';
import {ChefHat,Droplets,Flame,Utensils,Scissors,Timer,Volume2,VolumeX} from 'lucide-react';
export function stepAction(text:string){
 const s=text.toLowerCase();if(/serve|plate|garnish|装盘|盛出/.test(s))return 'Serve';
 if(/steam|simmer|boil|cook|fry|bake|roast|heat|煮|炒|煎|烤|蒸/.test(s))return 'Cook';
 if(/wash|rinse|清洗|洗净/.test(s))return 'Wash';
 if(/cut|slice|chop|dice|peel|切|剁/.test(s))return 'Prepare';
 if(/mix|stir|combine|whisk|拌|搅/.test(s))return 'Mix';
 return 'Follow the recipe';
}
// A process picture appears only when the actual instruction explicitly matches.
export function cookingProcess(text:string):string|undefined{
 const s=text.toLowerCase();
 if(/dumplings|饺子/.test(s)&&/pan[- ]?fry|pan[- ]?fried|煎/.test(s))return 'pan-fry-dumplings';
 const rules:[RegExp,string][]=[[/\b(beat|whisk)\b.{0,30}\beggs?\b|打散鸡蛋|打蛋/,'beat-eggs'],[/\b(wash|rinse)\b.{0,30}\b(vegetables|produce|fruit|greens)\b|清洗蔬菜|洗净蔬菜/,'wash-produce'],[/\b(chop|dice)\b.{0,30}\b(vegetables|onion|carrot|tomato)\b|蔬菜切丁/,'chop-vegetables'],[/\b(slice)\b|切片/,'slice-ingredients'],[/\b(prepare|knead)\b.{0,30}\bdough\b|揉面/,'prepare-dough'],[/\b(saut[eé])\b.{0,30}\b(vegetables|onion|carrot|tomato)\b|炒蔬菜/,'saute-vegetables'],[/\bpan[- ]fry\b|\bheat\b.{0,45}\b(oil|skillet|pan)\b|煎/,'pan-fry'],[/\bsteam\b|蒸/,'steam'],[/\bsimmer\b|炖煮|小火煮/,'simmer'],[/\bboil\b|煮沸/,'boil'],[/\bbake\b|烘烤/,'bake'],[/\broast\b|烤制/,'roast'],[/\b(mix|combine)\b|混合/,'mix-ingredients'],[/\b(plate|serve)\b|装盘|盛出/,'plate-dish']];
 return rules.find(([pattern])=>pattern.test(s))?.[1]
}
export function CookingStep({text,language,children}:{text:string;language:string;children?:React.ReactNode}){
 const [speaking,setSpeaking]=useState(false);
 const speech=typeof window!=='undefined'&&'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
 const process=cookingProcess(text),art=process?processIllustration(process):undefined;const action=art&&process==='beat-eggs'?'Mix':stepAction(text),Icon=action==='Cook'?Flame:action==='Wash'?Droplets:action==='Prepare'?Scissors:action==='Serve'?Utensils:action==='Mix'?ChefHat:Timer;
 useEffect(()=>()=>{if(speech)window.speechSynthesis.cancel()},[text,speech]);
 useEffect(()=>{setSpeaking(false)},[text]);
 const headline=process==='pan-fry-dumplings'?(chinese(language)?'煎饺子':'Pan-fry the dumplings'):tr(language,action);
 return <div className="box cooking-step cooking-guide" data-step-art={art?'approved':'none'}>
  {art?<FoodIllustration asset={art} className="step-process-art" decorative/>:<span className={'step-symbol '+(action==='Cook'?'step-heat':'')} aria-hidden="true"><Icon size={30}/></span>}
  <div className="studio-step-instruction">
   <h2>{headline}</h2>
   <p>{text}</p>
  </div>
  {children}
  {speech&&<div className="studio-speech-row"><button className="secondary" onClick={()=>{if(speaking){window.speechSynthesis.cancel();setSpeaking(false);return}const v=new SpeechSynthesisUtterance(text);v.lang=appLocale(language);v.onend=v.onerror=()=>setSpeaking(false);setSpeaking(true);try{window.speechSynthesis.speak(v)}catch{setSpeaking(false)}}}>{speaking?<VolumeX size={19}/>:<Volume2 size={19}/>} {tr(language,speaking?'Stop reading':'Read step aloud')}</button></div>}
 </div>
}
