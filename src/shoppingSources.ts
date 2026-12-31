// Reviewed public entry pages, not live data feeds or partner integrations.
// All links open locally in the user's browser; no automatic HTTP requests
// or transmission of SpoonHop's shopping list, location or purchase history.
export const supermarketCatalogues=[
 {name:'Woolworths',url:'https://www.woolworths.com.au/',en:'Store and specials',zh:'超市与优惠'},
 {name:'Coles',url:'https://www.coles.com.au/catalogues',en:'Weekly catalogues',zh:'每周目录'},
 {name:'ALDI',url:'https://catalogues.aldi.com.au/',en:'Local catalogues',zh:'当地目录'},
 {name:'IGA',url:'https://www.iga.com.au/catalogue/',en:'Local catalogue',zh:'当地目录'},
] as const;
export const thirdPartyShopping=[
 {name:'Shopfully',url:'https://www.shopfully.com.au/',en:'Retail catalogues',zh:'零售优惠目录'},
 {name:'Szumark',url:'https://szumark.com.au/',en:'Price comparison app',zh:'价格比较应用'},
 {name:'Save On Groceries',url:'https://www.saveongroceries.com.au/',en:'Comparison service · registration required',zh:'价格比较服务 · 需注册'},
] as const;
