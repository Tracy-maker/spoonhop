/** Original generic AU grocery vocabulary. Not retailer SKU data, live inventory or price quotes.
 * Retail category references and limitations: docs/australia-catalogue.md.
 * Keep exact brand, GTIN, batch and purchase metadata independent of these suggestions.
 */
export type CatalogueEntry={name:string;zh:string;group:string;category:string;aliases:string[]};
const groups:readonly (readonly [string,string,string])[]=[
  ["Fruit","Vegetables & fruit",`apple|苹果|pink lady;royal gala;granny smith;fuji;envy;kanzi;jazz;red delicious;golden delicious
pear|梨|packham;beurre bosc;josephine
nashi pear|亚洲梨|nashi;asian pear
banana|香蕉|cavendish;lady finger banana
avocado|牛油果|hass;shepard
strawberry|草莓|strawberries
blueberry|蓝莓|blueberries
raspberry|覆盆子|raspberries
blackberry|黑莓|blackberries
cherry|樱桃|cherries
grape|葡萄|red grapes;green grapes;white seedless grapes;black grapes
orange|橙子|navel orange;valencia orange;blood orange
mandarin|橘子|tangerine;afourer;imperial mandarin
lemon|柠檬
lime|青柠
grapefruit|西柚|ruby grapefruit
pomelo|柚子
kiwifruit|猕猴桃|kiwi fruit;gold kiwi;green kiwi
mango|芒果|kensington pride;calypso mango;honey gold
pineapple|菠萝
passionfruit|百香果|passion fruit
watermelon|西瓜|seedless watermelon
rockmelon|哈密瓜|cantaloupe
honeydew melon|蜜瓜
peach|桃子|white peach;yellow peach
nectarine|油桃|white nectarine;yellow nectarine
plum|李子|red plum;black plum
apricot|杏
coconut|椰子
papaya|木瓜|pawpaw
lychee|荔枝|litchi
dragon fruit|火龙果|pitaya
fig|无花果
pomegranate|石榴
persimmon|柿子
guava|番石榴
longan|龙眼
rambutan|红毛丹
fresh dates|鲜椰枣
mixed cut fruit|切块水果|fruit salad;cut fruit;fruit platter`],
  ["Leafy greens & Asian greens","Vegetables & fruit",`lettuce|生菜|iceberg;cos lettuce;romaine;butter lettuce;oak leaf;little gem
spinach|菠菜|baby spinach
silverbeet|瑞士甜菜|swiss chard;chard
kale|羽衣甘蓝|curly kale;black kale
rocket|芝麻菜|arugula
watercress|西洋菜
bok choy|小白菜|pak choy;pak choi;bok choi;choy buk
choy sum|菜心|choi sum
gai lan|芥兰|chinese broccoli;kai lan
wombok|大白菜|napa cabbage;chinese cabbage
cabbage|卷心菜|green cabbage;white cabbage;savoy cabbage
red cabbage|紫甘蓝|purple cabbage
brussels sprouts|抱子甘蓝|brussel sprouts
broccoli|西兰花
broccolini|嫩茎西兰花
cauliflower|花椰菜|flowering cauliflower
mixed salad leaves|混合生菜|salad mix;mesclun;packaged salad
coleslaw|卷心菜沙拉|slaw mix
endive|菊苣
radicchio|红菊苣`],
  ["Roots, potatoes & onions","Vegetables & fruit",`potato|土豆|washed potatoes;brushed potatoes;dutch cream;kipfler;chat potatoes;desiree;royal blue
sweet potato|红薯|kumara;gold sweet potato;purple sweet potato
carrot|胡萝卜|baby carrots;rainbow carrots
parsnip|欧洲防风根
beetroot|甜菜根|baby beetroot;beet
turnip|芜菁
swede|瑞典芜菁|rutabaga
radish|小萝卜
daikon|白萝卜|white radish
taro|芋头
onion|洋葱|brown onion;yellow onion;white onion
red onion|红洋葱
shallot|红葱头|eschalot;french shallot
spring onion|小葱|scallion;green onion
leek|韭葱
garlic|大蒜|garlic cloves
ginger|姜
turmeric|姜黄|fresh turmeric`],
  ["Salad & cooking vegetables","Vegetables & fruit",`tomato|番茄|roma tomatoes;truss tomatoes;round tomatoes
cherry tomato|樱桃番茄|grape tomato;baby roma tomato
cucumber|黄瓜|continental cucumber;lebanese cucumber;quke
capsicum|甜椒|bell pepper;red capsicum;green capsicum;yellow capsicum
eggplant|茄子|aubergine
zucchini|西葫芦|courgette
pumpkin|南瓜|kent pumpkin;jap pumpkin;butternut pumpkin;queensland blue
squash|小南瓜|pattypan squash
corn|玉米|sweet corn;corn cob
baby corn|玉米笋
celery|芹菜
fennel|茴香球
asparagus|芦笋
artichoke|朝鲜蓟|globe artichoke
rhubarb|大黄
okra|秋葵
green beans|四季豆|round beans;string beans
snow peas|荷兰豆|mangetout
sugar snap peas|甜脆豌豆
peas|豌豆|garden peas
broad beans|蚕豆|fava beans
edamame|毛豆
prepared vegetables|切配蔬菜|roasting vegetable mix;vegetable stir fry mix;cut vegetables
mashed potato|土豆泥`],
  ["Mushrooms","Vegetables & fruit",`mushroom|蘑菇|white mushrooms;button mushrooms;cup mushrooms;flat mushrooms
brown mushroom|棕蘑菇|swiss brown;cremini;chestnut mushroom
portobello mushroom|波特贝勒菇|portobello
oyster mushroom|平菇
shiitake mushroom|香菇|shiitake
enoki mushroom|金针菇|enoki
king oyster mushroom|杏鲍菇|king oyster
mixed mushrooms|混合菌菇`],
  ["Herbs, chillies & sprouts","Vegetables & fruit",`parsley|欧芹|flat leaf parsley;continental parsley;curly parsley
coriander|香菜|cilantro
basil|罗勒|sweet basil
thai basil|泰式罗勒
mint|薄荷
dill|莳萝
chives|细香葱
rosemary|迷迭香
thyme|百里香
oregano|牛至
sage|鼠尾草
tarragon|龙蒿
lemongrass|香茅
bay leaf|月桂叶|bay leaves
chilli|辣椒|chili;chillies;chilis;birdseye chilli;jalapeno
bean sprouts|豆芽|mung bean sprouts
alfalfa sprouts|苜蓿芽
microgreens|微型蔬菜`],
  ["Nuts & dried fruit","Snacks & Sweets",`almond|杏仁|almonds
cashew|腰果|cashews
walnut|核桃|walnuts
macadamia|澳洲坚果|macadamias
pecan|碧根果|pecans
pistachio|开心果|pistachios
peanut|花生|peanuts
hazelnut|榛子|hazelnuts
mixed nuts|混合坚果
sultanas|葡萄干|raisins
dried apricot|杏干
dried dates|椰枣干
prunes|西梅干
dried cranberries|蔓越莓干
dried figs|无花果干
trail mix|坚果果干混合`],
  ["Meat & seafood","Fresh meat & seafood",`chicken|鸡肉
chicken breast|鸡胸肉
chicken thigh|鸡腿肉
chicken wings|鸡翅
beef|牛肉
beef mince|牛肉末
steak|牛排
pork|猪肉
pork mince|猪肉末
pork belly|五花肉
lamb|羊肉
lamb chops|羊排
sausages|香肠
bacon|培根
ham|火腿
fish|鱼
salmon|三文鱼
barramundi|尖吻鲈|asian sea bass
tuna|金枪鱼
prawn|虾|shrimp;prawns
mussels|青口贝
squid|鱿鱼
oyster|牡蛎`],
  ["Dairy & eggs","Dairy & Eggs",`egg|鸡蛋
milk|牛奶
yogurt|酸奶|yoghurt
cheese|奶酪
cheddar|切达奶酪
mozzarella|马苏里拉奶酪
feta|菲达奶酪
parmesan|帕玛森奶酪
cream|奶油
butter|黄油
sour cream|酸奶油
cream cheese|奶油奶酪
cottage cheese|茅屋奶酪`],
  ["Frozen & heat-and-eat","Frozen foods",`dumplings|饺子|frozen dumplings;速冻饺子
wontons|馄饨
tangyuan|汤圆
steamed bun|馒头
red bean bun|豆包
baozi|包子
spring roll|春卷
siu mai|烧卖
frozen pizza|冷冻披萨
chicken nuggets|鸡块
marinated chicken wings|腌鸡翅
frozen fried chicken|冷冻炸鸡
frozen chips|冷冻薯条
frozen peas|冷冻豌豆
frozen mixed vegetables|冷冻混合蔬菜
frozen berries|冷冻莓果
frozen fish fillets|冷冻鱼片
ice cream|冰淇淋`],
  ["Convenience & deli","Convenience meals",`ready meal|即食餐
instant noodles|方便面
cooked rice|熟米饭
rotisserie chicken|烤鸡
prepared soup|即食汤
pasta meal|即食意面
sandwich|三明治
hummus|鹰嘴豆泥
deli salad|熟食沙拉`],
  ["Bakery","Bakery",`bread|面包
sourdough|酸面包
bread roll|小面包
wrap|薄饼卷
crumpet|英式松饼
croissant|可颂
bagel|贝果
muffin|玛芬
flatbread|扁面包`],
  ["Canned & preserved","Canned Food",`canned fish|鱼罐头
canned tuna|金枪鱼罐头
canned salmon|三文鱼罐头
canned sardines|沙丁鱼罐头
canned tomatoes|番茄罐头
canned beans|豆子罐头
canned chickpeas|鹰嘴豆罐头
canned corn|玉米罐头
canned fruit|水果罐头
luncheon meat|午餐肉
canned soup|汤罐头
coconut milk|椰奶`],
  ["Pickled & preserved","Pickled & Preserved Food",`kimchi|泡菜
pickled cucumber|腌黄瓜|gherkins
pickled vegetables|腌菜|pickles
olives|橄榄
sauerkraut|德国酸菜
jam|果酱
preserved lemon|腌柠檬`],
  ["Snacks & sweets","Snacks & Sweets",`biscuit|饼干|cookies;biscuits
crackers|咸饼干
chips|薯片|crisps;potato chips
chocolate|巧克力
lollies|糖果|candy
popcorn|爆米花
muesli bar|麦片棒
rice crackers|米饼`],
  ["Pantry staples","Grains & Dry Goods",`rice|大米
pasta|意大利面
noodles|面条
oats|燕麦
cereal|早餐麦片
muesli|混合麦片
lentils|小扁豆
chickpeas|鹰嘴豆
beans|豆类
quinoa|藜麦
couscous|库斯库斯
rice paper|米纸
flour|面粉
sugar|糖`],
  ["Seasonings & oils","Cooking Oils & Seasonings",`olive oil|橄榄油
cooking oil|食用油|vegetable oil;canola oil
soy sauce|酱油
salt|盐
pepper|胡椒
vinegar|醋
tomato sauce|番茄酱
mustard|芥末
mayonnaise|蛋黄酱
stock|高汤
honey|蜂蜜
spice|香料`],
  ["Plant-based","Plant-based Foods",`tofu|豆腐
tempeh|天贝
plant milk|植物奶|soy milk;oat milk;almond milk
plant meat|植物肉
veggie burger|素汉堡`],
  ["Drinks","Beverages",`water|水
juice|果汁
tea|茶
coffee|咖啡
soft drink|汽水
sparkling water|气泡水`]
];
export const auCatalogue:readonly CatalogueEntry[]=groups.flatMap(([group,category,data])=>data.split('\n').map(line=>{const [name,zh,alias='']=line.split('|');return {name,zh,group,category,aliases:alias?alias.split(';'):[]}}));
export const catalogueGroups=groups.map(([group])=>group);
const normalize=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ');
const byName=new Map(auCatalogue.map(x=>[x.name,x]));
// Only exact language/spelling equivalents are interchangeable; cultivar and
// retailer search terms are NOT stock substitutions, price identities or SKU mappings.
const equivalent:Record<string,string>={'tomatoes':'tomato','potatoes':'potato','carrots':'carrot','onions':'onion','eggs':'egg','apples':'apple','bananas':'banana','pears':'pear','oranges':'orange','lemons':'lemon','limes':'lime','mushrooms':'mushroom','strawberries':'strawberry','blueberries':'blueberry','raspberries':'raspberry','blackberries':'blackberry','cherries':'cherry','grapes':'grape','aubergine':'eggplant','courgette':'zucchini','bell pepper':'capsicum','scallion':'spring onion','green onion':'spring onion','pak choy':'bok choy','pak choi':'bok choy','yoghurt':'yogurt','chili':'chilli','kiwi fruit':'kiwifruit','cantaloupe':'rockmelon','swiss chard':'silverbeet','arugula':'rocket','shrimp':'prawn','prawns':'prawn'};
const translations=new Map(auCatalogue.map(x=>[x.zh,x.name]));
export function catalogueCanonical(value:string):string{const n=normalize(value);return byName.has(n)?n:translations.get(n)||(Object.hasOwn(equivalent,n)?equivalent[n]:n)}
export function catalogueEntry(value:string){return byName.get(catalogueCanonical(value))}
export function searchCatalogue(query:string,group?:string,limit=12):CatalogueEntry[]{
 const q=normalize(query).replace(/^(?:(?:organic|loose|prepacked|bagged|fresh)\s+)+/,'');const canonical=catalogueCanonical(q);const candidates=auCatalogue.filter(x=>!group||x.group===group);
 if(!q)return candidates.slice(0,limit);
 return candidates.map(x=>{const terms=[x.name,x.zh,...x.aliases].map(normalize);return {x,score:x.name===canonical||terms.some(t=>t===q)?0:terms.some(t=>t.startsWith(q))?1:terms.some(t=>t.includes(q))?2:99}}).filter(x=>x.score<99).sort((a,b)=>a.score-b.score||a.x.name.localeCompare(b.x.name)).slice(0,limit).map(x=>x.x)
}
