// Transform data tags into an independent mechanical reference. No full
// descriptive entries are copied into the encounter or local storage.
const abilities={str:'FUE',dex:'DES',con:'CON',int:'INT',wis:'SAB',cha:'CAR'}
const alignments={L:'Legal',C:'Caótico',N:'Neutral',G:'Bueno',E:'Malvado',U:'Sin alineación',A:'Cualquiera',NX:'Neutral',NY:'Neutral'}
const textArray=value=>Array.isArray(value)?value.filter(v=>typeof v==='string'):[]
const unique=items=>[...new Set(items.filter(Boolean))]
function clean(text){return String(text??'').replace(/\{@[\w]+\s+([^}]+)\}/g,(_,v)=>v.split('|')[2]||v.split('|')[0]||v).replace(/\{@\w+\}/g,'').trim()}
const names=value=>textArray(value).map(clean)
function bonusMap(obj,translate=false){
 if(!obj||typeof obj!=='object')return []
 return Object.entries(obj).filter(([k,v])=>/^[a-z ]{1,40}$/i.test(k)&&/^[+-]?\d+$/.test(String(v))).map(([k,v])=>({name:translate?abilities[k]??k:k,value:Number(v)}))
}
function damageGroups(list,key){
 return (Array.isArray(list)?list:[]).flatMap(v=>{
  if(typeof v==='string')return [{types:[clean(v)]}]
  if(!v||typeof v!=='object')return []
  if(typeof v.special==='string')return [{types:[],conditional:true}]
  const types=names(v[key])
  return types.length?[{types,conditional:Boolean(v.cond||v.note||v.preNote)}]:[]
 })
}
function getStrings(value){
 if(typeof value==='string')return [value]
 if(Array.isArray(value))return value.flatMap(getStrings)
 return value&&typeof value==='object'?Object.values(value).flatMap(getStrings):[]
}
function getTags(value){
 const tags=[]
 function walk(v){
  if(typeof v==='string'){for(const m of v.matchAll(/\{@([A-Za-z]+)(?:\s+([^}]+))?\}/g))tags.push([m[1],m[2]??''])}
  else if(Array.isArray(v))v.forEach(walk)
  else if(v&&typeof v==='object')Object.values(v).forEach(walk)
 }
 walk(value)
 return tags
}
const tagValues=(tags,key)=>unique(tags.filter(t=>t[0]===key).map(t=>t[1].split('|')[0]).filter(Boolean))
const diceValue=v=>typeof v==='string'&&/^[0-9dD+\-*/()\s.]+$/.test(v)?v.trim():null
const tagNumbers=(tags,key)=>unique(tagValues(tags,key).filter(v=>/^[+-]?\d+$/.test(v)))
function attackMode(code){
 const m={mw:'Arma cuerpo a cuerpo',rw:'Arma a distancia',ms:'Hechizo cuerpo a cuerpo',rs:'Hechizo a distancia',m:'Cuerpo a cuerpo',r:'A distancia'}
 return code.split(',').map(v=>m[v.trim()]).filter(Boolean).join(' / ')
}
// Extract only unambiguous "makes two [name] attacks"; mixed, optional
// and conditional routines remain manual. No prose is copied.
export function extractRepeatedAttack(name,description){
 if(!/^multiattack$/i.test(String(name).trim()))return null
 const cleanText=String(description).replace(/\{@(?:act|action|atk|atkr) ([^}]+)\}/gi,(_,v)=>v.split('|')[0]).trim()
 const m=cleanText.match(/^(?:The [^.]{1,80}?) makes (two|three|four|2|3|4) ([A-Za-z -]{1,40}) attacks?\.?$/i)
 if(!m)return null
 const count=({two:2,three:3,four:4})[m[1].toLowerCase()]??Number(m[1])
 return {count,attack:m[2].trim()}
}
// Attack formulas may be alternatives or conditional riders, not additive.
// Preserve only structured facts, never the descriptive prose.
function attackDamageParts(strings){
 const parts=[],conditional=[]
 for(const text of strings){
  const matches=[...text.matchAll(/\{@damage\s+([^}|]+)(?:\|[^}]*)?\}\s*\)?\s*(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage/gi)]
  let previous=0
  for(const m of matches){
   const dice=diceValue(m[1]),type=m[2].toLowerCase(),prefix=text.slice(previous,m.index),sentence=text.slice(text.lastIndexOf('.',m.index)+1,m.index)
   previous=m.index+m[0].length
   if(!dice)continue
   if(/\bif\b/i.test(sentence)){
    if(/moved\s+20\+?\s+feet straight toward/i.test(sentence)&&/extra/i.test(sentence))conditional.push({dice,type,condition:'charge',minFeet:20,effect:'prone'})
    continue // other conditional riders are left to the DM
   }
   if(/\bor\b/i.test(prefix)&&parts.length)continue // versatile/alternative damage is not additive
   parts.push({dice,type})
  }
 }
 return {parts,conditional}
}
export function summarizeTaggedAction(action){
 if(typeof action?.name!=='string')return null
 const tags=getTags([action.name,action.entries])
 const modes=unique([...tagValues(tags,'atk'),...tagValues(tags,'atkr')].map(attackMode))
 const hit=tagNumbers(tags,'hit'),dc=tagNumbers(tags,'dc'),damage=unique(tagValues(tags,'damage').map(diceValue)),dice=unique(tagValues(tags,'dice').map(diceValue))
 const conditions=tagValues(tags,'condition'),spells=tagValues(tags,'spell')
 const strings=getStrings(action.entries)
 const fullAbility={strength:'FUE',dexterity:'DES',constitution:'CON',intelligence:'INT',wisdom:'SAB',charisma:'CAR'}
 const savingThrows=unique([...tagValues(tags,'actSave').map(s=>abilities[s.toLowerCase()]??null),...strings.flatMap(t=>[...t.matchAll(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/gi)].map(m=>fullAbility[m[1].toLowerCase()]))])
 const reaches=unique(strings.flatMap(t=>[...t.matchAll(/\breach\s+(\d+)\s*(?:ft\.|feet)/gi)].map(m=>m[1])))
 const ranges=unique(strings.flatMap(t=>[...t.matchAll(/\brange\s+(\d+(?:\/\d+)?)\s*(?:ft\.|feet)/gi)].map(m=>m[1])))
 const damageTypes=unique(strings.flatMap(t=>[...t.matchAll(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage/gi)].map(m=>m[1].toLowerCase())))
 const recharge=tags.some(t=>t[0]==='recharge')?(tagNumbers(tags,'recharge')[0]??'6'):null
 const joined=strings.join(' ')
 const singleTarget=/\b(?:one|a) (?:target|creature)\b/i.test(joined)&&!/(?:cone|sphere|radius|cube|each creature|every creature|any number)/i.test(joined)
 const explicitHalf=/half (?:as much )?damage/i.test(joined)
 const targetRange=joined.match(/(?:within|range)\s+(\d+)\s*(?:ft\.|feet)/i)?.[1]??null
 const repeat=extractRepeatedAttack(action.name,joined),attackDamage=attackDamageParts(strings)
 const mechanics={...(hit.length&&attackDamage.parts.length?{attackDamage:attackDamage.parts,conditionalDamage:attackDamage.conditional}:{}),...(repeat?{repeat}:{}),modes,hit,dc,damage,dice,damageTypes,reaches,ranges,conditions,spells,savingThrows,recharge,singleTarget,explicitHalf,targetRange}
 const desc=[modes.length?modes.join(' · '):'',hit.length?'Ataque '+hit.map(n=>Number(n)>=0?'+'+Number(n):n).join('/'):'',dc.length?'CD '+dc.join('/')+(savingThrows.length?' ('+savingThrows.join('/')+')':''):'',reaches.length?'Alcance '+reaches.join('/')+' pies':'',ranges.length?'Rango '+ranges.join('/')+' pies':'',damage.length?'Daño '+damage.join(' / '):'',damageTypes.length?'Tipos: '+damageTypes.join(', '):'',dice.length?'Dados '+dice.join(' / '):'',conditions.length?'Condiciones: '+conditions.join(', '):'',spells.length?'Hechizos: '+spells.join(', '):'',recharge?'Recarga '+(recharge==='6'?'6':recharge+'–6'):''].filter(Boolean).join(' · ')
 return {name:clean(action.name),desc:desc||'Consulta el efecto y condiciones exactas en la fuente original.',mechanics}
}
function spellcasting(raw){
 return (Array.isArray(raw)?raw:[]).map(s=>{
  const levels=Object.entries(s.spells??{}).map(([level,v])=>({label:level==='0'?'Trucos':'Nivel '+level,slots:Number.isInteger(v?.slots)?v.slots:null,spells:unique(names(v?.spells))}))
  const groups=['will','constant'].filter(k=>Array.isArray(s[k])).map(k=>({label:k==='will'?'A voluntad':'Constante',spells:unique(names(s[k]))}))
  for(const [kind,label] of [['daily','Día'],['rest','Descanso'],['weekly','Semana']])for(const [freq,list] of Object.entries(s[kind]??{}))groups.push({label:freq.replace('e','')+'/'+label+(freq.endsWith('e')?' por hechizo':''),spells:unique(names(list))})
  const tags=getTags(s.headerEntries)
  return {name:clean(s.name??'Lanzamiento de conjuros'),ability:abilities[s.ability]??null,dc:tagNumbers(tags,'dc'),hit:tagNumbers(tags,'hit'),groups:[...groups,...levels].filter(g=>g.spells.length)}
 })
}
const actions=rows=>(Array.isArray(rows)?rows:[]).map(summarizeTaggedAction).filter(Boolean)
export function buildFiveToolsStatblock(raw){
 return {
  alignment:Array.isArray(raw.alignment)?(raw.alignment.every(v=>typeof v==='string')?raw.alignment.map(v=>alignments[v]??'').filter(Boolean).join(' '):'Variable'):'',
  hpFormula:diceValue(raw.hp?.formula),armorClasses:(Array.isArray(raw.ac)?raw.ac:[]).map(v=>typeof v==='number'?{value:v}:{value:v?.ac,conditional:Boolean(v?.condition)}).filter(v=>Number.isFinite(v.value)),
  saves:bonusMap(raw.save,true),skills:bonusMap(raw.skill),senses:names(raw.senses),languages:names(raw.languages),
  passive:Number.isFinite(raw.passive)?raw.passive:null,hover:raw.speed?.canHover===true,
  vulnerabilities:damageGroups(raw.vulnerable,'vulnerable'),resistances:damageGroups(raw.resist,'resist'),immunities:damageGroups(raw.immune,'immune'),conditionImmunities:damageGroups(raw.conditionImmune,'conditionImmune'),
  traits:actions(raw.trait),actions:actions(raw.action),bonusActions:actions(raw.bonus),reactions:actions(raw.reaction),legendaryActions:actions(raw.legendary),mythicActions:actions(raw.mythic),spellcasting:spellcasting(raw.spellcasting),
  environments:unique(names(raw.environment)),proficiency:Number.isFinite(raw.pb)?raw.pb:null
 }
}
