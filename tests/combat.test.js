import test from 'node:test'
import assert from 'node:assert/strict'
import {createCombat,startCombat,activeToken,moveToken,nextTurn,resolveAction,autoTurn,rollFormula,adjustDamage,canUseAction} from '../src/ui/combat-engine.js'
import {buildCombatActions} from '../src/ui/combat-actions.js'
import {reachableCells,hasLineOfSight} from '../src/ui/map.js'
const sequence=(...values)=>()=>values.length?values.shift():.5
const hero={id:'hero',name:'Hero',role:'Fighter',hp:20,ac:15,initiative:20,combatProfile:{speed:30,actions:[{name:'Sword',kind:'attack',bonus:5,dice:'1d8+2',damageType:'slashing',range:5},{name:'Ray',kind:'save',save:'dex',dc:14,range:60,dice:'2d6',damageType:'fire',half:true},{name:'Heal',kind:'heal',range:30,dice:'1d8+2',uses:1},{name:'Control',kind:'control',save:'dex',dc:14,range:30,effect:'restrained',uses:1}]}}
const enemy={slug:'enemy',nombre:'Enemy',ca:12,hp:30,dex:10,cr:1,velocidad:'30 ft.',quantity:1,acciones:[{name:'Claw',attacks:[{to_hit_mod:4,reach:5,damage_die_count:1,damage_die_type:'D6',damage_bonus:2,damage_type:{key:'slashing'}}]}],mechanics:{resistances:[{types:['fire']}],immunities:[],vulnerabilities:[]}}
function adjacent(h=hero,m=enemy){
 let s=createCombat({members:[h]},[m])
 s=moveToken(s,'hero',4,4).state;s=moveToken(s,'enemy-0',5,4).state
 return startCombat(s,()=>0)
}
test('movement setup and turn-limited pathing deny obstacles and occupied cells',()=>{
 let s=adjacent();assert.equal(activeToken(s).id,'hero')
 assert.equal(moveToken(s,'hero',5,4).error,'Casilla ocupada o no transitable.')
 assert(moveToken(s,'enemy-0',6,4).error.includes('turno'))
 assert(moveToken(s,'hero',13,7).error.includes('Fuera'))
 const p=moveToken(s,'hero',4,5);assert.equal(p.state.movement,25)
 assert(!reachableCells(p.state.tokens,'hero',0).has('4,4'))
 assert(!hasLineOfSight({x:5,y:2},{x:7,y:2}))
})
test('attack natural 20 doubles dice only; one action per turn and PV clamp',()=>{
 let s=adjacent(),r=resolveAction(s,'custom-0','enemy-0',sequence(.999,.999,.999))
 assert.equal(r.state.tokens.find(t=>t.side==='enemy').currentHP,12)
 assert.equal(r.state.acted,true);assert.match(r.state.log[0],/crítico/)
 assert(resolveAction(r.state,'custom-0','enemy-0').error)
 assert.equal(rollFormula('2d6+3',()=>0,true).total,7)
 const miss=resolveAction(s,'custom-0','enemy-0',()=>0)
 assert.equal(miss.state.tokens.find(t=>t.side==='enemy').currentHP,30)
 assert.match(miss.state.log[0],/falla/)
})
test('saves, half and resistance stack; control lasts one target turn',()=>{
 const s=adjacent(),success=resolveAction(s,'custom-1','enemy-0',sequence(.999,.999,.999))
 assert.equal(success.state.tokens.find(t=>t.side==='enemy').currentHP,27)
 const controlled=resolveAction(s,'custom-3','enemy-0',()=>0).state
 assert.equal(controlled.tokens.find(t=>t.side==='enemy').conditions[0].type,'restrained')
 const next=nextTurn(controlled,()=>0);assert.equal(activeToken(next).side,'enemy');assert.equal(next.movement,0)
 const back=nextTurn(next,()=>0);assert.equal(back.tokens.find(t=>t.side==='enemy').conditions.length,0)
 assert.equal(adjustDamage(7,'fire',{mechanics:{resistances:[{types:['fire'],conditional:true}]}}),7)
})
test('healing never exceeds max PV and limited uses cannot be repeated',()=>{
 let s=adjacent();s={...s,tokens:s.tokens.map(t=>t.id==='hero'?{...t,currentHP:15}:t)}
 s=resolveAction(s,'custom-2','hero',()=>.999).state
 assert.equal(s.tokens.find(t=>t.id==='hero').currentHP,20)
 s=nextTurn(nextTurn(s,()=>0),()=>0)
 const a=activeToken(s).combatActions.find(a=>a.id==='custom-2')
 assert.match(canUseAction(s,a,activeToken(s)),/agotada/)
})
test('5e.tools tags and Open5e structured attacks produce actions without inventing stats',()=>{
 const a=buildCombatActions(enemy,'enemy')[0]
 assert.equal(a.bonus,4);assert.equal(a.damage[0].dice,'1d6+2')
 const b=buildCombatActions({acciones:[{name:'Ray',mechanics:{hit:['5'],damage:['2d6'],damageTypes:['fire'],ranges:['30/90'],recharge:'5'}}]},'enemy')[0]
 assert.equal(b.longRange,90);assert.equal(b.recharge,5)
 assert.deepEqual(buildCombatActions({acciones:[{name:'Multiattack'}]},'enemy'),[])
})
test('game AI moves into range, resolves attacks and ends the encounter',()=>{
 let seed=3;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32}
 let s=startCombat(createCombat({members:[hero]},[{...enemy,quantity:2,hp:8}]),rng),turns=0
 while(s.phase==='combat'&&turns<200){s=autoTurn(s,rng);turns++}
 assert.equal(s.phase,'finished');assert(s.tokens.some(t=>t.currentHP<t.maxHP))
 assert(s.log.some(x=>x.includes('se mueve')));assert(s.log.some(x=>x.includes('daño')))
})
