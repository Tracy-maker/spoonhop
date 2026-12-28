import test from 'node:test';
import assert from 'node:assert/strict';
import {deviceLanguage,resolvedLanguage,recipeName,recipeSteps,appLocale} from '../src/i18n.ts';
import {suggestRegion} from '../src/locale.ts';
import {recipes} from '../src/recipes.ts';
test('suggested app language comes from device, not currency/time zone',()=>{
 assert.equal(deviceLanguage(['zh-CN','en-AU']),'中文');
 assert.equal(deviceLanguage(['en-AU','zh-CN']),'English');
 assert.equal(deviceLanguage(['fr-FR','de-DE']),'English');
 assert.equal(resolvedLanguage('English',['zh-CN']),'English');
 assert.equal(resolvedLanguage('中文',['en-US']),'中文');
 assert.equal(resolvedLanguage('Auto',['zh-CN']),'中文');
 assert.equal(suggestRegion('Asia/Shanghai','en-AU')?.language,'English');
 assert.equal(suggestRegion('Australia/Melbourne','zh-CN')?.language,'中文');
 assert.equal(suggestRegion('Australia/Melbourne','zh-CN')?.currency,'AUD');
});
test('reviewed catalog has single selected-language names; user titles and data retained',()=>{
 const r=recipes.find(r=>r.id==='ch-egg')!;
 assert.equal(recipeName('English',r),'Tomato & egg');
 assert.equal(recipeName('中文',r),'番茄炒蛋');
 assert.equal(r.name,'番茄炒蛋 · Tomato & egg');
 assert.equal(recipeName('English',recipes.find(r=>r.id==='jp')!),'Oyakodon');
 assert.equal(recipeName('English',{...r,id:'user-defined',name:'妈妈的菜 · My recipe'}),'妈妈的菜 · My recipe');
 assert.equal(recipeSteps('English',r),r.steps);
 assert.notEqual(recipeSteps('中文',r),r.steps);
});

test('formatters accept OS-style locale tags without crashing',()=>{for(const tag of ['en-US@posix','en_AU','en--invalid','fr-FR','']){const locale=appLocale('English',tag);assert.doesNotThrow(()=>new Date(2026,11,29).toLocaleDateString(locale))}assert.equal(appLocale('English','en-US@posix'),'en-US');assert.equal(appLocale('English','en_AU'),'en-AU');assert.equal(appLocale('中文','en-US@posix'),'zh-CN')});
