import type {Recipe} from './model.ts';
import {reviewedDefinition} from './reviewedRecipes.ts';
import {additionalLabels} from './i18n-labels.ts';
import {regionalLabels,regionalLanguages,type RegionalLanguage} from './i18n-regional.ts';
export const supportedLanguages=['English','中文',...regionalLanguages] as const;
export const languageName=(lang:SupportedLanguage)=>lang==='中文'?'简体中文':lang;
export const partialLanguage=(lang:string)=>regionalLanguages.includes(resolvedLanguage(lang) as RegionalLanguage);
export type SupportedLanguage=typeof supportedLanguages[number];
const traditional=(lang:string)=>/^(zh[-_](Hant|TW|HK|MO)(?:[-_]|$)|繁體中文|繁体中文|Traditional Chinese)/i.test(lang.trim());
const isChinese=(lang:string)=>/^(zh(?:[-_]|$)|中文|简体|Chinese)/i.test(lang.trim());
const isEnglish=(lang:string)=>/^(en(?:[-_]|$)|English)/i.test(lang.trim());
export function deviceLanguage(languages:readonly string[]=typeof navigator==='undefined'?[]:[navigator.language,...(navigator.languages||[])]):SupportedLanguage{
 for(const lang of languages){const resolved=matchLanguage(lang);if(resolved)return resolved}
 return 'English';
}
function matchLanguage(lang:string):SupportedLanguage|undefined{
 const x=lang.trim();if(traditional(x))return '繁體中文';if(isChinese(x))return '中文';if(isEnglish(x))return 'English';
 if(/^(ja(?:[-_]|$)|日本語|Japanese)/i.test(x))return '日本語';
 if(/^(ko(?:[-_]|$)|한국어|Korean)/i.test(x))return '한국어';
 if(/^(vi(?:[-_]|$)|Tiếng Việt|Vietnamese)/i.test(x))return 'Tiếng Việt';
}
export function resolvedLanguage(lang:string,languages?:readonly string[]):SupportedLanguage{
 return lang==='Auto'?deviceLanguage(languages):matchLanguage(lang)||'English';
}
export const chinese=(lang:string)=>resolvedLanguage(lang)==='中文';
/** The browser may expose an OS/POSIX locale such as en-US@posix or en_AU.
 * Intl formatters require BCP 47 tags: never let an invalid device tag crash a page. */
export function appLocale(lang:string,deviceLocale=typeof navigator==='undefined'?'en':navigator.language){
 const selected=resolvedLanguage(lang);if(selected==='中文')return 'zh-CN';
 const tags:Record<RegionalLanguage,string>={'繁體中文':'zh-Hant','日本語':'ja','한국어':'ko','Tiếng Việt':'vi'};if(regionalLanguages.includes(selected as RegionalLanguage))return tags[selected as RegionalLanguage];
 const candidate=deviceLocale.trim().split('@')[0].replace(/_/g,'-');
 if(!/^en(?:-|$)/i.test(candidate))return 'en';
 try{return Intl.getCanonicalLocales(candidate)[0]||'en'}catch{return 'en'}
}
const labels:Record<string,string>={
 'Today':'今日','Fridge':'冰箱','Cook':'做饭','Plan':'计划','Kitchen':'厨房','What\'s Cooking Today?':'今天吃什么？','Cook something delicious tonight.':'今晚做点好吃的。','Find my dinner':'找找今晚吃什么','Add groceries':'添加食材','Your fridge':'我的食材','Ingredients':'食材','Use soon':'尽快使用','Expired use-by':'已过食用期限','Today’s plan':'今日餐单','Tonight’s picks':'今晚推荐','Recommendation':'推荐方式','Cook what I have':'用现有食材做饭','Use it before you lose it':'优先消耗临期食材','Taste the world':'探索全球美食','My fridge':'我的冰箱','Find your next dish':'寻找下一道美食','My meal plan':'我的餐单','Open the fridge':'打开冰箱','What can I make?':'我可以做什么？','My weekly menu':'每周菜单','My kitchen':'我的厨房','Shopping list':'购物清单','Build from menu':'按菜单生成','Add to fridge':'加入冰箱','View recipe':'查看食谱','Find a dish':'寻找菜谱','Choose a recipe':'选择菜谱','Settings':'设置','Backup & sync':'备份与同步','Price history':'历史价格','Recipe book':'收藏菜谱','Grocery spending':'买菜开销','Food waste loss':'食材浪费损失','Recorded discounts':'已记录折扣','Food used in cooking':'烹饪食材成本','Kitchen diary':'厨房记录','Your kitchen, your region':'厨房与地区设置','Unpack your groceries':'录入食材','Edit ingredient':'编辑食材','Save preferences':'保存设置','Main navigation':'主要导航',
 'Manual':'手动录入','Food photo':'食材照片','Barcode':'条码扫描','Receipt':'扫描小票','Breakfast':'早餐','Lunch':'午餐','Dinner':'晚餐','Start cooking':'开始烹饪','Add to meal plan':'加入餐单','Confirm cooking & update fridge':'确认烹饪并扣减库存','No meals planned today.':'今天暂未安排餐食。'
};
export const tr=(lang:string,english:string)=>{const selected=resolvedLanguage(lang);if(selected==='中文')return Object.hasOwn(additionalLabels,english)?additionalLabels[english]:Object.hasOwn(labels,english)?labels[english]:english;if(regionalLanguages.includes(selected as RegionalLanguage)){const dict=regionalLabels[selected as RegionalLanguage];return Object.hasOwn(dict,english)?dict[english]:english}return english};
const names:Record<string,string>={
 'ch-egg':'番茄炒蛋','ch-potato':'酸辣土豆丝','ch-steamed':'清蒸鱼','ch-stew':'鸡肉炖土豆','jp':'亲子丼','kr':'蔬菜石锅拌饭','th':'泰式炒饭','vn':'越南鲜春卷','in':'印度土豆花菜','me':'中东扁豆饭','it':'番茄意大利面','fr':'法式杂菜炖锅','de':'德式土豆煎饼','mx':'豆子甜椒塔可','br':'巴西米饭豆子','eg':'北非风味番茄炖蛋','ea':'东非风味炒羽衣甘蓝','global':'家常炒杂蔬','cn-tofu':'家常豆腐','jp-rice':'日式饭团','gr':'希腊风味鹰嘴豆沙拉','tr':'土耳其风味扁豆汤','mor':'摩洛哥风味鹰嘴豆炖菜','au':'烤蔬菜吐司','us':'芝士烤三明治','it-pizza':'蔬菜薄饼披萨','fruit':'鲜水果沙拉','banana':'香蕉燕麦煎饼','global-omelet':'蔬菜煎蛋卷','cn-cabbage':'醋溜白菜','cn-yu':'葱油拌面','cn-mushroom':'香菇青菜','cn-congee':'南瓜小米粥','jp-miso':'豆腐味噌汤','kr-potato':'韩式炒土豆丝','id':'印尼风味炒饭','sg':'新加坡风味炒米粉','in-dal':'印度红扁豆咖喱','es':'西班牙风味土豆煎蛋','pt':'葡式鹰嘴豆沙拉','lb':'柠檬香芹鹰嘴豆碗','et':'埃塞俄比亚风味扁豆炖菜','pe':'秘鲁风味土豆玉米碗','au-eggs':'牛油果鸡蛋吐司','ph-ginisang':'菲律宾风味炒小白菜','ng-beans':'尼日利亚风味番茄炖豆','jm-cabbage':'牙买加风味蒸卷心菜','cn-pepper':'青椒炒鸡蛋','jp-tofu':'日式煎豆腐','de-soup':'德式土豆汤'
};
const instructions:Record<string,string[]>={
 'ch-egg':['洗净番茄切块。鸡蛋加少许盐打散。','锅中放少量油，将鸡蛋炒熟后盛出。','炒番茄至软，按口味调味；加入鸡蛋翻匀，趁热食用。'],
 'ch-potato':['土豆去皮切丝，冲洗多余淀粉并沥干。','热油炒蒜和土豆丝至断生且保持清脆。','按口味加入醋、盐和辣椒调味。'],
 'ch-steamed':['准备清理好的鱼，姜切片。','水沸后上锅蒸至彻底熟透。','按个人需要加合适的酱油和少量热油。'],
 'cn-cabbage':['洗净白菜，菜梗和叶子分开。','少量油先炒菜梗，再放蒜和叶子。','加醋和盐，炒至熟而脆。'],
 'cn-yu':['按包装说明煮面条。','用油小火煸炒葱段至出香。','与煮好的面条拌匀，按口味加酱油。'],
 'cn-congee':['小米洗净，南瓜去皮切小块。','小米加水煮至软糯。','加入南瓜继续煮至熟软。'],
 'ch-stew':['鸡肉和土豆切块，生鸡肉与其他食物分开处理。','鸡肉煎至表面上色，加入洋葱和土豆，加水炖煮。','鸡肉中心温度达到74°C且土豆软熟后调味。'],
 'jp':['洋葱和鸡肉切片，准备熟米饭。','将洋葱和鸡肉放入调味汤汁中煮至鸡肉全熟。','加入打散的鸡蛋煮至凝固，盖在热米饭上。'],
 'kr':['煮米饭，洗净蔬菜。','用少量油分别炒熟蔬菜，鸡蛋煎至凝固。','将食材放入碗中，按需要使用合适的韩式辣酱或酱油。'],
 'th':['使用妥善保存的熟米饭，胡萝卜切丁。','炒胡萝卜，加入鸡蛋炒至凝固。','加入米饭翻炒至整锅热透，按口味调味。'],
 'vn':['豆腐煮熟，蔬菜切条。','用水逐张软化米纸。','包入食材卷起，配合适的蘸酱。'],
 'cn-tofu':['豆腐擦干切块。','煎至微金黄，加入青椒和蒜。','加少量水和合适的酱油，煮热后盛出。'],
 'cn-mushroom':['洗净青菜，香菇切片。','热油炒香菇和蒜。','加入青菜和少量水炒至软熟。'],
 'cn-pepper':['青椒洗净切丝，鸡蛋打散。','少油炒鸡蛋至凝固，盛出。','炒青椒至熟脆，放回鸡蛋加热翻匀。'],
 'ph-ginisang':['洗净小白菜，将菜梗和叶子分开。','少油炒洋葱和蒜，先加入菜梗。','加入叶子和少量水炒至软熟，按口味调味。'],
 'ng-beans':['沥干全熟的豆子，番茄和洋葱切碎。','少油炒软洋葱，加入番茄炖煮。','加入熟豆和适量水，加热透后调味。'],
 'jm-cabbage':['蔬菜洗净切细丝。','少油炒软洋葱，加入卷心菜、胡萝卜和少量水。','盖锅煮至熟脆，可用百里香调味。'],
 'jp-tofu':['老豆腐沥干并擦干，切片。','少油煎至金黄且充分加热。','撒葱花并加合适酱油，趁热食用。'],
 'de-soup':['洗净蔬菜并切丁。','少油炒软洋葱，加入土豆、胡萝卜和高汤或水。','煮至软熟，按喜好搅碎部分汤料并调味。']
};
export function recipeName(lang:string,r:Recipe){
 const reviewed=reviewedDefinition(r);if(reviewed)return chinese(lang)?reviewed.zh:r.name;
 // Only curated, known recipe IDs have bilingual catalogue aliases. Preserve
 // user-authored titles and stored records exactly (including punctuation).
 if(!Object.hasOwn(names,r.id))return r.name;
 if(chinese(lang))return names[r.id];
 const titles=r.name.split(' · ');
 return titles.length>1?titles[titles.length-1]:r.name;
}
export function recipeSteps(lang:string,r:Recipe){const reviewed=reviewedDefinition(r);if(reviewed)return chinese(lang)?reviewed.stepsZh:r.steps;return chinese(lang)?(Object.hasOwn(instructions,r.id)?instructions[r.id]:r.steps):r.steps}
export const translatedSteps=(lang:string,r:Recipe)=>!chinese(lang)||!!reviewedDefinition(r)||Object.hasOwn(instructions,r.id);
