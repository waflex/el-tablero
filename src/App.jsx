import { useEffect, useState } from 'react'
import Icon from './ui/Icon'
import Portrait from './ui/Portrait'
import TokenGenerator from './ui/TokenGenerator'
import {loadTokenImages} from './ui/tokens'
import Simulator from './ui/Simulator'
import Party from './ui/Party'
import {loadParties,loadActiveParty,savePartyState,partyParams,prepareEncounterParty,createSimulationSnapshot} from './data/party-state'
import MonsterModal from './components/MonsterModal'
import { THEMES, CONDITIONS } from './data/gameData'
import { getCreatures } from './ui/bestiary'
import { getFiveToolsBooks, getFiveToolsCreatures } from './services/fivetools'
import { getEncounterCatalog, selectedBooks, defaultBook, MAX_BOOKS } from './services/encounter-catalog'
import {suggestEncounterCount} from './ui/encounter-advice'
import {budgetFor, creatureXP, difficultyLabels, formatCR, pickEncounter, summarize} from './ui/encounter'
const initial={edition:'2024',catalog:'open5e',books:['XMM'],players:4,level:5,difficulty:2,monsterCount:5,theme:'dungeon',conditions:[],extraContext:''}
const tabs=[['constructor','Constructor','sword'],['bestiary','Bestiario','book'],['parties','Mis grupos','party'],['simulator','Simulador','map']]
const fmt=n=>Number(n).toLocaleString('es-CL')
function GeneratorSource({params,setParams,disabled}){
 const [options,setOptions]=useState([]),[error,setError]=useState(''),[pending,setPending]=useState(false),[candidate,setCandidate]=useState('')
 const catalog=params.catalog??'open5e',books=selectedBooks(params)
 useEffect(()=>{
  if(catalog==='open5e')return
  const c=new AbortController();setPending(true);setError('')
  getFiveToolsBooks(c.signal).then(data=>{if(!c.signal.aborted)setOptions(data)}).catch(e=>{if(!c.signal.aborted)setError(e.message)}).finally(()=>{if(!c.signal.aborted)setPending(false)})
  return()=>c.abort()
 },[catalog])
 const change=next=>setParams(old=>({...old,catalog:next,books:selectedBooks(old)}))
 const add=()=>{if(candidate&&!books.includes(candidate)&&books.length<MAX_BOOKS){setParams(old=>({...old,books:[...books,candidate]}));setCandidate('')}}
 return <div className="generator-source">
  <label>Fuente del bestiario<select value={catalog} disabled={disabled} onChange={e=>change(e.target.value)}><option value="open5e">Open5e · SRD</option><option value="5etools">5e.tools · Libros elegidos</option><option value="mixed">Mixto · SRD + 5e.tools</option></select></label>
  {catalog!=='open5e'&&<>
   <p className="subtle small">Libros admitidos en este encuentro ({books.length}/{MAX_BOOKS}).</p>
   <div className="selected-books">{books.map(code=><span key={code} className="book-chip">{options.find(o=>o.code===code)?.label??code}<button disabled={disabled||books.length===1} onClick={()=>setParams(old=>({...old,books:books.filter(b=>b!==code)}))} aria-label={'Quitar '+code}>×</button></span>)}</div>
   <label>Añadir una fuente<select disabled={disabled||pending||books.length>=MAX_BOOKS} value={candidate} onChange={e=>setCandidate(e.target.value)}><option value="">{pending?'Cargando libros…':'Selecciona un libro'}</option>{options.filter(o=>!books.includes(o.code)).map(o=><option key={o.code} value={o.code}>{o.label===o.code?o.code:o.label+' · '+o.code}</option>)}</select></label>
   <button className="button wide" disabled={disabled||!candidate||books.length>=MAX_BOOKS} onClick={add}><Icon name="plus"/> Añadir libro</button>
   {error&&<p className="error" role="alert">{error}</p>}
  </>}
 </div>
}
function Controls({params,setParams,onGenerate,loading,error}){
 const patch=(k,v)=>setParams(s=>({...s,[k]:v}))
 const number=(k,min,max,label)=><label>{label}<input type="number" min={min} max={max} value={params[k]} onChange={e=>patch(k,Math.max(min,Math.min(max,Number(e.target.value)||min)))}/></label>
 return <aside className="panel controls"><div className="rail-heading"><p className="eyebrow">I / PREPARACIÓN</p><h2>La mesa</h2><p>Define quién juega y a qué se enfrenta.</p></div>
 <label>Reglamento<select value={params.edition} onChange={e=>setParams(s=>({...s,edition:e.target.value,books:selectedBooks(s).length===1&&selectedBooks(s)[0]===defaultBook(s.edition)?[defaultBook(e.target.value)]:selectedBooks(s),difficulty:Math.min(s.difficulty,e.target.value==='2024'?3:4)}))}><option value="2024">D&amp;D 2024</option><option value="2014">D&amp;D 2014</option></select></label>
 <div className="field-grid">{number('players',1,12,'Jugadores')}{number('level',1,20,'Nivel medio')}</div>
 <fieldset><legend>Dificultad</legend><div className="difficulty">{difficultyLabels(params.edition).map((s,i)=><button aria-pressed={params.difficulty===i+1} key={s} className={params.difficulty===i+1?'selected':''} onClick={()=>patch('difficulty',i+1)}>{s}</button>)}</div></fieldset>
 <p className="control-section-label">II / ESCENARIO</p><label>Entorno<select value={params.theme} onChange={e=>patch('theme',e.target.value)}>{THEMES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
 <fieldset><legend>Condiciones ambientales</legend><div className="conditions">{CONDITIONS.map(c=><button key={c.id} aria-pressed={params.conditions.includes(c.id)} className={'chip '+(params.conditions.includes(c.id)?'selected':'')} onClick={()=>patch('conditions',params.conditions.includes(c.id)?params.conditions.filter(v=>v!==c.id):[...params.conditions,c.id])}><span>{params.conditions.includes(c.id)?'✓':'+'}</span> {c.label}</button>)}</div></fieldset>
 {number('monsterCount',1,12,'Cantidad de criaturas')}
 <p className="control-section-label">III / BESTIARIO</p><GeneratorSource params={params} setParams={setParams} disabled={loading}/>
 <label>Contexto adicional<textarea value={params.extraContext} onChange={e=>patch('extraContext',e.target.value)} placeholder="Describe el lugar, objetivo o situación..." rows={3}/></label>
 <button className="button primary wide" onClick={onGenerate} disabled={loading}><Icon name="sword"/>{loading?'Consultando bestiario…':'Forjar encuentro'}</button>
 <p className="subtle small">Motor local: ajusta XP y prefiere hábitats conocidos. Feywild prioriza criaturas feéricas. Si indicas Feywild en el contexto del bosque, también prioriza ese hábitat. Las condiciones ambientales son notas; no alteran las tiradas. IA aún no conectada.</p>
 {error&&<p className="error" role="alert">{error}</p>}</aside>
}
function CreatureList({monsters,onSelect,selected,onQty,onRemove,tokenImages}){
 return <div className="creature-gallery">{monsters.map(m=><article className={'encounter-card '+(selected?.slug===m.slug?'is-selected':'')} key={m.slug}>
  <button className="encounter-art" onClick={()=>onSelect(m)} aria-label={'Ver ficha de '+m.nombre}>
   <Portrait className="artwork" creature={m} tokenImages={tokenImages}/><span className="cr crest">CR {formatCR(m.cr)}</span><span className="art-corner" aria-hidden="true">✧</span>
  </button>
  <div className="encounter-card-body"><button className="creature-title" onClick={()=>onSelect(m)}><h3>{m.nombre}</h3></button><p>{m.tamaño} · {m.tipo}<br/><small>{m.source}</small></p>
   <div className="mini-stats"><span><small>PV</small><b>{m.hp??'—'}</b></span><span><small>CA</small><b>{m.ca??'—'}</b></span><span><small>XP total</small><b>{fmt(creatureXP(m)*m.quantity)}</b></span></div>
   <div className="encounter-card-actions"><div className="quantity"><button aria-label={'Reducir '+m.nombre} onClick={()=>onQty(m.slug,-1)} disabled={m.quantity<=1}>−</button><b>{m.quantity}</b><button aria-label={'Aumentar '+m.nombre} onClick={()=>onQty(m.slug,1)} disabled={m.quantity>=12}>+</button></div><button className="small-button remove" aria-label={'Quitar '+m.nombre} onClick={()=>onRemove(m.slug)}>×</button></div>
  </div></article>)}</div>
}
function Detail({monster,onModal,tokenImages,onSetToken,onResetToken}) {
 if(!monster)return <aside className="panel detail empty-detail"><Icon name="book" size={48}/><h2>Ficha del bestiario</h2><p>Selecciona una criatura para consultar sus atributos y acciones.</p></aside>
 return <aside className="panel detail"><p className="eyebrow">03 · FICHA DE CRIATURA</p><Portrait creature={monster} className="portrait-large artwork detail-artwork" tokenImages={tokenImages}/><h2>{monster.nombre}</h2><p className="subtle">{monster.tamaño} · {monster.tipo} · {monster.source}</p><div className="ornament"/><div className="stats"><span><small>CR</small><b>{formatCR(monster.cr)}</b></span><span><small>PV</small><b>{monster.hp??'—'}</b></span><span><small>CA</small><b>{monster.ca??'—'}</b></span></div><p>Velocidad: {monster.velocidad||'—'}</p><h3>Atributos</h3><div className="ability-grid">{[['FUE','str'],['DES','dex'],['CON','con'],['INT','int'],['SAB','wis'],['CAR','cha']].map(([l,k])=><span key={k}><small>{l}</small><strong>{monster[k]??'—'}</strong></span>)}</div><h3>Rasgos y acciones</h3><ul className="action-list">{[...(monster.accionesEspeciales??[]),...(monster.acciones??[])].slice(0,5).map((a,i)=><li key={i}>{a.name}</li>)}</ul><button className="button wide" onClick={()=>onModal(monster)}><Icon name="book"/> Ficha completa</button>{monster.source_url&&<p className="small source-meta">{monster.source_label}{monster.source_page?' · p. '+monster.source_page:''} · <a href={monster.source_url} target="_blank" rel="noopener noreferrer">Original ↗</a></p>}<div className="ornament"/><TokenGenerator creature={monster} tokenImages={tokenImages} onSet={onSetToken} onReset={onResetToken}/><p className="subtle small">Datos: {monster.catalog==='5etools'?'catálogo de referencia 5e.tools':'Open5e'}. Retrato externo o SVG original; el token circular usa la misma imagen.</p></aside>
}
function Bestiary({edition,onEdition,add,onModal,tokenImages,initialCatalog='open5e',initialBook}){
 const [query,setQuery]=useState(''),[results,setResults]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true)
 const [page,setPage]=useState(1),[more,setMore]=useState(false),[count,setCount]=useState(0)
 const [catalog,setCatalog]=useState(initialCatalog==='open5e'?'open5e':'5etools'),[books,setBooks]=useState([]),[book,setBook]=useState(initialBook??defaultBook(edition)),[bookError,setBookError]=useState('')
 useEffect(()=>{
  if(catalog!=='5etools')return
  const c=new AbortController()
  setBookError('')
  getFiveToolsBooks(c.signal).then(data=>{if(!c.signal.aborted)setBooks(data)}).catch(e=>{if(!c.signal.aborted)setBookError(e.message)})
  return()=>c.abort()
 },[catalog])
 useEffect(()=>{
  const c=new AbortController();setLoading(true);setError('');setResults([]);setMore(false);setCount(0)
  if(catalog==='5etools'&&!books.some(b=>b.code===book))return()=>c.abort()
  const t=setTimeout(()=>{
   const options={edition,query,page,signal:c.signal,limit:24}
   const pending=catalog==='5etools'?getFiveToolsCreatures({...options,book}):getCreatures(options)
   pending.then(d=>{if(!c.signal.aborted){setResults(d.rows);setMore(d.next);setCount(d.count)}})
    .catch(e=>{if(!c.signal.aborted)setError(e.message)})
    .finally(()=>{if(!c.signal.aborted)setLoading(false)})
  },250)
  return()=>{clearTimeout(t);c.abort()}
 },[edition,query,page,catalog,book,books])
 return <div className="panel bestiary-page">
  <div className="section-head"><div><p className="eyebrow">ARCHIVO DE CRIATURAS</p><h1>Bestiario</h1><p>Consulta el catálogo y añade criaturas a tu encuentro.</p></div></div>
  <div className="catalog-controls">
   <label>Fuente<select value={catalog} onChange={e=>{setCatalog(e.target.value);setPage(1);setBook(edition==='2024'?'XMM':'MM')}}><option value="open5e">Open5e · SRD</option><option value="5etools">5e.tools · Referencias por libro</option></select></label>
   {catalog==='open5e'?<label>Reglamento<select value={edition} onChange={e=>{onEdition(e.target.value);setPage(1)}}><option value="2024">2024</option><option value="2014">2014</option></select></label>:<label>Libro<select value={book} disabled={!books.length} onChange={e=>{setBook(e.target.value);setPage(1)}}>{!books.length&&<option value={book}>Cargando fuentes…</option>}{books.map(b=><option key={b.code} value={b.code}>{b.label===b.code?b.code:b.label+' · '+b.code}</option>)}</select></label>}
   <label>Buscar criatura<input placeholder="Nombre en inglés…" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} aria-label="Buscar criaturas"/></label>
  </div>
  {catalog==='5etools'&&<p className="small catalog-note">Filtra dentro del libro seleccionado. Abre las fichas internas con estadísticas, rasgos y acciones; Original conduce al libro de referencia. Las reglas del constructor siguen siendo D&D {edition}.</p>}
  {bookError&&<p className="error" role="alert">{bookError} Puedes volver a Open5e.</p>}
  {loading&&!bookError&&<p className="subtle" role="status">Consultando {catalog==='5etools'?'5e.tools':'Open5e'}…</p>}
  {error&&<p className="error" role="alert">{error}</p>}
  {!loading&&!error&&<p className="subtle small">{fmt(count)} criaturas encontradas{catalog==='5etools'?' · '+book:''}.</p>}
  {!loading&&!error&&!results.length&&<p>No hay resultados.</p>}
  <div className="bestiary-grid">{results.map(m=><article key={m.slug} className="bestiary-card">
    <button className="bestiary-image" aria-label={'Ver ficha de '+m.nombre} onClick={()=>onModal(m)}><Portrait className="artwork" creature={m} tokenImages={tokenImages}/></button>
    <div className="card-copy"><p className="eyebrow">CR {formatCR(m.cr)} · {m.encounter_ready===false?'Sin XP fija':fmt(creatureXP(m))+' XP'}</p><h3>{m.nombre}</h3><p>{m.tipo} · {m.catalog==='5etools'?m.source_code:m.source}</p><div className="mini-stats"><span><small>PV</small><b>{m.hp??'—'}</b></span><span><small>CA</small><b>{m.ca??'—'}</b></span><span><small>Tamaño</small><b>{m.tamaño||'—'}</b></span></div><div className="flex-actions catalog-actions"><button className="button" onClick={()=>onModal(m)}>Ficha</button><button className="button primary" onClick={()=>add(m)} disabled={m.encounter_ready===false}>+ Añadir</button></div>{m.source_url&&<a className="source-link small" href={m.source_url} target="_blank" rel="noopener noreferrer">Original ↗</a>}{m.encounter_ready===false&&<p className="small">Estadísticas variables o incompletas; solo referencia.</p>}</div></article>)}</div>
  <div className="flex-actions pagination"><button className="button" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>Página {page}</span><button className="button" disabled={!more||loading} onClick={()=>setPage(p=>p+1)}>Siguiente</button></div>
  <p className="subtle small">Fuentes: <a href="https://open5e.com" target="_blank" rel="noopener noreferrer">Open5e</a> · <a href="https://5e.tools/bestiary.html" target="_blank" rel="noopener noreferrer">5e.tools</a>. No se almacenan textos de manuales externos.</p>
 </div>
}
export default function App(){
 const [parties,setParties]=useState(loadParties),[activeId,setActiveId]=useState(()=>loadActiveParty(parties)),[storageOK,setStorageOK]=useState(true)
 const party=parties.find(p=>p.id===activeId)??parties[0]
 const [view,setView]=useState('constructor'),[params,setParams]=useState(()=>({...initial,...partyParams(party)})),[monsters,setMonsters]=useState([]),[selected,setSelected]=useState(null),[modal,setModal]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[name,setName]=useState('Nuevo encuentro')
 const [tokenImages,setTokenImages]=useState(loadTokenImages)
 const [simulation,setSimulation]=useState(null),[encounterPartyId,setEncounterPartyId]=useState(activeId),[confirmNewSimulation,setConfirmNewSimulation]=useState(false)
 useEffect(()=>{setStorageOK(savePartyState(parties,activeId))},[parties,activeId])
 const encounterParty=parties.find(p=>p.id===encounterPartyId)??party
 const simulationParty=prepareEncounterParty(encounterParty,params)
 const startNewSimulation=()=>{
  setSimulation(createSimulationSnapshot({party:encounterParty,params,monsters,name,id:crypto.randomUUID()}))
  setConfirmNewSimulation(false);setView('simulator');setNotice('')
 }
 const navigate=id=>{
  if(id==='simulator'&&!simulation){startNewSimulation();return}
  setView(id);setNotice('');setConfirmNewSimulation(false)
 }
 // Token override state lives with the app, not with its individual cards.
 const saveTokenImages=next=>{setTokenImages(next);try{localStorage.setItem('el-tablero-token-art-v1',JSON.stringify(next));setNotice('Token guardado en este navegador.')}catch{setNotice('Token actualizado en esta sesión; no hay espacio de almacenamiento local.')}}
 const onSetToken=(key,image)=>saveTokenImages({...tokenImages,[key]:image})
 const onResetToken=key=>{const next={...tokenImages};delete next[key];saveTokenImages(next)}
 const summary=summarize(monsters,params)
 const advice=suggestEncounterCount(monsters,params,simulationParty)
 const pick=m=>setSelected(m)
 const add=m=>{setMonsters(old=>old.some(r=>r.slug===m.slug)?old.map(r=>r.slug===m.slug?{...r,quantity:Math.min(12,r.quantity+1)}:r):[...old,{...m,quantity:1}]);setSelected(m);setNotice(m.nombre+' añadido al encuentro.')}
 const qty=(slug,delta)=>setMonsters(old=>old.map(m=>m.slug===slug?{...m,quantity:Math.min(12,Math.max(1,m.quantity+delta))}:m))
 const rm=slug=>{setMonsters(old=>old.filter(m=>m.slug!==slug));if(selected?.slug===slug)setSelected(null)}
 async function generate(){
  setLoading(true);setError('');setNotice('')
  try{
   const pool=await getEncounterCatalog(params)
   const rows=pickEncounter(pool,params)
   if(!rows.length)throw new Error('No se encontró una combinación dentro del presupuesto. Prueba con el bestiario manual.')
   setMonsters(rows);setSelected(rows[0]);setName(THEMES.find(t=>t.id===params.theme)?.label+' · Encuentro');setNotice('Encuentro creado desde '+pool.length+' candidatos de las fuentes seleccionadas. '+(rows.reduce((n,m)=>n+m.quantity,0)<params.monsterCount?'No se pudo completar la cantidad dentro del presupuesto. ':'')+'Puedes ajustar la selección manualmente.')
  }catch(e){setError(e.message)}finally{setLoading(false)}
 }
 const save=()=>{try{localStorage.setItem('el-tablero-encounter-v1',JSON.stringify({name,params,monsters}));setNotice('Encuentro guardado en este navegador.')}catch{setNotice('No se pudo guardar el encuentro.')}}
 const restore=()=>{try{const entry=JSON.parse(localStorage.getItem('el-tablero-encounter-v1'));if(entry&&Array.isArray(entry.monsters)){setName(entry.name);setParams({...initial,...entry.params,books:selectedBooks({...entry.params})});setMonsters(entry.monsters);setSelected(entry.monsters[0]??null);setNotice('Encuentro recuperado.')}else setNotice('No hay un encuentro guardado.')}catch{setNotice('No hay un encuentro guardado.')}}
 const useParty=p=>{setActiveId(p.id);setEncounterPartyId(p.id);setParams(old=>({...old,...partyParams(p)}));setView('constructor');setNotice('Grupo seleccionado: '+p.name)}
 const detail=monsters.find(m=>m.slug===selected?.slug)??selected
 return <div className="app-shell"><header className="topbar"><button className="brand" onClick={()=>setView('constructor')}><span className="brand-mark"><Icon name="sigil" size={43}/><Icon name="sword" size={24}/></span><span><strong>EL TABLERO</strong><small>Grimorio del director de juego</small></span></button><nav aria-label="Secciones">{tabs.map(([id,label,icon])=><button key={id} className={view===id?'active':''} aria-current={view===id?'page':undefined} onClick={()=>navigate(id)}><Icon name={icon} size={20}/>{label}</button>)}</nav></header>
 <main className="workspace" data-view={view}>{notice&&<div className="notice" role="status">{notice}<button aria-label="Cerrar aviso" onClick={()=>setNotice('')}>×</button></div>}
 {view==='constructor'&&<><header className="folio-banner"><div className="folio-title"><p className="eyebrow">EL TABLERO / CUADERNO DEL DIRECTOR</p><h1>Atlas de encuentros<span>.</span></h1><p>Del primer boceto a la última tirada. Prepara tu próxima partida.</p></div><div className="folio-index" aria-label="Estado del encuentro"><div><small>REGLAS</small><b>{params.edition}</b></div><div><small>GRUPO</small><b>{params.players} PJ</b></div><div><small>NIVEL</small><b>{params.level}</b></div></div></header><div className="constructor-layout"><Controls params={params} setParams={setParams} onGenerate={generate} loading={loading} error={error}/><div className="encounter-workspace"><div className="scene-heading"><div><p className="eyebrow">FOLIO 01 · ENCUENTRO</p><input className="encounter-name" aria-label="Nombre del encuentro" value={name} onChange={e=>setName(e.target.value)}/><p>{params.players} jugadores · Nivel {params.level} · {difficultyLabels(params.edition)[params.difficulty-1]}</p></div><div className="flex-actions"><button className="button" onClick={restore}>Recuperar</button><button className="button" disabled={!monsters.length} onClick={save}><Icon name="save"/> Guardar</button></div></div>
 <section className="panel xp-panel"><div className="section-head"><div><p className="eyebrow">PRESUPUESTO DEL ENCUENTRO</p><div className="xp-number">{fmt(summary.used)} <small>/ {fmt(summary.budget)} XP</small></div></div><span className={'badge '+(summary.remaining<0?'danger':'ok')}>{summary.remaining<0?'Sobre el presupuesto':'Dentro del presupuesto'}</span></div><div className="progress"><i className={summary.remaining<0?'over':''} style={{width:Math.min(100,summary.used/summary.budget*100)+'%'}}/></div><div className="space-between"><small>{summary.remaining>=0?fmt(summary.remaining)+' XP disponibles':fmt(-summary.remaining)+' XP en exceso'}</small><small>{summary.count} criaturas · {monsters.length} tipos {advice?.count!=null&&<span className="count-advice" title={advice.reason+' Daño esperado: '+advice.damage+' frente a '+advice.hp+' PV del grupo.'}>({advice.count} sugeridas{!advice.complete?' · aprox.':''})</span>}</small></div>{params.edition==='2014'&&<p className="subtle small">XP base: {fmt(summary.xp)} · Multiplicador ×{summary.multiplier}</p>}</section>
 <section className="panel creature-ledger"><div className="section-head"><div><p className="eyebrow">INVENTARIO DEL ENCUENTRO</p><h2>Criaturas del encuentro</h2><p>Ajusta cantidades y consulta las fichas.</p></div><button className="button" onClick={()=>setView('bestiary')}><Icon name="plus"/> Añadir criatura</button></div>{monsters.length?<CreatureList monsters={monsters} selected={detail} onSelect={pick} onQty={qty} onRemove={rm} tokenImages={tokenImages}/>:<div className="empty"><Icon name="sigil" size={74}/><h2>Un nuevo capítulo comienza</h2><p>Forja un encuentro con las fuentes elegidas o constrúyelo manualmente desde el bestiario.</p><button className="button" onClick={()=>setView('bestiary')}>Explorar el bestiario</button></div>}</section>
 <section className="panel session-notes"><div className="section-head"><div><p className="eyebrow">MARGEN DEL DM</p><h2>Dirección del encuentro</h2><p>Notas del DM, condiciones y objetivos.</p></div></div><p className="eyebrow">CONTEXTO</p><p>{params.extraContext||'Sin contexto adicional.'}</p><p className="eyebrow">CONDICIONES</p><p>{params.conditions.map(id=>CONDITIONS.find(c=>c.id===id)?.label??id).join(' · ')||'Ninguna'}</p><div className="ornament"/><p className="small">Grupo de simulación: {encounterParty.name} · {simulationParty.members.length} PJ · {simulationParty.estimatedCount} estimados{simulationParty.omittedCount?' · '+simulationParty.omittedCount+' del grupo quedan fuera de este encuentro':''}. Las fichas guardadas no se modifican.</p><div className="flex-actions"><button className="button primary" disabled={!monsters.length} onClick={()=>simulation?setConfirmNewSimulation(true):startNewSimulation()}><Icon name="map"/> {simulation?'Nueva simulación':'Simular encuentro'}</button>{simulation&&<button className="button" onClick={()=>navigate('simulator')}>Volver a la simulación anterior</button>}</div>{confirmNewSimulation&&<div className="simulation-confirm"><p>¿Reemplazar la simulación anterior por el encuentro que estás preparando? Los grupos guardados permanecen intactas.</p><div className="flex-actions"><button className="button primary" onClick={startNewSimulation}>Crear nueva simulación</button><button className="button" onClick={()=>setConfirmNewSimulation(false)}>Cancelar</button></div></div>}</section></div><Detail monster={detail} onModal={setModal} tokenImages={tokenImages} onSetToken={onSetToken} onResetToken={onResetToken}/></div></>}
 {view==='bestiary'&&<Bestiary edition={params.edition} onEdition={edition=>setParams(s=>({...s,edition,books:selectedBooks(s).length===1&&selectedBooks(s)[0]===defaultBook(s.edition)?[defaultBook(edition)]:selectedBooks(s),difficulty:Math.min(s.difficulty,edition==='2024'?3:4)}))} add={add} onModal={setModal} tokenImages={tokenImages} initialCatalog={params.catalog} initialBook={selectedBooks(params)[0]}/>}
 {view==='parties'&&<Party parties={parties} setParties={setParties} activeId={activeId} setActiveId={setActiveId} onUse={useParty} tokenImages={tokenImages} onSetToken={onSetToken} onResetToken={onResetToken} storageOK={storageOK}/>}
 {simulation&&<div className="simulation-surface" hidden={view!=='simulator'}><Simulator key={simulation.id} party={simulation.party} monsters={simulation.monsters} savedParties={parties} encounterName={simulation.name} visible={view==='simulator'} onBack={()=>navigate('constructor')} onModal={setModal} tokenImages={tokenImages}/></div>}</main>
 <footer>El Tablero · Atlas de campaña · Contenido de Open5e / SRD y referencias externas · Sin conexión a servicios de IA desde el navegador.</footer>
 {modal&&<MonsterModal monster={modal} onClose={()=>setModal(null)} tokenImages={tokenImages}/>}</div>
}
