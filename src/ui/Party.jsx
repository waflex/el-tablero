import {useRef,useState} from 'react'
import Icon from './Icon'
import Portrait from './Portrait'
import TokenGenerator from './TokenGenerator'
import {DEFAULT_PROFILE,DAMAGE_TYPES,ABILITIES,parseDice} from './combat-actions'
import CharacterBuilder from './CharacterBuilder'
import {CLASS_OPTIONS,MAX_ACTIONS,defaultHealingThreshold} from '../data/character-pool'
import {createMember,updateMemberBuild,memberClass,applyCombatProfile,hitDie} from '../data/party-state'
export {DEFAULT_PARTY,loadParties} from '../data/party-state'
const defaultAbility=()=>({name:'Nueva habilidad',kind:'attack',bonus:4,dice:'1d8+2',damageType:'slashing',range:5,dc:12,save:'dex',half:false,effect:'slowed',uses:0})
const saveLabels={str:'FUE',dex:'DES',con:'CON',int:'INT',wis:'SAB',cha:'CAR'}
function CombatProfile({member,onChange}){
 const profile=member.combatProfile??DEFAULT_PROFILE
 const update=(k,v)=>onChange({...profile,[k]:v})
 const patch=(i,k,v)=>update('actions',profile.actions.map((a,j)=>j===i?{...a,[k]:v}:a))
 return <details className="party-combat-profile"><summary>Constructor de personaje · habilidades y movimiento ({profile.actions.length})</summary>
  <CharacterBuilder member={member} profile={profile} onChange={onChange}/>
  {!member.combatProfile&&<p className="small">El ataque y Esquivar de ejemplo son el perfil provisional. Añade el pool de tu clase o configura las habilidades reales.</p>}
  <div className="profile-speed"><label>Curación automática bajo (%)<input type="number" min="0" max="100" value={profile.healThreshold??defaultHealingThreshold(profile.characterClass)} onChange={e=>update('healThreshold',Math.max(0,Math.min(100,Number(e.target.value)||0)))}/><small>IA: curación a aliados bajo este umbral; 0 PV siempre tiene prioridad.</small></label><label>Movimiento (pies)<input type="number" min="0" max="120" step="5" value={profile.speed??30} onChange={e=>update('speed',Math.max(0,Math.min(120,Number(e.target.value)||0)))}/></label></div>
  <p className="small">Bonos de salvación (0 si no se definen).</p><div className="profile-saves">{ABILITIES.map(k=><label key={k}>{saveLabels[k]}<input type="number" min="-10" max="20" value={profile.saves?.[k]??0} onChange={e=>update('saves',{...(profile.saves??{}),[k]:Math.max(-10,Math.min(20,Number(e.target.value)||0))})}/></label>)}</div>
  {Object.keys(profile.resources??{}).length>0&&<div className="profile-resources"><p className="eyebrow">RECURSOS POR COMBATE</p><div className="profile-saves">{Object.entries(profile.resources).map(([k,r])=><label key={k}>{r.label}<input type="number" min="0" max="200" value={r.max} onChange={e=>update('resources',{...profile.resources,[k]:{...r,max:Math.max(0,Math.min(200,Number(e.target.value)||0))}})}/></label>)}</div></div>}
  <div className="profile-actions">{profile.actions.map((a,i)=><div className="profile-action" key={i}>
    <label>Nombre<input maxLength={80} value={a.name??''} onChange={e=>patch(i,'name',e.target.value)}/></label>
    <label>Tipo<select value={a.kind??'attack'} onChange={e=>patch(i,'kind',e.target.value)}><option value="attack">Ataque / conjuro con ataque</option><option value="save">Daño con salvación</option><option value="heal">Curación</option><option value="control">Control por salvación</option><option value="guard">Defensa / Esquivar</option><option value="reaction">Reacción / Contrahechizo</option></select></label>
    {a.kind!=='guard'&&<label>Alcance (pies)<input type="number" min="0" max="600" value={a.range??5} onChange={e=>patch(i,'range',Math.max(0,Math.min(600,Number(e.target.value)||0)))}/></label>}
    {a.kind==='attack'&&<><label>Bonificador de ataque<input type="number" min="-10" max="30" value={a.bonus??4} onChange={e=>patch(i,'bonus',Number(e.target.value)||0)}/></label><label>Tiradas de ataque<input type="number" min="1" max="8" value={a.strikes??1} onChange={e=>patch(i,'strikes',Math.max(1,Math.min(8,Number(e.target.value)||1)))}/></label></>}
    {['save','control','reaction'].includes(a.kind)&&<><label>CD<input type="number" min="1" max="35" value={a.dc??12} onChange={e=>patch(i,'dc',Number(e.target.value)||12)}/></label><label>Salvación<select value={a.save??'dex'} onChange={e=>patch(i,'save',e.target.value)}>{ABILITIES.map(k=><option key={k} value={k}>{saveLabels[k]}</option>)}</select></label></>}
    {!['control','guard','reaction'].includes(a.kind)&&<label>Dados<input value={a.dice??''} placeholder="2d6+3" onChange={e=>patch(i,'dice',e.target.value)}/>{!parseDice(a.dice)&&<small>Formato inválido.</small>}</label>}
    {!['heal','control','guard','reaction'].includes(a.kind)&&<label>Tipo de daño<select value={a.damageType??'slashing'} onChange={e=>patch(i,'damageType',e.target.value)}>{DAMAGE_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>}
    {a.kind==='save'&&<label>Éxito<select value={a.half?'half':'none'} onChange={e=>patch(i,'half',e.target.value==='half')}><option value="none">Sin daño</option><option value="half">Mitad del daño</option></select></label>}
    {a.kind==='control'&&<label>Efecto (1 turno)<select value={a.effect??'slowed'} onChange={e=>patch(i,'effect',e.target.value)}><option value="slowed">Ralentizado</option><option value="restrained">Restringido</option><option value="stunned">Aturdido</option><option value="prone">Derribado</option><option value="frightened">Asustado</option><option value="poisoned">Envenenado</option><option value="goaded">Provocado</option></select></label>}
    {a.kind==='heal'&&<label>Objetivo<select value={a.selfOnly?'self':'ally'} onChange={e=>patch(i,'selfOnly',e.target.value==='self')}><option value="ally">Aliado o uno mismo</option><option value="self">Solo uno mismo</option></select></label>}
    {Object.keys(profile.resources??{}).length>0&&<><label>Recurso compartido<select value={a.resource??''} onChange={e=>patch(i,'resource',e.target.value||null)}><option value="">Ninguno</option>{Object.entries(profile.resources).map(([k,r])=><option key={k} value={k}>{r.label}</option>)}</select></label>{a.resource&&<label>Coste del recurso<input type="number" min="1" max="200" value={a.resourceCost??1} onChange={e=>patch(i,'resourceCost',Math.max(1,Math.min(200,Number(e.target.value)||1)))}/></label>}</>}
    <label>Economía<select value={a.economy??'action'} onChange={e=>patch(i,'economy',e.target.value)}><option value="action">Acción</option><option value="bonus">Acción adicional</option></select></label>
    <label>Usos (0 = sin límite)<input type="number" min="0" max="20" value={a.uses??0} onChange={e=>patch(i,'uses',Math.max(0,Math.min(20,Number(e.target.value)||0)))}/></label>
    <button className="button" onClick={()=>update('actions',profile.actions.filter((_,j)=>j!==i))}>Quitar habilidad</button>{(a.sneakDice||a.maneuverDice||a.activateForm||a.requiresForm)&&<p className="small ability-special">{a.sneakDice?"Ataque furtivo +"+a.sneakDice+" · ": ""}{a.maneuverDice?"Dado adicional "+a.maneuverDice+" · ": ""}{a.activateForm?"Activa forma · ":""}{a.description}</p>}
  </div>)}</div>
  <button className="button" disabled={profile.actions.length>=MAX_ACTIONS} onClick={()=>update('actions',[...profile.actions,defaultAbility()])}>+ Habilidad</button>
  <p className="small">Estas son estadísticas configuradas por ti; los efectos complejos se aplican manualmente.</p>
 </details>
}
export default function Party({parties,setParties,activeId,setActiveId,onUse,tokenImages,onSetToken,onResetToken,storageOK}) {
 const [editingToken,setEditingToken]=useState(null),[groupLevel,setGroupLevel]=useState(5),[portableMessage,setPortableMessage]=useState('')
 const fileInput=useRef(null)
 const active=parties.find(p=>p.id===activeId)??parties[0]
 const exportParty=()=>{
  const blob=new Blob([JSON.stringify({version:1,party:active},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob)
  const a=document.createElement('a');a.href=url;a.download='el-tablero-party.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 const importParty=async file=>{
  if(!file)return
  try{
   if(file.size>1_000_000)throw Error('Archivo demasiado grande.')
   const data=JSON.parse(await file.text()),p=data.party
   if(data.version!==1||typeof p?.name!=='string'||!Array.isArray(p.members)||p.members.length>12||!p.members.every(m=>typeof m?.name==='string'&&Number.isFinite(m.level)&&m.level>=1&&m.level<=20&&Number.isFinite(m.hp)&&m.hp>=1&&Number.isFinite(m.ac)&&m.ac>=1&&(!m.combatProfile||Array.isArray(m.combatProfile.actions)&&m.combatProfile.actions.length<=MAX_ACTIONS&&m.combatProfile.actions.every(a=>typeof a?.name==='string'))))throw Error('Formato de grupo inválido.')
   const id=crypto.randomUUID()
   setParties(old=>[...old,{...p,id,name:p.name.slice(0,60),members:p.members.map(m=>({...m,id:crypto.randomUUID()}))}]);setActiveId(id);setPortableMessage('Grupo importado como copia nueva.')
  }catch(e){setPortableMessage(e.message)}
  finally{if(fileInput.current)fileInput.current.value=''}
 }
 const patch=(field,value)=>setParties(old=>old.map(p=>p.id===active.id?{...p,[field]:value}:p))
 const updateMember=(id,field,value)=>patch('members',active.members.map(m=>{
  if(m.id!==id)return m
  if(field==='level'||field==='role')return updateMemberBuild(m,{[field]:value})
  if(field==='combatProfile')return applyCombatProfile(m,value)
  if(field==='estimated')return value?updateMemberBuild({...m,estimated:true}):{...m,estimated:false}
  return {...m,[field]:value,...(['hp','ac'].includes(field)?{estimated:false}:{})}
 }))
 return <div className="party-page panel"><div className="section-head party-page-heading"><div><p className="eyebrow">CUADERNO DEL DM</p><h1>Mis grupos</h1><p>{storageOK?'Configuraciones guardadas automáticamente en este navegador. No requiere cuenta.':'No se pudo guardar en este navegador. Los cambios siguen disponibles durante la sesión.'}</p></div><div className="party-heading-tools"><div className="party-heading-actions" role="group" aria-label="Gestionar grupos"><button className="button" onClick={exportParty} title="Guardar el grupo actual como archivo JSON">Exportar grupo</button><button className="button" onClick={()=>fileInput.current?.click()} title="Importar una copia JSON">Importar grupo</button><button className="button primary" onClick={()=>{const id=crypto.randomUUID();setParties(old=>[...old,{id,name:'Nuevo grupo',members:[]}]);setActiveId(id)}}><Icon name="plus"/> Nuevo grupo</button></div><input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={e=>importParty(e.target.files?.[0])}/><small>Importa o exporta una copia JSON para usarla en otro navegador.</small></div></div>
 {portableMessage&&<p className="party-portable-status" role="status">{portableMessage}</p>}<div className="party-layout"><aside className="party-list">{parties.map(p=><button key={p.id} onClick={()=>setActiveId(p.id)} className={p.id===active.id?'selected':''}>{p.name||'Sin nombre'} <small>{p.members.length} PJ</small></button>)}</aside><section><label>Nombre del grupo<input value={active.name} onChange={e=>patch('name',e.target.value)} maxLength={60}/></label><div className="party-level-control"><label>Nivel de todos<select value={groupLevel} onChange={e=>setGroupLevel(Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label><button className="button" disabled={!active.members.length} onClick={()=>patch('members',active.members.map(m=>updateMemberBuild(m,{level:groupLevel})))}>Actualizar nivel y habilidades</button></div><div className="flex-actions member-toolbar"><button className="button" disabled={active.members.length>=12} onClick={()=>patch('members',[...active.members,createMember({id:crypto.randomUUID(),name:'Nuevo personaje',classId:'fighter',level:active.members[0]?.level??5})])}>+ Personaje</button><button className="button primary" disabled={!active.members.length} onClick={()=>onUse(active)}>Usar en encuentro</button></div><div className="member-list">{active.members.map(m=><article className="member-edit" key={m.id}><button className="party-token-button" onClick={()=>setEditingToken(editingToken===m.id?null:m.id)} title="Cambiar retrato"><Portrait variant="ally" creature={m} tokenImages={tokenImages}/></button><label>Nombre<input value={m.name} onChange={e=>updateMember(m.id,'name',e.target.value)} /></label><label>Clase<select value={memberClass(m)} onChange={e=>updateMember(m.id,'role',CLASS_OPTIONS.find(c=>c.id===e.target.value)?.label??'PJ')}><option value="">Personalizada / sin clase</option>{CLASS_OPTIONS.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>{[['level','Nivel',1,20],['hp','PV',1,999],['ac','CA',1,40],['initiative','Iniciativa',-20,99]].map(([field,label,min,max])=><label key={field}>{label}{field==='level'?<select value={m.level} onChange={e=>updateMember(m.id,'level',Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select>:<input type="number" min={min} max={max} value={m[field]} onChange={e=>updateMember(m.id,field,Math.max(min,Math.min(max,Number(e.target.value)||0)))}/>}</label>)}<button aria-label={'Quitar '+m.name} onClick={()=>patch('members',active.members.filter(v=>v.id!==m.id))} className="small-button">×</button><div className="party-member-meta"><label className="estimate-toggle"><input type="checkbox" checked={m.estimated===true} onChange={e=>updateMember(m.id,'estimated',e.target.checked)}/> Estimar PV y CA por clase/nivel</label>{m.estimated&&<small title="PV promedio fijo: dado máximo al nivel 1, promedio redondeado hacia arriba en cada nivel posterior, más Constitución por nivel.">d{hitDie(memberClass(m))} · CON {m.combatProfile?.modifiers?.con>=0?'+':''}{m.combatProfile?.modifiers?.con??2} · {m.hp} PV estimados</small>}<small>{m.combatProfile?.actions?.length??0} habilidades · {(Object.values(m.combatProfile?.resources??{}).filter(r=>r.level).map(r=>'N'+r.level+': '+r.max).join(' · '))||'Sin espacios de conjuro'}</small></div><CombatProfile member={m} onChange={next=>updateMember(m.id,'combatProfile',next)}/>{editingToken===m.id&&<div className="party-token-editor"><TokenGenerator creature={m} variant="ally" tokenImages={tokenImages} onSet={onSetToken} onReset={onResetToken}/></div>}</article>)}</div>
 </section></div></div>
}
