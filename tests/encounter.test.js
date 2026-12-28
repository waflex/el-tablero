import test from 'node:test'
import assert from 'node:assert/strict'
import {crNumber,formatCR,creatureXP,budgetFor,summarize,pickEncounter,multiplier2014} from '../src/ui/encounter.js'
const params={edition:'2024',players:4,level:5,difficulty:2,monsterCount:5}
test('decimal CR and canonical fraction keep correct XP',()=>{assert.equal(crNumber('1/4'),.25);assert.equal(formatCR(.25),'1/4');assert.equal(creatureXP({cr:.25}),50);assert.equal(creatureXP({cr:0,experience_points:0}),0)})
test('2024 budget uses actual creature quantities',()=>{assert.equal(budgetFor(params),3000);assert.deepEqual(summarize([{cr:5,quantity:1},{cr:2,quantity:2},{cr:.25,quantity:2}],params),{count:5,xp:2800,used:2800,budget:3000,multiplier:1,remaining:200})})
test('2014 multiplier respects party size and creature count',()=>{assert.equal(multiplier2014(1,7),.5);assert.equal(multiplier2014(3,4),2);assert.equal(multiplier2014(3,2),2.5);assert.equal(summarize([{cr:.5,quantity:2}],{...params,edition:'2014'}).used,300)})
test('provisional picker never exceeds budget and combines duplicate IDs',()=>{const catalog=[{slug:'a',experience_points:450},{slug:'b',experience_points:700},{slug:'c',experience_points:1800}];for(const edition of ['2014','2024']){const p={...params,edition};const rows=pickEncounter(catalog,p,()=>0);assert(summarize(rows,p).used<=budgetFor(p));assert.equal(new Set(rows.map(r=>r.slug)).size,rows.length)}})
