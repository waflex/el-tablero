import {useEffect} from 'react'
import Portrait from '../ui/Portrait'
import {creatureXP,formatCR} from '../ui/encounter'

const toStr = val => {
 if(val==null)return ''
 if(typeof val==='string')return val
 if(Array.isArray(val))return val.map(toStr).filter(Boolean).join(', ')
 if(typeof val==='object')return val.as_string??Object.values(val).map(toStr).filter(Boolean).join(' ')
 return String(val)
}
const STATS=[['FUE','str'],['DES','dex'],['CON','con'],['INT','int'],['SAB','wis'],['CAR','cha']]
const signed=n=>Number.isFinite(n)?(n>=0?'+'+n:String(n)):'—'
const mod=v=>Number.isFinite(Number(v))&&v!=null?signed(Math.floor((Number(v)-10)/2)):'—'
const stat=(v)=>v==null||v===''?'—':toStr(v)
function BonusLine({label,items}){
 return items?.length?<div><strong>{label}</strong> {items.map(x=>x.name+' '+signed(x.value)).join(', ')}</div>:null
}
function DamageLine({label,groups}){
 return groups?.length?<div><strong>{label}</strong> {groups.map(g=>(g.types.length?g.types.join(', '):'Especial')+(g.conditional?' (condicional; ver original)':'')).join('; ')}</div>:null
}
function ActionSection({title,actions}){
 return actions?.length?<section className="sb-action-section"><h3 className="sb-section-heading">{title}</h3>{actions.map((a,i)=><p key={i} className="sb-action"><span className="sb-action-name">{toStr(a.name)}. </span>{toStr(a.desc)}</p>)}</section>:null
}
function Spellcasting({entries}){
 return entries?.length?<section className="sb-action-section"><h3 className="sb-section-heading">Conjuros</h3>{entries.map((e,i)=><div key={i} className="sb-spellcasting"><strong>{e.name}</strong><p>{[e.ability,e.dc?.length?'CD '+e.dc.join('/'):'',e.hit?.length?'Ataque '+e.hit.map(Number).map(signed).join('/'):''].filter(Boolean).join(' · ')}</p>{e.groups.map((g,j)=><p key={j}><b>{g.label}{g.slots!=null?' ('+g.slots+' espacios)':''}:</b> {g.spells.join(', ')}</p>)}</div>)}</section>:null
}
export default function MonsterModal({monster,onClose,tokenImages}){
 useEffect(()=>{const escape=e=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[onClose])
 const mechanical=monster.mechanics,external=monster.catalog==='5etools'
 const armor=mechanical?.armorClasses?.length?mechanical.armorClasses.map(a=>a.value+(a.conditional?' (condicional)':'')).join(' / '):stat(monster.ca)
 return <div className="modal-overlay" onClick={onClose}>
  <div className="stat-block" role="dialog" aria-modal="true" aria-label={monster.nombre} onClick={e=>e.stopPropagation()}>
   <button className="sb-close" onClick={onClose} aria-label="Cerrar ficha">×</button>
   <div className="stat-block-inner">
    <div className="sb-header"><div><p className="eyebrow">FICHA DE CRIATURA</p><h2 className="sb-name">{monster.nombre}</h2><p className="sb-subtitle">{[monster.tamaño,monster.tipo,toStr(monster.alineacion)].filter(Boolean).join(' · ')}</p>
     <p className="sb-subtitle">{monster.source_label??monster.source}{monster.source_page?' · p. '+monster.source_page:''}</p>
     {monster.source_url&&<a className="source-link small" href={monster.source_url} target="_blank" rel="noopener noreferrer">Original ↗</a>}
     </div><Portrait creature={monster} className="portrait-large artwork" tokenImages={tokenImages}/></div>
    <hr className="sb-divider"/>
    <div className="sb-vital-grid"><span><small>CA</small><b>{armor}</b></span><span><small>PV</small><b>{stat(monster.hp)}</b>{mechanical?.hpFormula&&<small>{mechanical.hpFormula}</small>}</span><span><small>CR / XP</small><b>{formatCR(monster.cr)}</b><small>{monster.encounter_ready===false?'Variable':creatureXP(monster).toLocaleString('es-CL')+' XP'}</small></span></div>
    <div className="sb-vitals"><div><strong>Velocidad</strong> {stat(monster.velocidad)}{mechanical?.hover?' · Flotar':''}</div>{mechanical?.proficiency!=null&&<div><strong>Bonificador de competencia</strong> {signed(mechanical.proficiency)}</div>}</div>
    <hr className="sb-divider"/>
    <div className="sb-abilities">{STATS.map(([label,key])=><div key={key}><div className="sb-ability-label">{label}</div><div className="sb-ability-val">{stat(monster[key])}</div><div className="sb-ability-mod">({mod(monster[key])})</div></div>)}</div>
    <hr className="sb-divider"/>
    <div className="sb-vitals">
     <BonusLine label="Tiradas de salvación" items={mechanical?.saves}/><BonusLine label="Habilidades" items={mechanical?.skills}/>
     <DamageLine label="Vulnerabilidades" groups={mechanical?.vulnerabilities}/><DamageLine label="Resistencias" groups={mechanical?.resistances}/><DamageLine label="Inmunidad al daño" groups={mechanical?.immunities}/><DamageLine label="Inmunidad a condiciones" groups={mechanical?.conditionImmunities}/>
     <div><strong>Sentidos</strong> {stat(monster.sentidos)}</div><div><strong>Idiomas</strong> {stat(monster.idiomas)}</div>
     {mechanical?.environments?.length>0&&<div><strong>Entornos</strong> {mechanical.environments.join(', ')}</div>}
    </div>
    <ActionSection title="Rasgos" actions={monster.accionesEspeciales}/>
    <ActionSection title="Acciones" actions={monster.acciones}/>
    <ActionSection title="Acciones adicionales" actions={mechanical?.bonusActions}/>
    <ActionSection title="Reacciones" actions={mechanical?.reactions}/>
    <ActionSection title="Acciones legendarias" actions={mechanical?.legendaryActions}/>
    <ActionSection title="Acciones míticas" actions={mechanical?.mythicActions}/>
    <Spellcasting entries={mechanical?.spellcasting}/>
    {external&&<p className="sb-tip small">Referencia mecánica: las etiquetas de ataque, daño, CD, condiciones y conjuros se extraen de los datos. Para efectos exactos, límites, acciones complejas, variantes y lore, consulta <a href={monster.source_url} target="_blank" rel="noopener noreferrer">Original ↗</a>.</p>}
    {monster.tip&&<div className="sb-tip"><strong>Consejo del DM</strong><p>{monster.tip}</p></div>}
   </div>
  </div>
 </div>
}
