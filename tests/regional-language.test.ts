import test from 'node:test';import assert from 'node:assert/strict';
import {deviceLanguage,resolvedLanguage,tr,partialLanguage,appLocale,recipeSteps} from '../src/i18n.ts';
import {regionalLanguages,regionalLabels} from '../src/i18n-regional.ts';
import {initial,validWritableState,addBatch,type Batch} from '../src/model.ts';
import {regionLabel,prepareAustralianKitchen} from '../src/locale.ts';import {householdDate,calendarWeek,weeklyBudgetSnapshot} from '../src/weeklyFinance.ts';
import {recipes} from '../src/recipes.ts';
test('new UI languages work independently of country and have explicit English fallback',()=>{
 const pairs=[['zh-Hant-TW','繁體中文','zh-Hant'],['zh-HK','繁體中文','zh-Hant'],['ja-JP','日本語','ja'],['ko-KR','한국어','ko'],['vi-VN','Tiếng Việt','vi']] as const;
 for(const [tag,lang,locale] of pairs){assert.equal(deviceLanguage([tag,'en-AU']),lang);assert.equal(resolvedLanguage(lang),lang);assert.equal(appLocale(lang),locale);assert(partialLanguage(lang));assert.notEqual(tr(lang,'Today'),'Today');assert.notEqual(tr(lang,'Shopping list'),'Shopping list');assert.notEqual(tr(lang,'Save preferences'),'Save preferences');assert.equal(tr(lang,'unreviewed safety sentence'),'unreviewed safety sentence');assert.equal(recipeSteps(lang,recipes[0]),recipes[0].steps);}
 for(const language of regionalLanguages)assert(Object.keys(regionalLabels[language]).length>=140);
 assert.equal(deviceLanguage(['zh-CN']),'中文');assert.equal(deviceLanguage(['en-AU','ja-JP']),'English');assert.equal(tr('中文','Today'),'今日');assert.equal(tr('English','Today'),'Today');
});
test('optional Australian state is strictly validated and existing purchase data never changes',()=>{
 const b:Batch={id:'historic',name:'egg',qty:2,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:300,original:null,currency:'JPY',store:'Historical shop',purchaseDate:'2026-12-01'};
 const old=prepareAustralianKitchen(addBatch(initial(),b));assert(validWritableState(old));const settings={...old.settings,stateOrTerritory:'QLD' as const,city:'South Brisbane',language:'日本語'};
 const newState={...old,settings};assert(validWritableState(newState));assert.equal(regionLabel(settings),'South Brisbane, QLD');assert.equal(regionLabel({...settings,city:''}),'QLD');assert.deepEqual(newState.batches,old.batches);assert.deepEqual(newState.logs,old.logs);assert.equal(newState.logs[0].currency,'JPY');assert.equal(newState.settings.currency,'AUD');assert(!validWritableState({...newState,settings:{...settings,stateOrTerritory:'Other'}}));assert(!validWritableState({...newState,settings:{...settings,city:'x'.repeat(201)}}));
 assert.equal(householdDate(settings,new Date('2027-01-03T13:30:00Z')).timeZone,'Australia/Brisbane');assert.equal(householdDate({city:'Broken Hill',stateOrTerritory:'NSW'},new Date()).timeZone,'Australia/Broken_Hill');assert.equal(householdDate({city:'Eucla',stateOrTerritory:'WA'},new Date()).timeZone,'Australia/Eucla');
});

test('ordinary WA suburbs and blank locality retain Sunday while Sydney is Monday; known exceptions still win',()=>{
 const instant=new Date('2027-01-03T13:30:00Z');
 for(const city of ['Fremantle','','Perth','Bunbury']){
  const local=householdDate({city,stateOrTerritory:'WA'},instant);
  assert.deepEqual(local,{date:'2027-01-03',timeZone:'Australia/Perth'});
  assert.equal(calendarWeek(local.date).start,'2026-12-28');
 }
 assert.deepEqual(householdDate({city:'Parramatta',stateOrTerritory:'NSW'},instant),{date:'2027-01-04',timeZone:'Australia/Sydney'});
 const edge=new Date('2027-01-03T13:15:00Z');
 assert.deepEqual(householdDate({city:'Broken Hill',stateOrTerritory:'NSW'},edge),{date:'2027-01-03',timeZone:'Australia/Broken_Hill'});
 assert.deepEqual(householdDate({city:'Lord Howe Island',stateOrTerritory:'NSW'},edge),{date:'2027-01-04',timeZone:'Australia/Lord_Howe'});
 assert.deepEqual(householdDate({city:'Eucla',stateOrTerritory:'WA'},new Date('2027-01-03T15:30:00Z')),{date:'2027-01-04',timeZone:'Australia/Eucla'});
 assert.equal(householdDate({city:'South Brisbane',stateOrTerritory:'QLD'},instant).date,'2027-01-03');
});
test('local date sets weekly budget cutoff; language and state edits never rewrite history',()=>{
 const b:Batch={id:'sunday',name:'egg',qty:2,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:4,original:null,currency:'AUD',store:'Coles',purchaseDate:'2027-01-03'};
 const original=prepareAustralianKitchen(addBatch(addBatch(addBatch(initial(),b),{...b,id:'monday',paid:6,purchaseDate:'2027-01-04'}),{...b,id:'historic',currency:'JPY',paid:300,purchaseDate:'2026-12-01'}));
 const s={...original,settings:{...original.settings,city:'Fremantle',stateOrTerritory:'WA' as const,language:'日本語' as const},meals:[{id:'planned',date:'2027-01-03',slot:'Breakfast' as const,recipeId:recipes[0].id,servings:1}]};
 const before=JSON.stringify(s);
 const local=householdDate(s.settings,new Date('2027-01-03T13:30:00Z'));
 const english={...s.settings,language:'English' as const};
 assert.equal(householdDate(english,new Date('2027-01-03T13:30:00Z')).date,local.date);
 assert.equal(weeklyBudgetSnapshot(s,local.date,[],100,local.date).actual,4);
 assert.equal(weeklyBudgetSnapshot(s,'2027-01-04',[],100,local.date).actual,0);
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(s.logs,original.logs);
 assert.deepEqual(s.batches,original.batches);
 assert(s.logs.some(l=>l.currency==='JPY'&&l.date==='2026-12-01'));
 assert.equal(s.meals[0].date,'2027-01-03');
});
