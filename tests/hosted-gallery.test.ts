import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recipes} from '../src/recipes.ts';
import {ingredientIllustration,recipeDishIllustration} from '../src/visualAssets.ts';
import {hostedCatalogueUrl} from '../src/catalogueArt.ts';

test('activated gallery has complete exact recipe and ingredient mappings with immutable URLs',()=>{
 const registry=JSON.parse(readFileSync('src/catalogue-art-registry.json','utf8'));if(!registry.origin){assert.equal(Object.keys(registry.assets).length,0);assert.equal(Object.keys(registry.recipes).length,0);return;}
 const manifest=JSON.parse(readFileSync('docs/au-catalogue-artwork.json','utf8'));
 assert.equal(Object.keys(registry.assets).length,369);assert.equal(Object.keys(registry.recipes).length,142);
 assert.equal(manifest.entries.length,401);assert.equal(recipes.length,150);
 for(const item of manifest.entries)assert(ingredientIllustration(item.name),item.name);
 for(const recipe of recipes){const art=recipeDishIllustration(recipe);assert(art,recipe.id);if(registry.recipes[recipe.id]){assert.equal(hostedCatalogueUrl(art.path),registry.origin+'/'+registry.recipes[recipe.id].key);}}
 for(const image of [...Object.values(registry.assets),...Object.values(registry.recipes)] as {key:string}[]){assert.equal(hostedCatalogueUrl('/catalogue-art/'+image.key),registry.origin+'/'+image.key);assert.equal(hostedCatalogueUrl('/catalogue-art/'+image.key+'?unexpected=1'),undefined);}
});
