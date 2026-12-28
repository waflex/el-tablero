import {placeCombatants,canPlace,distanceFeet,reachableCells,hasLineOfSight} from './map.js'
import {buildCombatActions,movementSpeed,parseDice} from './combat-actions.js'
import {defaultHealingThreshold} from '../data/character-pool.js'
export const rollDie=(sides,rng=Math.random)=>1+Math.min(sides-1,Math.floor(Math.max(0,rng())*sides))
export function rollFormula(formula,rng=Math.random,critical=false){
 const d=parseDice(formula);if(!d)return null
 const rolls=Array.from({length:d.count*(critical?2:1)},()=>rollDie(d.sides,rng))
 return {rolls,bonus:d.bonus,total:Math.max(0,rolls.reduce((a,b)=>a+b,0)+d.bonus)}
}
const mod=value=>Number.isFinite(Number(value))&&value!=null?Math.floor((Number(value)-10)/2):0
const alive=t=>t.currentHP>0
const bounded=(n,min,max)=>Math.max(min,Math.min(max,n))
export const activeToken=s=>s.tokens[s.turn]
const initiativeMod=t=>t.side==='ally'?(t.combatProfile?.modifiers?.dex??mod(t.dex)):mod(t.dex)
const clockName=t=>t.name??t.nombre??'Criatura'
const log=(s,message)=>({...s,log:[message,...s.log].slice(0,100)})
const key=(x,y)=>x+','+y
const actionLabel=a=>a.name??'Acción'
function token(m,side){
 const maxHP=Math.max(1,Number(side==='ally'?m.hp:m.hp)||1)
 return {...m,side,name:clockName(m),maxHP,currentHP:maxHP,tempHP:0,form:null,reactionUsed:false,ac:Math.max(1,Number(side==='ally'?m.ac:m.ca)||10),speed:movementSpeed(m,side),combatActions:buildCombatActions(m,side),used:{},conditions:[],initiative:Number.isFinite(m.initiative)?m.initiative:0}
}
export function createCombat(party,monsters){
 const allies=(party?.members??[]).slice(0,12).map(m=>token(m,'ally'))
 const enemies=monsters.flatMap(m=>Array.from({length:Math.max(1,Math.min(12,Number(m.quantity)||1))},(_,i)=>token({...m,id:m.slug+'-'+i,name:m.nombre+(m.quantity>1?' '+(i+1):''),role:'CR '+m.cr},'enemy'))).slice(0,30)
 return {phase:'setup',tokens:placeCombatants(allies,enemies),turn:0,round:0,movement:0,acted:false,bonusActed:false,slotSpent:false,log:['Preparación. Arrastra las fichas antes de iniciar.'],winner:null}
}
export function startCombat(state,rng=Math.random){
 if(state.phase!=='setup'||!state.tokens.some(t=>t.side==='ally'&&alive(t))||!state.tokens.some(t=>t.side==='enemy'&&alive(t)))return state
 const tokens=state.tokens.map(t=>({...t,initiative:t.side==='ally'&&Number.isFinite(t.initiative)&&t.initiative!==0?t.initiative:rollDie(20,rng)+initiativeMod(t)})).sort((a,b)=>b.initiative-a.initiative||initiativeMod(b)-initiativeMod(a))
 return beginTurn({...state,tokens,phase:'combat',round:1,turn:0},rng)
}
function speedFor(t){const base=t.conditions.some(c=>c.type==='restrained'||c.type==='stunned')?0:t.conditions.some(c=>c.type==='slowed')?Math.floor(t.speed/10)*5:t.speed;return t.conditions.some(c=>c.type==='prone')?Math.max(0,base-Math.ceil(t.speed/10)*5):base}
function beginTurn(s,rng){
 const actor=activeToken(s);if(!actor)return s
 let next={...s,acted:false,bonusActed:false,slotSpent:false,movement:speedFor(actor),lastMove:null}
 const used={...actor.used}
 for(const a of actor.combatActions)if(a.recharge&&used[a.id]&&rollDie(6,rng)>=a.recharge){delete used[a.id];next=log(next,clockName(actor)+' recupera '+a.name+'.')}
 next={...next,tokens:next.tokens.map(t=>t.id===actor.id?{...t,used,reactionUsed:false,conditions:t.conditions.filter(c=>c.type!=='guarded'&&c.type!=='prone')}:t)}
 return log(next,'Ronda '+next.round+' · Turno de '+clockName(actor)+' ('+next.movement+' pies).')
}
function finishIfNeeded(s){
 if(s.phase!=='combat')return s
 const aliveAllies=s.tokens.some(t=>t.side==='ally'&&alive(t)),aliveEnemies=s.tokens.some(t=>t.side==='enemy'&&alive(t))
 if(aliveAllies&&aliveEnemies)return s
 const winner=aliveAllies?'ally':aliveEnemies?'enemy':'draw'
 return log({...s,phase:'finished',winner},winner==='ally'?'Victoria de la party.':winner==='enemy'?'Victoria de los enemigos.':'Empate.')
}
export function nextTurn(s,rng=Math.random){
 if(s.phase!=='combat')return s
 const actor=activeToken(s)
 // Custom control effects last until the end of the affected creature's turn.
 let tokens=s.tokens.map(t=>t.id===actor.id?{...t,conditions:t.conditions.filter(c=>c.type==='guarded'||c.turns>1).map(c=>c.type==='guarded'?c:({...c,turns:c.turns-1}))}:t)
 let next=finishIfNeeded({...s,tokens});if(next.phase==='finished')return next
 let turn=s.turn,round=s.round
 for(let i=0;i<tokens.length;i++){turn=(turn+1)%tokens.length;if(turn===0)round++;if(alive(tokens[turn]))break}
 if(round>50)return log({...next,phase:'finished',winner:'draw'},'Límite de 50 rondas: combate inconcluso.')
 return beginTurn({...next,turn,round},rng)
}
export function moveToken(s,id,x,y){
 const t=s.tokens.find(t=>t.id===id)
 if(!t||!alive(t)||!canPlace(s.tokens,id,x,y))return {state:s,error:'Casilla ocupada o no transitable.'}
 if(t.x===x&&t.y===y)return {state:s}
 if(s.phase==='setup')return {state:{...s,tokens:s.tokens.map(v=>v.id===id?{...v,x,y}:v)}}
 if(s.phase!=='combat'||activeToken(s)?.id!==id)return {state:s,error:'Solo puedes mover la ficha del turno activo.'}
 const dest=reachableCells(s.tokens,id,s.movement).get(key(x,y))
 if(!dest)return {state:s,error:'Fuera del movimiento restante o sin ruta libre.'}
 return {state:log({...s,lastMove:{id,from:{x:t.x,y:t.y},to:{x,y},cost:dest.cost},movement:s.movement-dest.cost,tokens:s.tokens.map(v=>v.id===id?{...v,x,y}:v)},clockName(t)+' se mueve '+dest.cost+' pies.' )}
}
export function resourceRemaining(actor,a){return a.resource?Math.max(0,a.resourceMax-(actor.used['resource:'+a.resource]??0)):null}
function available(actor,a){const n=actor.used[a.id]??0;return !(a.recharge&&n>0)&&!(a.uses>0&&n>=a.uses)&&(!a.resource||resourceRemaining(actor,a)>=a.resourceCost)}
export function actionTargets(actor,a,t){
 if(!actor||!a||!t||(!alive(t)&&!(a.kind==='heal'&&t.side==='ally'&&actor.side==='ally')))return false
 if(a.kind==='reaction')return false
 if(a.selfOnly||a.kind==='guard'||a.areaSelf)return actor.id===t.id
 if(a.targetType&&!typeMatches(t,a.targetType))return false
 return a.kind==='heal'?actor.side===t.side:actor.side!==t.side
}
export function canUseAction(s,a,target){
 const actor=activeToken(s)
 if(s.phase!=='combat'||!actor||!alive(actor)||(a?.economy==='bonus'?s.bonusActed:s.acted)||actor.conditions.some(c=>c.type==='stunned'))return 'No hay acción disponible.'
 if(a?.kind==='reaction')return 'Se activa como reacción ante un conjuro identificado.'
 if(a?.activateForm&&actor.form)return 'Ya hay una forma activa.'
 if(a?.requiresForm&&actor.form!==a.requiresForm)return 'Activa la forma correspondiente primero.'
 if(a?.spell&&actor.form==='moon'&&!a.formAllowed&&actor.level<18)return 'Este conjuro no está disponible en forma lunar.'
 if(!a||!actor.combatActions.some(v=>v.id===a.id)||!available(actor,a))return 'Habilidad agotada o pendiente de recarga.'
 if(a.spell&&a.resource&&s.slotSpent)return 'Ya se gastó un espacio de conjuro este turno.'
 if(!target||(!alive(target)&&!(a.kind==='heal'&&target.side==='ally'&&actor.side==='ally')))return 'Selecciona una criatura activa.'
 if(a.sneakCost&&!attackFlags(s,actor,a,target).sneak)return 'Requiere ataque furtivo disponible.'
 if(!actionTargets(actor,a,target))return 'Objetivo inválido para esta habilidad.'
 if(a.kind==='heal'&&target.currentHP>=Math.floor(target.maxHP*(a.maxHealFraction??1)))return 'El objetivo no necesita esta curación.'
 if(distanceFeet(actor,target)>(a.longRange??a.range))return 'Objetivo fuera de alcance.'
 if(!hasLineOfSight(actor,target))return 'Hay un muro o columna entre ambos.'
 return null
}
const normalized=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function typeMatches(target,type){const t=normalized(target.tipo??target.type);return type==='undead'?/undead|no.?muerto/.test(t):type==='humanoid'?/humanoid|humanoide/.test(t):t===type}
function largeOrSmaller(t){return !/huge|gargantuan|enorme|gargantuesco|gigantesco/.test(normalized(t.tamaño??t.size))}
const saveLabels={str:'FUE',dex:'DES',con:'CON',int:'INT',wis:'SAB',cha:'CAR'}
function saveBonus(t,key){const found=t.mechanics?.saves?.find(s=>s.name===saveLabels[key]);return found?.value??(t.combatProfile?.saves?.[key]??mod(t[key]))}
function damageGroups(t,key){return (t.mechanics?.[key]??[]).filter(g=>!g.conditional).flatMap(g=>g.types??[]).map(x=>String(x).toLowerCase())}
export function adjustDamage(amount,type,target){
 if(damageGroups(target,'immunities').includes(type))return 0
 let n=amount
 if(damageGroups(target,'resistances').includes(type))n=Math.floor(n/2)
 if(damageGroups(target,'vulnerabilities').includes(type))n*=2
 return n
}
function areaTargets(s,actor,a,target){
 if(!a.areaRadius)return [target]
 return s.tokens.filter(t=>alive(t)&&(!a.enemiesOnly||t.side!==actor.side)&&(!a.targetType||typeMatches(t,a.targetType))&&distanceFeet(target,t)<=a.areaRadius&&hasLineOfSight(target,t))
}
function attackFlags(s,actor,a,target){
 const disadvantage=a.ranged&&(distanceFeet(actor,target)>a.range||s.tokens.some(t=>t.side!==actor.side&&alive(t)&&distanceFeet(actor,t)<=5))||actor.conditions.some(c=>['restrained','poisoned','frightened'].includes(c.type)||c.type==='goaded'&&c.by!==target.id)||target.conditions.some(c=>c.type==='guarded'||c.type==='prone'&&distanceFeet(actor,target)>5)
 const advantage=target.conditions.some(c=>c.type==='restrained'||c.type==='stunned'||c.type==='prone'&&distanceFeet(actor,target)<=5)
 const effectiveDisadvantage=disadvantage&&!advantage,effectiveAdvantage=advantage&&!disadvantage
 const sneak=a.sneakDice&&!effectiveDisadvantage&&(effectiveAdvantage||s.tokens.some(t=>t.id!==actor.id&&t.side===actor.side&&alive(t)&&!t.conditions.some(c=>c.type==='stunned')&&distanceFeet(t,target)<=5))
 return {advantage,disadvantage,sneak}
}
function damageRoll(action,target,rng,critical=false,half=false){
 const hits=action.damage.map(part=>{
  const roll=rollFormula(part.dice,rng,critical),base=roll?.total??0
  const amount=adjustDamage(half?Math.floor(base/2):base,part.type,target)
  return {amount,detail:part.dice+' ['+(roll?.rolls.join(', ')||'fijo')+'] '+part.type+' = '+amount}
 })
 return {total:hits.reduce((n,x)=>n+x.amount,0),detail:hits.map(x=>x.detail).join('; ')}
}
function applyDamage(hp,tempHP,amount){const absorbed=Math.min(tempHP,amount);return {hp:Math.max(0,hp-amount+absorbed),tempHP:tempHP-absorbed}}
function chargeApplies(s,actor,target,rider){
 const move=s.lastMove
 if(!move||move.id!==actor.id||move.cost<rider.minFeet||distanceFeet(move.from,move.to)!==move.cost)return false
 if(move.to.x!==actor.x||move.to.y!==actor.y)return false
 const dx=move.to.x-move.from.x,dy=move.to.y-move.from.y,tx=target.x-move.to.x,ty=target.y-move.to.y
 if(dx*ty!==dy*tx||dx*tx+dy*ty<=0)return false
 if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return false
 return hasLineOfSight(move.from,move.to)&&!/gargantuan|gargantuesco|gigantesco/.test(normalized(target.tamaño??target.size))
}
function pushTarget(s,actor,target,feet){
 let pos={x:target.x,y:target.y}
 const dx=Math.sign(target.x-actor.x),dy=Math.sign(target.y-actor.y)
 if(!dx&&!dy)return pos
 for(let i=0;i<feet/5;i++){
  const nx=pos.x+dx,ny=pos.y+dy
  if(!canPlace(s.tokens,target.id,nx,ny)||!hasLineOfSight(pos,{x:nx,y:ny}))break
  pos={x:nx,y:ny}
 }
 return pos
}
function spend(actor,a){const used={...actor.used,[a.id]:(actor.used[a.id]??0)+1};if(a.resource)used['resource:'+a.resource]=(used['resource:'+a.resource]??0)+a.resourceCost;return used}
function counterSpell(s,actor,a,rng){
 if(!a.spell||a.kind==='reaction'||(!a.resource&&actor.side==='ally'))return null
 const counter=s.tokens.find(t=>t.side!==actor.side&&alive(t)&&!t.reactionUsed&&!t.conditions.some(c=>c.type==='stunned')&&distanceFeet(t,actor)<=60&&hasLineOfSight(t,actor)&&t.combatActions.some(x=>x.kind==='reaction'&&available(t,x)))
 if(!counter)return null
 const reaction=counter.combatActions.find(x=>x.kind==='reaction'&&available(counter,x)),die=rollDie(20,rng),total=die+saveBonus(actor,'con'),cancel=total<reaction.dc
 const tokens=s.tokens.map(t=>t.id===counter.id?{...t,reactionUsed:true,used:spend(t,reaction)}:t)
 return {cancel,state:log({...s,tokens},counter.name+' · Contrahechizo → '+actor.name+': TS CON '+total+' vs CD '+reaction.dc+(cancel?'; conjuro interrumpido.':'; conjuro continúa.'))}
}
export function resolveAction(s,actionId,targetId,rng=Math.random){
 const actor=activeToken(s),a=actor?.combatActions.find(v=>v.id===actionId),target=s.tokens.find(v=>v.id===targetId)
 const invalid=canUseAction(s,a,target);if(invalid)return {state:s,error:invalid}
 const counter=counterSpell(s,actor,a,rng)
 if(counter?.cancel){
  const slot=a.resource&&/^(slot\d+|pact|arcanum\d+)$/.test(a.resource)
  const tokens=slot?counter.state.tokens:counter.state.tokens.map(t=>t.id===actor.id?{...t,used:spend(t,a)}:t)
  return {state:{...counter.state,tokens,acted:a.economy==='bonus'?s.acted:true,bonusActed:a.economy==='bonus'?true:s.bonusActed}}
 }
 if(counter)s=counter.state
 let hp=target.currentHP,tempHP=target.tempHP??0,position=null,conditions=target.conditions,areaChanges=new Map(),maneuverUsed=false,msg=clockName(actor)+' · '+actionLabel(a)+' → '+clockName(target)+': '
 if(a.kind==='guard'&&a.activateForm){tempHP=Math.max(tempHP,a.tempHP??0);msg+='Activa forma '+a.activateForm+(tempHP?' · '+tempHP+' PV temporales.':'.')
 }else if(a.kind==='guard'){
  conditions=[...conditions.filter(c=>c.type!=='guarded'),{type:'guarded',turns:1}];msg+='Esquiva hasta su próximo turno.'
 }else if(a.kind==='heal'){
  const rolled=damageRoll(a,{mechanics:null},rng)
  const healed=Math.max(0,Math.min(Math.floor(target.maxHP*(a.maxHealFraction??1))-hp,rolled.total));hp+=healed;msg+='cura '+healed+' PV ('+rolled.detail+').';if(target.currentHP===0&&hp>0){conditions=[];msg+=' Regresa al combate.'}
 }else if(a.kind==='attack'){
  const {disadvantage,advantage,sneak}=attackFlags(s,actor,a,target)
  let sneakUsed=false,chargeUsed=false
  const messages=[]
  for(let strike=0;strike<(a.strikes??1)&&hp>0;strike++){
   const rolls=disadvantage!==advantage?[rollDie(20,rng),rollDie(20,rng)]:[rollDie(20,rng)]
   const die=rolls.length===1?rolls[0]:disadvantage?Math.min(...rolls):Math.max(...rolls)
   const total=die+a.bonus,critical=die>=(a.critMin??20),hit=critical||(die!==1&&total>=target.ac)
   let detail='d20 '+rolls.join('/')+' '+(a.bonus>=0?'+':'')+a.bonus+' = '+total+' vs CA '+target.ac+'; '
   if(hit){
    const sneakHit=sneak&&!sneakUsed,extras=[]
    if(sneakHit){const n=parseDice(a.sneakDice).count-(a.sneakCost??0);if(n>0)extras.push({dice:n+'d6',type:a.damage[0]?.type??'untyped'});sneakUsed=true}
    const maneuverHit=!maneuverUsed&&Boolean(a.maneuverDice||a.sneakCost&&sneakHit)
    if(!chargeUsed){const riders=(a.conditionalDamage??[]).filter(r=>r.condition==='charge'&&chargeApplies(s,actor,target,r));if(riders.length){chargeUsed=true;for(const rider of riders)extras.push({dice:rider.dice,type:rider.type});if(riders.some(r=>r.effect==='prone')&&!damageGroups(target,'conditionImmunities').includes('prone'))conditions=[...conditions.filter(c=>c.type!=='prone'),{type:'prone',turns:1}];detail+=' Carga válida. '}}
    if(a.maneuverDice&&maneuverHit)extras.push({dice:a.maneuverDice,type:a.maneuverType??a.damage[0]?.type??'untyped'})
    const d=damageRoll({...a,damage:[...a.damage,...extras]},target,rng,critical)
    ;({hp,tempHP}=applyDamage(hp,tempHP,d.total))
    detail+=(critical?'crítico, ':'impacta, ')+d.total+' daño ('+d.detail+').'
    if(sneakHit)detail+=' Ataque furtivo.'
    if(maneuverHit){maneuverUsed=true
     if(a.maneuverEffect&&hp>0&&(!a.maneuverSize||largeOrSmaller(target))){
      const total=rollDie(20,rng)+saveBonus(target,a.maneuverSave)
      detail+=' TS '+saveLabels[a.maneuverSave]+' '+total+' vs CD '+a.maneuverDC+'.'
      if(total<a.maneuverDC){
       if(a.maneuverEffect==='push'){position=pushTarget(s,actor,target,15);detail+=' Empuje.'}
       else if(!damageGroups(target,'conditionImmunities').includes(a.maneuverEffect)){conditions=[...conditions.filter(c=>c.type!==a.maneuverEffect),{type:a.maneuverEffect,turns:1,by:actor.id}];detail+=' '+({prone:'Derribado',frightened:'Asustado',poisoned:'Envenenado',goaded:'Provocado'}[a.maneuverEffect]??a.maneuverEffect)+'.'}
      }
     }
    }
   }else detail+='falla.'
   messages.push(detail)
  }
  msg+=messages.join(' | ')
 }else{
  const affected=areaTargets(s,actor,a,target),messages=[]
  for(const t of affected){
   const b=saveBonus(t,a.save),die=t.conditions.some(c=>c.type==='guarded')&&a.save==='dex'?Math.max(rollDie(20,rng),rollDie(20,rng)):rollDie(20,rng),success=!t.conditions.some(c=>c.type==='stunned'&&['str','dex'].includes(a.save))&&die+b>=a.dc
   let thp=t.currentHP,ttemp=t.tempHP??0,tc=t.conditions
   let detail=(affected.length>1?t.name+' · ':'')+'TS '+(saveLabels[a.save]??a.save)+' '+die+' '+(b>=0?'+':'')+b+' vs CD '+a.dc+': '+(success?'éxito':'fallo')+'. '
   if(a.kind==='control'){
    if(!success&&!damageGroups(t,'conditionImmunities').includes(a.effect)){tc=[...tc.filter(c=>c.type!==a.effect),{type:a.effect,turns:1}];detail+='Aplica '+a.effect+' durante 1 turno.'}
   }else if(!success||a.half){const effective=a.injuredDice&&t.currentHP<t.maxHP?{...a,damage:[{...a.damage[0],dice:a.injuredDice},...a.damage.slice(1)]}:a;const d=damageRoll(effective,t,rng,false,success);const result=applyDamage(thp,ttemp,d.total);thp=result.hp;ttemp=result.tempHP;detail+=d.total+' daño ('+d.detail+').'}
   if(t.id===target.id){hp=thp;tempHP=ttemp;conditions=tc}else{areaChanges.set(t.id,{currentHP:thp,tempHP:ttemp,conditions:tc});if(thp===0)detail+=' Fuera de combate.'}
   messages.push(detail)
  }
  msg+=messages.join(' | ')
 }
 if(a.spell&&a.resource)msg+=' · Recurso: '+(a.resourceLabel??a.resource)+'.'
 if(a.manualEffect)msg+=' Efectos adicionales: revisar ficha manualmente.'
 if(hp===0&&target.currentHP>0)msg+=' Fuera de combate.'
 const tokens=s.tokens.map(t=>{
  const change=t.id===target.id?{...t,currentHP:hp,tempHP,conditions,...(position??{})}:areaChanges.has(t.id)?{...t,...areaChanges.get(t.id)}:t
  if(t.id!==actor.id)return change
  const used={...change.used,[a.id]:(change.used[a.id]??0)+1}
  if(a.resource&&(!a.maneuverDice||maneuverUsed))used['resource:'+a.resource]=(used['resource:'+a.resource]??0)+a.resourceCost
  return {...change,used,...(a.activateForm?{form:a.activateForm,ac:Math.max(change.ac,a.formAC??0)}:{})}
 })
 return {state:finishIfNeeded(log({...s,lastMove:null,tokens,acted:a.economy==='bonus'?s.acted:true,bonusActed:a.economy==='bonus'?true:s.bonusActed,slotSpent:s.slotSpent||Boolean(a.spell&&a.resource)},msg))}
}
export function adjustHP(s,id,delta){
 if(!Number.isFinite(delta))return s
 const target=s.tokens.find(t=>t.id===id);if(!target)return s
 return finishIfNeeded(log({...s,tokens:s.tokens.map(t=>t.id===id?{...t,currentHP:bounded(t.currentHP+delta,0,t.maxHP)}:t)},'Ajuste manual de PV de '+clockName(target)+'.'))
}
export function healingThreshold(actor){return bounded(Number(actor?.combatProfile?.healThreshold??defaultHealingThreshold(actor?.combatProfile?.characterClass)),0,100)/100}
function expected(a,actor,target,s){
 const raw=(a.injuredDice&&target.currentHP<target.maxHP?[{...a.damage[0],dice:a.injuredDice},...a.damage.slice(1)]:a.damage).reduce((n,p)=>{const d=parseDice(p.dice);return n+adjustDamage(d?d.count*(d.sides+1)/2+d.bonus:0,p.type,target)},0)
 if(a.kind==='heal'){
  const amount=Math.min(raw,Math.floor(target.maxHP*(a.maxHealFraction??1))-target.currentHP)
  if(target.currentHP===0)return 15+amount*.55
  const fraction=target.currentHP/target.maxHP
  // Heal to prevent a likely knockout rather than endlessly trade all actions
  // for HP. Bonus-action healing can remain opportunistic.
  const threshold=healingThreshold(actor),role=actor.combatProfile?.characterClass,urgency=threshold>0?Math.max(0,1-fraction/threshold):0
  return amount*(a.economy==='bonus' ? 1 : role==='cleric' ? .72+urgency*.65 : .36+urgency*.7)
 }
 if(a.kind==='control')return (1-bounded((21-a.dc+saveBonus(target,a.save))/20,0,1))*7
 if(a.kind==='save'){const success=bounded((21-a.dc+saveBonus(target,a.save))/20,0,1);return raw*(1-success*(a.half ? .5 : 1))}
 const flags=attackFlags(s,actor,a,target),base=bounded((21-target.ac+a.bonus)/20,.05,.95),hit=flags.advantage===flags.disadvantage?base:flags.advantage?1-(1-base)**2:base**2
 const sneak=flags.sneak?parseDice(a.sneakDice).count*3.5:0
 return hit*(raw*(a.strikes??1)+Math.max(0,sneak-(flags.sneak?(a.sneakCost??0)*3.5:0))+(a.maneuverDice?parseDice(a.maneuverDice).count*(parseDice(a.maneuverDice).sides+1)/2+2:0))
}
function planActions(s,actor,economy='action'){
 const opponents=s.tokens.filter(t=>alive(t)&&t.side!==actor.side)
 const moves=reachableCells(s.tokens,actor.id,s.movement)
 let best=null
 for(const a of actor.combatActions.filter(v=>available(actor,v)&&!['guard','reaction'].includes(v.kind)&&(!v.requiresForm||actor.form===v.requiresForm)&&!(v.spell&&actor.form==='moon'&&!v.formAllowed&&actor.level<18)&&(v.economy??'action')===economy&&!(v.spell&&v.resource&&s.slotSpent))){
  const targets=a.areaSelf?[actor]:a.kind==='heal'?s.tokens.filter(t=>actionTargets(actor,a,t)&&(t.currentHP===0||t.currentHP/t.maxHP<healingThreshold(actor))&&(a.maxHealFraction??1)*t.maxHP>t.currentHP):opponents.filter(t=>actionTargets(actor,a,t))
  for(const t of targets)for(const p of moves.values()){
   const aim=a.areaSelf?{...actor,...p}:t
   const dist=distanceFeet(p,aim)
   if(dist>(a.longRange??a.range)||!hasLineOfSight(p,aim))continue
   const moved={...actor,...p},positioned={...s,tokens:s.tokens.map(v=>v.id===actor.id?moved:v)}
   if(a.sneakCost&&!attackFlags(positioned,moved,a,aim).sneak)continue
   const targets=a.areaRadius?areaTargets(positioned,moved,a,aim):[t]
   const base=targets.reduce((total,v)=>total+Math.min(expected(a,moved,v,positioned),a.kind==='heal'?Infinity:v.currentHP)*(a.kind==='heal'||v.side!==actor.side?1:-1.8),0)
   const finisher=(a.kind==='attack'||a.kind==='save')&&!a.areaSelf&&expected(a,moved,t,positioned)>=t.currentHP
   const killBonus=a.kind==='attack'||a.kind==='save'?Math.min(12,base/Math.max(1,t.currentHP)*7)*(t.currentHP/t.maxHP<.7?1:.45)+(finisher?(opponents.length===1?25:10):0):0
   const score=base+killBonus+(a.kind==='heal'?0:(1-t.currentHP/t.maxHP)*3)-p.cost*.035-(a.resource?.startsWith('slot')?0.2:0)+(a.spell&&a.slotLevel&&a.kind!=='heal'?a.slotLevel*.12:0)
   if(base<=0)continue
   if(!best||score>best.score)best={a,target:t,p,score}
  }
 }
 return {best,opponents,moves}
}
export function autoTurn(s,rng=Math.random){
 if(s.phase!=='combat')return s
 let actor=activeToken(s);if(!actor||!alive(actor))return nextTurn(s,rng)
 if(actor.conditions.some(c=>c.type==='stunned'))return nextTurn(s,rng)
 const activate=actor.combatActions.find(a=>a.activateForm&&!actor.form&&available(actor,a))
 if(activate&&!canUseAction(s,activate,actor)){s=resolveAction(s,activate.id,actor.id,rng).state;actor=activeToken(s)}
 const {best,opponents,moves}=s.acted?{best:null,opponents:[],moves:new Map()}:planActions(s,actor)
 let next=s
 if(best){
  if(best.p.cost>0)next=moveToken(next,actor.id,best.p.x,best.p.y).state
  const r=resolveAction(next,best.a.id,best.target.id,rng);next=r.state
  if(r.error)next=log(next,r.error)
 }else if(opponents.length){
  const nearest=opponents.sort((a,b)=>distanceFeet(actor,a)-distanceFeet(actor,b))[0]
  const p=[...moves.values()].sort((a,b)=>distanceFeet(a,nearest)-distanceFeet(b,nearest)||a.cost-b.cost)[0]
  if(p?.cost&&distanceFeet(p,nearest)<distanceFeet(actor,nearest))next=moveToken(next,actor.id,p.x,p.y).state
  const guard=actor.combatActions.find(a=>a.kind==='guard'&&!a.activateForm&&available(actor,a))
  if(guard)next=resolveAction(next,guard.id,actor.id,rng).state
  else next=log(next,clockName(actor)+(actor.combatActions.length?' no alcanza a usar una habilidad.':' no tiene una habilidad automatizable; requiere DM.'))
 }
 if(next.phase==='combat'&&!next.bonusActed&&alive(activeToken(next))){
  const bonus=planActions(next,activeToken(next),'bonus').best
  if(bonus){
   if(bonus.p.cost>0)next=moveToken(next,actor.id,bonus.p.x,bonus.p.y).state
   next=resolveAction(next,bonus.a.id,bonus.target.id,rng).state
  }
 }
 return next.phase==='combat'?nextTurn(next,rng):next
}

// Independent runs from the same initial formation; no persistence of spent slots.
export function runTrial(setup,rng=Math.random){
 let s=startCombat(setup,rng),turns=0
 while(s.phase==='combat'&&turns<50*setup.tokens.length){s=autoTurn(s,rng);turns++}
 const allies=s.tokens.filter(t=>t.side==='ally'),survivors=allies.filter(alive).length
 return {winner:s.winner??'draw',rounds:s.round,turns,survivors,total:allies.length,hpPercent:Math.round(100*allies.reduce((n,t)=>n+t.currentHP,0)/Math.max(1,allies.reduce((n,t)=>n+t.maxHP,0)))}
}
export function summarizeTrials(results){
 const count=results.length,avg=f=>count?results.reduce((n,x)=>n+f(x),0)/count:0
 const wins=results.filter(x=>x.winner==='ally').length,tpk=results.filter(x=>x.total&&x.survivors===0).length,draws=results.filter(x=>x.winner==='draw').length
 return {count,wins,tpk,draws,quickWins:results.filter(x=>x.winner==='ally'&&x.rounds<=2).length,quickTPK:results.filter(x=>x.total&&x.survivors===0&&x.rounds<=2).length,rounds:avg(x=>x.rounds),survivors:avg(x=>x.survivors),hpPercent:avg(x=>x.hpPercent)}
}
