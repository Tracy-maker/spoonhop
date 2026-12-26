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
export function CookingStep({text,language}:{text:string;language:string}){
 const [speaking,setSpeaking]=useState(false);
 const speech=typeof window!=='undefined'&&'speechSynthesis' in window;
 const action=stepAction(text),Icon=action==='Cook'?Flame:action==='Wash'?Droplets:action==='Prepare'?Scissors:action==='Serve'?Utensils:action==='Mix'?ChefHat:Timer;
 useEffect(()=>()=>{if(speech)window.speechSynthesis.cancel()},[text,speech]);
 useEffect(()=>{setSpeaking(false)},[text]);
 return <div className="box cooking-step cooking-guide"><span className={'step-symbol '+(action==='Cook'?'step-heat':'')} aria-hidden="true"><Icon size={30}/></span><small>{action}</small><p>{text}</p>{speech&&<button className="secondary" onClick={()=>{if(speaking){window.speechSynthesis.cancel();setSpeaking(false);return}const v=new SpeechSynthesisUtterance(text);v.lang=language==='中文'?'zh-CN':'en';v.onend=v.onerror=()=>setSpeaking(false);setSpeaking(true);window.speechSynthesis.speak(v)}}>{speaking?<VolumeX size={17}/>:<Volume2 size={17}/>} {speaking?'Stop reading':'Read step aloud'}</button>}</div>
}
