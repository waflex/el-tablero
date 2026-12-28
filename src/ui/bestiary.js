import {normalizeMonster} from '../services/open5e.js'
export const SOURCE = 'https://api.open5e.com/v2/creatures/'
export function normalizeCreature(raw) {
 const m=normalizeMonster(raw)
 // Portrait resolves the Open5e image, legacy mirror, then original SVG token.
 return {...m,experience_points:raw.experience_points,source:raw.document?.display_name??'Open5e'}
}
export async function getCreatures({edition='2024',query='',maxCR,signal,limit=50,page=1}={}) {
 const params=new URLSearchParams({format:'json',document__key__in:'srd-'+edition,limit:String(limit),page:String(page)})
 if(query.trim())params.set('name__icontains',query.trim())
 if(maxCR!=null)params.set('challenge_rating__lte',String(maxCR))
 const res=await fetch(SOURCE+'?'+params,{signal})
 if(!res.ok)throw new Error('Open5e no respondió ('+res.status+').')
 const data=await res.json()
 return {rows:data.results.map(normalizeCreature),count:data.count,next:!!data.next}
}
