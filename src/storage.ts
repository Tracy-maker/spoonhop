import {key,validCalendarDate,type Batch} from './model.ts';
import {catalogueEntry} from './auCatalogue.ts';
const au='https://www.csiro.au/en/research/production/food/refrigerating-foods';
const produce='https://www.foodauthority.nsw.gov.au/consumer/food-extra-care/fresh-fruit-and-vegetables';
const safe='https://www.foodauthority.nsw.gov.au/consumer/food-safety-home/keeping-food-safe';
const dates='https://www.foodstandards.gov.au/consumer/labelling/dates';
const frozen='https://www.foodsafety.asn.au/topic/food-storage-pantry-fridge-or-freezer/';
const dairy='https://www.betterhealth.vic.gov.au/health/healthyliving/dairy-and-dairy-alternatives';
const leftover='https://www.foodauthority.nsw.gov.au/consumer/food-extra-care/leftovers';
type Guide={title:string;body:string;zh:string;source:string;recommended?:Batch['storage'];checkDays?:number;condition?:string};
const pantry=(body:string,zh:string,checkDays=30,source=dates):Guide=>({title:'Pantry care',body,zh,source,recommended:'Pantry',checkDays});
const fridge=(body:string,zh:string,checkDays:number,source=au,condition?:string):Guide=>({title:'Keep it fresh',body,zh,source,recommended:'Fridge',checkDays,condition});
const wholeRoots=['potato','sweet potato','onion','red onion','brown onion','garlic','shallot','pumpkin','butternut pumpkin','whole pumpkin'];
const ripen=['banana','mango','avocado','pineapple','papaya','rockmelon','honeydew melon','peach','nectarine','plum','tomato'];
export function foodCare(name:string,opened=false):Guide{
 const entry=catalogueEntry(name),n=entry?.name||key(name),g=entry?.group;
 if(/^(?:uht milk|long[ -]life milk|uht long[ -]life milk|long[ -]life dairy milk|常温牛奶|长保质期牛奶)$/.test(n)){
  return opened?fridge('Once opened, refrigerate and follow the carton’s after-opening instructions.','开封后冷藏，按包装开封后食用期限处理。',2,dairy):pantry('Unopened UHT milk is shelf-stable; follow the printed date. Refrigerate after opening.','未开封常温奶可按包装日期常温储存，开封后冷藏。',30,dairy);
 }
 if(n==='milk'||n==='fresh milk')return fridge('Fresh milk generally keeps 5–7 days under suitable refrigeration before opening; the carton date and after-opening instructions take priority. Keep cold and return promptly to the fridge.','鲜奶在适当冷藏且未开封时通常为 5–7 天，以包装日期和开封后说明为准。取用后及时放回冰箱。',opened?2:3,au,'Unopened, correctly refrigerated; not a guarantee');
 if(['milk powder','evaporated milk','condensed milk'].includes(n))return pantry('Keep unopened shelf-stable packs dry and follow the label; after opening, follow its storage instructions.','未开封常温包装按标签干燥储存；开封后按包装说明处理。',30,dairy);
 if(wholeRoots.includes(n))return pantry('Whole, uncut produce: keep cool, dark, dry and ventilated. Cut or cooked produce needs different care; refrigerate cut produce promptly.','完整未切的食材放阴凉、干燥、通风、避光处；切开后及时冷藏，煮熟后另按熟食处理。',7,au);
 if(n==='egg')return fridge('Keep eggs in their carton and follow local package dates; keep refrigerated.','鸡蛋保留原包装冷藏，以包装日期为准。',7,au);
 if(['leftovers','cooked leftovers','cooked chicken','cooked meat'].includes(n))return fridge('Cool and cover promptly; refrigerate within 2 hours. NSW advice is to eat refrigerated leftovers within 3 days.','剩菜及时冷却并盖好，2 小时内冷藏；新州建议冷藏剩菜 3 天内食用。',1,leftover);
 if(g==='Meat & seafood'||['chicken','ground meat','mince','fish','raw chicken','ground beef'].includes(n))return fridge('Keep fresh raw meat and seafood sealed at the bottom of a cold fridge, away from ready-to-eat food. Check the label; freeze promptly if suitable.','生肉和海鲜密封放冷藏底层，与即食食品分开；查看标签，适合冷冻的及时冷冻。',1,au);
 if(g==='Frozen & heat-and-eat'||n.startsWith('frozen '))return {title:'Freezer care',body:'Keep frozen products at −18°C or colder; follow the pack’s date, thawing and cooking instructions.',zh:'保持 −18°C 或更低，遵循包装日期、解冻及烹饪说明。',recommended:'Freezer',checkDays:30,source:frozen};
 if(g==='Dairy & eggs'||g==='Plant-based'&&['tofu','tempeh','fried tofu'].includes(n))return fridge('Keep chilled foods cold; check package dates and instructions after opening. Shelf-stable versions are different.','冷藏产品保持低温，遵循包装日期及开封后说明；常温版本另按标签处理。',opened?2:3,au);
 if(ripen.includes(n))return pantry('Whole fruit can ripen in a cool place; refrigerate ripe fruit if suitable, and refrigerate cut fruit promptly. Bananas are chill-sensitive.','完整水果可在阴凉处成熟；成熟后视品种冷藏，切开后及时冷藏。香蕉不耐低温。',2,au);
 if(g==='Fruit')return fridge('Avoid bruising, keep whole fruit cool and separated from raw meat; refrigerate cut fruit promptly.','避免碰伤，完整水果保持凉爽并与生肉分开；切开后及时冷藏。',2,produce);
 if(g==='Leafy greens & Asian greens'||g==='Roots, potatoes & onions'||g==='Salad & cooking vegetables'||g==='Mushrooms'||g==='Herbs, chillies & sprouts')return fridge('Keep in the crisper, protected from moisture loss but not sealed wet; separate from raw meat. Cut produce needs prompt refrigeration.','放冷藏蔬果抽屉，避免水分流失和积水，与生肉分开；切开后及时冷藏。',g==='Mushrooms'||g==='Leafy greens & Asian greens'?2:3,au);
 if(['plant milk','soy milk','oat milk','almond milk','rice milk','juice'].includes(n))return {title:'Check the packaging',body:'Chilled and shelf-stable versions need different storage. Refrigerate chilled versions and opened drinks as instructed on the pack.',zh:'冷藏与常温版本不同，冷藏产品及开封后饮料按包装说明储存。',source:safe,checkDays:2};
 if(g==='Convenience & deli'||g==='Plant-based'&&n!=='plant milk')return fridge('Check whether the product is sold chilled or shelf-stable. Follow its package and keep chilled products cold.','确认商品是冷藏还是常温售卖，按包装说明储存；冷藏食品保持低温。',2,safe);
 if(opened&&['Canned & preserved','Pickled & preserved','Seasonings & oils','Drinks','Plant-based'].includes(g||''))return {title:'After opening',body:'Check the package for refrigeration and use-after-opening instructions; do not assume every opened product is shelf-stable.',zh:'查看包装是否要求开封后冷藏及食用期限，不要假设开封后都能常温储存。',source:safe,checkDays:2};
 if(g)return pantry('Keep sealed shelf-stable goods in a cool, dry place. Check packaging for any refrigeration instructions and dates.','密封常温食品放阴凉干燥处，检查包装日期及是否需要冷藏。',g==='Bakery'?3:30);
 return {title:'Storage guidance',body:'Check the actual product and packaging; no standard storage time is known. Refrigerate perishables promptly. Never rely on appearance alone to establish safety.',zh:'核对实际食品和包装；没有可靠的统一保存期限。易腐食品及时冷藏，不可仅凭外观判断安全。',source:safe};
}
export function storageGuide(name:string,storage:string,opened=false):Guide{
 const guide=foodCare(name,opened);
 if(storage==='Freezer'&&guide.recommended!=='Freezer')return {...guide,title:'Freezer care',body:guide.body+' If freezing is suitable, use freezer-safe portions at −18°C or colder; follow the label. Do not assume freezing extends a use-by date.',zh:guide.zh+' 如适合冷冻，分装后保持 −18°C 或更低，并遵循标签。冷冻不自动延长食用期限。',source:frozen};
 return guide;
}
// These are deliberately early household review intervals, not measured shelf lives.
export function suggestedCheckDate(name:string,storage:string,purchased:string,labelDate='',openedDate=''){
 const guide=foodCare(name,!!openedDate);
 if(!validCalendarDate(purchased)||!purchased||!guide.checkDays)return null;
 const base=openedDate&&validCalendarDate(openedDate)?openedDate:purchased;
 // Do not suggest a long interval in a different storage location.
 const days=storage===guide.recommended?guide.checkDays:guide.recommended==='Fridge'&&storage==='Pantry'?0:Math.min(guide.checkDays,storage==='Freezer'?30:2);
 const d=new Date(base+'T12:00:00');if(!Number.isFinite(d.getTime()))return null;
 d.setDate(d.getDate()+days);
 const result=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 return {date:labelDate&&validCalendarDate(labelDate)&&labelDate<result?labelDate:result,source:guide.source,days};
}
