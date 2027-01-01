import type {ReactNode} from 'react';
/** Cuisine is the first decision; optional preferences and recipe catalogue are
 * separate task regions. All ranking and recipe mutations stay in App. */
export function CookWorkspace({desktop,header,intents,filters,featured,catalogue}:{desktop:boolean;header:ReactNode;intents:ReactNode;filters:ReactNode;featured:ReactNode;catalogue:ReactNode}){
 return <section className={'unified-cook culinary-workspace'+(desktop?' desktop-culinary-gallery':'')}>
  {header}
  <div className="editorial-cook-controls">{filters}{intents}</div>
  <div className="culinary-feature-region">{featured}</div>
  <div className="culinary-catalogue-region">{catalogue}</div>
 </section>
}
