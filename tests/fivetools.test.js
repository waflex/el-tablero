import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeBookIndex,normalizeFiveToolsCreature,filterFiveTools,getFiveToolsBooks,getFiveToolsCreatures} from '../src/services/fivetools.js'
import {creatureXP,summarize} from '../src/ui/encounter.js'
import {getTokenImages} from '../src/ui/tokens.js'

const fixture={name:'Example Guardian',source:'XMM',page:12,size:['L'],type:{type:'construct'},cr:{cr:'1/4',lair:'1'},ac:[{ac:14},17],hp:{average:20},speed:{walk:25,fly:{number:40,condition:'(hover)'},canHover:true},str:14,dex:9,con:12,int:10,wis:11,cha:8,trait:[{name:'Placeholder',entries:['Text should not be copied.']}]}
test('normalizes external mechanics and source without book text',()=>{
 const m=normalizeFiveToolsCreature(fixture)
 assert.equal(m.slug,'5etools:XMM:example guardian')
 assert.equal(m.tipo,'Constructo');assert.equal(m.tamaño,'Grande')
 assert.equal(m.cr,'1/4');assert.equal(m.hp,20);assert.equal(m.ca,14)
 assert.equal(creatureXP(m),50);assert.equal(m.velocidad,'25 ft., fly 40 ft.')
 assert.equal(m.source_page,12);assert.equal(m.source_url,'https://5e.tools/bestiary.html#example%20guardian_xmm')
 assert.equal(m.encounter_ready,true);assert.equal(m.accionesEspeciales[0].name,'Placeholder');assert.equal(m.accionesEspeciales[0].mechanics.hit.length,0)
 assert(!JSON.stringify(m).includes('Text should not be copied'))
 assert.equal(getTokenImages(m).length,1);assert(getTokenImages(m)[0].includes('/XMM/Example%20Guardian.webp'))
 const summary=summarize([{...m,quantity:2}],{edition:'2024',players:4,level:3,difficulty:2});assert.equal(summary.used,100)
})
test('keeps duplicate names from different sources distinct, special stats reference-only',()=>{
 assert.notEqual(normalizeFiveToolsCreature(fixture).slug,normalizeFiveToolsCreature({...fixture,source:'MM'}).slug)
 assert.equal(normalizeFiveToolsCreature({...fixture,cr:'Unknown',hp:{special:'variable'}}).encounter_ready,false)
 assert.equal(normalizeFiveToolsCreature({...fixture,source:'../x'}),null)
})
test('index validates filenames and pagination filters locally',()=>{
 assert.deepEqual(normalizeBookIndex({XMM:'bestiary-xmm.json',MM:'bestiary-mm.json',BAD:'../secret.json'}).map(x=>x.code),['MM','XMM'])
 const rows=Array.from({length:30},(_,i)=>normalizeFiveToolsCreature({...fixture,name:'Example '+i}))
 assert.equal(filterFiveTools(rows,{page:2,limit:24}).rows.length,6)
 assert.equal(filterFiveTools(rows,{query:'EXAMPLE 2'}).count,11)
})
test('loads only selected book and reuses normalized data during search',async t=>{
 const requests=[]
 t.mock.method(globalThis,'fetch',async url=>{
  requests.push(url);return {ok:true,json:async()=>url.endsWith('/index.json')?{XMM:'bestiary-xmm.json',MM:'bestiary-mm.json'}:{monster:[fixture]}}
 })
 assert.equal((await getFiveToolsBooks()).length,2)
 assert.equal((await getFiveToolsCreatures({book:'XMM',query:'guardian'})).count,1)
 assert.equal((await getFiveToolsCreatures({book:'XMM',query:'different'})).count,0)
 assert.equal(requests.length,2)
 assert(requests[1].endsWith('/bestiary-xmm.json'))
 await assert.rejects(getFiveToolsCreatures({book:'INVALID'}),/libro válido/)
})
