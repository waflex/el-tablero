// 5e.tools is a browser app, not a documented query API. Its linked GitHub
// mirror exposes the per-book JSON index with CORS. Read only the book selected
// by the user; retain encounter mechanics, not the books' narrative text.
import {normalizeMonster} from './open5e.js'
import {crNumber} from '../ui/encounter.js'
import {buildFiveToolsStatblock} from './fivetools-statblock.js'

const BASE='https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data/bestiary/'
const ART='https://raw.githubusercontent.com/5etools-mirror-3/5etools-img/main/bestiary/'
const labels={MM:'Monster Manual (2014)',XMM:'Monster Manual (2025)',MPMM:'Monsters of the Multiverse',VGM:"Volo's Guide to Monsters",MTF:"Mordenkainen's Tome of Foes",FTD:"Fizban's Treasury of Dragons",XPHB:"Player's Handbook (2024)",PHB:"Player's Handbook (2014)",TCE:"Tasha's Cauldron of Everything",DMG:"Dungeon Master's Guide (2014)",XDMG:"Dungeon Master's Guide (2024)"}
const sizes={T:'Tiny',S:'Small',M:'Medium',L:'Large',H:'Huge',G:'Gargantuan'}
const safeCode=code=>typeof code==='string'&&/^[A-Za-z0-9_-]{1,50}$/.test(code)
const safeFile=file=>typeof file==='string'&&/^bestiary-[A-Za-z0-9_-]+\.json$/.test(file)
const capitalize=v=>typeof v==='string'&&v?v[0].toUpperCase()+v.slice(1):''
let bookIndex
const bookCache=new Map()
async function readJSON(file,signal){
 const res=await fetch(BASE+file,{signal})
 if(!res.ok)throw new Error('El catálogo externo no respondió ('+res.status+').')
 return res.json()
}
export function normalizeBookIndex(data){
 return Object.entries(data??{}).filter(([code,file])=>safeCode(code)&&safeFile(file))
  .map(([code,file])=>({code,file,label:labels[code]??code}))
  .sort((a,b)=>a.label.localeCompare(b.label))
}
export async function getFiveToolsBooks(signal){
 if(bookIndex)return bookIndex
 const data=await readJSON('index.json',signal)
 const books=normalizeBookIndex(data)
 if(!books.length)throw new Error('No se pudieron identificar las fuentes de 5e.tools.')
 if(!signal?.aborted)bookIndex=books
 return books
}
function numericValue(value){const raw=typeof value==='object'?value?.number:value;return typeof raw==='number'&&Number.isFinite(raw)?raw:null}
export function normalizeFiveToolsCreature(raw){
 if(typeof raw?.name!=='string'||!raw.name.trim()||!safeCode(raw.source))return null
 const name=raw.name.trim(),source=raw.source
 const cr=typeof raw.cr==='object'?raw.cr?.cr:raw.cr
 const parsed=crNumber(cr??'')
 const ac=(Array.isArray(raw.ac)?raw.ac:[]).map(v=>typeof v==='number'?v:v?.ac).find(Number.isFinite)??null
 const hp=Number.isFinite(raw.hp?.average)?raw.hp.average:null
 const speed={}
 for(const mode of ['walk','fly','swim','climb','burrow']){
  const n=numericValue(raw.speed?.[mode])
  if(n!==null)speed[mode]=n
 }
 const type=typeof raw.type==='object'?raw.type?.type:raw.type
 const size=Array.isArray(raw.size)?raw.size[0]:raw.size
 const mechanics=buildFiveToolsStatblock(raw)
 if(mechanics.proficiency==null&&Number.isFinite(parsed)&&parsed>=0&&parsed<=30)mechanics.proficiency=2+Math.floor(Math.max(0,parsed-1)/4)
 const norm=normalizeMonster({
  key:'5etools:'+source+':'+name.toLowerCase(),name,type:capitalize(type),size:sizes[size]??'',challenge_rating_text:Number.isFinite(parsed)?String(cr):'—',
  hit_points:hp,armor_class:ac,speed:{...speed,unit:'feet'},
  strength:raw.str,dexterity:raw.dex,constitution:raw.con,intelligence:raw.int,wisdom:raw.wis,charisma:raw.cha,
  passive_perception:raw.passive,alignment:'',
 })
 return {...norm,alineacion:mechanics.alignment||'—',sentidos:[...mechanics.senses,mechanics.passive!=null?'Percepción pasiva '+mechanics.passive:''].filter(Boolean).join(', '),idiomas:mechanics.languages.join(', ')||'—',acciones:mechanics.actions,accionesEspeciales:mechanics.traits,mechanics,environments:mechanics.environments,catalog:'5etools',source:'5e.tools · '+source,source_code:source,
  source_label:labels[source]??source,source_page:Number.isInteger(raw.page)?raw.page:null,
  source_url:'https://5e.tools/bestiary.html#'+encodeURIComponent(name.toLowerCase())+'_'+encodeURIComponent(source.toLowerCase()),
  img_url:ART+encodeURIComponent(source)+'/'+encodeURIComponent(name)+'.webp',
  // Records with variable CR, special or missing mechanics are reference-only.
  encounter_ready:Number.isFinite(parsed)&&parsed>=0&&parsed<=30&&Number.isFinite(ac)&&Number.isFinite(hp)&&hp>0
 }
}
export function filterFiveTools(rows,{query='',page=1,limit=24}={}){
 const needle=query.trim().toLocaleLowerCase()
 const matching=needle?rows.filter(m=>m.nombre.toLocaleLowerCase().includes(needle)):rows
 const start=(Math.max(1,page)-1)*limit
 return {rows:matching.slice(start,start+limit),count:matching.length,next:start+limit<matching.length}
}
export async function getFiveToolsBookRows(book,signal){
 const books=await getFiveToolsBooks(signal)
 const entry=books.find(b=>b.code===book)
 if(!entry)throw new Error('Selecciona un libro válido.')
 let rows=bookCache.get(book)
 if(!rows){
  const data=await readJSON(entry.file,signal)
  if(!Array.isArray(data.monster))throw new Error('La fuente no contiene criaturas compatibles.')
  rows=data.monster.map(normalizeFiveToolsCreature).filter(Boolean).sort((a,b)=>a.nombre.localeCompare(b.nombre))
  if(!signal?.aborted)bookCache.set(book,rows)
 }
 return rows
}
export async function getFiveToolsCreatures({book,query='',page=1,limit=24,signal}){
 return filterFiveTools(await getFiveToolsBookRows(book,signal),{query,page,limit})
}
