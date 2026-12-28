import {budgetFor,creatureXP,multiplier2014} from './encounter.js'
import {buildCombatActions,parseDice} from './combat-actions.js'
const bound=(n,min,max)=>Math.max(min,Math.min(max,n))
const averageDice=part=>{const d=parseDice(part.dice);return d?Math.max(0,d.count*(d.sides+1)/2+d.bonus):0}
function damageEstimate(a,ac,save){
 const raw=a.damage.reduce((sum,p)=>sum+averageDice(p),0)
 if(a.kind==='attack')return raw*(a.strikes??1)*bound((21+a.bonus-ac)/20,.05,.95)
 if(a.kind==='save'){const succeeds=bound((21+save-a.dc)/20,0,1);return raw*(1-succeeds*(a.half ? .5 : 1))}
 return 0
}
// A non-mutating heuristic for the current mix, not a D&D rules threshold.
export function suggestEncounterCount(rows,params,party){
 const count=rows.reduce((n,m)=>n+(m.quantity??1),0),members=party?.members??[]
 if(!count||!members.length)return null
 const hp=members.reduce((n,m)=>n+Math.max(1,Number(m.hp)||1),0)
 const ac=members.reduce((n,m)=>n+(Number(m.ac)||10),0)/members.length
 const save=members.reduce((n,m)=>n+(m.combatProfile?.saves?.dex??2),0)/members.length
 let xp=0,damage=0,coverage=0
 for(const m of rows){
  const qty=m.quantity??1,actions=buildCombatActions(m,'enemy').filter(a=>a.kind==='attack'||a.kind==='save')
  xp+=creatureXP(m)*qty
  if(actions.length){coverage+=qty;damage+=Math.max(...actions.map(a=>damageEstimate(a,ac,save)))*qty}
 }
 const budget=budgetFor(params),avgXP=xp/count,avgDamage=damage/count,complete=coverage===count
 if(!avgXP||budget<=0)return null
 const candidates=Array.from({length:12},(_,i)=>i+1).filter(n=>avgXP*n*(params.edition==='2014'?multiplier2014(n,params.players):1)<=budget)
 if(!candidates.length)return {count:null,coverage,reason:'La criatura media supera el presupuesto; considera reducir CR.'}
 const injuryTarget=[.10,.16,.22,.30][Math.max(0,Math.min(3,params.difficulty-1))]
 const actionTarget=bound(members.length*(params.difficulty>=3 ? .85 : .7),1,12)
 const score=n=>{
  const xpRatio=avgXP*n*(params.edition==='2014'?multiplier2014(n,params.players):1)/budget
  const pressure=Math.abs(n-actionTarget)/members.length
  const damageRatio=avgDamage*n/hp
  return (1-xpRatio)*.35+pressure*.35+(coverage>0?Math.abs(damageRatio-injuryTarget)*3+(damageRatio>injuryTarget?2*(damageRatio-injuryTarget):0):0)
 }
 const suggested=candidates.sort((a,b)=>score(a)-score(b)||a-b)[0]
 return {count:suggested,coverage,complete,damage:Math.round(avgDamage*suggested),hp,reason:'Orientación aproximada para criaturas de CR y repertorio similares: presupuesto, cantidad de turnos y daño esperado por turno.'+(complete?'':' Datos de ataque incompletos; usa con cautela.')}
}
