import type {SVGProps} from 'react';

/** The Kitchen navigation pictogram follows the approved line-icon reference. */
export function KitchenWhisk({width=22,height=22,...props}:SVGProps<SVGSVGElement>){
 return <svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
  <path d="m4 20 6-6m-7 7 1-1m6-6 2 2"/>
  <path d="M10 14c-1.2-2.2 1-6.2 4.1-9.3 2.8-2.8 5.1-3.2 6.5-1.8 1.4 1.4 1 3.7-1.8 6.5C15.7 12.5 11.7 14.7 10 14Z"/>
  <path d="M10 14c.9-3 4.7-8.8 8.3-11.5M10 14c3-.9 8.8-4.7 11.5-8.3"/>
 </svg>
}
