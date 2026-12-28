import {useState} from 'react'
import Icon from './Icon'
import Portrait from './Portrait'
import TokenGenerator from './TokenGenerator'
import {DEFAULT_PROFILE,DAMAGE_TYPES,ABILITIES,parseDice} from './combat-actions'
export const DEFAULT_PARTY={name:'Aventureros',members:[{id:'demo1',name:'Personaje 1',role:'Mago',level:5,hp:32,ac:13,initiative:18,combatProfile:{speed:30,actions:[{name:'Proyectil de fuego (ejemplo)',kind:'attack',bonus:6,dice:'2d10',damageType:'fire',range:120,uses:0},{name:'Hechizo de salvación (ejemplo)',kind:'save',dc:14,save:'dex',half:true,dice:'2d8',damageType:'cold',range:60,uses:2}]}},{id:'demo2',name:'Personaje 2',role:'Guerrero',level:5,hp:49,ac:17,initiative:16,combatProfile:{speed:30,actions:[{name:'Espada (ejemplo)',kind:'attack',bonus:6,dice:'1d8+3',damageType:'slashing',range:5,uses:0}]}},{id:'demo3',name:'Personaje 3',role:'Clérigo',level:5,hp:40,ac:16,initiative:12,combatProfile:{speed:30,actions:[{name:'Maza (ejemplo)',kind:'attack',bonus:5,dice:'1d6+2',damageType:'bludgeoning',range:5,uses:0},{name:'Curación (ejemplo)',kind:'heal',dice:'2d8+3',range:30,uses:3}]}},{id:'demo4',name:'Personaje 4',role:'Pícaro',level:5,hp:31,ac:14,initiative:10,combatProfile:{speed:30,actions:[{name:'Arco corto (ejemplo)',kind:'attack',bonus:6,dice:'1d6+3',damageType:'piercing',range:80,uses:0}]}}]}
export function loadParties(){try{const v=JSON.parse(localStorage.getItem('el-tablero-parties-v1'));return Array.isArray(v)&&v.length?v:[{...DEFAULT_PARTY,id:'demo'}]}catch{return [{...DEFAULT_PARTY,id:'demo'}]}}
const defaultAbility=()=>({name:'Nueva habilidad',kind:'attack',bonus:4,dice:'1d8+2',damageType:'slashing',range:5,dc:12,save:'dex',half:false,effect:'slowed',uses:0})
const saveLabels={str:'FUE',dex:'DES',con:'CON',int:'INT',wis:'SAB',cha:'CAR'}
function CombatProfile({member,onChange}){
 const profile=member.combatProfile??DEFAULT_PROFILE
 const update=(k,v)=>onChange({...profile,[k]:v})
 const patch=(i,k,v)=>update('actions',profile.actions.map((a,j)=>j===i?{...a,[k]:v}:a))
 return <details className="party-combat-profile"><summary>Habilidades y movimiento</summary>
  {!member.combatProfile&&<p className="small">Se usa un ataque de ejemplo hasta que configures este personaje.</p>}
  <div className="profile-speed"><label>Movimiento (pies)<input type="number" min="0" max="120" step="5" value={profile.speed??30} onChange={e=>update('speed',Math.max(0,Math.min(120,Number(e.target.value)||0)))}/></label></div>
  <p className="small">Bonos de salvación (0 si no se definen).</p><div className="profile-saves">{ABILITIES.map(k=><label key={k}>{saveLabels[k]}<input type="number" min="-10" max="20" value={profile.saves?.[k]??0} onChange={e=>update('saves',{...(profile.saves??{}),[k]:Math.max(-10,Math.min(20,Number(e.target.value)||0))})}/></label>)}</div>
  <div className="profile-actions">{profile.actions.map((a,i)=><div className="profile-action" key={i}>
    <label>Nombre<input maxLength={80} value={a.name??''} onChange={e=>patch(i,'name',e.target.value)}/></label>
    <label>Tipo<select value={a.kind??'attack'} onChange={e=>patch(i,'kind',e.target.value)}><option value="attack">Ataque / conjuro con ataque</option><option value="save">Daño con salvación</option><option value="heal">Curación</option><option value="control">Control por salvación</option></select></label>
    <label>Alcance (pies)<input type="number" min="5" max="600" value={a.range??5} onChange={e=>patch(i,'range',Math.max(5,Math.min(600,Number(e.target.value)||5)))}/></label>
    {a.kind==='attack'&&<label>Bonificador de ataque<input type="number" min="-10" max="30" value={a.bonus??4} onChange={e=>patch(i,'bonus',Number(e.target.value)||0)}/></label>}
    {['save','control'].includes(a.kind)&&<><label>CD<input type="number" min="1" max="35" value={a.dc??12} onChange={e=>patch(i,'dc',Number(e.target.value)||12)}/></label><label>Salvación<select value={a.save??'dex'} onChange={e=>patch(i,'save',e.target.value)}>{ABILITIES.map(k=><option key={k} value={k}>{saveLabels[k]}</option>)}</select></label></>}
    {a.kind!=='control'&&<label>Dados<input value={a.dice??''} placeholder="2d6+3" onChange={e=>patch(i,'dice',e.target.value)}/>{!parseDice(a.dice)&&<small>Formato inválido.</small>}</label>}
    {!['heal','control'].includes(a.kind)&&<label>Tipo de daño<select value={a.damageType??'slashing'} onChange={e=>patch(i,'damageType',e.target.value)}>{DAMAGE_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>}
    {a.kind==='save'&&<label>Éxito<select value={a.half?'half':'none'} onChange={e=>patch(i,'half',e.target.value==='half')}><option value="none">Sin daño</option><option value="half">Mitad del daño</option></select></label>}
    {a.kind==='control'&&<label>Efecto (1 turno)<select value={a.effect??'slowed'} onChange={e=>patch(i,'effect',e.target.value)}><option value="slowed">Ralentizado</option><option value="restrained">Restringido</option><option value="stunned">Aturdido</option></select></label>}
    <label>Usos (0 = sin límite)<input type="number" min="0" max="20" value={a.uses??0} onChange={e=>patch(i,'uses',Math.max(0,Math.min(20,Number(e.target.value)||0)))}/></label>
    <button className="button" onClick={()=>update('actions',profile.actions.filter((_,j)=>j!==i))}>Quitar habilidad</button>
  </div>)}</div>
  <button className="button" disabled={profile.actions.length>=8} onClick={()=>update('actions',[...profile.actions,defaultAbility()])}>+ Habilidad</button>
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
