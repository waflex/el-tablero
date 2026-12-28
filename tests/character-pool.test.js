import test from 'node:test'
import assert from 'node:assert/strict'
import {CLASS_OPTIONS,buildCharacterPool,defaultModifiers,mergePool,proficiency,inferClass} from '../src/data/character-pool.js'
import {customActions,parseDice} from '../src/ui/combat-actions.js'
import {createCombat,startCombat,activeToken,moveToken,resolveAction,nextTurn,canUseAction,resourceRemaining} from '../src/ui/combat-engine.js'
test('all twelve classes provide viable multiple editable actions at levels 1/5/17',()=>{
 for(const c of CLASS_OPTIONS)for(const level of [1,5,17]){
  const p=buildCharacterPool({classId:c.id,subclass:c.subclasses[0],level,modifiers:defaultModifiers(c.id)})
  const actions=customActions({actions:p.actions,resources:p.resources})
  assert(actions.length>=3,c.id+' '+level)
  assert.equal(actions.length,p.actions.length)
  assert(actions.some(a=>a.kind==='attack'||a.kind==='save'))
  assert(actions.some(a=>a.kind==='guard'))
  for(const a of actions)if(a.resource)assert(a.resourceMax>0,c.id+' resource')
 }
 assert.equal(proficiency(17),6);assert.equal(inferClass('Clériga'),'cleric');assert.equal(inferClass('Mago'),'wizard')
})
test('class level and subclass affect multiattacks, attack criticals and real heal suggestions',()=>{
 const champ=buildCharacterPool({classId:'fighter',subclass:'Campeón',level:11,modifiers:{str:4}})
 assert.equal(champ.actions.find(a=>a.templateId==='longsword').strikes,3)
 assert.equal(champ.actions.find(a=>a.templateId==='longsword').critMin,19)
 const life=buildCharacterPool({classId:'cleric',subclass:'Dominio de la Vida',level:5,modifiers:{wis:4}})
 assert(life.actions.some(a=>a.templateId==='cure-wounds'&&a.dice==='2d8+4'))
 assert(life.actions.some(a=>a.templateId==='preserve-life'&&a.maxHealFraction===.5))
 assert.equal(life.resources.slot1.max,4)
 const celestial=buildCharacterPool({classId:'warlock',subclass:'Celestial',level:5})
 assert(celestial.actions.some(a=>a.templateId==='healing-light'))
 assert.equal(celestial.actions.find(a=>a.templateId==='eldritch-blast').strikes,2)
})
test('adding suggestions preserves custom actions and avoids duplicates, no automatic class claims',()=>{
 let profile={speed:35,actions:[{name:'Homebrew',kind:'attack',dice:'2d6',bonus:7,range:5}],resources:{slot1:{label:'Custom pool',max:1}}}
 const p=buildCharacterPool({classId:'cleric',subclass:'Otro',level:5})
 const merged=mergePool(profile,p)
 assert.equal(merged.actions[0],profile.actions[0]);assert.equal(merged.speed,35);assert.equal(merged.resources.slot1.max,1)
 assert.equal(mergePool(merged,p).actions.length,merged.actions.length)
 assert(p.notes.some(n=>n.includes('personalizada')))
})
const enemy={slug:'dummy',nombre:'Dummy',hp:100,ca:10,dex:10,cr:2,velocidad:'20 ft.',quantity:1,acciones:[]}
function encounter(profile){
 const hero={id:'hero',name:'Hero',hp:30,ac:15,initiative:20,combatProfile:profile}
 const ally={id:'ally',name:'Ally',hp:30,ac:13,initiative:18,combatProfile:{actions:[]}}
 let s=createCombat({members:[hero,ally]},[enemy])
 s=moveToken(s,'hero',4,4).state;s=moveToken(s,'ally',4,5).state;s=moveToken(s,'dummy-0',5,4).state
 s=startCombat(s,()=>0);return {...s,tokens:s.tokens.map(t=>t.side==='ally'?{...t,currentHP:8}:t)}
}
test('shared resources spent by heal and damage; self-heal cannot target another PC',()=>{
 const profile={speed:30,resources:{slot1:{label:'Slot 1',max:1}},actions:[{name:'Cure',kind:'heal',dice:'2d8',range:5,resource:'slot1'},{name:'Ray',kind:'attack',dice:'1d8',bonus:7,range:5,resource:'slot1'},{name:'Self',kind:'heal',dice:'1d10',selfOnly:true,range:0}]}
 let s=encounter(profile)
 assert(canUseAction(s,activeToken(s).combatActions[2],s.tokens.find(t=>t.id==='ally')).includes('inválido'))
 s=resolveAction(s,'custom-0','ally',()=>.999).state
 assert.equal(s.tokens.find(t=>t.id==='ally').currentHP,24)
 assert.equal(resourceRemaining(activeToken(s),activeToken(s).combatActions[1]),0)
 s=nextTurn(nextTurn(nextTurn(s,()=>0),()=>0),()=>0)
 assert.equal(activeToken(s).id,'hero');assert.match(canUseAction(s,activeToken(s).combatActions[1],s.tokens.find(t=>t.side==='enemy')),/agotada/)
})
test('guard is personal and lasts until next own turn; multiple attacks roll independently',()=>{
 const s=encounter({speed:30,actions:[{name:'Guard',kind:'guard',selfOnly:true},{name:'Attack x2',kind:'attack',dice:'1d6+2',bonus:5,range:5,strikes:2}]})
 const guard=resolveAction(s,'custom-0','hero',()=>0).state
 const next=nextTurn(guard,()=>0);assert(next.tokens.find(t=>t.id==='hero').conditions.some(c=>c.type==='guarded'))
 const back=nextTurn(nextTurn(next,()=>0),()=>0);assert(!activeToken(back).conditions.some(c=>c.type==='guarded'))
 const result=resolveAction(s,'custom-1','dummy-0',()=>.5).state
 assert.equal(result.tokens.find(t=>t.side==='enemy').currentHP,88)
 assert(result.log[0].includes('|'))
})
