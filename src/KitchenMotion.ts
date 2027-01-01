import {useEffect} from 'react';
import {flushSync} from 'react-dom';
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A local, progressive enhancement. Content is never hidden before observation. */
export function useKitchenMotion(..._view:unknown[]){
 useEffect(()=>{
  if(reduced()||typeof IntersectionObserver==='undefined')return;
  const nodes=document.querySelectorAll<HTMLElement>('.editorial-menu-spread,.editorial-discovery-spread,.studio-feature,.editorial-journal-spread,.editorial-product-footer,.editorial-surface-title,.editorial-plan-calendar,.shopping-group');
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){(entry.target as HTMLElement).classList.add('kitchen-revealed');observer.unobserve(entry.target)}},{threshold:.12});
  nodes.forEach(node=>{if(!node.classList.contains('kitchen-revealed'))observer.observe(node)});
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');const stop=()=>{if(media.matches){observer.disconnect();nodes.forEach(node=>node.classList.remove('kitchen-revealed'));}};media.addEventListener('change',stop);
  return()=>{observer.disconnect();media.removeEventListener('change',stop)};
 },_view);
}
type Transition={finished:Promise<unknown>};
/** Preserve the actual dish illustration from card to detail, if supported. */
export function openDishWithMotion(id:string|undefined,open:()=>void){
 const doc=document as Document&{startViewTransition?:(update:()=>void)=>Transition};
 if(!id||reduced()||!doc.startViewTransition){open();return}
 const candidates=[...document.querySelectorAll<HTMLElement>('[data-dish-card]')].filter(node=>node.dataset.dishCard===id);
 const source=(candidates.find(node=>node.contains(document.activeElement))||candidates.find(node=>{const r=node.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}))?.querySelector<HTMLImageElement>('img');
 if(!source||!source.complete||!source.naturalWidth){open();return}
 source.style.viewTransitionName='kitchen-dish';let target:HTMLImageElement|undefined;let opened=false;
 try{const transition=doc.startViewTransition(()=>{source.style.viewTransitionName='';flushSync(()=>{opened=true;open()});target=[...document.querySelectorAll<HTMLElement>('[data-dish-detail]')].find(node=>node.dataset.dishDetail===id)?.querySelector<HTMLImageElement>('img')??undefined;if(target)target.style.viewTransitionName='kitchen-dish'});void transition.finished.catch(()=>{if(!opened)open()}).finally(()=>{source.style.viewTransitionName='';if(target)target.style.viewTransitionName=''})}catch{source.style.viewTransitionName='';if(!opened)open()}
}
