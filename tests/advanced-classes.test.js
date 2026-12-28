import test from 'node:test'
import assert from 'node:assert/strict'
import {createMember,applyCombatProfile,estimatedHP} from '../src/data/party-state.js'
import {buildCharacterPool} from '../src/data/character-pool.js'
import {createCombat,startCombat,moveToken,resolveAction,activeToken,autoTurn,resourceRemaining,nextTurn} from '../src/ui/combat-engine.js'
import {suggestEncounterCount} from '../src/ui/encounter-advice.js'
const monster={slug:'foe',nombre:'Foe',hp:100,ca:12,dex:10,cr:4,tamaño:'Mediano',tipo:'Humanoide',velocidad:'30 ft.',quantity:1,acciones:[{name:'Claw',attacks:[{to_hit_mod:5,reach:5,damage_die_count:2,damage_die_type:'D8',damage_bonus:3,damage_type:{key:'slashing'}}]}]}
function setup(member,other=null,foe=monster){
 member={...member,initiative:30}
 let s=createCombat({members:other?[member,other]:[member]},[foe])
 s=moveToken(s,member.id,4,4).state
 if(other)s=moveToken(s,other.id,5,5).state
 s=moveToken(s,'foe-0',5,4).state
 return startCombat(s,()=>0)
}
const action=(s,needle)=>activeToken(s).combatActions.find(a=>a.name.includes(needle))
test('Battle Master level nine has 5d8; maneuvers spend once on a hit, push/knockdown actual',()=>{
 const f=createMember({id:'f',name:'Fighter',classId:'fighter',subclass:'Maestro de Batalla',level:9})
 assert.equal(f.combatProfile.resources.superiority.max,5)
 assert.equal(f.combatProfile.actions.find(a=>a.templateId==='maneuver-trip').maneuverDice,'1d8')
 let s=setup(f),a=action(s,'Ataque de derribo')
 assert.equal(resourceRemaining(activeToken(s),a),5)
 let miss=resolveAction(s,a.id,'foe-0',()=>0).state
 assert.equal(resourceRemaining(activeToken(miss),a),5)
 const seq=[.8,.5,.5,0,.8,.5];const hit=resolveAction(s,a.id,'foe-0',()=>seq.shift()??.5).state
 assert.equal(resourceRemaining(activeToken(hit),a),4)
 assert(hit.tokens.find(t=>t.id==='foe-0').conditions.some(c=>c.type==='prone'))
 assert(hit.tokens.find(t=>t.id==='foe-0').currentHP<80)
 const push=resolveAction(s,action(s,'Ataque de empuje').id,'foe-0',()=>.5).state
 assert(push.tokens.find(t=>t.id==='foe-0').x>=5)
})
test('sneak attack level nine only on legal attacks; adjacent ally gives extra 5d6, no ally does not',()=>{
 const r=createMember({id:'r',name:'Rogue',classId:'rogue',subclass:'Ladrón',level:9})
 const ally=createMember({id:'a',name:'Ally',classId:'fighter',level:9})
 const s=setup(r,ally),solo=setup(r)
 const hit=resolveAction(s,action(s,'Estoque').id,'foe-0',()=>.5).state
 const without=resolveAction(solo,action(solo,'Estoque').id,'foe-0',()=>.5).state
 assert.equal(without.tokens.find(t=>t.id==='foe-0').currentHP-hit.tokens.find(t=>t.id==='foe-0').currentHP,20)
 assert(hit.log[0].includes('Ataque furtivo'))
})
test('clerics all have Channel Divinity and moon druid gets temporary HP without changing real HP',()=>{
 const c=buildCharacterPool({classId:'cleric',subclass:'Dominio del Engaño',level:9})
 assert.equal(c.resources.channel.max,3);assert(c.actions.some(a=>a.templateId==='divine-spark-harm'&&a.dice==='2d8+3'))
 const d=createMember({id:'d',name:'Druid',classId:'druid',subclass:'Círculo de la Luna',level:9})
 const s=setup(d),a=action(s,'Forma salvaje lunar'),next=resolveAction(s,a.id,'d',()=>.5).state
 assert.equal(activeToken(next).tempHP,27);assert.equal(activeToken(next).currentHP,d.hp);assert.equal(activeToken(next).form,'moon')
 assert.equal(resourceRemaining(activeToken(next),a),2)
})
test('counterspell uses reaction and one slot; failed CON saves cancel a marked spell without expending caster slot',()=>{
 const wizard=createMember({id:'w',name:'Wizard',classId:'wizard',subclass:'Abjurador',level:9})
 const caster=createMember({id:'caster',name:'Caster',classId:'wizard',level:9})
 // Mark a normal simulated enemy attack as an actual spell, not mere magical damage.
 const foe={...monster,acciones:[{...monster.acciones[0],is_spell:true}]}
 let s=setup(wizard,null,foe)
 s=nextTurn(s,()=>0);assert.equal(activeToken(s).side,'enemy')
 const target=s.tokens.find(t=>t.id==='w'),a=activeToken(s).combatActions[0]
 const r=resolveAction(s,a.id,target.id,()=>0).state
 const w=r.tokens.find(t=>t.id==='w');assert.equal(w.currentHP,target.currentHP);assert(w.reactionUsed);assert.equal(w.used['resource:slot3'],1);assert(r.log[0].includes('Contrahechizo'))
})
test('healing can revive a downed ally; combat AI prioritizes a reachable wounded enemy rather than needless healing',()=>{
 const healer=createMember({id:'h',name:'Cleric',classId:'cleric',level:9})
 const ally=createMember({id:'a',name:'Ally',classId:'fighter',level:9})
 let s=setup(healer,ally)
 s={...s,tokens:s.tokens.map(t=>t.id==='a'?{...t,currentHP:0}:t)}
 const a=action(s,'Palabra de curación (')
 const next=resolveAction(s,a.id,'a',()=>.5).state;assert(next.tokens.find(t=>t.id==='a').currentHP>0)
 let fight=setup(healer,ally);fight={...fight,tokens:fight.tokens.map(t=>t.id==='a'?{...t,currentHP:Math.floor(t.maxHP*.55)}:t.id==='foe-0'?{...t,currentHP:8}:t)}
 const result=autoTurn(fight,()=>.5);assert(result.tokens.find(t=>t.id==='foe-0').currentHP<8)
})
test('estimated HP recalculates with Constitution while explicit PV remains untouched',()=>{
 const f=createMember({id:'f',name:'Fighter',classId:'fighter',level:9})
 assert.equal(f.hp,76);assert.equal(estimatedHP('fighter',9,3),85)
 const p={...f.combatProfile,modifiers:{...f.combatProfile.modifiers,con:3}}
 assert.equal(applyCombatProfile(f,p).hp,85)
 assert.equal(applyCombatProfile({...f,estimated:false,hp:99},p).hp,99)
})
test('encounter recommendation accounts for expected damage without overwriting rows',()=>{
 const party={members:Array.from({length:7},(_,i)=>createMember({id:'p'+i,name:'PJ',classId:'fighter',level:9}))}
 const p={edition:'2024',players:7,level:9,difficulty:2}
 const rows=[{...monster,quantity:5}],before=JSON.stringify(rows)
 const low=suggestEncounterCount(rows,p,party)
 const heavy=suggestEncounterCount([{...rows[0],acciones:[{name:'Heavy',attacks:[{to_hit_mod:10,reach:5,damage_die_count:10,damage_die_type:'D10',damage_bonus:10,damage_type:{key:'slashing'}}]}]}],p,party)
 assert(low.count>=heavy.count);assert.equal(JSON.stringify(rows),before)
})
test('class healing thresholds 70/50/30; primary offensive caster uses high-level spells against healthy isolated enemy',async()=>{
 const {healingThreshold}=await import('../src/ui/combat-engine.js')
 for(const [id,value] of [['cleric',.7],['paladin',.5],['ranger',.3]]){
  const c=createMember({id:'x',name:'PC',classId:id,level:9})
  assert.equal(healingThreshold(c),value)
 }
 const sorcerer=createMember({id:'s',name:'Sorcerer',classId:'sorcerer',level:9})
 const s=setup(sorcerer,null,{...monster,hp:180})
 const result=autoTurn(s,()=>.5)
 assert(result.log.some(l=>/Cono de frío|Bola de fuego|Tormenta de hielo/.test(l)),result.log.join('\n'))
 assert(Object.keys(result.tokens.find(t=>t.id==='s').used).some(key=>/^resource:slot[345]$/.test(key)))
})
test('conditional charge damage and versatile alternatives are not stacked by monster parser',async()=>{
 const {summarizeTaggedAction}=await import('../src/services/fivetools-statblock.js')
 const {buildCombatActions}=await import('../src/ui/combat-actions.js')
 const a=summarizeTaggedAction({name:'Charge',entries:['{@atkr m} {@hit 9}, reach 5 ft. {@h}15 ({@damage 2d8 + 6}) Slashing damage. If the target is a Huge or smaller creature and the monster moved 20+ feet straight toward it immediately before the hit, the target takes an extra 9 ({@damage 2d8}) Slashing damage.']})
 const charge=buildCombatActions({acciones:[a]},'enemy')[0]
 assert.deepEqual(charge.damage,[{dice:'2d8 + 6',type:'slashing'}]);assert.equal(charge.conditionalDamage[0].condition,'charge')
 const sword=summarizeTaggedAction({name:'Sword',entries:['{@atk mw} {@hit 9}, reach 5 ft. {@h}7 ({@damage 1d8 + 3}) slashing damage, or 8 ({@damage 1d10 + 3}) slashing damage if used with two hands.']})
 assert.equal(buildCombatActions({acciones:[sword]},'enemy')[0].damage.length,1)
})
