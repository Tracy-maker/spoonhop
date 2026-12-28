import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recipes} from '../src/recipes.ts';
import {cookbookGroups,matchesCuisine} from '../src/cookbook.ts';
test('cookbook cuisine categories reflect all bundled recipes without changing recipe identity',()=>{
 const groups=new Map(cookbookGroups(recipes));assert.equal([...groups.values()].reduce((a,b)=>a+b,0),recipes.length);
 assert.equal(groups.get('Chinese'),recipes.filter(r=>r.region.startsWith('Chinese')).length);
 assert.equal(groups.get('Italian'),recipes.filter(r=>r.region.startsWith('Italian')).length);
 assert.equal(recipes.filter(r=>matchesCuisine(r,'group:Any cuisine')).length,groups.get('Any cuisine'));
 assert(recipes.every(r=>matchesCuisine(r,'Any cuisine')));
});
