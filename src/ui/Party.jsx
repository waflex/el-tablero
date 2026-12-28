import {useState} from 'react'
import Icon from './Icon'
import Portrait from './Portrait'
import TokenGenerator from './TokenGenerator'
import {DEFAULT_PROFILE,DAMAGE_TYPES,ABILITIES,parseDice} from './combat-actions'
import CharacterBuilder from './CharacterBuilder'
import {buildCharacterPool,MAX_ACTIONS,defaultModifiers} from '../data/character-pool'
const demo=(id,name,role,klass,level,hp,ac,initiative,subclass='')=>{
 const mods=defaultModifiers(klass),pool=buildCharacterPool({classId:klass,subclass,level,modifiers:mods})
 return {id,name,role,level,hp,ac,initiative,combatProfile:{speed:30,characterClass:klass,subclass,modifiers:mods,saves:mods,resources:pool.resources,actions:pool.actions}}
}
export const DEFAULT_PARTY={name:'Aventureros',members:[
 demo('demo1','Personaje 1','Mago','wizard',5,32,13,18,'Evocador'),
 demo('demo2','Personaje 2','Guerrero','fighter',5,49,17,16,'Campeón'),
 demo('demo3','Personaje 3','Clérigo','cleric',5,40,16,12,'Dominio de la Vida'),
 demo('demo4','Personaje 4','Pícaro','rogue',5,31,14,10,'Ladrón')
]}
export function loadParties(){try{const v=JSON.parse(localStorage.getItem('el-tablero-parties-v1'));return Array.isArray(v)&&v.length?v:[{...DEFAULT_PARTY,id:'demo'}]}catch{return [{...DEFAULT_PARTY,id:'demo'}]}}
const defaultAbility=()=>({name:'Nueva habilidad',kind:'attack',bonus:4,dice:'1d8+2',damageType:'slashing',range:5,dc:12,save:'dex',half:false,effect:'slowed',uses:0})
const saveLabels={str:'FUE',dex:'DES',con:'CON',int:'INT',wis:'SAB',cha:'CAR'}
function CombatProfile({member,onChange}){
 const profile=member.combatProfile??DEFAULT_PROFILE
 const update=(k,v)=>onChange({...profile,[k]:v})
 const patch=(i,k,v)=>update('actions',profile.actions.map((a,j)=>j===i?{...a,[k]:v}:a))
 return <details className="party-combat-profile"><summary>Constructor de personaje · habilidades y movimiento ({profile.actions.length})</summary>
  <CharacterBuilder member={member} profile={profile} onChange={onChange}/>
  {!member.combatProfile&&<p className="small">El ataque y Esquivar de ejemplo son el perfil provisional. Añade el pool de tu clase o configura las habilidades reales.</p>}
  <div className="profile-speed"><label>Movimiento (pies)<input type="number" min="0" max="120" step="5" value={profile.speed??30} onChange={e=>update('speed',Math.max(0,Math.min(120,Number(e.target.value)||0)))}/></label></div>
  <p className="small">Bonos de salvación (0 si no se definen).</p><div className="profile-saves">{ABILITIES.map(k=><label key={k}>{saveLabels[k]}<input type="number" min="-10" max="20" value={profile.saves?.[k]??0} onChange={e=>update('saves',{...(profile.saves??{}),[k]:Math.max(-10,Math.min(20,Number(e.target.value)||0))})}/></label>)}</div>
  {Object.keys(profile.resources??{}).length>0&&<div className="profile-resources"><p className="eyebrow">RECURSOS POR COMBATE</p><div className="profile-saves">{Object.entries(profile.resources).map(([k,r])=><label key={k}>{r.label}<input type="number" min="0" max="200" value={r.max} onChange={e=>update('resources',{...profile.resources,[k]:{...r,max:Math.max(0,Math.min(200,Number(e.target.value)||0))}})}/></label>)}</div></div>}
  <div className="profile-actions">{profile.actions.map((a,i)=><div className="profile-action" key={i}>
    <label>Nombre<input maxLength={80} value={a.name??''} onChange={e=>patch(i,'name',e.target.value)}/></label>
    <label>Tipo<select value={a.kind??'attack'} onChange={e=>patch(i,'kind',e.target.value)}><option value="attack">Ataque / conjuro con ataque</option><option value="save">Daño con salvación</option><option value="heal">Curación</option><option value="control">Control por salvación</option><option value="guard">Defensa / Esquivar</option></select></label>
    {a.kind!=='guard'&&<label>Alcance (pies)<input type="number" min="0" max="600" value={a.range??5} onChange={e=>patch(i,'range',Math.max(0,Math.min(600,Number(e.target.value)||0)))}/></label>}
    {a.kind==='attack'&&<><label>Bonificador de ataque<input type="number" min="-10" max="30" value={a.bonus??4} onChange={e=>patch(i,'bonus',Number(e.target.value)||0)}/></label><label>Tiradas de ataque<input type="number" min="1" max="4" value={a.strikes??1} onChange={e=>patch(i,'strikes',Math.max(1,Math.min(4,Number(e.target.value)||1)))}/></label></>}
    {['save','control'].includes(a.kind)&&<><label>CD<input type="number" min="1" max="35" value={a.dc??12} onChange={e=>patch(i,'dc',Number(e.target.value)||12)}/></label><label>Salvación<select value={a.save??'dex'} onChange={e=>patch(i,'save',e.target.value)}>{ABILITIES.map(k=><option key={k} value={k}>{saveLabels[k]}</option>)}</select></label></>}
    {!['control','guard'].includes(a.kind)&&<label>Dados<input value={a.dice??''} placeholder="2d6+3" onChange={e=>patch(i,'dice',e.target.value)}/>{!parseDice(a.dice)&&<small>Formato inválido.</small>}</label>}
    {!['heal','control','guard'].includes(a.kind)&&<label>Tipo de daño<select value={a.damageType??'slashing'} onChange={e=>patch(i,'damageType',e.target.value)}>{DAMAGE_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>}
    {a.kind==='save'&&<label>Éxito<select value={a.half?'half':'none'} onChange={e=>patch(i,'half',e.target.value==='half')}><option value="none">Sin daño</option><option value="half">Mitad del daño</option></select></label>}
    {a.kind==='control'&&<label>Efecto (1 turno)<select value={a.effect??'slowed'} onChange={e=>patch(i,'effect',e.target.value)}><option value="slowed">Ralentizado</option><option value="restrained">Restringido</option><option value="stunned">Aturdido</option></select></label>}
    {a.kind==='heal'&&<label>Objetivo<select value={a.selfOnly?'self':'ally'} onChange={e=>patch(i,'selfOnly',e.target.value==='self')}><option value="ally">Aliado o uno mismo</option><option value="self">Solo uno mismo</option></select></label>}
    {Object.keys(profile.resources??{}).length>0&&<><label>Recurso compartido<select value={a.resource??''} onChange={e=>patch(i,'resource',e.target.value||null)}><option value="">Ninguno</option>{Object.entries(profile.resources).map(([k,r])=><option key={k} value={k}>{r.label}</option>)}</select></label>{a.resource&&<label>Coste del recurso<input type="number" min="1" max="200" value={a.resourceCost??1} onChange={e=>patch(i,'resourceCost',Math.max(1,Math.min(200,Number(e.target.value)||1)))}/></label>}</>}
    <label>Usos (0 = sin límite)<input type="number" min="0" max="20" value={a.uses??0} onChange={e=>patch(i,'uses',Math.max(0,Math.min(20,Number(e.target.value)||0)))}/></label>
    <button className="button" onClick={()=>update('actions',profile.actions.filter((_,j)=>j!==i))}>Quitar habilidad</button>
  </div>)}</div>
  <button className="button" disabled={profile.actions.length>=MAX_ACTIONS} onClick={()=>update('actions',[...profile.actions,defaultAbility()])}>+ Habilidad</button>
  <p className="small">Estas son estadísticas configuradas por ti; los efectos complejos se aplican manualmente.</p>
 </details>
}
export default function Party({parties,setParties,activeId,setActiveId,onUse,tokenImages,onSetToken,onResetToken}) {
 const [editingToken,setEditingToken]=useState(null)
 const active=parties.find(p=>p.id===activeId)??parties[0]
 const patch=(field,value)=>setParties(old=>old.map(p=>p.id===active.id?{...p,[field]:value}:p))
 const updateMember=(id,field,value)=>patch('members',active.members.map(m=>m.id===id?{...m,[field]:value}:m))
 return <div className="party-page panel"><div className="section-head"><div><p className="eyebrow">CUADERNO DEL DM</p><h1>Mis parties</h1><p>Configuraciones guardadas en este navegador. No requiere cuenta.</p></div><button className="button" onClick={()=>{const id=crypto.randomUUID();setParties(old=>[...old,{id,name:'Nueva party',members:[]}]);setActiveId(id)}}><Icon name="plus"/> Nueva party</button></div>
 <div className="party-layout"><aside className="party-list">{parties.map(p=><button key={p.id} onClick={()=>setActiveId(p.id)} className={p.id===active.id?'selected':''}>{p.name||'Sin nombre'} <small>{p.members.length} PJ</small></button>)}</aside><section><label>Nombre de la party<input value={active.name} onChange={e=>patch('name',e.target.value)} maxLength={60}/></label><div className="member-list">{active.members.map(m=><article className="member-edit" key={m.id}><button className="party-token-button" onClick={()=>setEditingToken(editingToken===m.id?null:m.id)} title="Cambiar retrato"><Portrait variant="ally" creature={m} tokenImages={tokenImages}/></button><label>Nombre<input value={m.name} onChange={e=>updateMember(m.id,'name',e.target.value)} /></label><label>Clase<input value={m.role} onChange={e=>updateMember(m.id,'role',e.target.value)}/></label>{[['level','Nivel',1,20],['hp','PV',1,999],['ac','CA',1,40],['initiative','Iniciativa',-20,99]].map(([field,label,min,max])=><label key={field}>{label}<input type="number" min={min} max={max} value={m[field]} onChange={e=>updateMember(m.id,field,Math.max(min,Math.min(max,Number(e.target.value)||0)))}/></label>)}<button aria-label={'Quitar '+m.name} onClick={()=>patch('members',active.members.filter(v=>v.id!==m.id))} className="small-button">×</button><CombatProfile member={m} onChange={next=>updateMember(m.id,'combatProfile',next)}/>{editingToken===m.id&&<div className="party-token-editor"><TokenGenerator creature={m} variant="ally" tokenImages={tokenImages} onSet={onSetToken} onReset={onResetToken}/></div>}</article>)}</div>
 <div className="flex-actions"><button className="button" disabled={active.members.length>=12} onClick={()=>patch('members',[...active.members,{id:crypto.randomUUID(),name:'Nuevo personaje',role:'',level:1,hp:10,ac:10,initiative:0}])}>+ Personaje</button><button className="button primary" disabled={!active.members.length} onClick={()=>onUse(active)}>Usar en encuentro</button></div></section></div></div>
}
