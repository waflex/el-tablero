export const MAP_COLS=15
export const MAP_ROWS=10
export const CELL=50
export const MAP_WIDTH=MAP_COLS*CELL
export const MAP_HEIGHT=MAP_ROWS*CELL
const columns=new Set(['1,2','6,2','7,1','13,1','13,8','7,8','1,8'])
export function isFloor(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=MAP_COLS||y<0||y>=MAP_ROWS)return false
 return ((x>=1&&x<=6&&y>=2&&y<=8)||(x>=7&&x<=13&&y>=1&&y<=8))&&!columns.has(x+','+y)
}
export function isColumn(x,y){return columns.has(x+','+y)}
export const floorCells=Array.from({length:MAP_COLS*MAP_ROWS},(_,i)=>({x:i%MAP_COLS,y:Math.floor(i/MAP_COLS)})).filter(c=>isFloor(c.x,c.y))
export function placeCombatants(allies,enemies){
 const used=new Set()
 const place=(characters,side)=>{
  const sorted=[...floorCells].sort((a,b)=>side==='ally'?a.x-b.x||Math.abs(a.y-5)-Math.abs(b.y-5):b.x-a.x||Math.abs(a.y-4)-Math.abs(b.y-4))
  return characters.flatMap(c=>{let p=sorted.find(k=>!used.has(k.x+','+k.y));if(!p)return [];used.add(p.x+','+p.y);return [{...c,...p,side}]})
 }
 return [...place(allies,'ally'),...place(enemies,'enemy')]
}
export function canPlace(tokens,id,x,y){return isFloor(x,y)&&!tokens.some(t=>t.id!==id&&t.x===x&&t.y===y)}

// Optional diagonal grid rule: every adjacent square costs 5 ft. No clipping
// through corners or occupied tiles. Defeated tokens don't block pathing.
export const distanceFeet=(a,b)=>5*Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))
const directions=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]
const cellKey=(x,y)=>x+','+y
export function reachableCells(tokens,id,maxFeet){
 const start=tokens.find(t=>t.id===id);if(!start)return new Map()
 const blocked=new Set(tokens.filter(t=>t.id!==id&&t.currentHP!==0).map(t=>cellKey(t.x,t.y)))
 const walkable=(x,y)=>isFloor(x,y)&&!blocked.has(cellKey(x,y))
 const reached=new Map([[cellKey(start.x,start.y),{x:start.x,y:start.y,cost:0}]])
 const queue=[reached.values().next().value]
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(p.cost+5>maxFeet)continue
  for(const [dx,dy] of directions){
   const x=p.x+dx,y=p.y+dy,k=cellKey(x,y)
   if(reached.has(k)||!walkable(x,y))continue
   if(dx&&dy&&(!walkable(p.x+dx,p.y)||!walkable(p.x,p.y+dy)))continue
   // A fallen token can be crossed, but never end movement on its square.
   const cell={x,y,cost:p.cost+5};reached.set(k,cell);queue.push(cell)
  }
 }
 for(const t of tokens)if(t.id!==id&&t.currentHP===0)reached.delete(cellKey(t.x,t.y))
 return reached
}
export function hasLineOfSight(a,b){
 // Trace cell centres; check diagonal corner walls as well as intermediate tiles.
 let x=a.x,y=a.y;const dx=Math.abs(b.x-x),dy=Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1;let err=dx-dy
 while(x!==b.x||y!==b.y){
  const e=2*err,oldX=x,oldY=y
  if(e>-dy){err-=dy;x+=sx}
  if(e<dx){err+=dx;y+=sy}
  if(x!==oldX&&y!==oldY&&(!isFloor(x,oldY)&&!isFloor(oldX,y)))return false
  if(!isFloor(x,y))return false
 }
 return true
}
