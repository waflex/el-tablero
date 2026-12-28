import {useId} from 'react'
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
export default function TacticalMap({tokens,selected,onSelect,onMove,tokenImages}){
 return <div className="tactical-map" style={{'--cols':MAP_COLS,'--rows':MAP_ROWS,'--map-ratio':MAP_COLS+'/'+MAP_ROWS}} aria-label="Mapa táctico">
  <MapArt/>
  {cells.map(({x,y})=><button type="button" className={'map-cell '+(!isFloor(x,y)?'blocked':'')} disabled={!canPlace(tokens,selected,x,y)} key={x+','+y} aria-label={isFloor(x,y)?`Mover a casilla ${x+1}, ${y+1}`:`Obstáculo ${x+1}, ${y+1}`} style={{gridColumn:x+1,gridRow:y+1}} onClick={()=>onMove(x,y)}/>)}
  {tokens.map(t=><button key={t.id} className={'map-token '+t.side+(selected===t.id?' selected':'')} style={{gridColumn:t.x+1,gridRow:t.y+1}} aria-label={'Seleccionar '+t.name} aria-pressed={selected===t.id} onClick={()=>onSelect(t.id)} title={t.name}><Portrait variant={t.side} creature={t} tokenImages={tokenImages}/></button>)}
 </div>
}
