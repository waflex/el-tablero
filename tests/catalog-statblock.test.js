import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeFiveToolsCreature} from '../src/services/fivetools.js'
import {summarizeTaggedAction} from '../src/services/fivetools-statblock.js'
import {getEncounterCatalog,selectedBooks} from '../src/services/encounter-catalog.js'
import {pickEncounter,summarize,validateEncounterSelection} from '../src/ui/encounter.js'
const params={edition:'2024',players:4,level:5,difficulty:2,monsterCount:5,theme:'forest'}
function row(source,name,cr='2'){return normalizeFiveToolsCreature({name,source,cr,size:['M'],type:'beast',ac:[13],hp:{average:28,formula:'4d8 + 10'},speed:{walk:30},str:12,dex:14,con:11,int:5,wis:12,cha:6,environment:['forest']})}
test('action parser uses factual tags without full action text',()=>{
 const a=summarizeTaggedAction({name:'Test Ray {@recharge 5}',entries:['{@atkr r} {@hit 6}, range 60/120 ft. A made-up narrative. {@damage 2d6 + 3} fire damage. {@dc 14} Dexterity saving throw. {@condition prone}.']})
 assert.equal(a.name,'Test Ray 5');assert.deepEqual(a.mechanics.hit,['6']);assert.deepEqual(a.mechanics.damage,['2d6 + 3']);assert.deepEqual(a.mechanics.damageTypes,['fire']);assert.deepEqual(a.mechanics.ranges,['60/120']);assert.deepEqual(a.mechanics.savingThrows,['DES']);assert.equal(a.mechanics.recharge,'5');assert(!a.desc.includes('made-up narrative'))
})
test('statblock normalizes resistances, saves, spellcasting, and bonus/reaction actions',()=>{
 const m=normalizeFiveToolsCreature({name:'Sample',source:'XMM',size:['M'],type:'fey',cr:'2',ac:[13],hp:{average:20,formula:'4d8+2'},speed:{walk:30},save:{dex:'+4'},skill:{stealth:'+6'},resist:['fire',{resist:['slashing'],cond:true,note:'not copied'}],immune:['cold'],conditionImmune:['frightened'],senses:['Darkvision 60 ft.'],languages:['Common'],passive:14,alignment:['N','G'],bonus:[{name:'Quick Step',entries:['{@dice 1d6}']}],reaction:[{name:'Parry'}],legendary:[{name:'Test'}],spellcasting:[{name:'Spellcasting',ability:'wis',will:['{@spell light|XPHB}'],daily:{'1e':['{@spell misty step|XPHB}']},headerEntries:['{@dc 13}']}]})
 assert.deepEqual(m.mechanics.saves,[{name:'DES',value:4}]);assert.equal(m.mechanics.skills[0].value,6);assert.deepEqual(m.mechanics.resistances,[{types:['fire']},{types:['slashing'],conditional:true}])
 assert.equal(m.mechanics.bonusActions[0].name,'Quick Step');assert.equal(m.mechanics.reactions[0].name,'Parry');assert.equal(m.mechanics.legendaryActions[0].name,'Test')
 assert.equal(m.mechanics.spellcasting[0].groups[0].spells[0],'light');assert.equal(m.mechanics.spellcasting[0].dc[0],'13')
 assert.equal(m.mechanics.proficiency,2);assert.equal(m.alineacion,'Neutral Bueno');assert(!JSON.stringify(m).includes('not copied'))
})
test('generator uses selected external books only and no Open5e for external mode',async()=>{
 const calls=[]
 const ext={...params,catalog:'5etools',books:['XMM','MPMM']}
 const pool=await getEncounterCatalog(ext,{getOpen:async()=>{throw new Error('Unexpected Open5e')},getBook:async book=>{calls.push(book);return [row(book,book+' Guardian'),row('FTD','Unselected'),row(book,'Too strong','30')]}})
 assert.deepEqual(calls,ext.books);assert.equal(pool.length,2);assert(pool.every(m=>ext.books.includes(m.source_code)))
 const result=pickEncounter(pool,ext,()=>0)
 assert.equal(summarize(result,ext).count,5);assert(result.every(m=>m.source_code==='XMM'||m.source_code==='MPMM'));assert(summarize(result,ext).used<=summarize(result,ext).budget)
})
test('mixed mode queries SRD and selected books; default preserves edition',async()=>{
 const p={...params,catalog:'mixed',edition:'2014',books:['MM']}
 let pages=0
 const rows=await getEncounterCatalog(p,{getOpen:async opts=>{pages++;return {rows:[{slug:'srd-'+opts.page,nombre:'Test',cr:'1'}],next:opts.page===1}},getBook:async book=>[row(book,'Guardian')]})
 assert.equal(pages,2);assert.equal(rows.length,3);assert.deepEqual(selectedBooks({edition:'2014'}),['MM'])
})
test('future AI output cannot invent a monster, exceed XP or change stats',()=>{
 const a=row('XMM','A'),b=row('MPMM','B')
 const selected=validateEncounterSelection([{id:a.slug,quantity:3,hp:999},{id:b.slug,quantity:2}], [a,b],params)
 assert.equal(selected[0].hp,a.hp);assert.equal(summarize(selected,params).count,5)
 assert.throws(()=>validateEncounterSelection([{id:'invented',quantity:5}],[a,b],params),/fuera del catálogo/)
 assert.throws(()=>validateEncounterSelection([{id:a.slug,quantity:1}],[a,b],params),/cantidad/)
 assert.throws(()=>validateEncounterSelection([{id:row('XMM','Boss','9').slug,quantity:5}],[row('XMM','Boss','9')],params),/presupuesto/)
})
