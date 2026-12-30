import type {Recipe} from './model.ts';
import {chinese} from './i18n.ts';
// Editorial dish summaries, not executable instructions or safety guarantees.
const summaries:Record<string,[string,string]>={
'ch-egg':['A Chinese home-style stir-fry of soft egg and tangy tomato.','中式家常菜，嫩鸡蛋与酸甜番茄同炒。'],
'ch-potato':['Sichuan-inspired crisp shredded potato with a tangy, savoury seasoning.','川味酸辣土豆丝，爽脆土豆丝配酸辣调味。'],
'ch-steamed':['Cantonese-style fish steamed with ginger and a light savoury dressing.','粤式清蒸鱼，以姜和清淡调味突出鱼鲜。'],
'ch-stew':['A comforting Northeast Chinese-style chicken and potato stew.','东北家常炖菜，鸡肉与土豆炖煮入味。'],
'jp':['A Japanese rice bowl with simmered chicken, onion and egg.','日式亲子丼，鸡肉、洋葱和鸡蛋配米饭。'],
'kr':['A colourful Korean rice bowl with separately prepared vegetables and egg.','韩式拌饭，搭配不同蔬菜和鸡蛋。'],
'th':['Thai-style fried rice with vegetables and egg.','泰式炒饭，将米饭、蔬菜和鸡蛋炒香。'],
'vn':['Light Vietnamese rice-paper rolls filled with vegetables and tofu.','越式米纸卷，包入蔬菜和豆腐。'],
'in':['Indian-style potatoes and cauliflower simmered with aromatic spices.','印度风味土豆花菜，以香料焖煮入味。'],
'it':['Pasta tossed with a simple tomato and garlic sauce.','意式番茄蒜香酱拌意面。'],
'fr':['French-style vegetable stew with eggplant, zucchini and tomato.','法式炖蔬菜，以茄子、西葫芦和番茄为主。'],
'cn-cabbage':['Chinese-style cabbage stir-fry with vinegar and garlic.','中式醋溜白菜，蒜香与酸味清爽。'],
'cn-tofu':['Chinese home-style pan-fried tofu with vegetables and savoury sauce.','中式家常豆腐，煎豆腐搭配蔬菜和咸香调味。'],
'us':['A toasted cheese sandwich with a melted centre.','美式烤奶酪三明治，外脆内软。'],
'in-dal':['A comforting Indian red lentil dish with onion, tomato and spices.','印度红扁豆风味餐，搭配洋葱、番茄和香料。'],
'global':['A flexible vegetable stir-fry for using what is already in the fridge.','利用现有蔬菜的灵活家常炒菜。']
};
export function mealOverview(r:Recipe,language:string){
 const summary=summaries[r.id];if(summary)return summary[chinese(language)?1:0];
 // Use only the recipe's recorded name/ingredients and general method, rather than inventing directions.
 const method=r.steps.join(' ').toLowerCase();
 const technique=/stew|simmer|soup|boil/.test(method)?['simmered or boiled','炖煮']: /stir[- ]?fry|saut[eé]|pan[- ]?fry|skillet/.test(method)?['pan-cooked','炒制']: /roast|bake|oven/.test(method)?['oven-cooked','烤制']: /steam/.test(method)?['steamed','蒸制']: ['assembled or prepared','简单搭配'];
 return chinese(language)?'以已列食材为主的 '+r.region+' 风味餐食，主要采用'+technique[1]+'方式。':r.region+'-style meal using the listed ingredients, generally '+technique[0]+'.';
}
