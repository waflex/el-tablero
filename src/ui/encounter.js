// XP budgets: D&D Basic Rules 2024, DM's Toolbox; 2014 thresholds retained
// for the legacy edition. Stats and XP originate in validated catalogs, not generated text.
const XP_2024 = [[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100],[1900,2900,4100],[2200,3700,4700],[2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],[4300,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]]
const XP_2014 = [[25,50,75,100],[50,100,150,200],[75,150,225,400],[125,250,375,500],[250,500,750,1100],[300,600,900,1400],[350,750,1100,1700],[450,900,1400,2100],[550,1100,1600,2400],[600,1200,1900,2800],[800,1600,2400,3600],[1000,2000,3000,4500],[1100,2200,3400,5100],[1250,2500,3800,5700],[1400,2800,4300,6400],[1600,3200,4800,7200],[2000,3900,5900,8800],[2100,4200,6300,9500],[2400,4900,7300,10900],[2800,5700,8500,12700]]
const CR_XP = new Map([[0,10],[.125,25],[.25,50],[.5,100],[1,200],[2,450],[3,700],[4,1100],[5,1800],[6,2300],[7,2900],[8,3900],[9,5000],[10,5900],[11,7200],[12,8400],[13,10000],[14,11500],[15,13000],[16,15000],[17,18000],[18,20000],[19,22000],[20,25000],[21,33000],[22,41000],[23,50000],[24,62000],[25,75000],[26,90000],[27,105000],[28,120000],[29,135000],[30,155000]])
export const difficultyLabels = edition => edition === '2014' ? ['Fácil','Medio','Difícil','Mortal'] : ['Baja','Media','Alta']
export function budgetFor({edition,players,level,difficulty}) {
  return (edition === '2014' ? XP_2014 : XP_2024)[Math.min(20,Math.max(1,level))-1][Math.min(edition === '2014' ? 3 : 2,Math.max(0,difficulty-1))]*players
}
export function crNumber(cr) {
 const value = String(cr).trim()
 if (value.includes('/')) { const [n,d] = value.split('/').map(Number); return d>0?n/d:NaN }
 return value ? Number(value) : NaN
}
export const formatCR = cr => ({0.125:'1/8',0.25:'1/4',0.5:'1/2'})[crNumber(cr)] ?? String(cr)
export const creatureXP = m => m.experience_points != null && Number.isFinite(Number(m.experience_points)) ? Number(m.experience_points) : CR_XP.get(crNumber(m.cr ?? m.challenge_rating)) ?? 0
export function multiplier2014(count,players) {
 if(count===0) return 1
 const table = [.5,1,1.5,2,2.5,3,4,5]
 let i = count===1?1:count===2?2:count<=6?3:count<=10?4:count<=14?5:6
 if(players<3)i++
 if(players>5)i--
 return table[Math.max(0,Math.min(table.length-1,i))]
}
export function summarize(rows,params) {
 const count=rows.reduce((a,m)=>a+(m.quantity||1),0)
 const xp=rows.reduce((a,m)=>a+creatureXP(m)*(m.quantity||1),0)
 const multiplier=params.edition==='2014'?multiplier2014(count,params.players):1
 const used=Math.floor(xp*multiplier)
 const budget=budgetFor(params)
 return {count,xp,used,budget,multiplier,remaining:budget-used}
}
// Select legal candidates from a bounded catalog; this is a provisional
// non-AI suggestion, not a complete encounter optimization engine.
const THEMES={dungeon:['underdark','urban'],forest:['forest'],underdark:['underdark'],ocean:['underwater','coastal'],mountain:['mountain','hill'],city:['urban'],graveyard:['urban','underdark'],volcano:['mountain','planar, fire'],plane:['planar'],arctic:['arctic'],swamp:['swamp'],desert:['desert']}
const normalized=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function environmentScore(m,params){
 const labels=Array.isArray(m.environments)?m.environments.map(normalized):[]
 const context=normalized(params.extraContext),feywild=params.theme==='feywild'||(params.theme==='forest'&&/\bfey\s*wild\b|\bplano feerico\b/.test(context))
 if(feywild){
  if(labels.some(e=>/\bfey\s*wild\b/.test(e)))return 3
  if(/\b(fey|feerico|feerica)\b/.test(normalized(m.tipo??m.type)))return 2
  if(labels.some(e=>e==='forest'||e.startsWith('forest,')))return 1
  return 0
 }
 const wanted=THEMES[params.theme]??[]
 return labels.some(e=>wanted.some(w=>e===w||e.startsWith(w+',')))?1:0
}
export function pickEncounter(catalog,params,random=Math.random) {
 const total=budgetFor(params), n=Math.max(1,Math.min(12,params.monsterCount))
 const choice=catalog.filter(m=>m.encounter_ready!==false && creatureXP(m)>0 && creatureXP(m)<=total)
 let rows=[]
 for(let i=0;i<n;i++){
  const per=params.edition==='2014'?Math.floor(total/multiplier2014(n,params.players)/n):Math.floor(total/n)
  const available=choice.filter(m=>creatureXP(m)<=Math.min(total-summarize(rows,params).used,per*1.15))
  if(!available.length)break
  const sorted=[...available].sort((a,b)=>(Math.abs(creatureXP(a)-per)-environmentScore(a,params)*per*.12)-(Math.abs(creatureXP(b)-per)-environmentScore(b,params)*per*.12))
  const m=sorted[Math.min(sorted.length-1,Math.floor(random()*Math.min(sorted.length,6)))]
  const key=m.slug??m.key
  const next=rows.some(r=>(r.slug??r.key)===key)?rows.map(r=>(r.slug??r.key)===key?{...r,quantity:r.quantity+1}:r):[...rows,{...m,quantity:1}]
  if(summarize(next,params).used>total)break
  rows=next
 }
 return rows
}

// Contract for a future AI planner. Never trust invented slugs, stats or counts.
// The provider may recommend only IDs present in the prefiltered catalog.
export function validateEncounterSelection(suggestions,catalog,params){
 if(!Array.isArray(suggestions)||!suggestions.length||suggestions.length>12)throw new Error('Selección inválida.')
 const valid=new Map(catalog.filter(m=>m.encounter_ready!==false&&creatureXP(m)>0).map(m=>[m.slug,m]))
 const merged=new Map()
 for(const s of suggestions){
  const m=valid.get(s?.id)
  if(!m||!Number.isInteger(s.quantity)||s.quantity<1||s.quantity>12)throw new Error('Criatura o cantidad fuera del catálogo.')
  const count=(merged.get(m.slug)?.quantity??0)+s.quantity
  if(count>12)throw new Error('Cantidad excesiva.')
  merged.set(m.slug,{...m,quantity:count})
 }
 const rows=[...merged.values()],summary=summarize(rows,params)
 if(summary.count!==Math.max(1,Math.min(12,params.monsterCount))||summary.used>summary.budget)throw new Error('La selección no respeta el presupuesto o cantidad.')
 return rows
}
