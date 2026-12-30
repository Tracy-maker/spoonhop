import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestedCheckDate} from '../src/storage.ts';
import {soon,overdue,type Batch} from '../src/model.ts';
test('suggested check date follows purchase, never exceeds actual label and does not invent dates for unknowns',()=>{assert.equal(suggestedCheckDate('chicken','Fridge','2026-12-26')?.date,'2026-12-27');assert.equal(suggestedCheckDate('carrot','Fridge','2026-12-26','2026-12-27')?.date,'2026-12-27');assert.equal(suggestedCheckDate('unknown','Fridge','2026-12-26'),null);assert.equal(suggestedCheckDate('chicken','Freezer','2026-12-26')?.date,'2026-12-27')});
test('overdue best-before and reminders remain visible, expired use-by is separate',()=>{const b={label:'Best before',date:'2026-12-24',reminder:''} as Batch;assert(soon(b,'2026-12-26'));assert(overdue(b,'2026-12-26'));assert(!soon({...b,label:'Use by'},'2026-12-26'));assert(soon({...b,date:'2026-12-29'},'2026-12-26'));assert(!soon({...b,date:'2026-12-30'},'2026-12-26'))});
