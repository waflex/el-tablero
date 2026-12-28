import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULT_PARTY,loadParties,loadActiveParty,savePartyState,prepareEncounterParty,updateMemberBuild,createMember} from '../src/data/party-state.js'
import {buildCharacterPool,CLASS_OPTIONS,inferClass} from '../src/data/character-pool.js'
import {createCombat,startCombat,moveToken,resolveAction,activeToken,nextTurn,runTrial,summarizeTrials,resourceRemaining} from '../src/ui/combat-engine.js'
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}}
const foe={slug:'foe',nombre:'Enemigo',hp:80,ca:14,dex:10,cr:5,velocidad:'30 ft.',quantity:3,acciones:[{name:'Claw',attacks:[{to_hit_mod:5,reach:5,damage_die_count:2,damage_die_type:'D8',damage_bonus:3,damage_type:{key:'slashing'}}]}]}
test('parties and selected party survive reload; empty custom parties are retained',()=>{
 const st=storage(),p=[DEFAULT_PARTY,{id:'custom',name:'Mi party',members:[]}];assert(savePartyState(p,'custom',st))
 assert.deepEqual(loadParties(st),p);assert.equal(loadActiveParty(loadParties(st),st),'custom')
 assert.equal(savePartyState(p,'custom',{setItem(){throw Error('blocked')}}),false)
})
test('generator 7/9/12 level 9 creates all tokens, without mutating saved parties',()=>{
 const original=JSON.stringify(DEFAULT_PARTY)
 for(const players of [7,9,12]){
  const p=prepareEncounterParty(DEFAULT_PARTY,{players,level:9})
  assert.equal(p.members.length,players);assert.equal(new Set(p.members.map(m=>m.id)).size,players)
  assert(p.members.every(m=>m.level===9&&m.hp>35&&m.combatProfile.actions.length>=3))
  const s=createCombat(p,[foe]);assert.equal(s.tokens.filter(t=>t.side==='ally').length,players)
  assert.equal(new Set(s.tokens.map(t=>t.x+','+t.y)).size,s.tokens.length)
 }
 assert.equal(JSON.stringify(DEFAULT_PARTY),original)
})
test('level changes recalculate spell slots, dice and preserve explicit homebrew stats/actions',()=>{
 let m=createMember({id:'w',classId:'wizard',level:1,name:'Elowen',estimated:false})
 m={...m,hp:58,ac:15,combatProfile:{...m.combatProfile,actions:[...m.combatProfile.actions,{name:'Homebrew',dice:'2d8',kind:'attack',range:60}]}}
 const next=updateMemberBuild(m,{level:9});assert.equal(next.hp,58);assert.equal(next.ac,15)
 assert.deepEqual(Object.values(next.combatProfile.resources).filter(r=>r.level).map(r=>r.max),[4,3,3,3,1])
 assert(next.combatProfile.actions.some(a=>a.templateId==='fireball'&&a.resource==='slot3'))
 assert(next.combatProfile.actions.some(a=>a.templateId==='cone-of-cold'&&a.resource==='slot5'))
 assert(next.combatProfile.actions.some(a=>a.templateId==='fire-bolt'&&a.dice==='2d10'))
 assert(next.combatProfile.actions.some(a=>a.name==='Homebrew'))
 const lower=updateMemberBuild(next,{level:3});assert(!lower.combatProfile.resources.slot5);assert(!lower.combatProfile.actions.some(a=>a.resource==='slot5'))
})
test('Artificer and selected subclasses have distinct pools; level 9 half caster, full caster and pact limits',()=>{
 assert.equal(CLASS_OPTIONS.length,13);assert.equal(inferClass('Artificer'),'artificer')
 const art=buildCharacterPool({classId:'artificer',subclass:'Artillero',level:9})
 const alch=buildCharacterPool({classId:'artificer',subclass:'Alquimista',level:9})
 assert.deepEqual(['slot1','slot2','slot3'].map(k=>art.resources[k].max),[4,3,2])
 assert(!art.resources.slot4);assert(art.actions.some(a=>a.templateId==='cannon'));assert(alch.actions.some(a=>a.templateId==='healing-word'))
 const warlock=buildCharacterPool({classId:'warlock',subclass:'Infernal',level:9})
 assert.equal(warlock.resources.pact.level,5);assert.equal(warlock.resources.pact.max,2)
 assert.equal(buildCharacterPool({classId:'fighter',subclass:'Caballero Arcano',level:9}).resources.slot2.max,2)
})
test('legacy unconfigured character gets level-scaled provisional profile; custom stats preserved',()=>{
 const p={id:'p',members:[{id:'one',name:'Ruby',role:'Hechicera',level:9,hp:10,ac:10}]}
 const x=prepareEncounterParty(p,{players:7,level:9});assert(x.members[0].hp>10);assert.equal(x.members[0].combatProfile.resources.slot5.max,1)
 assert.equal(p.members[0].hp,10)
})
test('bonus action is separate, shared slot economy blocks second slotted spell; area damages nearby allies',()=>{
 const cleric=createMember({id:'c',classId:'cleric',name:'Cleric',level:9,subclass:'Dominio de la Luz'})
 cleric.initiative=30
 const warrior=createMember({id:'w',classId:'fighter',name:'Fighter',level:9})
 let s=createCombat({members:[cleric,warrior]},[{...foe,quantity:1}])
 s=moveToken(s,'c',3,4).state;s=moveToken(s,'w',7,4).state;s=moveToken(s,'foe-0',8,4).state
 s=startCombat(s,()=>0);assert.equal(activeToken(s).id,'c')
 s={...s,tokens:s.tokens.map(t=>t.id==='w'?{...t,currentHP:30}:t)}
 const word=activeToken(s).combatActions.find(a=>a.name.startsWith('Palabra de curación (')),fire=activeToken(s).combatActions.find(a=>a.name.includes('Bola de fuego'))
 const bonus=resolveAction(s,word.id,'w',()=>.5).state
 assert(bonus.bonusActed&&!bonus.acted);assert.equal(resourceRemaining(activeToken(bonus),word),3)
 assert.match(resolveAction(bonus,fire.id,'foe-0',()=>.5).error,/espacio/)
 const result=resolveAction(s,fire.id,'foe-0',()=>.5).state
 assert(result.tokens.find(t=>t.id==='w').currentHP<30)
 assert.equal(resourceRemaining(activeToken(result),fire),2)
})
test('risk simulations are independent and bounded',()=>{
 const p=prepareEncounterParty(DEFAULT_PARTY,{players:9,level:9}),s=createCombat(p,[foe])
 let seed=14;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32)
 const first=runTrial(s,rng),second=runTrial(s,rng),result=summarizeTrials([first,second])
 assert.equal(result.count,2);assert(first.rounds<=51);assert.equal(s.phase,'setup');assert(s.tokens.every(t=>t.currentHP===t.maxHP&&Object.keys(t.used).length===0))
 assert.equal(result.wins+result.tpk+result.draws,2)
})
test('exact repeated monster attacks are modeled without inventing mixed routines',async()=>{
 const {buildCombatActions}=await import('../src/ui/combat-actions.js')
 const rows=[...foe.acciones,{name:'Multiattack',desc:'The creature makes two Claw attacks.'}]
 assert.equal(buildCombatActions({...foe,acciones:rows},'enemy').find(a=>a.strikes===2)?.name,'Multiataque · Claw')
 assert.equal(buildCombatActions({...foe,acciones:[...foe.acciones,{name:'Multiattack',desc:'The creature makes two Claw attacks and one Bite attack.'}]},'enemy').length,1)
})
test('simulation snapshot survives independent changes to party library and constructor; copying saved party retains individual levels',async()=>{
 const {createSimulationSnapshot,copySavedPartyForSimulation}=await import('../src/data/party-state.js')
 const original=structuredClone(DEFAULT_PARTY),monsters=[structuredClone(foe)],params={players:9,level:9}
 const snapshot=createSimulationSnapshot({party:original,params,monsters,name:'Encuentro',id:'1'})
 original.members[0].name='Cambiado';original.members.splice(1);params.players=1;monsters[0].quantity=1
 assert.equal(snapshot.party.members.length,9);assert.notEqual(snapshot.party.members[0].name,'Cambiado')
 assert.equal(snapshot.params.players,9);assert.equal(snapshot.monsters[0].quantity,3)
 const mixed={id:'mixed',members:[createMember({id:'low',name:'Low',classId:'wizard',level:3}),createMember({id:'high',name:'High',classId:'cleric',level:9})]}
 const copy=copySavedPartyForSimulation(mixed);assert.deepEqual(copy.members.map(x=>x.level),[3,9])
 copy.members[0].combatProfile.resources.slot1.max=0
 assert.equal(mixed.members[0].combatProfile.resources.slot1.max,4)
 assert.equal(snapshot.party.members.length,9)
})
