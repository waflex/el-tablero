import {useState} from 'react'
import Icon from './Icon'
import Portrait from './Portrait'
import TacticalMap from './TacticalMap'
import {placeCombatants,canPlace} from './map'
const initTokens=(party,monsters)=>{
 const allies=party?.members.map(m=>({...m,side:'ally',maxHP:m.hp,currentHP:m.hp}))??[]
 const enemies=monsters.flatMap(m=>Array.from({length:m.quantity??1},(_,i)=>({...m,id:m.slug+'-'+i,name:m.nombre,role:'CR '+m.cr,initiative:0,maxHP:Number(m.hp)||1,currentHP:Number(m.hp)||1}))).slice(0,30)
 return placeCombatants(allies,enemies).sort((a,b)=>(b.initiative??0)-(a.initiative??0))
}
export default function Simulator({party,monsters,onBack,tokenImages}) {
 const [tokens,setTokens]=useState(()=>initTokens(party,monsters))
 const [turn,setTurn]=useState(0),[round,setRound]=useState(1),[selected,setSelected]=useState(tokens[0]?.id),[category,setCategory]=useState('Ataques'),[log,setLog]=useState(['Mesa preparada. Ajusta posiciones y PV manualmente.'])
 const active=tokens[turn],focus=tokens.find(t=>t.id===selected)??active
 const record=msg=>setLog(old=>[msg,...old].slice(0,30))
 const move=(x,y)=>{if(!focus||!canPlace(tokens,focus.id,x,y))return;setTokens(old=>old.map(t=>t.id===focus.id?{...t,x,y}:t));record(focus.name+' cambia de posición.')}
 const hp=(delta)=>{if(!focus)return;setTokens(old=>old.map(t=>t.id===focus.id?{...t,currentHP:Math.min(t.maxHP,Math.max(0,t.currentHP+delta))}:t))}
 const next=()=>{if(!tokens.length)return;const n=(turn+1)%tokens.length;setTurn(n);setSelected(tokens[n].id);if(n===0)setRound(r=>r+1);record('Turno: '+tokens[n].name)}
 const cards=(side)=>tokens.filter(t=>t.side===side).map(t=><button key={t.id} className={'combatant '+(selected===t.id?'selected':'')} onClick={()=>setSelected(t.id)}><Portrait variant={t.side} creature={t} tokenImages={tokenImages}/><span><strong>{t.name}</strong><small>{t.role}</small><span className="hpbar"><i style={{width:100*t.currentHP/t.maxHP+'%'}}/></span></span><small>{t.currentHP}/{t.maxHP} PV</small></button>)
 if(!tokens.length)return <div className="panel empty"><Icon name="map" size={58}/><h2>Prepara el encuentro</h2><p>Selecciona una party y criaturas en el constructor.</p><button onClick={onBack} className="button">Volver al constructor</button></div>
 return <><div className="scene-heading"><div><p className="eyebrow">LIBRO DE COMBATE</p><h1>La mesa de combate</h1><p>Prototipo manual: sin automatización de ataques ni reglas todavía. Máximo 30 enemigos visibles.</p></div><button className="button" onClick={onBack}>Volver al constructor</button></div><div className="combat-layout"><aside className="panel"><h2>La party</h2><p className="subtle">{party?.name??'Sin party'}</p><div className="ornament"/>{cards('ally')}<div className="ornament"/><h2>Ronda {round}</h2><p>Turno: {active?.name??'—'}</p><button className="button primary wide" onClick={next}>Finalizar turno</button></aside><div className="map-column"><section className="panel map-panel"><div className="section-head"><div><p className="eyebrow">MAPA TÁCTICO</p><h2>Ruinas del templo</h2></div><span className="badge">1 casilla · 5 pies</span></div><TacticalMap tokens={tokens} selected={selected} onSelect={setSelected} onMove={move} tokenImages={tokenImages}/><p className="subtle map-help">Selecciona una ficha y luego una casilla transitable vacía para moverla.</p></section><section className="panel"><div className="section-head"><h2><Icon name="sword"/> Acciones</h2><span className="subtle">Vista de diseño</span></div><div className="tabs">{['Ataques','Hechizos','Control','Invocación'].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><p className="subtle">Categoría: {category}. La resolución automática se construirá como motor de reglas en otra fase.</p></section></div><aside className="panel"><h2>Enemigos</h2><div className="ornament"/>{cards('enemy')}<div className="ornament"/><h2>{focus?.name??'Selecciona una criatura'}</h2>{focus&&<><p>PV: {focus.currentHP} / {focus.maxHP}</p><div className="flex-actions"><button className="button" onClick={()=>hp(-1)}>− PV</button><button className="button" onClick={()=>hp(1)}>+ PV</button></div></>}<h3>Registro</h3><ul className="combat-log">{log.map((l,i)=><li key={i}>{l}</li>)}</ul></aside></div></>
}
