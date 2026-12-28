import {useEffect,useMemo,useRef,useState} from 'react'
import Icon from './Icon'
import Portrait from './Portrait'
import TacticalMap from './TacticalMap'
import {distanceFeet,reachableCells} from './map'
import {copySavedPartyForSimulation} from '../data/party-state'
import {createCombat,startCombat,activeToken,moveToken,nextTurn,resolveAction,autoTurn,adjustHP,canUseAction,resourceRemaining,actionTargets,runTrial,summarizeTrials} from './combat-engine'
const effectLabel={restrained:'Restringido',stunned:'Aturdido',slowed:'Ralentizado',guarded:'Esquivando',prone:'Derribado',frightened:'Asustado',poisoned:'Envenenado',goaded:'Provocado'}
const kinds={attack:'Ataque',save:'Salvación',heal:'Curación',control:'Control',guard:'Defensa',reaction:'Reacción'}
const resultText={ally:'Victoria de los aventureros',enemy:'Victoria de los enemigos',draw:'Combate inconcluso'}
function ActionLabel({action:a,actor}){
 return <><strong>{a.name}</strong><small>{kinds[a.kind]} · {a.economy==='reaction'?'Reacción':a.economy==='bonus'?'Adicional':'Acción'} · {a.areaRadius?'Radio '+a.areaRadius+' pies · ':''}{a.selfOnly?'Personal':a.range+' pies'}{a.longRange>a.range?' / '+a.longRange:''}{a.kind==='attack'?' · '+(a.bonus>=0?'+':'')+a.bonus+' al impacto':a.kind==='save'||a.kind==='control'?' · CD '+a.dc:''}{a.recharge?' · Recarga '+a.recharge+'–6':''}{a.uses?' · '+Math.max(0,a.uses-(actor?.used?.[a.id]??0))+' usos':''}{a.strikes>1?' · '+a.strikes+' tiradas':''}{a.resource?' · '+a.resourceLabel+' '+resourceRemaining(actor,a)+'/'+a.resourceMax:''}</small><small>{a.damage.map(d=>d.dice+' '+d.type).join(' + ')+(a.sneakDice?' · Furtivo +'+a.sneakDice:'')+(a.maneuverDice?' · Dado adicional +'+a.maneuverDice:'')}{a.kind==='control'?' · '+effectLabel[a.effect]:''}{a.manualEffect?' · Efectos extra manuales':''}</small>{a.description&&<small>{a.description}</small>}</>
}
export default function Simulator({party:initialParty,monsters,savedParties=[],encounterName,visible=true,onBack,onModal,tokenImages}){
 const [party,setParty]=useState(initialParty),[loadId,setLoadId]=useState(''),[pendingParty,setPendingParty]=useState(null)
 const [usingSaved,setUsingSaved]=useState(false)
 const saved=savedParties.find(p=>p.id===loadId)
 const [game,setGame]=useState(()=>createCombat(party,monsters)),[selected,setSelected]=useState(null),[targetId,setTargetId]=useState(null),[actionId,setActionId]=useState(''),[mode,setMode]=useState('all'),[playing,setPlaying]=useState(false),[feedback,setFeedback]=useState(''),[delta,setDelta]=useState(1),[confirmReset,setConfirmReset]=useState(false)
 const active=activeToken(game),focus=game.tokens.find(t=>t.id===selected)??active??game.tokens[0]
 const [speed,setSpeed]=useState(160),[trialResults,setTrialResults]=useState([]),[runningTrials,setRunningTrials]=useState(false)
 const trialRun=useRef(0)
 useEffect(()=>()=>{trialRun.current++},[])
 const analysis=summarizeTrials(trialResults)
 const action=active?.combatActions.find(a=>a.id===actionId)??active?.combatActions[0]
 const options=game.tokens.filter(t=>actionTargets(active,action,t))
 const target=options.find(t=>t.id===targetId)??options[0]
 const automatic=visible&&game.phase==='combat'&&playing&&(mode==='all'||mode==='enemies'&&active?.side==='enemy')
 const reachable=useMemo(()=>game.phase==='combat'&&active?reachableCells(game.tokens,active.id,game.movement):null,[game.phase,game.tokens,active?.id,game.movement])
 useEffect(()=>{if(!automatic)return;const t=setTimeout(()=>{setGame(s=>autoTurn(s));setFeedback('')},speed);return()=>clearTimeout(t)},[automatic,game,speed])
 useEffect(()=>{if(game.phase==='finished')setPlaying(false)},[game.phase])
 useEffect(()=>{if(!visible){setPlaying(false);trialRun.current++;setRunningTrials(false)}},[visible])
 useEffect(()=>{if(game.phase==='combat'&&active){setSelected(active.id);setActionId('');setFeedback('')}},[active?.id,game.phase])
 const canDrag=id=>game.phase==='setup'||(game.phase==='combat'&&!automatic&&active?.id===id)
 const pick=id=>{setSelected(id);if(id!==active?.id)setTargetId(id);setFeedback('')}
 function move(id,x,y){
  if(!canDrag(id))return
  setGame(state=>moveToken(state,id,x,y).state)
  const check=moveToken(game,id,x,y)
  setFeedback(check.error??'');if(!check.error)setSelected(id)
 }
 function attack(){
  const result=resolveAction(game,action?.id,target?.id)
  setGame(result.state);setFeedback(result.error??'')
 }
 function start(auto=false){const next=startCombat(game);if(next===game)setFeedback('Necesitas al menos un aventurero y un enemigo.');else{setGame(next);setSelected(activeToken(next)?.id);setFeedback('');if(auto){setMode('all');setPlaying(true)}}}
 function changeParty(next,fromSaved){
  trialRun.current++;setRunningTrials(false);setTrialResults([]);setPlaying(false)
  setParty(next);setUsingSaved(fromSaved);setGame(createCombat(next,monsters));setSelected(null);setTargetId(null);setActionId('');setFeedback('');setConfirmReset(false);setPendingParty(null)
 }
 function requestParty(next,fromSaved){if(game.phase==='setup'&&!trialResults.length&&!runningTrials)changeParty(next,fromSaved);else{setPlaying(false);trialRun.current++;setRunningTrials(false);setPendingParty({next,fromSaved})}}
 function reset(){trialRun.current++;setRunningTrials(false);setTrialResults([]);setPlaying(false);setGame(createCombat(party,monsters));setSelected(null);setTargetId(null);setFeedback('');setConfirmReset(false)}
 async function analyze(){
  const id=++trialRun.current
  setPlaying(false);setRunningTrials(true);setTrialResults([])
  const initial=game.phase==='setup'?game:createCombat(party,monsters)
  const results=[]
  for(let i=0;i<20;i++){
   await new Promise(resolve=>setTimeout(resolve,0))
   if(id!==trialRun.current)return
   results.push(runTrial(initial));setTrialResults([...results])
  }
  if(id===trialRun.current)setRunningTrials(false)
 }
 const cards=side=>game.tokens.filter(t=>t.side===side).map(t=><button key={t.id} className={'combatant '+(focus?.id===t.id?'selected':'')+(active?.id===t.id&&game.phase==='combat'?' turn-current':'')+(t.currentHP===0?' combatant-defeated':'')+(target?.id===t.id&&game.phase==='combat'?' target-current':'')} onClick={()=>pick(t.id)}><Portrait variant={t.side} creature={t} tokenImages={tokenImages}/><span><strong>{t.name}</strong><small>{t.role||'PJ'}{t.side==='ally'?' · N'+t.level:''}{t.estimated?' · estimado':''} · CA {t.ac} · Ini. {t.initiative}</small><span className="hpbar"><i style={{width:100*t.currentHP/t.maxHP+'%'}}/></span>{t.conditions.length>0&&<small>{t.conditions.map(c=>effectLabel[c.type]??c.type).join(', ')}</small>}</span><small>{t.currentHP}/{t.maxHP} PV{t.tempHP?' (+'+t.tempHP+' temp.)':''}</small></button>)
 if(!game.tokens.length)return <div className="panel empty"><Icon name="map" size={58}/><h2>Prepara el encuentro</h2><p>Selecciona un grupo y criaturas en el constructor.</p><button onClick={onBack} className="button">Volver al constructor</button></div>
 const invalid=canUseAction(game,action,target)
 return <><div className="scene-heading"><div><p className="eyebrow">LIBRO DE COMBATE</p><h1>La mesa de combate</h1><p>{encounterName?encounterName+' · ':''}Simulación local por turnos · D&D simplificado · Hasta 30 enemigos.</p></div><div className="flex-actions"><button className="button" onClick={onBack}>Volver al constructor</button>{confirmReset?<><button className="button primary" onClick={reset}>Confirmar reinicio</button><button className="button" onClick={()=>setConfirmReset(false)}>Cancelar</button></>:<button className="button" onClick={()=>setConfirmReset(true)}>Reiniciar</button>}</div></div>
  <div className="combat-layout"><aside className="panel"><h2>El grupo</h2><p className="subtle">{party?.name??'Sin grupo'} · {party?.members?.length??0} PJ{party?.estimatedCount?' · '+party.estimatedCount+' estimados':''}</p><div className="sim-party-picker"><label>Cargar desde Mis grupos<select value={loadId} onChange={e=>setLoadId(e.target.value)}><option value="">Selecciona un grupo</option>{savedParties.map(p=><option key={p.id} value={p.id} disabled={!p.members.length}>{p.name||'Sin nombre'} · {p.members.length} PJ</option>)}</select></label><button className="button wide" disabled={!saved?.members.length||Boolean(pendingParty)} onClick={()=>requestParty(copySavedPartyForSimulation(saved),true)}>Cargar copia del grupo</button>{usingSaved&&<button className="button wide" disabled={Boolean(pendingParty)} onClick={()=>requestParty(initialParty,false)}>Recuperar grupo temporal original</button>}<small>{usingSaved?'Copia independiente del grupo guardado.':'Grupo temporal del encuentro. Se conserva al cambiar de sección.'}</small>{pendingParty&&<div className="simulation-confirm" role="status"><p>Se reiniciará solo este combate con {pendingParty.next.name} ({pendingParty.next.members.length} PJ). Los grupos guardados no cambian.</p><button className="button primary wide" onClick={()=>changeParty(pendingParty.next,pendingParty.fromSaved)}>Confirmar cambio</button><button className="button wide" onClick={()=>setPendingParty(null)}>Cancelar</button></div>}</div><div className="ornament"/>{cards('ally')}<div className="ornament"/>
 </aside><div className="map-column">
   <section className="panel combat-toolbar" aria-label="Control del combate">
    <div className="combat-toolbar-status"><p className="eyebrow">CONTROL DEL COMBATE</p><strong>{game.phase==='setup'?'Preparación':game.phase==='finished'?resultText[game.winner]:'Ronda '+game.round+' · '+(active?.name??'')}</strong>{game.phase==='combat'&&<small>{game.movement} pies · {game.acted?'Acción gastada':'Acción disponible'} · {game.bonusActed?'Adicional gastada':'Adicional disponible'}</small>}</div>
    <div className="combat-toolbar-row">
     {game.phase==='setup'?<><button className="button primary" title="Simula automáticamente ambos bandos con las fichas cargadas" disabled={runningTrials||!monsters.length} onClick={()=>start(true)}><Icon name="sword"/> Simular combate</button><button className="button" title="Inicia el combate y permite controlar los turnos" disabled={runningTrials||!monsters.length} onClick={()=>{setMode('manual');start(false)}}>Modo manual</button></>:game.phase==='combat'?<><button className="button primary" disabled={mode==='manual'} onClick={()=>setPlaying(s=>!s)}>{playing?'Pausar IA':'Activar IA'}</button><button className="button" disabled={automatic} onClick={()=>{setGame(s=>autoTurn(s));setFeedback('')}}>Resolver turno IA</button><button className="button" disabled={automatic} onClick={()=>{setGame(s=>nextTurn(s));setFeedback('')}}>Finalizar turno</button></>:null}
     <label>Velocidad<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value="500">Pausada</option><option value="160">Rápida</option><option value="35">Muy rápida</option></select></label>
     <label>Control<select value={mode} onChange={e=>{setMode(e.target.value);setPlaying(false)}}><option value="manual">Manual</option><option value="enemies">Solo enemigos</option><option value="all">Ambos bandos</option></select></label>
     <span className="risk-tooltip"><button className="button risk-button" aria-describedby="risk-help" disabled={runningTrials||!monsters.length} onClick={analyze}>{runningTrials?'Analizando '+analysis.count+'/20':'Estimar riesgo'}</button><span className="risk-tooltip-copy" role="tooltip" id="risk-help"><strong>Diagnóstico del encuentro</strong><br/>20 combates independientes con nuevas tiradas. Estima TPK, victorias rápidas y PV restantes.</span></span>
     {runningTrials&&<button className="button" onClick={()=>{trialRun.current++;setRunningTrials(false)}}>Detener</button>}
    </div>
    {playing&&mode==='enemies'&&active?.side==='ally'&&game.phase==='combat'&&<small>IA esperando el turno del grupo.</small>}
    {analysis.count>0&&<div className="risk-results" role="status"><strong>{analysis.count} pruebas {runningTrials?'en curso':'completadas'}</strong><div className="risk-metrics">{[['Victorias PJ',analysis.wins+'/'+analysis.count],['TPK',analysis.tpk+'/'+analysis.count],['TPK ≤2 rondas',analysis.quickTPK+'/'+analysis.count],['Victorias ≤2 rondas',analysis.quickWins+'/'+analysis.count],['Inconclusos',analysis.draws+'/'+analysis.count],['Rondas medias',analysis.rounds.toFixed(1)],['PJ en pie',analysis.survivors.toFixed(1)],['PV restantes',Math.round(analysis.hpPercent)+'%']].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><p className="small">Estimación orientativa; el motor no reproduce todas las reglas ni asegura resultados.</p></div>}
   </section>

   <section className="panel map-panel"><div className="section-head"><div><p className="eyebrow">MAPA TÁCTICO</p><h2>Ruinas del templo</h2></div><span className="badge">1 casilla · 5 pies</span></div>
   <TacticalMap tokens={game.tokens} selected={game.phase==='combat'?active?.id:focus?.id} activeId={game.phase==='combat'?active?.id:null} targetId={game.phase==='combat'?target?.id:null} onSelect={pick} onMove={move} canDrag={canDrag} reachable={reachable} tokenImages={tokenImages}/>
   <p className="subtle map-help">{game.phase==='setup'?'Arrastra cualquier ficha a una casilla libre.':'Arrastra la ficha del turno activo o pulsa una casilla iluminada. Haz clic en otra criatura para seleccionarla como objetivo.'}</p>
   {feedback&&<p role="status" className="error">{feedback}</p>}</section>
   <section className="panel combat-actions-panel"><div className="section-head"><div><p className="eyebrow">ACCIONES DEL TURNO</p><h2><Icon name="sword"/> {game.phase==='combat'?active?.name:'Preparación'}</h2></div>{game.phase==='combat'&&<span className={'badge '+(game.acted?'':'ok')}>{game.acted?'Acción utilizada':'1 acción'} · {game.bonusActed?'Adicional utilizada':'1 adicional'}</span>}</div>
   {game.phase==='combat'?<><div className="combat-actions-list">{active?.combatActions.map(a=><button key={a.id} className={'combat-action '+(a.id===action?.id?'selected':'')} onClick={()=>{setActionId(a.id);setFeedback('')}} aria-pressed={a.id===action?.id}><ActionLabel action={a} actor={active}/></button>)}</div>
   {!active?.combatActions.length&&<p>Esta ficha no tiene habilidades compatibles con el motor. Consulta la ficha y resuelve manualmente.</p>}
   {action&&<><label>Objetivo<select value={target?.id??''} onChange={e=>setTargetId(e.target.value)} disabled={automatic||!options.length}>{!options.length&&<option value="">Sin objetivo</option>}{options.map(t=><option key={t.id} value={t.id}>{t.name} · {t.currentHP}/{t.maxHP} PV · {distanceFeet(active,t)} pies</option>)}</select></label><button className="button primary wide" disabled={Boolean(invalid)||automatic} onClick={attack}>Resolver {kinds[action.kind].toLowerCase()}</button>{invalid&&<p className="small">{invalid}</p>}</>}
   </>:<p>{game.phase==='finished'?resultText[game.winner]:'Inicia el combate para usar las habilidades.'}</p>}
   <p className="small">Áreas radiales aproximadas y fuego amigo incluidos. Concentración, conos/líneas exactos, invocaciones, reacciones, ataques múltiples de monstruos no interpretados y salvaciones de muerte requieren al DM. Configura ataques, conjuros simples y curación de el grupo en Mis grupos.</p></section>
  </div><aside className="panel"><h2>Enemigos</h2><div className="ornament"/>{cards('enemy')}<div className="ornament"/><h2>{focus?.name??'Selecciona una criatura'}</h2>
  {focus&&<><p>PV: {focus.currentHP} / {focus.maxHP}{focus.tempHP?' · '+focus.tempHP+' PV temporales':''}</p>{focus.side==='ally'&&Object.keys(focus.combatProfile?.resources??{}).length>0&&<div className="combat-resources"><p className="eyebrow">RECURSOS RESTANTES</p>{Object.entries(focus.combatProfile.resources).map(([key,r])=><div key={key}><span>{r.label}</span><strong>{Math.max(0,r.max-(focus.used['resource:'+key]??0))}/{r.max}</strong></div>)}</div>}<label>Ajuste de PV<input type="number" min="1" max="999" value={delta} onChange={e=>setDelta(Math.max(1,Math.min(999,Number(e.target.value)||1)))}/></label><div className="flex-actions"><button className="button" disabled={automatic} onClick={()=>setGame(s=>adjustHP(s,focus.id,-delta))}>− PV</button><button className="button" disabled={automatic} onClick={()=>setGame(s=>adjustHP(s,focus.id,delta))}>+ PV</button>{focus.side==='enemy'&&focus.nombre&&<button className="button" onClick={()=>onModal(focus)}><Icon name="book"/> Ficha</button>}</div></>}
  <h3>Registro de combate</h3><ul className="combat-log live-log" aria-live="polite">{game.log.map((l,i)=><li key={i}>{l}</li>)}</ul></aside></div></>
}
