import {maxShoppingOffers,validShoppingOffer,validCalendarDate,type ShoppingOffer,type State} from './model.ts';

export type OfferExpectation=ShoppingOffer|null;
/** Pure, guarded note edits. Only the personal observation list is changed;
 * existing paid evidence, spending, inventory, menu and shopping demand
 * are never edited or re-estimated from an unverified supermarket offer. */
export function saveShoppingOffer(s:State,note:ShoppingOffer,expected:OfferExpectation,today:string):State{
 if(!validShoppingOffer(note)||!validCalendarDate(today)||!today||note.observedOn>today)throw Error('Check the food, store, dates and optional offer price and quantity.');
 const offers=s.offers||[],original=offers.find(x=>x.id===note.id);
 if(expected){
  if(expected.id!==note.id||!original||JSON.stringify(original)!==JSON.stringify(expected))throw Error('This offer note changed. Reopen it before saving.');
  return {...s,offers:offers.map(x=>x.id===note.id?note:x)};
 }
 if(original)throw Error('This offer note already exists.');
 if(offers.length>=maxShoppingOffers)throw Error('You have 100 notes. Remove an old one before adding another.');
 return {...s,offers:[...offers,note]};
}
export function removeShoppingOffer(s:State,expected:ShoppingOffer):State{
 const original=s.offers?.find(x=>x.id===expected.id);
 if(!original||JSON.stringify(original)!==JSON.stringify(expected))throw Error('This offer note changed. Reopen it before deleting.');
 return {...s,offers:(s.offers||[]).filter(x=>x.id!==expected.id)};
}
export function offerExpiry(note:ShoppingOffer,today:string):'expired'|'dated'|'unknown'{
 return !note.expiresOn?'unknown':note.expiresOn<today?'expired':'dated';
}
