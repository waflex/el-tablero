import {extractRepeatedAttack} from '../services/fivetools-statblock.js'
export const DAMAGE_TYPES=['bludgeoning','piercing','slashing','acid','cold','fire','force','lightning','necrotic','poison','psychic','radiant','thunder']
export const ABILITIES=['str','dex','con','int','wis','cha']
const abilityKey={FUE:'str',DES:'dex',CON:'con',INT:'int',SAB:'wis',CAR:'cha'}
export const DICE_PATTERN=/^(?:(\d{1,2})d(\d{1,3})(?:\s*([+-])\s*(\d{1,3}))?|\d{1,3})$/i
export function parseDice(value){
 const s=String(value??'').trim(),m=s.match(DICE_PATTERN)
 if(!m)return null
 if(!m[1])return {count:0,sides:0,bonus:Number(s)}
 const count=Number(m[1]),sides=Number(m[2]),bonus=Number(m[4]??0)*(m[3]==='-'?-1:1)
 return count>=1&&count<=30&&sides>=2&&sides<=100?{count,sides,bonus}:null
}
const typeName=value=>String(value?.key??value?.name??value??'').toLowerCase()
const numberOr=(value,fallback)=>value!=null&&value!==''&&Number.isFinite(Number(value))?Number(value):fallback
const dieFormula=(n,s,b)=>{const sides=Number(String(s??'').replace(/^D/i,''));return Number(n)>0&&sides>1?Number(n)+'d'+sides+(Number(b)>0?'+'+Number(b):Number(b)<0?String(b):''):Number.isFinite(Number(b))&&b!=null?String(b):null}
export function normalizeDamage(parts){return (Array.isArray(parts)?parts:[]).filter(p=>parseDice(p.dice)).map(p=>({dice:String(p.dice),type:DAMAGE_TYPES.includes(typeName(p.type))?typeName(p.type):'untyped'}))}
function actionFromOpen5e(a,id){
 if(a.action_type&&a.action_type!=='ACTION')return null
 if(!Array.isArray(a.attacks)||a.attacks.length!==1){
  const desc=String(a.desc??'')
  const save=desc.match(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:\s*DC\s*(\d+)/i)
  const range=desc.match(/(?:within|range)\s+(\d+)\s*(?:ft\.|feet)/i)
  const matches=[...desc.matchAll(/\(([0-9]+d[0-9]+(?:\s*[+-]\s*\d+)?)\)\s*(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage/gi)]
  if(save&&range&&/\b(?:one|a) (?:target|creature)\b/i.test(desc)&&!/(?:cone|sphere|radius|cube|each creature|every creature|any number)/i.test(desc)&&matches.length){
   return {id,name:a.name,kind:'save',dc:Number(save[2]),save:save[1].slice(0,3).toLowerCase(),half:/half (?:as much )?damage/i.test(desc),range:Number(range[1]),longRange:Number(range[1]),damage:normalizeDamage(matches.map(m=>({dice:m[1],type:m[2]}))),limited:Boolean(a.usage_limits),manualEffect:/condition|grapple|curse/i.test(desc)}
  }
  return null
 }
 const raw=a.attacks[0],bonus=numberOr(raw.to_hit_mod,null),primary=dieFormula(raw.damage_die_count,raw.damage_die_type,raw.damage_bonus)
 if(bonus===null||!parseDice(primary))return null
 const extra=dieFormula(raw.extra_damage_die_count,raw.extra_damage_die_type,raw.extra_damage_bonus)
 let damage=normalizeDamage([{dice:primary,type:raw.damage_type},...(extra?[{dice:extra,type:raw.extra_damage_type}]:[])])
 // Open5e sometimes omits extra dice in the structured attack, but its SRD
 // text contains typed parenthesized rolls. Prefer those only if unambiguous.
 const matches=[...String(a.desc??'').matchAll(/\(([0-9]+d[0-9]+(?:\s*[+-]\s*\d+)?)\)\s*(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage/gi)]
 if(matches.length>damage.length&&matches.every(m=>parseDice(m[1]))&&!/\bor\b|\bif\b|\bextra\b/i.test(String(a.desc??'')))damage=normalizeDamage(matches.map(m=>({dice:m[1],type:m[2]})))
 const range=numberOr(raw.range,numberOr(raw.reach,5)),longRange=numberOr(raw.long_range,range)
 return {id,name:a.name,kind:'attack',bonus,range,longRange,ranged:raw.range!=null,damage,manualEffect:/condition|saving throw|grapple|curse|target.*must/i.test(String(a.desc??''))||Boolean(a.usage_limits),limited:Boolean(a.usage_limits)}
}
function actionFrom5e(a,id){
 const m=a.mechanics
 if(!m||!m.damage?.length)return null
 const damage=normalizeDamage((m.attackDamage?.length?m.attackDamage:m.damage.map((dice,i)=>({dice,type:m.damageTypes?.length===1?m.damageTypes[0]:m.damageTypes?.length===m.damage.length?m.damageTypes[i]:'untyped'}))))
 if(!damage.length||!m.attackDamage?.length&&damage.length!==m.damage.length)return null
 if(!m.hit?.length&&m.singleTarget&&m.dc?.length===1&&m.savingThrows?.length===1&&m.targetRange&&Number.isFinite(Number(m.targetRange))){
  return {id,name:a.name,kind:'save',dc:Number(m.dc[0]),save:abilityKey[m.savingThrows[0]],half:m.explicitHalf,range:Number(m.targetRange),longRange:Number(m.targetRange),damage,recharge:m.recharge?Number(m.recharge):null,manualEffect:Boolean(m.conditions?.length||m.spells?.length)}
 }
 if(m.hit?.length!==1)return null
 const rangeValues=String(m.ranges?.[0]??'').split('/').map(Number)
 const ranged=Number.isFinite(rangeValues[0])&&rangeValues[0]>0
 const range=ranged?rangeValues[0]:numberOr(m.reaches?.[0],5)
 return {id,name:a.name,kind:'attack',conditionalDamage:m.conditionalDamage??[],bonus:Number(m.hit[0]),range,longRange:ranged?(rangeValues[1]||range):range,ranged,damage,recharge:m.recharge?Number(m.recharge):null,manualEffect:Boolean(m.dc?.length||m.conditions?.length||m.spells?.length||m.damageTypes?.length>1||m.modes?.length>1)}
}
export const DEFAULT_PROFILE={speed:30,actions:[{name:'Ataque básico (ejemplo)',kind:'attack',bonus:4,dice:'1d8+2',damageType:'slashing',range:5,uses:0},{templateId:'dodge',name:'Esquivar',kind:'guard',selfOnly:true,range:0,uses:0}]}
const types=['attack','save','heal','control','guard','reaction']
export function customActions(profile){
 return (profile?.actions??DEFAULT_PROFILE.actions).slice(0,48).map((a,i)=>{
  const kind=types.includes(a.kind)?a.kind:'attack',dice=String(a.dice??'')
  if(!a.name?.trim()||(!['control','guard','reaction'].includes(kind)&&!parseDice(dice)))return null
  const save=ABILITIES.includes(a.save)?a.save:'dex',effect=['restrained','stunned','slowed','frightened','prone','poisoned','goaded'].includes(a.effect)?a.effect:'slowed'
  const selfOnly=a.selfOnly===true||kind==='guard'
  const range=selfOnly||a.areaSelf?0:Math.max(5,Math.min(600,numberOr(a.range,5))),uses=Math.max(0,Math.min(20,Math.floor(numberOr(a.uses,0))))
  const resource=typeof a.resource==='string'&&Object.hasOwn(profile?.resources??{},a.resource)?a.resource:null
  const max=resource?Math.max(0,Math.min(200,Math.floor(numberOr(profile.resources[resource]?.max,0)))):null
  const cost=resource?Math.max(1,Math.min(200,Math.floor(numberOr(a.resourceCost,1)))):0
  return {id:'custom-'+i,name:a.name.slice(0,80),kind,selfOnly,economy:kind==='reaction'?'reaction':a.economy==='bonus'?'bonus':'action',activateForm:typeof a.activateForm==='string'?a.activateForm:null,requiresForm:typeof a.requiresForm==='string'?a.requiresForm:null,tempHP:Math.max(0,Math.min(200,numberOr(a.tempHP,0))),formAC:Math.max(0,Math.min(40,numberOr(a.formAC,0))),areaSelf:a.areaSelf===true,enemiesOnly:a.enemiesOnly===true,targetType:a.targetType??null,maneuverDice:parseDice(a.maneuverDice)?a.maneuverDice:null,maneuverType:a.maneuverType,maneuverEffect:a.maneuverEffect,maneuverSave:ABILITIES.includes(a.maneuverSave)?a.maneuverSave:'str',maneuverDC:Math.max(1,Math.min(35,numberOr(a.maneuverDC,12))),maneuverSize:a.maneuverSize===true,sneakCost:Math.max(0,Math.min(10,numberOr(a.sneakCost,0))),injuredDice:parseDice(a.injuredDice)?a.injuredDice:null,formAllowed:a.formAllowed===true,slotLevel:Math.max(0,Math.min(9,numberOr(a.slotLevel,0))),spell:a.spell===true||Boolean(resource&&(/^(slot\d+|pact|arcanum\d+)$/.test(resource))),areaRadius:kind==='save'?Math.max(0,Math.min(40,numberOr(a.areaRadius,0))):0,sneakDice:parseDice(a.sneakDice)?a.sneakDice:null,resource,resourceLabel:resource?profile.resources[resource]?.label??resource:null,resourceMax:max,resourceCost:cost,strikes:kind==='attack'?Math.max(1,Math.min(8,Math.floor(numberOr(a.strikes,1)))):1,critMin:Math.max(19,Math.min(20,numberOr(a.critMin,20))),maxHealFraction:a.maxHealFraction===.5?.5:1,description:typeof a.description==='string'?a.description:'',range,longRange:range,ranged:range>5,bonus:Math.max(-10,Math.min(30,numberOr(a.bonus,4))),dc:Math.max(1,Math.min(35,numberOr(a.dc,12))),save,half:a.half===true,effect,damage:['control','guard','reaction'].includes(kind)?[]:normalizeDamage([{dice,type:a.damageType},...(Array.isArray(a.extraDamage)?a.extraDamage:[])]),uses,example:!profile?.actions}
 }).filter(Boolean)
}
export function buildCombatActions(m,side){
 if(side==='ally')return customActions(m.combatProfile)
 const rows=m.acciones??[]
 const actions=rows.flatMap((a,i)=>{
  const id='action-'+i
  const normalized=a.mechanics?actionFrom5e(a,id):actionFromOpen5e(a,id)
  // Limited abilities without a clear recharge/uses must be resolved by DM.
  return normalized&&(!normalized.limited||normalized.recharge)?[{...normalized,spell:a.is_spell===true||a.mechanics?.isSpell===true}]:[]
 })
 for(const row of rows){
  const repeat=row.mechanics?.repeat??extractRepeatedAttack(row.name,row.desc)
  if(!repeat)continue
  const a=actions.find(a=>a.kind==='attack'&&a.name.toLowerCase()===repeat.attack.toLowerCase()&&!a.recharge&&!a.limited)
  if(a)actions.push({...a,id:a.id+'-multi',name:'Multiataque · '+a.name,strikes:repeat.count})
 }
 return actions
}
export function movementSpeed(m,side){
 if(side==='ally')return Math.min(120,Math.max(0,numberOr(m.combatProfile?.speed,30)))
 const walk=String(m.velocidad??'').match(/^(\d+)\s*ft\.?/i)
 if(walk)return Math.min(120,Number(walk[1]))
 // Flight-only creatures can move in this abstract 2D map; no vertical rules.
 const alt=String(m.velocidad??'').match(/(?:fly|swim|climb|burrow)\s+(\d+)/i)
 return alt?Math.min(120,Number(alt[1])):0
}
