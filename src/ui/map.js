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
