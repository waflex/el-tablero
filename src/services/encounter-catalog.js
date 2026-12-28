import {getCreatures} from '../ui/bestiary.js'
import {getFiveToolsBookRows} from './fivetools.js'
import {creatureXP,crNumber,budgetFor} from '../ui/encounter.js'
export const MAX_BOOKS=6
export const defaultBook=edition=>edition==='2014'?'MM':'XMM'
export function selectedBooks(params){
 const input=Array.isArray(params.books)&&params.books.length?params.books:[defaultBook(params.edition)]
 return [...new Set(input.filter(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,50}$/.test(v)))].slice(0,MAX_BOOKS)
}
export async function getEncounterCatalog(params,{signal,getOpen=getCreatures,getBook=getFiveToolsBookRows}={}){
 const catalog=params.catalog??'open5e',books=selectedBooks(params)
 if(!['open5e','5etools','mixed'].includes(catalog))throw new Error('Selecciona una fuente válida.')
 if(catalog!=='open5e'&&!books.length)throw new Error('Selecciona al menos un libro.')
 const loadOpen=async()=>{
  let page=1,rows=[]
  // Keep pagination bounded; the SRD catalog is finite.
  do{
   const data=await getOpen({edition:params.edition,limit:250,page,signal})
   rows.push(...data.rows)
   if(!data.next)break
   page++
  }while(page<=10)
  return rows
 }
 const pools=await Promise.all([...(catalog==='5etools'?[]:[loadOpen()]),...(catalog==='open5e'?[]:books.map(async book=>(await getBook(book,signal)).filter(m=>m.source_code===book)))])
 const budget=budgetFor(params)
 const rows=[...new Map(pools.flat().filter(m=>m?.slug&&m.encounter_ready!==false&&Number.isFinite(crNumber(m.cr))&&creatureXP(m)>0&&creatureXP(m)<=budget).map(m=>[m.slug,m])).values()]
 return rows
}
