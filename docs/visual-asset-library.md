> Current brand and review gate: [UI/UX Design System](ui-ux-design-system.md). Use the exact palette; preserve natural food colors and only reviewed semi-realistic illustrations.

# SpoonHop unified illustration library — pending generation

User approved 26 Dec 2026, 11:46 AEDT. Default photography retired. Current assets approved: 0. Do not publish unreviewed art. User photographs and receipts are separate from defaults.

## Style rules
- Mature semi-realistic food illustrations, real texture, volume and natural warm light, clean appetizing colors. No eyes/mouths, cartoon faces or simplistic geometry.
- Ingredients: isolated cutouts with transparent background, standardized proportions, reused by exact canonical ingredient across Fridge, shopping and recipe requirements. Unknown names use a compact text-only row; never draw a similar-looking random ingredient.
- Dishes: consistent 4:3 dish composition, accurate respective recipe ingredients and preparation. No stock photo substitution. Match exact recipe ID.
- Scene art: stage backgrounds without falsely populated inventory; interactive components represent the true batch state. Process art only for matching instructions. Food Passport stamps remain based on recorded cooking.
- WebP, sensible size, transparent only when needed; lazy load, original illustration source and reviewed status in src/visualAssets.ts. Keep a natural text-only fallback, no blank placeholders. No external traffic or image model at runtime. No paid generator/card.
- Generate candidates in batches within free allowance; user reviews before registering and applying. Retain original prior photographs in repository history/credits, omit from production artifacts.

## Counts
- ingredients: 70
- dishes: 50
- scenes: 9
- processes: 14
- total: 143

## Ingredients (70)
- P0 · egg → /art/ingredients/egg.webp
- P0 · apple → /art/ingredients/apple.webp
- P0 · banana → /art/ingredients/banana.webp
- P0 · milk → /art/ingredients/milk.webp
- P0 · tomato → /art/ingredients/tomato.webp
- P0 · zucchini → /art/ingredients/zucchini.webp
- P0 · eggplant → /art/ingredients/eggplant.webp
- P0 · broccoli → /art/ingredients/broccoli.webp
- P0 · carrot → /art/ingredients/carrot.webp
- P0 · potato → /art/ingredients/potato.webp
- P0 · onion → /art/ingredients/onion.webp
- P0 · garlic → /art/ingredients/garlic.webp
- P0 · rice → /art/ingredients/rice.webp
- P0 · bread → /art/ingredients/bread.webp
- P0 · chicken → /art/ingredients/chicken.webp
- P0 · beef → /art/ingredients/beef.webp
- P0 · pork → /art/ingredients/pork.webp
- P0 · fish → /art/ingredients/fish.webp
- P0 · salmon → /art/ingredients/salmon.webp
- P0 · prawn → /art/ingredients/prawn.webp
- P0 · shrimp → /art/ingredients/shrimp.webp
- P0 · tofu → /art/ingredients/tofu.webp
- P0 · cheese → /art/ingredients/cheese.webp
- P0 · yogurt → /art/ingredients/yogurt.webp
- P0 · orange → /art/ingredients/orange.webp
- P0 · spinach → /art/ingredients/spinach.webp
- P0 · cucumber → /art/ingredients/cucumber.webp
- P0 · mushroom → /art/ingredients/mushroom.webp
- P0 · lemon → /art/ingredients/lemon.webp
- P0 · olive oil → /art/ingredients/olive-oil.webp
- P1 · salt → /art/ingredients/salt.webp
- P1 · pepper → /art/ingredients/pepper.webp
- P1 · soy sauce → /art/ingredients/soy-sauce.webp
- P1 · flour → /art/ingredients/flour.webp
- P1 · sugar → /art/ingredients/sugar.webp
- P1 · cooking oil → /art/ingredients/cooking-oil.webp
- P1 · butter → /art/ingredients/butter.webp
- P1 · strawberry → /art/ingredients/strawberry.webp
- P1 · grape → /art/ingredients/grape.webp
- P1 · pear → /art/ingredients/pear.webp
- P1 · avocado → /art/ingredients/avocado.webp
- P1 · watermelon → /art/ingredients/watermelon.webp
- P1 · lettuce → /art/ingredients/lettuce.webp
- P1 · cabbage → /art/ingredients/cabbage.webp
- P1 · cauliflower → /art/ingredients/cauliflower.webp
- P1 · capsicum → /art/ingredients/capsicum.webp
- P1 · chili → /art/ingredients/chili.webp
- P1 · ginger → /art/ingredients/ginger.webp
- P1 · corn → /art/ingredients/corn.webp
- P1 · seafood → /art/ingredients/seafood.webp
- P1 · spice → /art/ingredients/spice.webp
- P1 · rice paper → /art/ingredients/rice-paper.webp
- P1 · lentils → /art/ingredients/lentils.webp
- P1 · pasta → /art/ingredients/pasta.webp
- P1 · tortilla → /art/ingredients/tortilla.webp
- P1 · beans → /art/ingredients/beans.webp
- P1 · bell pepper → /art/ingredients/bell-pepper.webp
- P1 · kale → /art/ingredients/kale.webp
- P1 · seaweed → /art/ingredients/seaweed.webp
- P1 · chickpeas → /art/ingredients/chickpeas.webp
- P1 · flatbread → /art/ingredients/flatbread.webp
- P1 · oats → /art/ingredients/oats.webp
- P1 · noodles → /art/ingredients/noodles.webp
- P1 · scallion → /art/ingredients/scallion.webp
- P1 · bok choy → /art/ingredients/bok-choy.webp
- P1 · millet → /art/ingredients/millet.webp
- P1 · pumpkin → /art/ingredients/pumpkin.webp
- P1 · rice vermicelli → /art/ingredients/rice-vermicelli.webp
- P1 · red lentils → /art/ingredients/red-lentils.webp
- P1 · parsley → /art/ingredients/parsley.webp

## Dishes (50)
- P0 · ch-egg | 番茄炒蛋 · Tomato & egg | tomato, egg
- P1 · ch-potato | 酸辣土豆丝 · Hot & sour potato | potato, garlic
- P1 · ch-steamed | 清蒸鱼 · Steamed fish | fish, ginger
- P1 · ch-stew | 鸡肉炖土豆 · Chicken & potato stew | chicken, potato, onion
- P0 · jp | 親子丼 · Oyakodon | chicken, egg, onion, rice
- P0 · kr | 비빔밥 · Vegetable bibimbap | rice, carrot, spinach, egg
- P0 · th | ข้าวผัด · Thai fried rice | rice, egg, carrot
- P1 · vn | Gỏi cuốn · Fresh summer rolls | rice paper, carrot, cucumber, tofu
- P0 · in | Aloo gobi · Potato & cauliflower | potato, cauliflower, onion
- P1 · me | Mujaddara · Lentil rice | lentils, rice, onion
- P1 · it | Pasta al pomodoro | pasta, tomato, garlic
- P0 · fr | Ratatouille | eggplant, zucchini, tomato, onion
- P0 · de | Kartoffelpuffer · Potato pancakes | potato, egg, onion
- P1 · mx | Bean & pepper tacos | tortilla, beans, bell pepper, onion
- P1 · br | Arroz com feijão · Rice & beans | rice, beans, onion
- P0 · eg | Shakshuka-inspired eggs | tomato, egg, onion
- P1 · ea | Sukuma wiki-inspired greens | kale, onion, tomato
- P1 · global | Easy vegetable stir-fry | broccoli, carrot, onion
- P0 · cn-tofu | 家常豆腐 · Homestyle tofu | tofu, bell pepper, garlic
- P1 · jp-rice | おにぎり · Rice balls | rice, seaweed
- P1 · gr | Greek-style chickpea salad | chickpeas, tomato, cucumber
- P1 · tr | Mercimek-inspired lentil soup | lentils, carrot, onion
- P1 · mor | Moroccan-style chickpea stew | chickpeas, tomato, carrot, onion
- P1 · au | Roast vegetable toast | bread, zucchini, tomato
- P1 · us | Grilled cheese sandwich | bread, cheese
- P1 · it-pizza | Quick vegetable flatbread pizza | flatbread, tomato, cheese, bell pepper
- P1 · fruit | Fresh fruit salad | apple, banana, orange
- P1 · banana | Banana oat pancakes | banana, egg, oats
- P1 · global-omelet | Simple veggie omelette | egg, onion, mushroom
- P1 · cn-cabbage | 醋溜白菜 · Vinegar cabbage | cabbage, garlic
- P1 · cn-yu | 葱油拌面 · Scallion noodles | noodles, scallion
- P1 · cn-mushroom | 香菇青菜 · Mushroom greens | mushroom, bok choy, garlic
- P1 · cn-congee | 小米粥 · Millet porridge | millet, pumpkin
- P1 · jp-miso | Miso-inspired tofu soup | tofu, seaweed, scallion
- P1 · kr-potato | Gamja-bokkeum · Stir-fried potato | potato, carrot, onion
- P1 · id | Indonesian-inspired nasi goreng | rice, egg, carrot, garlic
- P0 · sg | Singapore-style vegetable bee hoon | rice vermicelli, cabbage, carrot, egg
- P1 · in-dal | Simple masoor dal | red lentils, tomato, onion
- P1 · es | Tortilla española-inspired omelette | potato, egg, onion
- P1 · pt | Portuguese-inspired chickpea salad | chickpeas, tomato, onion
- P1 · lb | Lemon chickpea and parsley bowl | chickpeas, parsley, cucumber, lemon
- P1 · et | Ethiopian-inspired lentil stew | red lentils, onion, tomato
- P1 · pe | Peruvian-inspired potato and corn bowl | potato, corn, lemon
- P1 · au-eggs | Avocado and egg toast | avocado, egg, bread
- P1 · ph-ginisang | Ginisang pechay · Sautéed bok choy | bok choy, garlic, onion
- P1 · ng-beans | Nigerian-inspired tomato bean stew | beans, tomato, onion
- P1 · jm-cabbage | Jamaican-inspired steamed cabbage | cabbage, carrot, onion
- P1 · cn-pepper | 青椒炒鸡蛋 · Pepper and egg | bell pepper, egg
- P1 · jp-tofu | Yaki tofu · Pan-fried tofu | tofu, scallion
- P1 · de-soup | Kartoffelsuppe-inspired potato soup | potato, carrot, onion

## Scenes
- P0 · fridge-interior
- P0 · freezer-interior
- P0 · pantry-cabinet
- P2 · kitchen-counter
- P2 · dining-table
- P2 · kitchen-utensils
- P2 · food-passport-cover
- P2 · kitchen-story
- P2 · shopping-basket

## Cooking processes
- wash-produce
- chop-vegetables
- slice-ingredients
- mix-ingredients
- beat-eggs
- prepare-dough
- saute-vegetables
- pan-fry
- steam
- boil
- simmer
- bake
- roast
- plate-dish

## Household food catalogue extension
Additional generic food assets cover frozen and prepared staples, dairy, snacks, cans, preserved foods, bread, beverages, oils, seasonings, dry goods and plant-based foods. They are **pending review**, not default placeholders. A generic drawing of dumplings may serve explicitly recognized dumpling names (including Chinese aliases); do not replace unknown branded products with unrelated photos or illustrations. Tomato & Porcelain brand direction, natural food colors, warm consistent light; no separate asset per SKU, store or country. Product names and user images are independent from decorative assets.
