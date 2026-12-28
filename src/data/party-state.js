import {CLASS_OPTIONS,buildCharacterPool,defaultModifiers,inferClass,refreshPool,POOL_VERSION,defaultHealingThreshold} from './character-pool.js'

export const PARTY_KEY='el-tablero-parties-v1'
export const ACTIVE_KEY='el-tablero-active-party-v1'
const roles=['wizard','fighter','cleric','rogue','paladin','ranger','druid','barbarian','sorcerer','monk','warlock','artificer']
const dice={barbarian:12,fighter:10,paladin:10,ranger:10,wizard:6,sorcerer:6}
const armor={barbarian:15,fighter:17,paladin:17,ranger:15,cleric:16,artificer:16,monk:15,rogue:14,bard:14,druid:14,warlock:14,wizard:13,sorcerer:13}
export const clamp=(v,min,max,fallback=min)=>Math.max(min,Math.min(max,Math.trunc(Number(v)||fallback)))
const trainedSaves={artificer:['con','int'],barbarian:['str','con'],bard:['dex','cha'],cleric:['wis','cha'],druid:['int','wis'],fighter:['str','con'],monk:['str','dex'],paladin:['wis','cha'],ranger:['str','dex'],rogue:['dex','int'],sorcerer:['con','cha'],warlock:['wis','cha'],wizard:['int','wis']}
function estimateMods(klass,level){
 const mods=defaultModifiers(klass),primary=CLASS_OPTIONS.find(c=>c.id===klass)?.primary
 if(primary)mods[primary]=level>=8?5:level>=4?4:3
 return mods
}
function estimateSaves(klass,level,mods){
 const pb=2+Math.floor((level-1)/4)
 return Object.fromEntries(Object.entries(mods).map(([k,v])=>[k,v+(trainedSaves[klass]?.includes(k)?pb:0)]))
}
export const hitDie=klass=>dice[klass]??8
export function estimatedHP(klass,level,con=2){
 const die=hitDie(klass)
 return Math.max(level,die+con+(level-1)*(Math.floor(die/2)+1+con))
}
export function createMember({id,name,classId='fighter',level=5,subclass,estimated=true}){
 const cls=CLASS_OPTIONS.find(c=>c.id===classId)??CLASS_OPTIONS.find(c=>c.id==='fighter')
 const mods=estimateMods(cls.id,level),sub=subclass??(level>=3?cls.subclasses[0]:'')
 const pool=buildCharacterPool({classId:cls.id,subclass:sub,level,modifiers:mods})
 return {id,name,role:cls.label,level,hp:estimatedHP(cls.id,level,mods.con),ac:armor[cls.id]??14,initiative:0,estimated,combatProfile:{speed:30,characterClass:cls.id,subclass:sub,modifiers:mods,saves:estimateSaves(cls.id,level,mods),resources:pool.resources,actions:pool.actions,poolLevel:level,poolClass:cls.id,poolVersion:POOL_VERSION,healThreshold:defaultHealingThreshold(cls.id)}}
}
export const DEFAULT_PARTY={id:'demo',name:'Aventureros',members:roles.slice(0,4).map((classId,i)=>createMember({id:'demo'+(i+1),name:'Personaje '+(i+1),classId,level:5}))}
export function applyCombatProfile(member,profile){
 const role=CLASS_OPTIONS.find(c=>c.id===profile.characterClass)?.label??member.role
 if(!member.estimated||!profile.characterClass)return {...member,role,combatProfile:profile}
 const mods=profile.modifiers??defaultModifiers(profile.characterClass),old=member.combatProfile
 const saves=estimateSaves(profile.characterClass,member.level,mods)
 for(const [key,value] of Object.entries(old?.saves??{})){
  const before=estimateSaves(old.characterClass??profile.characterClass,member.level,old.modifiers??mods)[key]
  if(value!==before&&value!==old.modifiers?.[key])saves[key]=value
 }
 // Explicit saves edited in the form itself must win.
 if(old?.saves!==profile.saves)for(const [key,value] of Object.entries(profile.saves??{}))if(value!==old?.saves?.[key])saves[key]=value
 return {...member,role,hp:estimatedHP(profile.characterClass,member.level,mods.con),ac:armor[profile.characterClass]??member.ac,combatProfile:{...profile,saves}}
}
export function loadParties(storage){
 try{
  storage??=globalThis.localStorage
  const v=JSON.parse(storage?.getItem(PARTY_KEY))
  if(Array.isArray(v)&&v.length&&v.every(p=>p&&typeof p.id==='string'&&Array.isArray(p.members)))return v.map(p=>({...p,members:p.members.map(m=>memberClass(m)&&m.combatProfile?.poolVersion!==POOL_VERSION?updateMemberBuild(m):m)}))
 }catch{}
 return [DEFAULT_PARTY]
}
export function loadActiveParty(parties,storage){
 try{storage??=globalThis.localStorage;const id=storage?.getItem(ACTIVE_KEY);if(parties.some(p=>p.id===id))return id}catch{}
 return parties[0]?.id??'demo'
}
export function savePartyState(parties,activeId,storage){
 try{storage??=globalThis.localStorage;storage.setItem(PARTY_KEY,JSON.stringify(parties));storage.setItem(ACTIVE_KEY,activeId);return true}catch{return false}
}
export function partyParams(party){
 const members=party?.members??[]
 return {players:clamp(members.length,1,12,4),level:clamp(Math.round(members.reduce((n,m)=>n+clamp(m.level,1,20,5),0)/members.length),1,20,5)}
}
export function memberClass(m){return inferClass(m.role)||m.combatProfile?.characterClass||''}
// Update generated fields; homebrew actions and explicit HP/AC remain intact.
export function updateMemberBuild(member,changes={}){
 const next={...member,...changes},oldProfile=member.combatProfile,level=clamp(next.level,1,20,5)
 const existing=oldProfile?.characterClass||inferClass(member.role)
 const klass=changes.role!==undefined?inferClass(next.role):memberClass(next)
 if(!klass)return {...next,level,...(changes.role!==undefined?{combatProfile:{...oldProfile,characterClass:'',subclass:'',actions:(oldProfile?.actions??[]).filter(a=>!a.templateId),resources:{}}}:{})}
 const classChanged=klass!==existing
 let mods=classChanged?estimateMods(klass,level):(oldProfile?.modifiers??estimateMods(klass,level))
 if(next.estimated){
  const base=estimateMods(klass,clamp(oldProfile?.poolLevel??member.level,1,20,5)),scaled=estimateMods(klass,level)
  mods=classChanged?scaled:Object.fromEntries(Object.entries(scaled).map(([k,v])=>[k,mods[k]===base[k]||mods[k]===defaultModifiers(klass)[k]?v:mods[k]??v]))
 }
 const subclass=classChanged?'':oldProfile?.subclass??''
 const pool=buildCharacterPool({classId:klass,subclass,level,modifiers:mods})
 const previous=existing?buildCharacterPool({classId:existing,subclass:oldProfile?.subclass??'',level:clamp(oldProfile?.poolLevel??member.level,1,20,5),modifiers:oldProfile?.modifiers??defaultModifiers(existing)}):null
 const profile=refreshPool(oldProfile,pool,previous)
 if(next.estimated){const before=oldProfile?.saves??{},oldMods=oldProfile?.modifiers??estimateMods(klass,member.level),oldExpected=estimateSaves(klass,clamp(member.level,1,20,5),oldMods)
  profile.saves=Object.fromEntries(Object.entries(estimateSaves(klass,level,mods)).map(([k,v])=>[k,before[k]===oldExpected[k]||before[k]===oldMods[k]||before[k]==null?v:before[k]]))
 }
 let hp=next.hp,ac=next.ac
 if(next.estimated){hp=estimatedHP(klass,level,mods.con);ac=armor[klass]??14}
 return {...next,level,hp,ac,role:CLASS_OPTIONS.find(c=>c.id===klass)?.label??next.role,combatProfile:profile}
}
// Only encounter copies are resized. Saved parties are never truncated or filled.
export function prepareEncounterParty(party,params){
 const count=clamp(params.players,1,12,4),level=clamp(params.level,1,20,5)
 const source=party?.members??[],used=new Set(source.map(m=>m.id))
 const members=source.slice(0,count).map((m,i)=>{
  const known=memberClass(m)
  // A saved real character retains its real level/PV. The generator's average
  // is applied to estimated/default characters, not to customized real fichas.
  const isDemo=m.estimated===true||(/^demo\d+$/.test(m.id)&&m.name==='Personaje '+(i+1))
  if(isDemo){
   return updateMemberBuild({...m,estimated:true},{level})
  }
  if(known&&m.combatProfile?.poolLevel===m.level&&m.combatProfile?.poolClass===known&&m.combatProfile?.poolVersion===POOL_VERSION&&m.combatProfile?.actions?.length)return m
  if(known){const provisional=(!m.combatProfile||!m.combatProfile.actions?.length)&&m.hp===10&&m.ac===10;return updateMemberBuild(provisional?{...m,estimated:true}:m,provisional?{level}:{} )}
  if(m.combatProfile?.actions?.some(a=>!a.templateId)&&m.combatProfile.actions.some(a=>a.name!=='Ataque básico (ejemplo)'))return m
  // Unknown legacy entries get a usable provisional build without changing the saved record.
  const fallback=createMember({id:m.id,name:m.name,classId:roles[i%roles.length],level:clamp(m.level,1,20,level)})
  return {...fallback,...m,combatProfile:fallback.combatProfile,hp:m.hp>10?m.hp:fallback.hp,ac:m.ac>10?m.ac:fallback.ac,estimated:true,role:m.role||fallback.role}
 })
 while(members.length<count){
  let i=members.length,id='encounter-pj-'+(i+1);while(used.has(id))id+='-x';used.add(id)
  members.push(createMember({id,name:'PJ estimado '+(i+1),classId:roles[i%roles.length],level}))
 }
 return {...party,name:party?.name??'Aventureros',members,estimatedCount:members.filter(m=>m.estimated).length,omittedCount:Math.max(0,source.length-count)}
}

// A simulation owns a detached snapshot. Browsing or editing the library
// cannot change combatants, and loading a saved party is an explicit action.
export function createSimulationSnapshot({party,params,monsters,name,id}){
 return {id,name,params:structuredClone(params),party:structuredClone(prepareEncounterParty(party,params)),monsters:structuredClone(monsters)}
}
export function copySavedPartyForSimulation(party){
 const members=(party?.members??[]).slice(0,12).map(member=>prepareEncounterParty({members:[member]},{players:1,level:clamp(member.level,1,20,5)}).members[0])
 return structuredClone({...party,members,estimatedCount:members.filter(m=>m.estimated).length,omittedCount:0})
}
