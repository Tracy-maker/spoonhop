import {householdTimeZone} from '../weeklyFinance.ts';
import type {Settings} from '../model.ts';
export type LightPhase='Dawn'|'Day'|'Dusk'|'Night';
/** Local Australian lighting approximation, not weather or astronomical
 * sunrise data. Household overrides device zone; no external requests. */
export function householdLighting(settings:Pick<Settings,'city'|'stateOrTerritory'>,now=new Date(),deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
 const resolved=householdTimeZone(settings,deviceZone);
 const hour=Number(new Intl.DateTimeFormat('en-AU',{timeZone:resolved.timeZone,hour:'2-digit',hourCycle:'h23'}).format(now));
 const phase:LightPhase=hour>=5&&hour<8?'Dawn':hour>=8&&hour<17?'Day':hour>=17&&hour<20?'Dusk':'Night';
 const label=resolved.source==='city'?settings.city.trim().split(',')[0]:resolved.source==='state'?settings.stateOrTerritory||'Australia':'Australia';
 return {...resolved,hour,phase,label};
}
