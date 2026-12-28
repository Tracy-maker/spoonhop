import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/model.ts'
import {readCloud,writeCloud} from '../src/sync.ts'
import {lookupBarcode} from '../src/publicLookup.ts'
import {lookupPrices} from '../src/prices.ts'
test('public demo disables cloud reads and writes',async()=>{
 await assert.rejects(readCloud(),/public demo/)
 await assert.rejects(writeCloud(initial(),0),/public demo/)
})
test('public demo disables live provider lookup',async()=>{
 await assert.rejects(lookupBarcode('1234567890123'),/public demo/)
 await assert.rejects(lookupPrices('tomato','AU','AUD'),/public demo/)
})
