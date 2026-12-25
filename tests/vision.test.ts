import test from 'node:test';
import assert from 'node:assert/strict';
import {foodSuggestions} from '../src/vision.ts';
test('only supported high-confidence foods are suggested and no prices invented',()=>{const f=foodSuggestions([{class:'carrot',score:.8,bbox:[]},{class:'carrot',score:.7,bbox:[]},{class:'person',score:.99,bbox:[]},{class:'apple',score:.4,bbox:[]}]);assert.deepEqual(f,[{name:'carrot',quantity:2,confidence:.7}])})
