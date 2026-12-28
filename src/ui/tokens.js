// Stable identity from the source record (or the individual character ID).
export const tokenKey=m=>String(m?.slug??m?.key??m?.id??m?.nombre??m?.name??'unknown')
export function stableHash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const palettes=[['#254a34','#b8c88a','#e4d5a1'],['#412d43','#c3a2d4','#f2c8cb'],['#48312b','#d38e79','#edd0a9'],['#233d4f','#87bcca','#e4d9b9'],['#403e2d','#bdba77','#f0e5c1'],['#3c3844','#b5a7c6','#e8d7a7'],['#263c36','#81b5a0','#ead6a1']]
export function tokenDescriptor(creature,variant='creature'){
 const key=tokenKey(creature),name=String(creature?.nombre??creature?.name??'Criatura'),s=(name+' '+(creature?.tipo??'')+' '+(creature?.role??'')).toLowerCase(),hash=stableHash(key)
 const kind= /hydra|hidra/.test(s)?'hydra':/cloaker|bat|mant[ií]cora|ray|manta/.test(s)?'wing':/archelon|turtle|tortuga/.test(s)?'turtle':/hezrou|frog|toad|sapo/.test(s)?'toad':/dragon|drag[oó]n|wyvern/.test(s)?'dragon':/devil|fiend|demon|demonio|diablo/.test(s)?'fiend':/undead|no-muerto|skeleton|zombie|lich|wight|esqueleto/.test(s)?'undead':/elemental|ooze|cieno|slime/.test(s)?'elemental':/spider|insect|arañ|scorpion/.test(s)?'spider':/beast|bestia|wolf|bear|oso|lobo/.test(s)?'beast':variant==='ally'?'hero':/giant|gigante|ogre|ogro|troll/.test(s)?'giant':/aberraci|aberration/.test(s)?'aberration':'humanoid'
 const [bg,skin,light]=palettes[hash%palettes.length]
 const initials=name.trim().split(/\s+/).slice(0,2).map(n=>n[0]?.toUpperCase()).join('')||'?'
 return {kind,bg,skin,light,hash,initials}
}
export function loadTokenImages(){
 try{const raw=JSON.parse(localStorage.getItem('el-tablero-token-art-v1'));return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}}catch{return {}}
}
// Reuse the external image source used by main, without vendoring images.
// 2024 uses XMM; legacy MM is the fallback for renamed or missing entries.
const MIRROR = 'https://raw.githubusercontent.com/5etools-mirror-2/5etools-img/main/bestiary'
const LEGACY_NAMES = {'Azer Sentinel':'Azer','Animated Rug of Smothering':'Rug of Smothering'}
export function getTokenImages(creature,tokenImages={}){
 const local=tokenImages[tokenKey(creature)]
 const candidates=[]
 if(typeof local==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(local))candidates.push(local)
 if(typeof creature?.img_url==='string'&&creature.img_url.startsWith('https://'))candidates.push(creature.img_url)
 // Never query the creature mirror with a player's personal character name.
 const name=creature?.nombre
 if(creature?.catalog!=='5etools'&&creature?.slug&&typeof name==='string'&&name.trim()){
  const modern=/2024/i.test(creature.slug+' '+(creature.source??''))
  const sources=modern?['XMM','MM']:['MM','XMM']
  for(const source of sources)candidates.push(MIRROR+'/'+source+'/'+encodeURIComponent(name)+'.webp')
  if(Object.hasOwn(LEGACY_NAMES,name))candidates.push(MIRROR+'/MM/'+encodeURIComponent(LEGACY_NAMES[name])+'.webp')
 }
 return [...new Set(candidates)]
}
export function getTokenImage(creature,tokenImages={}){
 return getTokenImages(creature,tokenImages)[0]??null
}
// Decode an ordinary raster file locally and normalize/crop to a reusable
// 256px portrait. No request to an external generator, no SVG uploads.
export async function generateTokenFromFile(file){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Selecciona una imagen PNG, JPG o WebP.')
 if(file.size>8*1024*1024)throw new Error('La imagen debe pesar menos de 8 MB.')
 const bmp=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo crear el token.')
  const side=Math.min(bmp.width,bmp.height)
  ctx.drawImage(bmp,(bmp.width-side)/2,(bmp.height-side)/2,side,side,0,0,256,256)
  return canvas.toDataURL('image/webp',.87)
 }finally{bmp.close()}
}
