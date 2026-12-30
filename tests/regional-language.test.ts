import test from 'node:test';import assert from 'node:assert/strict';
import {deviceLanguage,resolvedLanguage,tr,partialLanguage,appLocale,recipeSteps} from '../src/i18n.ts';
import {regionalLanguages,regionalLabels} from '../src/i18n-regional.ts';
import {initial,validWritableState,addBatch,type Batch} from '../src/model.ts';
import {regionLabel,prepareAustralianKitchen} from '../src/locale.ts';import {householdDate} from '../src/weeklyFinance.ts';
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
