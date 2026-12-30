import type {Settings,State} from './model.ts';
import {deviceLanguage} from './i18n.ts';
export const marketCountry='Australia';
export const marketCountryCode='AU';
export const marketCurrency='AUD';
export const regionOptions=[{code:marketCountryCode,name:marketCountry,currency:marketCurrency,language:'English'}];
export const currencyOptions=[marketCurrency];
export function suggestRegion(timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone,language=typeof navigator==='undefined'?'':navigator.language){
 const australianCities:Record<string,string>={'Australia/Melbourne':'Melbourne','Australia/Sydney':'Sydney','Australia/Brisbane':'Brisbane','Australia/Perth':'Perth','Australia/Adelaide':'Adelaide','Australia/Hobart':'Hobart','Australia/Darwin':'Darwin','Australia/Broken_Hill':'Broken Hill','Australia/Lord_Howe':'Lord Howe Island','Australia/Lindeman':'Lindeman Island','Australia/Eucla':'Eucla','Australia/Canberra':'Canberra','Australia/ACT':'Canberra','Australia/NSW':'Sydney','Australia/Victoria':'Melbourne','Australia/Queensland':'Brisbane','Australia/West':'Perth','Australia/South':'Adelaide','Australia/Tasmania':'Hobart','Australia/North':'Darwin'};
 const city=Object.hasOwn(australianCities,timeZone)?australianCities[timeZone]:'';
 return {...regionOptions[0],language:deviceLanguage([language]),city,basis:city?'Device time zone':'Australian market'};
}
export function countryCode(name:string){return name===marketCountry?marketCountryCode:''}
export function selectRegion(settings:Settings,_country:string,city?:string):Settings{
 return {...settings,country:marketCountry,currency:marketCurrency,city:city??(settings.country===marketCountry?settings.city:'')};
}
// Normalize only the current purchase preference. Historical currencies,
// purchase-country evidence, quantities and existing budgets are untouched.
export function initializeRegion(settings:Settings,suggestion:ReturnType<typeof suggestRegion>){
 const city=settings.country===marketCountry?(settings.city||(!settings.currency?suggestion.city:'')):settings.country?'':suggestion.city;
 return settings.country===marketCountry&&settings.currency===marketCurrency&&settings.city===city?settings:{...settings,country:marketCountry,currency:marketCurrency,city};
}
export function prepareAustralianKitchen(state:State,suggestion=suggestRegion()):State{
 const settings=initializeRegion(state.settings,suggestion);return settings===state.settings?state:{...state,settings};
}
