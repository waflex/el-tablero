import {useId,useRef,useState} from 'react'
import {MAP_COLS,MAP_ROWS,CELL,MAP_WIDTH,MAP_HEIGHT,isFloor,isColumn,canPlace} from './map'
import Portrait from './Portrait'
const cells=Array.from({length:MAP_COLS*MAP_ROWS},(_,i)=>({x:i%MAP_COLS,y:Math.floor(i/MAP_COLS)}))
function MapArt(){
 const id=useId().replace(/:/g,'')
 return <svg className="map-decoration" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id={id+'floor'} x2="1" y2="1"><stop stopColor="#62677c"/><stop offset="1" stopColor="#3d455d"/></linearGradient><radialGradient id={id+'rune'}><stop stopColor="#b88de2" stopOpacity=".12"/><stop offset="1" stopColor="#b88de2" stopOpacity="0"/></radialGradient></defs>
  <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#151d2c"/>
  {cells.filter(({x,y})=>isFloor(x,y)||isColumn(x,y)).map(({x,y})=><g key={x+','+y} transform={`translate(${x*CELL} ${y*CELL})`}><rect width={CELL} height={CELL} fill={`url(#${id}floor)`}/>
   {isColumn(x,y)?<><rect x="5" y="5" width="40" height="40" fill="#292636" stroke="#cf9e69" strokeWidth="3"/><rect x="10" y="10" width="30" height="30" fill="#746575" stroke="#a78c7f"/></>:<>
    <path d={`M${9+(x*7+y*3)%16} 12 l${12+(x+y)%14} -4 M7 ${30+(x+y)%9} l11 2`} stroke="#bbb3a9" strokeOpacity=".17" fill="none" strokeLinecap="round"/>
    {!isFloor(x-1,y)&&!isColumn(x-1,y)&&<path d="M0 0V50" stroke="#bd8c62" strokeWidth="7"/>}
    {!isFloor(x+1,y)&&!isColumn(x+1,y)&&<path d="M50 0V50" stroke="#bd8c62" strokeWidth="7"/>}
    {!isFloor(x,y-1)&&!isColumn(x,y-1)&&<path d="M0 0H50" stroke="#bd8c62" strokeWidth="7"/>}
    {!isFloor(x,y+1)&&!isColumn(x,y+1)&&<path d="M0 50H50" stroke="#bd8c62" strokeWidth="7"/>}
   </>}</g>)}
  <g transform="translate(525 225)" fill="none" stroke="#b88de2" strokeWidth="2.2"><circle r="70" fill={`url(#${id}rune)`}/><circle r="54"/><path d="M0 -52 45 26H-45Z M0 52 45 -26H-45Z"/>{Array.from({length:6},(_,i)=><path key={i} d="M0 -66l3 5-3 5-3-5z" fill="#dfbcff" transform={`rotate(${i*60})`}/>)}</g>
 </svg>
}
export default function TacticalMap({tokens,selected,targetId,activeId,onSelect,onMove,canDrag,reachable,tokenImages}){
 const board=useRef(null),drag=useRef(null),ignoreClick=useRef(false)
 const [preview,setPreview]=useState(null)
 function coord(e){
  const rect=board.current?.getBoundingClientRect()
  if(!rect||!rect.width||!rect.height)return null
  return {x:Math.floor((e.clientX-rect.left-board.current.clientLeft)/board.current.clientWidth*MAP_COLS),y:Math.floor((e.clientY-rect.top-board.current.clientTop)/board.current.clientHeight*MAP_ROWS)}
 }
 function down(e,t){
  if(e.button!==0||!canDrag(t.id))return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.current={id:t.id,x:e.clientX,y:e.clientY,pointer:e.pointerId,moved:false}
 }
 function pointerMove(e){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.moved=true
  if(d.moved){const p=coord(e);setPreview(p?{...p,id:d.id}:null)}
 }
 function release(e,cancel=false){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return
  drag.current=null;setPreview(null)
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
  if(!cancel&&d.moved){
   ignoreClick.current=true;const p=coord(e)
   if(p)onMove(d.id,p.x,p.y)
  }
 }
 function click(e,t){
  if(ignoreClick.current){ignoreClick.current=false;return}
  onSelect(t.id)
 }
 return <div ref={board} className="tactical-map" style={{'--cols':MAP_COLS,'--rows':MAP_ROWS,'--map-ratio':MAP_COLS+'/'+MAP_ROWS}} aria-label="Mapa táctico">
  <MapArt/>
  {cells.map(({x,y})=>{
   const valid=isFloor(x,y),can=selected&&canDrag(selected)&&canPlace(tokens,selected,x,y)
   const allowed=can&&(!reachable||reachable.has(x+','+y))
   const hovered=preview?.x===x&&preview?.y===y
   const previewValid=hovered&&canPlace(tokens,preview.id,x,y)&&(!reachable||reachable.has(x+','+y))
   return <button type="button" className={'map-cell '+(!valid?'blocked':'')+(allowed&&reachable?' reachable':'')+(hovered?(previewValid?' drag-valid':' drag-invalid'):'')} disabled={!allowed} key={x+','+y} aria-label={valid?`Mover a casilla ${x+1}, ${y+1}`:`Obstáculo ${x+1}, ${y+1}`} style={{gridColumn:x+1,gridRow:y+1}} onClick={()=>onMove(selected,x,y)}/>
  })}
  {tokens.map(t=><button key={t.id} type="button" className={'map-token '+t.side+(selected===t.id?' selected':'')+(activeId===t.id?' active-token':'')+(targetId===t.id?' targeted':'')+(t.currentHP===0?' defeated':'')+(canDrag(t.id)?' draggable':'')+(preview?.id===t.id?' dragging':'')} style={{gridColumn:t.x+1,gridRow:t.y+1}} aria-label={'Seleccionar '+t.name+', '+t.currentHP+' PV'} aria-pressed={selected===t.id} onPointerDown={e=>{ignoreClick.current=false;down(e,t)}} onPointerMove={pointerMove} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onClick={e=>click(e,t)} title={t.name+' · '+t.currentHP+'/'+t.maxHP+' PV'}><Portrait variant={t.side} creature={t} tokenImages={tokenImages}/><span className="map-hp"><i style={{width:100*t.currentHP/t.maxHP+'%'}}/></span></button>)}
  {preview&&isFloor(preview.x,preview.y)&&<span className="drag-ghost" style={{gridColumn:preview.x+1,gridRow:preview.y+1}} aria-hidden="true">✦</span>}
 </div>
}
