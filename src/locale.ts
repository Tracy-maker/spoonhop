import ct from 'countries-and-timezones';
import currenciesByCountry from 'country-to-currency';
import {regions as starter,type Settings} from './model.ts';
import {deviceLanguage} from './i18n.ts';
const currencyMap=currenciesByCountry as Record<string,string>;
const display=new Intl.DisplayNames(['en'],{type:'region'});
const all=ct.getAllCountries() as Record<string,{name:string}>;
export const regionOptions=Object.keys(currencyMap).flatMap(code=>{const name=display.of(code)||all[code]?.name;if(!name||!currencyMap[code])return [];const old=starter.find(x=>x[0]===name);return [{code,name,currency:currencyMap[code],language:old?.[2]||'English'}]}).sort((a,b)=>a.name.localeCompare(b.name));
export const currencyOptions=[...new Set(Object.values(currencyMap).filter(c=>/^[A-Z]{3}$/.test(c)))].sort();
export function suggestRegion(timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone,language=typeof navigator==='undefined'?'':navigator.language){
  const zone=ct.getTimezone(timeZone);
  let localeCode='';try{localeCode=new Intl.Locale(language).region||''}catch{}
  const code=zone?.countries[0]||localeCode;
  const result=regionOptions.find(r=>r.code===code);
  return result?{...result,language:deviceLanguage([language]),city:(zone?.countries as string[]|undefined)?.includes(code)?timeZone.split('/').at(-1)?.replaceAll('_',' ')||'':'',basis:(zone?.countries as string[]|undefined)?.includes(code)?'Device time zone':'Device language'}:null;
}
export function countryCode(name:string){return regionOptions.find(x=>x.name===name)?.code||''}

// Region, language and currency are independent settings. Only a blank currency may
// receive the initial device suggestion; an existing currency is never overwritten.
export function selectRegion(settings:Settings,country:string,city?:string):Settings{
  return {...settings,country,city:city??(settings.country===country?settings.city:'')};
}
export function initializeRegion(settings:Settings,suggestion:ReturnType<typeof suggestRegion>):Settings{
  if(settings.country||!suggestion)return settings;
  return {...selectRegion(settings,suggestion.name,suggestion.city),currency:settings.currency||suggestion.currency};
}
