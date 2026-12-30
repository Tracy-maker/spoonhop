import data from './data/afcd/release3.json' with {type:'json'};
import type {Recipe,Need} from './model.ts';
export type AfcdToken=keyof typeof data;
type Slot='Breakfast'|'Lunch'|'Dinner';
type Input=[AfcdToken,number];
type Definition={recipe:Recipe;inputs:Input[];slots:readonly Slot[];zh:string;stepsZh:string[]};
const definitions:Definition[]=[];
const meal=(id:string,en:string,zh:string,region:string,time:number,slots:readonly Slot[],inputs:Input[],steps:string[],stepsZh:string[])=>{
 const ingredients:Need[]=inputs.map(([token,qty])=>({name:data[token].foodId,qty,unit:data[token].basis as 'g'|'ml'}));
 definitions.push({recipe:{id,name:en,region,time,servings:2,emoji:'',ingredients,steps},inputs,slots,zh,stepsZh});
};
const B=['Breakfast'] as const,L=['Lunch','Dinner'] as const,BL=['Breakfast','Lunch'] as const;
// Quantities are edible prepared weights (trim/peel as specified), liquids in
// measured mL. All flavourings listed; water is the only unlisted input.
// These are original practical versions, not copied recipes or asserted authenticity.
meal('p3-apple-porridge','Apple & yoghurt porridge','苹果酸奶燕麦粥','Australian',15,B,[['oats',100],['milk',300],['apple',180],['yogurt',100]],
 ['Core and dice the unpeeled apple; measure rolled oats and regular cow milk.','Simmer oats and milk gently 6–8 minutes, stirring and adding water if needed.','Fold in apple for the last 2 minutes and divide between bowls. Top with plain natural yoghurt.'],
 ['苹果去核保留果皮切丁，量取燕麦和全脂牛奶。','燕麦与牛奶小火煮6–8分钟，搅拌并按需加水。','最后2分钟加入苹果，分碗后加原味酸奶。']);
meal('p3-banana-oats','Banana peanut overnight oats','香蕉花生隔夜燕麦','Australian',10,B,[['oats',100],['milk',250],['banana',180],['peanut',30],['yogurt',100]],
 ['Combine oats, regular milk and natural yoghurt in two clean lidded bowls.','Stir in unsweetened unsalted peanut butter. Refrigerate promptly overnight (at or below 5°C).','Add fresh peeled sliced banana just before serving; keep refrigerated until eaten.'],
 ['将燕麦、全脂牛奶和原味酸奶放入两个洁净带盖碗。','拌入无添加糖盐的花生酱，立即冷藏过夜（不高于5°C）。','食用前加入去皮香蕉片，保持冷藏至食用。']);
meal('p3-berry-yogurt','Berry & oat breakfast bowl','莓果燕麦酸奶碗','Australian',10,B,[['yogurt',300],['oats',80],['strawberry',150],['blueberry',100]],
 ['Wash the strawberries and blueberries; remove strawberry tops.','Split natural plain yoghurt and rolled oats between two bowls.','Top with sliced berries. If a softer texture is preferred, chill the covered bowls briefly before eating.'],
 ['洗净草莓和蓝莓，去草莓蒂。','将原味酸奶和燕麦分入两个碗。','铺上切好的莓果，喜欢软一些可加盖短时冷藏后食用。']);
meal('p3-pear-pita','Pear & cottage cheese pita','梨和茅屋奶酪全麦饼','Australian',10,B,[['pita',140],['cottage',180],['pear',200]],
 ['Wash and core the pear, leaving the skin on; slice thinly.','Warm the wholemeal pita just enough to soften, then cut pockets.','Fill with cottage cheese and pear slices; serve straight away.'],
 ['梨洗净去核保留表皮，薄切。','稍微加热全麦皮塔饼使其变软，切出夹层。','填入茅屋奶酪和梨片，立即食用。']);
meal('p3-egg-spinach-pita','Spinach & egg breakfast pita','菠菜鸡蛋全麦夹饼','Australian',15,BL,[['egg',120],['spinach',100],['pita',140],['oil',8],['pepper',1]],
 ['Wash baby spinach; weigh beaten eggs without shells and season with ground black pepper.','Heat olive oil, wilt spinach then add egg. Stir until completely set.','Warm and split wholemeal pita; fill with the spinach and egg mixture.'],
 ['洗净嫩菠菜；鸡蛋去壳称重打散，加黑胡椒。','橄榄油炒软菠菜，加入蛋液搅炒至完全凝固。','加热全麦皮塔饼，夹入菠菜炒蛋。']);
meal('p3-mushroom-egg','Mushroom and cheddar egg skillet','蘑菇切达奶酪煎蛋','Australian',18,BL,[['egg',180],['mushroom',180],['cheddar',40],['pita',120],['oil',10]],
 ['Slice mushrooms and grate regular cheddar. Beat eggs after weighing without shells.','Sauté mushrooms in olive oil until their liquid evaporates. Pour in beaten egg over medium-low heat.','Scatter cheddar and cover until the egg is fully set. Divide and serve with warm wholemeal pita.'],
 ['蘑菇切片，普通切达奶酪擦丝，鸡蛋去壳称重打散。','橄榄油炒蘑菇至水分蒸发，中小火倒入蛋液。','撒奶酪加盖煮至蛋液完全凝固，搭配加热的全麦皮塔饼。']);
meal('p3-pumpkin-oats','Pumpkin savoury porridge','南瓜咸味燕麦粥','Chinese · Home cooking',25,B,[['oats',100],['pumpkin',240],['egg',120],['springonion',20],['soy',10]],
 ['Peel pumpkin and remove seeds; dice and simmer in water until soft.','Add rolled oats and stir 6–8 minutes. Beat the measured shell-free eggs.','Stir eggs into the simmering porridge until set. Finish with spring onion and measured soy sauce.'],
 ['南瓜去皮去籽切丁，加水煮软。','加入燕麦搅拌煮6–8分钟，鸡蛋去壳称重打散。','将蛋液拌入沸粥煮熟凝固，加葱和定量酱油。']);
meal('p3-kiwi-oat-bowl','Kiwi and orange oat bowl','猕猴桃橙子燕麦碗','Australian',10,B,[['kiwi',150],['orange',180],['yogurt',280],['oats',100]],
 ['Peel the kiwifruit and orange and weigh the edible flesh. Cut into bite-sized pieces.','Stir rolled oats into natural plain yoghurt in two bowls.','Top each bowl with the fruit. Chill briefly if a softer oat texture is preferred.'],
 ['猕猴桃和橙去皮，称取果肉并切小块。','两个碗中分别拌入燕麦和原味酸奶。','铺上水果，喜欢软燕麦口感可短时冷藏。']);
meal('p3-tofu-breakfast','Tomato tofu breakfast skillet','番茄豆腐早餐锅','Chinese · Home cooking',20,BL,[['tofu',250],['tomato',250],['pita',140],['canola',10],['springonion',20],['soy',10]],
 ['Drain firm tofu and crumble; wash and dice tomato.','Heat measured canola oil and sauté tomato until juicy. Add tofu and cook thoroughly.','Season with measured soy and sliced spring onion, serve with warmed wholemeal pita.'],
 ['老豆腐沥干捏碎，番茄洗净切丁。','定量菜籽油炒番茄出汁，加入豆腐充分加热。','加入定量酱油和葱花，搭配加热的全麦皮塔饼。']);
meal('p3-peanut-apple-toast','Apple peanut wholemeal pockets','苹果花生全麦夹饼','Australian',10,B,[['pita',140],['peanut',40],['apple',200],['milk',300]],
 ['Core the apple, retaining the peel; slice thinly.','Warm wholemeal pita and spread measured unsweetened unsalted peanut butter.','Fill with apple slices and serve with regular cow milk.'],
 ['苹果去核保留表皮，切薄片。','加热全麦皮塔饼，抹定量无添加糖盐的花生酱。','夹入苹果片，搭配全脂牛奶。']);
meal('p3-chicken-bokchoy','Ginger chicken & bok choy rice','姜香鸡胸小白菜饭','Chinese · Home cooking',35,L,[['chicken',300],['bokchoy',250],['rice',140],['ginger',12],['garlic',8],['canola',12],['soy',15]],
 ['Cook measured dry white rice according to the packet. Slice lean skinless chicken breast separately from washed vegetables.','Heat canola oil and sauté ginger and garlic; add chicken and stir-fry until it reaches 75°C internally.','Add bok choy stems then leaves, cook until tender, toss with soy sauce and serve over rice.'],
 ['按包装煮生白米饭，瘦去皮鸡胸与洗净蔬菜分开切配。','菜籽油炒香姜蒜，加入鸡肉炒至中心75°C。','先放小白菜梗再放叶，炒熟后加入酱油，配米饭。']);
meal('p3-dongbei-potato','Dongbei-style chicken potato stew','东北风味鸡肉土豆炖锅','Chinese · Dongbei',45,L,[['chicken',300],['potato',350],['carrot',150],['onion',100],['ginger',10],['canola',12],['soy',15]],
 ['Peel potatoes and carrots, cut into chunks. Dice skinless chicken breast and onion separately.','Heat oil, sauté onion and ginger, then brown chicken. Add potatoes, carrots, soy and water to just cover.','Simmer covered until vegetables are tender and chicken reaches 75°C internally; uncover briefly if sauce needs reduction.'],
 ['土豆胡萝卜去皮切块，去皮鸡胸与洋葱分开切丁。','热菜籽油炒洋葱姜，煎鸡肉表面，加入蔬菜酱油及刚没过食材的水。','盖锅炖至蔬菜软熟、鸡胸中心75°C；汤汁太多可开盖略收汁。']);
meal('p3-tofu-eggplant','Sichuan-inspired tofu and eggplant','川味灵感茄子豆腐','Chinese · Sichuan',30,L,[['tofu',300],['eggplant',280],['rice',140],['garlic',10],['ginger',10],['canola',15],['soy',15]],
 ['Cook dry white rice. Pat drained firm tofu dry and cut cubes; slice eggplant into thick batons.','Pan-fry tofu in part of the measured oil until golden, remove. Cook eggplant with remaining oil and a splash of water until tender.','Add garlic, ginger, soy and tofu; simmer until hot throughout. Serve over rice.'],
 ['煮生白米饭，老豆腐沥干擦干切块，茄子切粗条。','用部分菜籽油煎豆腐金黄盛出，剩余油加少水焖炒茄子至软。','加入蒜姜酱油和豆腐，充分加热后配饭。']);
meal('p3-cantonese-salmon','Cantonese-inspired ginger salmon','广式灵感姜葱三文鱼','Chinese · Cantonese',30,L,[['salmon',300],['rice',140],['bokchoy',260],['ginger',15],['springonion',25],['soy',12],['oil',8]],
 ['Cook rice. Use Atlantic salmon fillet with skin, check for bones and pat dry.','Steam fish with sliced ginger until its thickest part reaches 63°C on a clean thermometer. Steam bok choy separately until tender.','Top cooked fish with spring onion, measured soy and olive oil. Serve with rice and bok choy.'],
 ['煮米饭，使用带皮大西洋三文鱼片，检查刺并擦干。','三文鱼加姜片用洁净温度计确认最厚部位达到63°C；小白菜另蒸软熟。','鱼上放葱和定量酱油橄榄油，配饭和小白菜。']);
meal('p3-shandong-cabbage','Shandong-inspired cabbage & egg rice','山东风味白菜鸡蛋饭','Chinese · Shandong',25,L,[['cabbage',300],['egg',180],['rice',140],['garlic',10],['canola',12],['soy',15]],
 ['Cook rice. Remove outer cabbage leaves, wash and slice white cabbage; weigh eggs without shells.','Cook beaten eggs in half the canola oil until set, transfer to a plate.','Sauté garlic and cabbage in remaining oil, return eggs, add measured soy and heat thoroughly. Serve with rice.'],
 ['煮米饭，卷心菜去外叶洗净切丝，鸡蛋去壳称重。','用一半菜籽油把蛋液炒至凝固，盛出。','剩余油炒蒜和卷心菜，放回鸡蛋加定量酱油充分加热，配饭。']);
meal('p3-japanese-tofu-bowl','Japanese-style tofu vegetable bowl','日式豆腐蔬菜饭','Japanese',30,L,[['tofu',300],['rice',140],['carrot',180],['mushroom',160],['springonion',20],['soy',15],['canola',10]],
 ['Cook dry white rice. Drain firm tofu, peel and julienne carrot; slice mushrooms.','Pan-fry tofu with half the measured oil, remove. Sauté carrots and mushrooms in remaining oil until tender.','Return tofu, add soy and a little water, simmer until hot. Finish with spring onion and divide over rice.'],
 ['煮米饭，老豆腐沥干，胡萝卜去皮切丝，蘑菇切片。','一半油煎豆腐盛出，剩余油炒胡萝卜蘑菇至熟软。','放回豆腐，加酱油和少水焖热，撒葱后配饭。']);
meal('p3-korean-vegetable-rice','Korean-inspired mushroom rice bowl','韩式灵感蘑菇拌饭','Korean',30,L,[['rice',140],['mushroom',180],['carrot',160],['spinach',120],['egg',120],['canola',12],['soy',15],['garlic',8]],
 ['Cook rice. Slice cleaned mushrooms, carrot and spinach; weigh eggs without shells.','Stir-fry each vegetable with parts of the measured oil; cook eggs until fully set.','Arrange vegetables and eggs over rice and stir through finely minced garlic and measured soy sauce after briefly cooking the garlic.'],
 ['煮米饭，洗净蘑菇胡萝卜菠菜切配，鸡蛋去壳称重。','用分配好的油分次炒蔬菜，鸡蛋煎至完全凝固。','将蔬菜和鸡蛋摆在饭上，蒜末略炒后配定量酱油拌匀。']);
meal('p3-thai-lime-chicken','Thai-inspired lemon chicken rice','泰式灵感柠檬鸡肉饭','Thai',30,L,[['chicken',300],['rice',140],['cucumber',200],['carrot',100],['lemon',70],['garlic',10],['canola',12],['soy',12]],
 ['Cook rice. Dice skinless chicken breast; wash and slice cucumber and peeled carrot.','Stir-fry chicken and garlic in measured canola oil until chicken reaches 75°C internally.','Toss with measured soy and peeled lemon flesh/juice. Serve with rice and fresh vegetables.'],
 ['煮米饭，去皮鸡胸切丁，黄瓜和去皮胡萝卜洗净切片。','定量油炒鸡肉和蒜至中心75°C。','加入定量酱油、去皮柠檬果肉及汁拌匀，配饭和新鲜蔬菜。']);
meal('p3-vietnamese-tofu-salad','Vietnamese-inspired tofu and fresh vegetables','越式灵感豆腐鲜蔬沙拉','Vietnamese',20,L,[['tofu',300],['pita',140],['carrot',160],['cucumber',200],['lettuce',100],['lemon',60],['soy',12],['canola',10]],
 ['Wash cos lettuce and cucumber, peel carrot; slice or shred vegetables.','Drain firm tofu, slice and pan-fry in measured oil until hot.','Mix lemon flesh and juice with soy as dressing, toss vegetables and tofu, serve with warmed wholemeal pita.'],
 ['洗净罗马生菜黄瓜，胡萝卜去皮切配。','老豆腐沥干切片，用定量油煎热。','用柠檬果肉汁和酱油调酱，拌豆腐蔬菜，配加热全麦皮塔饼。']);
meal('p3-indian-red-dal','Red lentil and spinach dal','印度红扁豆菠菜炖锅','Indian',35,L,[['lentils',160],['spinach',150],['tomato',250],['onion',120],['ginger',10],['garlic',10],['canola',12],['rice',120],['paprika',3]],
 ['Cook rice and rinse dry red lentils. Chop onions, tomatoes, ginger and garlic.','Sauté onion, ginger and garlic in measured canola oil; stir in paprika, tomatoes and lentils. Add water and simmer 15–20 minutes until tender.','Stir in spinach and heat until wilted and piping hot. Serve with rice.'],
 ['煮米饭，洗净干红小扁豆，洋葱番茄姜蒜切配。','定量油炒洋葱姜蒜，加甜椒粉番茄扁豆和水煮15–20分钟至豆软。','加入菠菜充分煮热，配米饭。']);
meal('p3-indian-chickpea','Indian-inspired chickpea potato curry','印度风味鹰嘴豆土豆咖喱锅','Indian',35,L,[['chickpeas',300],['potato',300],['tomato',250],['onion',120],['ginger',12],['garlic',10],['canola',12],['paprika',4],['pita',140]],
 ['Rinse and drain canned chickpeas. Peel and dice potatoes; chop tomato and onion.','Sauté onion, garlic, ginger and measured paprika in oil, add tomato, potatoes and water. Simmer until potatoes are tender.','Add drained chickpeas and heat thoroughly. Serve with warmed wholemeal pita.'],
 ['鹰嘴豆罐头冲洗沥干，土豆去皮切丁，番茄洋葱切配。','定量油炒洋葱蒜姜和甜椒粉，加入番茄土豆与水炖软。','放入鹰嘴豆充分加热，与全麦皮塔饼搭配。']);
meal('p3-italian-wholemeal','Wholemeal tomato mushroom pasta','全麦蘑菇番茄意面','Italian',30,L,[['wholemealpasta',180],['tomato',350],['mushroom',200],['garlic',12],['oil',15],['cheddar',40]],
 ['Cook dry wholemeal pasta as directed. Slice mushrooms and dice tomato.','Sauté garlic and mushrooms in olive oil, add tomatoes and simmer 10 minutes.','Drain pasta, fold through the sauce and top with measured grated cheddar.'],
 ['按包装煮干全麦意面，蘑菇切片番茄切丁。','橄榄油炒蒜和蘑菇，加番茄小火煮10分钟。','意面沥干拌酱，加定量切达奶酪丝。']);
meal('p3-italian-tuna','Tomato tuna pasta','番茄金枪鱼意面','Italian',25,L,[['pasta',180],['tuna',180],['tomato',300],['garlic',10],['oil',12],['parsley',20]],
 ['Cook dry white wheat pasta. Drain canned tuna in brine, dice tomatoes and mince garlic.','Heat olive oil and garlic, add tomatoes and simmer until soft. Fold in drained tuna and heat through.','Drain pasta, mix with tomato sauce and chopped parsley, serve hot.'],
 ['煮干白小麦意面，盐水金枪鱼罐头沥干，番茄蒜切配。','橄榄油炒蒜加番茄炖软，拌入沥干金枪鱼充分加热。','意面沥干拌酱和欧芹，趁热食用。']);
meal('p3-greek-quinoa','Greek-inspired chickpea quinoa salad','希腊风味鹰嘴豆藜麦沙拉','Greek',25,L,[['quinoa',140],['chickpeas',250],['tomato',220],['cucumber',200],['redonion',40],['lemon',60],['oil',15],['parsley',20]],
 ['Rinse and cook dry quinoa in water according to the packet; cool promptly.','Rinse drained canned chickpeas and dice washed cucumber, tomato and red onion.','Combine quinoa, vegetables and chickpeas with lemon flesh/juice, chopped parsley and olive oil; refrigerate if not serving immediately.'],
 ['干藜麦冲洗按包装煮熟，及时放凉。','鹰嘴豆罐头冲洗沥干，黄瓜番茄红洋葱切丁。','混合藜麦蔬菜和鹰嘴豆，拌柠檬果肉汁欧芹橄榄油，不立刻食用时冷藏。']);
meal('p3-french-lentil','French-inspired lentil vegetable soup','法式风味扁豆鲜蔬汤','French',40,L,[['lentils',160],['carrot',180],['potato',200],['onion',100],['tomato',200],['oil',12],['pepper',1]],
 ['Rinse dry red lentils. Peel carrot and potato, dice them with onion and tomato.','Sauté onion in olive oil, then add vegetables, lentils and enough water to cover generously.','Simmer until lentils and vegetables are tender; season with measured pepper and divide into two bowls.'],
 ['洗净干红小扁豆，胡萝卜土豆去皮，与洋葱番茄切丁。','橄榄油炒洋葱，加蔬菜扁豆与足量水。','煮至豆和蔬菜软熟，加定量胡椒后分两碗。']);
meal('p3-mexican-bean-pita','Mexican-inspired chickpea pepper pockets','墨西哥风味鹰嘴豆甜椒夹饼','Mexican',25,L,[['pita',160],['chickpeas',300],['capsicum',220],['onion',100],['tomato',180],['paprika',4],['canola',12],['yogurt',80]],
 ['Rinse and drain canned chickpeas. Dice red capsicum, onion and tomato.','Sauté onion and capsicum in measured oil, stir in paprika, tomato and chickpeas until piping hot.','Warm wholemeal pita, split pockets, fill with the chickpea mixture and top with natural yoghurt.'],
 ['鹰嘴豆罐头冲洗沥干，红甜椒洋葱番茄切丁。','定量油炒洋葱甜椒，加甜椒粉番茄鹰嘴豆充分加热。','全麦皮塔饼加热切开，填入鹰嘴豆混合物和原味酸奶。']);
meal('p3-middleeast-lentil-rice','Middle Eastern-inspired red lentil pilaf','中东风味红扁豆饭','Middle Eastern',35,L,[['rice',140],['lentils',100],['onion',180],['carrot',150],['oil',15],['yogurt',100],['lemon',50]],
 ['Rinse dry rice and red lentils separately. Slice onion and grate peeled carrot.','Brown onion in measured olive oil. Add carrot, rice, lentils and sufficient water; cover and simmer until both grains and lentils are tender.','Fluff the pilaf. Serve with lemon flesh/juice and plain yoghurt on the side.'],
 ['生米和干红小扁豆分别洗净，洋葱切片胡萝卜去皮擦丝。','定量橄榄油炒洋葱上色，加入胡萝卜米扁豆和足量水盖锅炖熟。','饭拌松，搭配柠檬果肉汁和原味酸奶。']);
meal('p3-turkish-tofu-bowl','Mediterranean-style tofu and roast vegetables','地中海风味烤蔬豆腐碗','Turkish',40,L,[['tofu',300],['eggplant',220],['zucchini',200],['capsicum',160],['pita',140],['oil',15],['lemon',60],['paprika',3]],
 ['Preheat oven to 200°C. Drain firm tofu; slice eggplant, zucchini and red capsicum.','Toss vegetables and tofu with measured olive oil and paprika, roast on a tray 25–30 minutes until tender and hot.','Serve in bowls with lemon and warmed wholemeal pita.'],
 ['烤箱预热200°C，老豆腐沥干，茄子西葫芦红甜椒切配。','豆腐蔬菜拌定量橄榄油甜椒粉，烤25–30分钟至软熟充分加热。','分碗搭配柠檬及全麦皮塔饼。']);
meal('p3-australian-salmon-tray','Salmon & sweet potato tray bake','三文鱼红薯烤盘','Australian',40,L,[['salmon',300],['sweetpotato',300],['broccoli',240],['oil',15],['lemon',60],['pepper',1]],
 ['Preheat oven to 200°C. Peel orange sweet potato and cube; wash broccoli and cut into florets.','Toss sweet potato in half the olive oil and roast 15 minutes. Add broccoli and Atlantic salmon fillets, then remaining oil.','Roast until vegetables are tender and salmon reaches 63°C in the thickest part on a clean thermometer; season with pepper and lemon flesh/juice.'],
 ['烤箱预热200°C，橙心红薯去皮切块，西兰花洗净掰小朵。','红薯拌一半橄榄油烤15分钟，加西兰花和大西洋三文鱼片及剩余油。','烤至蔬菜软熟、三文鱼最厚处用洁净温度计确认达到63°C，加胡椒和柠檬。']);
meal('p3-australian-chicken-quinoa','Chicken & quinoa lunch bowl','鸡胸藜麦午餐碗','Australian',35,L,[['chicken',300],['quinoa',140],['broccoli',220],['carrot',150],['oil',15],['lemon',60],['pepper',1]],
 ['Rinse and cook dry quinoa. Peel and slice carrot and cut broccoli into florets.','Steam vegetables until tender. Pan-cook skinless chicken breast in measured olive oil with pepper until internal temperature reaches 75°C.','Slice chicken and assemble over quinoa and vegetables. Dress with lemon flesh/juice.'],
 ['干藜麦冲洗煮熟，胡萝卜去皮切片，西兰花掰小朵。','蔬菜蒸软熟，去皮鸡胸加定量橄榄油胡椒煎至中心75°C。','鸡胸切片，搭配藜麦和蔬菜，拌柠檬果肉汁。']);
meal('p3-beef-mushroom-rice','Lean beef and mushroom rice','瘦牛肉蘑菇饭','Australian',30,L,[['leanmince',260],['rice',140],['mushroom',200],['carrot',150],['onion',120],['canola',12],['soy',15]],
 ['Cook rice. Peel and dice carrot; slice onion and mushrooms.','Use measured canola oil to sauté onion and cook lean beef mince, breaking it apart until fully cooked (75°C throughout).','Add mushrooms and carrot, cook until tender; add soy and water as needed. Serve over rice.'],
 ['煮米饭，胡萝卜去皮切丁，洋葱蘑菇切片。','定量油炒洋葱后炒散低脂牛肉末，完全熟透至中心75°C。','加蘑菇胡萝卜炒软，定量酱油和适量水调汁，配饭。']);
meal('p3-spanish-potato-egg','Spanish-style potato and capsicum eggs','西班牙风味土豆甜椒煎蛋','Spanish',30,L,[['potato',320],['capsicum',160],['egg',180],['onion',100],['oil',15],['pita',100]],
 ['Peel and thinly slice potato; slice red capsicum and onion. Beat shell-free measured eggs.','Cook potato, capsicum and onion gently in olive oil with a splash of water until tender.','Pour in eggs and cover over low heat until set throughout. Divide and serve with wholemeal pita.'],
 ['土豆去皮薄切，红甜椒洋葱切丝，去壳称重鸡蛋打散。','橄榄油加少水小火炒土豆甜椒洋葱至软熟。','倒入蛋液加盖小火至完全凝固，分份配全麦皮塔饼。']);
meal('p3-portuguese-tuna-potato','Portuguese-inspired tuna potato salad','葡式风味金枪鱼土豆沙拉','Portuguese',30,L,[['tuna',180],['potato',350],['greenbeans',180],['redonion',50],['lemon',60],['oil',15],['parsley',20]],
 ['Peel and cube potato; wash and trim green beans. Boil potatoes and steam beans until tender.','Drain canned tuna in brine and slice red onion. Allow vegetables to cool briefly.','Combine all ingredients with parsley, lemon flesh/juice and olive oil. Serve promptly or refrigerate.'],
 ['土豆去皮切块，四季豆洗净去筋；土豆煮熟，四季豆蒸软。','盐水金枪鱼罐头沥干，红洋葱切片，蔬菜稍放凉。','与欧芹柠檬果肉汁橄榄油拌匀，及时食用或冷藏。']);
meal('p3-filipino-chicken','Filipino-inspired soy ginger chicken','菲式风味酱油姜鸡胸','Filipino',35,L,[['chicken',300],['rice',140],['cabbage',220],['ginger',15],['garlic',10],['soy',15],['canola',12],['lemon',50]],
 ['Cook white rice. Dice skinless chicken breast and separately shred washed cabbage.','Sauté ginger and garlic in measured canola oil, add chicken and soy; simmer with water until chicken reaches 75°C internally.','Add cabbage and heat until tender. Finish with lemon flesh/juice and serve with rice.'],
 ['煮白米饭，去皮鸡胸切丁，卷心菜另洗净切丝。','定量油炒姜蒜，加入鸡肉酱油和水煮至中心75°C。','加卷心菜煮软，柠檬调味后配饭。']);
meal('p3-lebanese-chickpea-pita','Lebanese-inspired chickpea & yoghurt pita','黎巴嫩风味鹰嘴豆酸奶饼','Lebanese-inspired',20,L,[['chickpeas',300],['pita',160],['yogurt',180],['cucumber',180],['lemon',60],['garlic',8],['parsley',20],['oil',12]],
 ['Rinse and drain canned chickpeas. Heat with minced garlic in measured oil until hot.','Dice washed cucumber, chop parsley and mix with plain yoghurt and lemon flesh/juice.','Warm wholemeal pita pockets, fill with chickpeas and spoon over cucumber yoghurt.'],
 ['鹰嘴豆罐头冲洗沥干，与蒜末和定量油加热。','黄瓜洗净切丁，欧芹切碎，加原味酸奶柠檬果肉汁拌匀。','全麦皮塔饼加热切开，填鹰嘴豆并加黄瓜酸奶。']);
meal('p3-peruvian-quinoa','Peruvian-inspired quinoa corn bowl','秘鲁风味藜麦玉米碗','Peruvian',30,L,[['quinoa',140],['corn',160],['chickpeas',200],['tomato',180],['avocado',140],['lemon',60],['oil',10]],
 ['Rinse and cook quinoa. Drain canned corn and canned chickpeas.','Dice washed tomato and weigh avocado flesh after discarding skin and stone.','Toss warm quinoa and legumes with vegetables, lemon flesh/juice and measured olive oil.'],
 ['藜麦洗净煮熟，玉米和鹰嘴豆罐头沥干。','番茄洗净切丁，牛油果去皮核称取果肉。','温藜麦豆类与蔬菜柠檬果肉汁定量橄榄油拌匀。']);
meal('p3-moroccan-pumpkin','Moroccan-inspired pumpkin chickpea stew','摩洛哥风味南瓜鹰嘴豆炖锅','Moroccan',35,L,[['pumpkin',400],['chickpeas',300],['tomato',250],['onion',100],['paprika',4],['oil',12],['pita',140]],
 ['Peel and deseed pumpkin, dice with tomatoes and onion. Drain canned chickpeas.','Sauté onion and paprika in measured oil, add pumpkin, tomatoes and some water. Simmer until pumpkin softens.','Stir through chickpeas and simmer until hot. Serve with warmed wholemeal pita.'],
 ['南瓜去皮去籽，与番茄洋葱切丁，鹰嘴豆罐头沥干。','定量油炒洋葱甜椒粉，加入南瓜番茄适量水煮软。','放入鹰嘴豆充分煮热，搭配全麦皮塔饼。']);
meal('p3-brazil-rice-bean','Brazilian-inspired chickpea rice and greens','巴西风味鹰嘴豆青菜饭','Brazilian',30,L,[['rice',140],['chickpeas',300],['spinach',200],['onion',100],['garlic',10],['canola',12],['lemon',50]],
 ['Cook rice. Rinse and drain canned chickpeas, wash spinach and slice onion.','Sauté onion and garlic in measured oil, add chickpeas and a little water until piping hot.','Stir through spinach until wilted. Serve over rice with lemon flesh/juice.'],
 ['煮米饭，鹰嘴豆罐头冲洗沥干，菠菜洗净洋葱切片。','定量油炒洋葱蒜，加鹰嘴豆少量水煮透。','放菠菜炒至熟软，配米饭和柠檬。']);
export const reviewedRecipes=definitions.map(d=>d.recipe);
const lookup=new Map(definitions.map(d=>[d.recipe.id,d]));
// Only the exact built-in recipe content can inherit reviewed data, including
// custom recipes with a colliding identifier. No automatic mapping by image or name.
export function reviewedDefinition(recipe:Recipe):Definition|undefined{
 const d=lookup.get(recipe.id);return d&&JSON.stringify(recipe)===JSON.stringify(d.recipe)?d:undefined;
}
export const reviewedRecipeCount=definitions.length;
