import {useEffect,useMemo,useState} from 'react'
import {CLASS_OPTIONS,MAX_ACTIONS,buildCharacterPool,defaultModifiers,inferClass,mergePool,refreshPool} from '../data/character-pool'
const labels={str:'FUE',dex:'DES',con:'CON',int:'INT',wis:'SAB',cha:'CAR'}
const kinds={attack:'Ataque',save:'Salvación',heal:'Curación',control:'Control',guard:'Defensa',reaction:'Reacción'}
const signed=n=>Number(n)>=0?'+'+n:String(n)
export default function CharacterBuilder({member,profile,onChange}){
 const [classId,setClassId]=useState(profile.characterClass??inferClass(member.role))
 const [subclass,setSubclass]=useState(profile.subclass??'')
 const [modifiers,setModifiers]=useState(profile.modifiers??defaultModifiers(classId))
 const [filter,setFilter]=useState('all'),[message,setMessage]=useState('')
 const klass=CLASS_OPTIONS.find(c=>c.id===classId)
 useEffect(()=>{setClassId(profile.characterClass??inferClass(member.role));setSubclass(profile.subclass??'');setModifiers(profile.modifiers??defaultModifiers(profile.characterClass??inferClass(member.role)))},[profile,member.role])
 const isCustom=Boolean(subclass&&!klass?.subclasses.includes(subclass))
 const [custom,setCustom]=useState(isCustom)
 const pool=useMemo(()=>buildCharacterPool({classId,subclass,level:member.level,modifiers}),[classId,subclass,member.level,modifiers])
 const already=new Set((profile.actions??[]).flatMap(a=>[a.templateId,a.name,a.name==='Esquivar'?'dodge':null]).filter(Boolean))
 const missing=pool.actions.filter(a=>!already.has(a.templateId)&&!already.has(a.name))
 const filtered=pool.actions.filter(a=>filter==='all'||a.kind===filter)
 const apply=(nextClass,nextSub,nextMods)=>{
  const next=buildCharacterPool({classId:nextClass,subclass:nextSub,level:member.level,modifiers:nextMods})
  const prev=buildCharacterPool({classId:profile.characterClass??inferClass(member.role),subclass:profile.subclass??'',level:profile.poolLevel??member.level,modifiers:profile.modifiers??defaultModifiers(profile.characterClass)})
  onChange(refreshPool(profile,next,prev));setMessage('Perfil sugerido y recursos actualizados.')
 }
 const changeClass=value=>{setClassId(value);setSubclass('');setCustom(false);setModifiers(defaultModifiers(value));apply(value,'',defaultModifiers(value))}
 const add=ids=>{
  const next=mergePool(profile,pool,ids)
  onChange(next);setMessage((next.actions.length-profile.actions.length)+' habilidades añadidas; las existentes se conservaron.')
 }
 return <div className="character-builder">
  <div className="section-head"><div><p className="eyebrow">CONSTRUCTOR · HABILIDADES</p><h3>Biblioteca del personaje</h3><p>Elige las habilidades adecuadas a tu ficha, sin rehacer el PJ.</p></div><span className="badge">Nivel {member.level} · PB {signed(pool.pb)}</span></div>
  <div className="character-builder-fields"><label>Clase<select value={classId} onChange={e=>changeClass(e.target.value)}><option value="">Personalizada / sin clase</option>{CLASS_OPTIONS.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
  <label>Subclase (nivel 3)<select value={custom?'custom':subclass} onChange={e=>{if(e.target.value==='custom'){setCustom(true);setSubclass('')}else{setCustom(false);setSubclass(e.target.value);apply(classId,e.target.value,modifiers)}}} disabled={member.level<3||!classId}><option value="">Sin subclase</option>{klass?.subclasses.map(s=><option key={s}>{s}</option>)}<option value="custom">Otra / personalizada</option></select></label>
  {custom&&<label>Nombre de subclase<input maxLength={70} value={subclass} onChange={e=>setSubclass(e.target.value)} placeholder="Tu subclase"/></label>}</div>
  <p className="small">Modificadores de atributo para calcular bonificador, CD y daño. Los valores iniciales son orientativos; ajústalos a la ficha real.</p>
  <div className="profile-saves">{Object.keys(labels).map(k=><label key={k}>{labels[k]}<input type="number" min="-5" max="10" value={modifiers[k]??0} onChange={e=>setModifiers(old=>({...old,[k]:Math.max(-5,Math.min(10,Number(e.target.value)||0))}))}/></label>)}</div>
  <div className="pool-bar"><label>Filtrar<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todas las habilidades</option>{Object.entries(kinds).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button className="button primary" onClick={()=>add(missing.map(a=>a.templateId))} disabled={!missing.length||profile.actions.length>=MAX_ACTIONS}>Añadir habilidades sugeridas</button></div>
  <div className="pool-abilities">{filtered.map(a=>{
   const present=already.has(a.templateId)||already.has(a.name)
   return <article key={a.templateId} className="pool-ability"><div><small>{kinds[a.kind]}{a.resource?' · '+(pool.resources[a.resource]?.label??a.resource):''}</small><strong>{a.name}</strong><p>{[a.dice,a.sneakDice?'Furtivo +'+a.sneakDice:'',a.maneuverDice?'Superioridad +'+a.maneuverDice:'',a.kind==='attack'?'Impacto '+signed(a.bonus):['save','control'].includes(a.kind)?'CD '+a.dc:'',a.kind==='reaction'?'Reacción':a.selfOnly?'Personal':(a.range??0)+' pies',a.strikes>1?a.strikes+' tiradas':''].filter(Boolean).join(' · ')}</p>{a.description&&<small>{a.description}</small>}</div><button className="button" disabled={present||profile.actions.length>=MAX_ACTIONS} onClick={()=>add([a.templateId])}>{present?'Añadida':'+ Añadir'}</button></article>
  })}</div>
  {!filtered.length&&<p className="small">No hay propuestas de ese tipo para esta selección. Puedes crear una propia.</p>}
  {pool.notes.map((note,i)=><p key={i} className="small builder-note">{note}</p>)}
  <button className="button" onClick={()=>apply(classId,subclass,modifiers)}>Actualizar habilidades y recursos</button>
  <p className="small">Al actualizar se recalculan las propuestas y recursos por nivel; las habilidades personalizadas se conservan. Plantillas de simulación basadas en SRD 5.2.1 (2024). Revisa equipo, conjuros preparados, recursos y reglas de subclase. No se modifican PV ni CA existentes.</p>
  {message&&<p role="status" className="badge ok">{message}</p>}
 </div>
}
