"""Reproduce the curated AFCD Release 3 data subset, never download at runtime.
Input: official Food Details and Nutrient Profiles xlsx files (see docs).
Only reviewed food keys and units are retained. No inference/fill of missing values.
"""
import argparse,hashlib,json,re
from pathlib import Path
import openpyxl
P=argparse.ArgumentParser();P.add_argument('food');P.add_argument('nutrition');P.add_argument('output');args=P.parse_args()
expected={'food':'69aa096c45cb0699db60a9c544442312e9ff09af587b99c42dc78bc26f689629','nutrition':'14cb3e73dbf58987b440e6299624c0fefd7a4e61591fc1f753995d9534e0efc9'}
for name,sha in expected.items():
 assert hashlib.sha256(Path(getattr(args,name)).read_bytes()).hexdigest()==sha,'Unexpected AFCD workbook version'
# Token, catalogue generic identity, AFCD Public Food Key, measurement basis,
# broad food group for variety only. No serves or personalised recommendations.
mappings='''
tomato|tomato|F009193|g|vegetables
carrot|carrot|F002276|g|vegetables
broccoli|broccoli|F001905|g|vegetables
cauliflower|cauliflower|F002378|g|vegetables
spinach|spinach|F008749|g|vegetables
bokchoy|bok choy|F001301|g|vegetables
cabbage|cabbage|F002015|g|vegetables
capsicum|capsicum|F002247|g|vegetables
onion|onion|F006225|g|vegetables
redonion|red onion|F009800|g|vegetables
garlic|garlic|F004193|g|vegetables
ginger|ginger|F004213|g|vegetables
springonion|spring onion|F006250|g|vegetables
eggplant|eggplant|F003761|g|vegetables
zucchini|zucchini|F009775|g|vegetables
pumpkin|pumpkin|F007555|g|vegetables
cucumber|cucumber|F003320|g|vegetables
lettuce|lettuce|F005191|g|vegetables
mushroom|mushroom|F005946|g|vegetables
potato|potato|F007325|g|vegetables
sweetpotato|sweet potato|F009035|g|vegetables
corn|canned corn|F003220|g|vegetables
greenbeans|green beans|F000431|g|vegetables
apple|apple|F000110|g|fruit
banana|banana|F000262|g|fruit
strawberry|strawberry|F008952|g|fruit
blueberry|blueberry|F001290|g|fruit
pear|pear|F006601|g|fruit
orange|orange|F006277|g|fruit
kiwi|kiwifruit|F004816|g|fruit
lemon|lemon|F005174|g|other
avocado|avocado|F000162|g|other
oats|oats|F006143|g|grains
rice|rice|F007682|g|grains
cookedrice|cooked rice|F007661|g|grains
pasta|pasta|F006458|g|grains
quinoa|quinoa|F007598|g|grains
wholemealpasta|wholemeal pasta|F006465|g|grains
pita|wholemeal pita|F001404|g|grains
egg|egg|F003729|g|protein
tofu|tofu|F009176|g|protein
chicken|chicken breast|F002594|g|protein
leanmince|lean beef mince|F000666|g|protein
salmon|salmon|F007827|g|protein
tuna|canned tuna|F009285|g|protein
chickpeas|canned chickpeas|F002880|g|protein
lentils|red lentils|F005184|g|protein
milk|milk|F005634|ml|dairy
skim|skim milk|F005637|ml|dairy
yogurt|yogurt|F009694|g|dairy
cheddar|cheddar|F002414|g|dairy
cottage|cottage cheese|F002435|g|dairy
oil|olive oil|F006177|ml|other
canola|cooking oil|F006159|ml|other
soy|soy sauce|F008065|ml|other
honey|honey|F004380|g|other
peanut|peanut butter|F006579|g|protein
parsley|parsley|F006321|g|other
paprika|paprika|F006316|g|other
pepper|pepper|F006618|g|other
bread|wholemeal bread|F001553|g|grains
brownrice|brown rice|F007648|g|grains
millet|millet|F005692|g|grains
barley|barley|F000379|g|grains
couscous|couscous|F003239|g|grains
soba|soba noodles|F006043|g|grains
pork|lean pork fillet|F006899|g|protein
kidney|canned kidney beans|F000448|g|protein
tomatocan|canned tomatoes|F010071|g|vegetables
almond|almond|F006081|g|protein
walnut|walnut|F006116|g|protein
tahini|tahini|F009076|g|protein
coconutmilk|coconut milk|F002990|g|other
barramundi|barramundi|F000386|g|protein
mackerel|mackerel|F005268|g|protein
prawn|prawn|F007433|g|protein
peas|frozen peas|F006538|g|vegetables
tortilla|tortilla|F001669|g|grains
lowfatmilk|low fat milk|F005614|ml|dairy
'''
food=openpyxl.load_workbook(args.food,read_only=True,data_only=True)['Food details']
details={r[0]:r for r in food.iter_rows(min_row=4,values_only=True) if isinstance(r[0],str)}
w=openpyxl.load_workbook(args.nutrition,read_only=True,data_only=True)
profiles={};fields={'energyKJ':4,'proteinG':7,'fatG':9,'fibreG':11,'sugarsG':19,'carbsG':38,'sodiumMg':72}
for basis,sheet in [('g','All solids & liquids per 100 g'),('ml','Liquids only per 100 mL')]:
 profiles[basis]={r[0]:r for r in w[sheet].iter_rows(min_row=4,values_only=True) if isinstance(r[0],str)}
out={}
for entry in mappings.strip().splitlines():
 token,name,k,basis,group=entry.split('|');d=details[k];row=profiles[basis][k]
 assert d[3].strip()==row[3].strip(),k
 def val(i):
  n=row[i];return n if isinstance(n,(int,float)) and n>=0 else None
 portion=re.match(r'([\d.]+)%',d[9] or '')
 out[token]={'foodId':name,'key':k,'description':d[3].strip(),'basis':basis,'ediblePortionPercent':float(portion.group(1)) if portion else None,'analysedPortion':d[9].strip() if d[9] else None,'derivation':d[2],'group':group,'nutrients':{key:val(i) for key,i in fields.items()}}
Path(args.output).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print('Curated entries:',len(out))
