// Simulation templates inspired by SRD 5.2.1. They model the supported subset,
// not a legal character sheet or automatic grant of every class feature.
// Attribution: https://www.dndbeyond.com/srd (CC BY 4.0).
export const MAX_ACTIONS=16
export const CLASS_OPTIONS=[
 {id:'barbarian',label:'Bárbaro',subclasses:['Senda del Berserker','Senda del Corazón Salvaje','Senda del Árbol del Mundo','Senda del Fanático'],primary:'str'},
 {id:'bard',label:'Bardo',subclasses:['Colegio del Saber','Colegio del Valor','Colegio de la Danza','Colegio del Glamour'],primary:'cha'},
 {id:'cleric',label:'Clérigo',subclasses:['Dominio de la Vida','Dominio del Engaño','Dominio de la Luz','Dominio de la Guerra'],primary:'wis'},
 {id:'druid',label:'Druida',subclasses:['Círculo de la Tierra','Círculo de la Luna','Círculo de las Estrellas','Círculo del Mar'],primary:'wis'},
 {id:'fighter',label:'Guerrero',subclasses:['Campeón','Maestro de Batalla','Caballero Arcano','Guerrero Psiónico'],primary:'str'},
 {id:'monk',label:'Monje',subclasses:['Mano Abierta','Sombra','Elementos','Misericordia'],primary:'dex'},
 {id:'paladin',label:'Paladín',subclasses:['Juramento de Devoción','Juramento de los Ancestros','Juramento de Venganza','Juramento de Gloria'],primary:'cha'},
 {id:'ranger',label:'Explorador',subclasses:['Cazador','Acechador Sombrío','Maestro de Bestias','Viajero Feérico'],primary:'wis'},
 {id:'rogue',label:'Pícaro',subclasses:['Ladrón','Embaucador Arcano','Asesino','Espada del Alma'],primary:'dex'},
 {id:'sorcerer',label:'Hechicero',subclasses:['Hechicería Dracónica','Magia Salvaje','Mente Aberrante','Alma Mecánica'],primary:'cha'},
 {id:'warlock',label:'Brujo',subclasses:['Infernal','Archifata','Celestial','Gran Antiguo'],primary:'cha'},
 {id:'wizard',label:'Mago',subclasses:['Evocador','Adivinador','Abjurador','Ilusionista','Conjuración (2014)'],primary:'int'},
]
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function inferClass(role){
 const key=normalize(role),aliases={ranger:'ranger',warrior:'fighter',mage:'wizard',maga:'wizard',cleric:'cleric',cleriga:'cleric',paladina:'paladin',picara:'rogue',bruja:'warlock',hechicera:'sorcerer',druida:'druid',barbara:'barbarian',guerrera:'fighter',monja:'monk',exploradora:'ranger',rogue:'rogue'}
 return CLASS_OPTIONS.find(c=>normalize(c.label)===key||c.id===key)?.id??aliases[key]??''
}
export const proficiency=level=>2+Math.floor((Math.max(1,Math.min(20,Number(level)||1))-1)/4)
export const cantripDice=level=>level>=17?4:level>=11?3:level>=5?2:1
const fullCasters=new Set(['bard','cleric','druid','sorcerer','wizard'])
const halfCasters=new Set(['paladin','ranger'])
const slotTable=[
 [2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]
]
function slots(level,klass){
 const effective=fullCasters.has(klass)?level:halfCasters.has(klass)?Math.ceil(level/2):0
 if(klass==='warlock')return {pact:{label:'Espacios de pacto',max:level>=17?4:level>=11?3:level>=2?2:1,level:Math.min(5,Math.ceil(level/2))}}
 if(!effective)return {}
 return Object.fromEntries(slotTable[effective-1].map((max,i)=>['slot'+(i+1),{label:'Espacios de nivel '+(i+1),max}]))
}
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const addMod=(dice,mod)=>dice+(mod>0?'+'+mod:mod<0?String(mod):'')
function weaponStrikes(klass,level){return klass==='fighter'?(level>=20?4:level>=11?3:level>=5?2:1):['barbarian','monk','paladin','ranger'].includes(klass)&&level>=5?2:1}
export function defaultModifiers(klass){const primary=CLASS_OPTIONS.find(c=>c.id===klass)?.primary;return Object.fromEntries(['str','dex','con','int','wis','cha'].map(k=>[k,k===primary?3:['str','dex','con'].includes(k)?2:0]))}
export function buildCharacterPool({classId,subclass='',level=1,modifiers={}}){
 const cls=CLASS_OPTIONS.find(c=>c.id===classId);level=bounded(Math.trunc(Number(level)||1),1,20)
 const mods={...defaultModifiers(classId),...Object.fromEntries(Object.entries(modifiers).map(([k,v])=>[k,bounded(Math.trunc(Number(v)||0),-5,10)]))}
 const pb=proficiency(level),tier=cantripDice(level),primary=mods[cls?.primary??'str'],dc=8+pb+primary,spellBonus=pb+primary,resources=slots(level,classId),actions=[],notes=[]
 const common=(id,name,kind,data={})=>actions.push({templateId:id,name,kind,uses:0,...data})
 const atk=(id,name,die,type,range,ability='str',extra={})=>common(id,name,'attack',{dice:addMod(die,mods[ability]),damageType:type,range,bonus:pb+mods[ability],strikes:weaponStrikes(classId,level),weapon:true,...extra})
 const cantrip=(id,name,die,type,range,save=null)=>common(id,name,save?'save':'attack',{dice:tier+'d'+die,damageType:type,range,bonus:spellBonus,dc,save:save??'dex',half:false,spell:true})
 const spell=(id,name,kind,die,type,range,save='dex',slotLevel=1,extra={})=>{
  let resource=classId==='warlock'?'pact':'slot'+slotLevel
  if(!resources[resource]||classId==='warlock'&&resources.pact.level<slotLevel)return
  common(id,name,kind,{dice:die,damageType:type,range,save,dc,bonus:spellBonus,half:false,resource,resourceCost:1,spell:true,...extra})
 }
 const cure=()=>spell('cure-wounds','Curar heridas (Cure Wounds)','heal',addMod('2d8',primary),'',5,'dex',1,{description:'Curación de nivel 1; toque.'})
 const word=()=>spell('healing-word','Palabra de curación (Healing Word)','heal',addMod('2d4',primary),'',60,'dex',1,{description:'Se modela como acción en esta versión.'})
 const control=(id,name,save,range,resource,effect='restrained')=>common(id,name,'control',{range,dc,save,effect,resource,resourceCost:1,description:'Efecto simplificado sobre un objetivo durante su próximo turno.'})
 const guard=()=>common('dodge','Esquivar (Dodge)','guard',{range:0,selfOnly:true,description:'Defensa hasta que comienza tu próximo turno.'})
 guard()
 switch(classId){
  case 'barbarian': atk('greataxe','Hacha a dos manos','1d12','slashing',5);atk('javelin','Jabalina','1d6','piercing',30);notes.push('Furia y ataque temerario: efectos y recursos de adjudicación manual.');break
  case 'bard':atk('rapier','Estoque','1d8','piercing',5,'dex');cantrip('vicious-mockery','Burla cruel (Vicious Mockery)',6,'psychic',60,'wis');cure();word();spell('dissonant-whispers','Susurros disonantes','save','3d6','psychic',60,'wis',1,{half:true,description:'El desplazamiento reactivo se aplica manualmente.'});break
  case 'cleric':atk('mace','Maza','1d6','bludgeoning',5);cantrip('sacred-flame','Llama sagrada',8,'radiant',60,'dex');spell('guiding-bolt','Rayo guía','attack','4d6','radiant',120,'dex',1,{description:'Ventaja posterior manual.'});cure();word();break
  case 'druid':atk('quarterstaff','Bastón','1d6','bludgeoning',5);cantrip('produce-flame','Producir llama',8,'fire',60);cantrip('thorn-whip','Látigo de espinas',6,'piercing',30);cure();word();if(resources.slot1)control('entangle','Enmarañar (objetivo único)','str',90,'slot1');break
  case 'fighter':atk('longsword','Espada larga','1d8','slashing',5);atk('longbow','Arco largo','1d8','piercing',150,'dex');resources.wind={label:'Segundo aliento',max:level>=10?4:level>=4?3:2};common('second-wind','Segundo aliento','heal',{dice:'1d10+'+level,range:0,selfOnly:true,resource:'wind',resourceCost:1,description:'Autocuración; se modela como acción.'});break
  case 'monk':{const die=level>=17?12:level>=11?10:level>=5?8:6;atk('unarmed','Golpe desarmado','1d'+die,'bludgeoning',5,'dex');atk('dart','Dardo','1d4','piercing',20,'dex');if(level>=2)resources.focus={label:'Puntos de concentración',max:level};if(level>=5)control('stunning-strike','Golpe aturdidor (simplificado)','con',5,'focus','stunned');notes.push('Ráfaga de golpes y acción adicional requieren todavía adjudicación manual.');break}
  case 'paladin':atk('longsword','Espada larga','1d8','slashing',5);atk('javelin','Jabalina','1d6','piercing',30);resources.lay={label:'Imposición de manos (PV)',max:level*5};common('lay-on-hands','Imposición de manos · 5 PV','heal',{dice:'5',range:5,resource:'lay',resourceCost:5,description:'Consume 5 puntos del recurso; acción adicional simplificada.'});cure();notes.push('Los smites condicionados al impacto quedan manuales.');break
  case 'ranger':atk('longbow','Arco largo','1d8','piercing',150,'dex');atk('shortsword','Espada corta','1d6','piercing',5,'dex');cure();if(resources.slot1)control('entangle','Enmarañar (objetivo único)','str',90,'slot1');notes.push('Marca del cazador y concentración requieren ajuste manual.');break
  case 'rogue':atk('rapier','Estoque','1d8','piercing',5,'dex');atk('shortbow','Arco corto','1d6','piercing',80,'dex');atk('dagger','Daga','1d4','piercing',20,'dex');notes.push('Ataque furtivo ('+Math.ceil(level/2)+'d6): añadir manualmente cuando cumple sus requisitos. Acción astuta queda manual.');break
  case 'sorcerer':cantrip('fire-bolt','Descarga de fuego',10,'fire',120);cantrip('ray-of-frost','Rayo de escarcha',8,'cold',60);cantrip('shocking-grasp','Toque electrizante',8,'lightning',5);spell('chromatic-orb','Orbe cromático (fuego)','attack','3d8','fire',90);break
  case 'warlock':common('eldritch-blast','Descarga sobrenatural','attack',{dice:'1d10',damageType:'force',range:120,bonus:spellBonus,strikes:tier,spell:true});cantrip('chill-touch','Toque helado',10,'necrotic',5);atk('dagger','Daga','1d4','piercing',20,'dex');if(resources.pact)spell('witch-bolt','Descarga de bruja (impacto inicial)','attack',Math.max(2,resources.pact.level+1)+'d12','lightning',60);notes.push('Invocaciones, concentración y efectos persistentes requieren al DM.');break
  case 'wizard':cantrip('fire-bolt','Descarga de fuego',10,'fire',120);cantrip('ray-of-frost','Rayo de escarcha',8,'cold',60);cantrip('shocking-grasp','Toque electrizante',8,'lightning',5);spell('chromatic-orb','Orbe cromático (fuego)','attack','3d8','fire',90);break
  default:atk('basic','Ataque básico','1d8','slashing',5);notes.push('Selecciona una clase para ampliar las opciones.')
 }
 if(level>=3&&subclass===cls?.subclasses[0]){
  switch(classId){
   case 'cleric':resources.channel={label:'Canalizar divinidad',max:level>=18?4:level>=6?3:2};common('preserve-life','Preservar vida (objetivo único)','heal',{dice:String(5*level),range:30,resource:'channel',resourceCost:1,maxHealFraction:.5,description:'Distribución entre varios objetivos e inmunidades especiales se resuelven manualmente.'});break
   case 'fighter':for(const a of actions)if(a.weapon)a.critMin=19;notes.push('Campeón: las armas propuestas tienen crítico desde 19.');break
   case 'monk':if(resources.focus)control('open-hand','Técnica de mano abierta (control simplificado)','dex',5,'focus','slowed');break
   case 'druid':if(resources.slot2)spell('land-ray','Conjuro de tierra (perfil sugerido)','save','2d8','cold',60,'con',2,{half:true,description:'Arquetipo de simulación, no rasgo automático oficial.'});break
   case 'sorcerer':spell('dragon-orb','Orbe cromático (frío)','attack','3d8','cold',90);break
   case 'wizard':spell('evoker-orb','Orbe cromático (relámpago)','attack','3d8','lightning',90);break
   case 'warlock':notes.push('Infernal: PV temporales y rasgos condicionales aún manuales.');break
   default:notes.push(cls.subclasses[0]+': rasgos no automatizables por ahora; usa las habilidades de clase y añade tus ajustes.')
  }
 }else if(level>=3&&subclass==='Dominio del Engaño'&&classId==='cleric'){
  if(resources.slot2)control('trickery-control','Distracción (perfil de control)','wis',30,'slot2','slowed')
  notes.push('Dominio del Engaño: plantilla temática; duplicidad y otros efectos de subclase se adjudican manualmente.')
 }else if(level>=3&&subclass==='Conjuración (2014)'&&classId==='wizard'){
  if(resources.slot2)control('conjuration-control','Contención arcana (perfil de simulación)','str',60,'slot2')
  notes.push('Conjuración: las invocaciones aún no se despliegan automáticamente.')
 }else if(level>=3&&subclass==='Celestial'&&classId==='warlock'){
  resources.light={label:'Dados de luz sanadora',max:level+1}
  common('healing-light','Luz sanadora · 1 dado','heal',{dice:'1d6',range:60,resource:'light',resourceCost:1,description:'Curación de un dado; acción adicional simplificada.'})
 }else if(level>=3&&subclass==='Misericordia'&&classId==='monk'&&resources.focus){
  const die=level>=17?12:level>=11?10:level>=5?8:6
  common('healing-hand','Mano sanadora','heal',{dice:addMod('1d'+die,mods.wis),range:5,resource:'focus',resourceCost:1,description:'Curación de un objetivo al toque.'})
 }else if(subclass)notes.push(level<3?'El SRD 2024 incorpora subclase desde nivel 3.':'Subclase personalizada: agrega habilidades propias al perfil.')
 if(halfCasters.has(classId)||fullCasters.has(classId)||classId==='warlock')notes.push('Los conjuros son sugerencias, no una lista de conjuros preparados. Comparten espacios de su nivel; superiores y concentración se configuran manualmente.')
 return {classId,subclass,level,mods,pb,resources,actions,notes}
}
export function mergePool(profile,pool,ids=pool.actions.map(a=>a.templateId)){
 const existing=Array.isArray(profile?.actions)?profile.actions:[]
 const seen=new Set(existing.flatMap(a=>[a.templateId,a.name,a.name==='Esquivar'?'dodge':null]).filter(Boolean))
 const additions=pool.actions.filter(a=>ids.includes(a.templateId)&&!seen.has(a.templateId)&&!seen.has(a.name)).slice(0,Math.max(0,MAX_ACTIONS-existing.length))
 const resources={...pool.resources,...(profile?.resources??{})}
 return {...profile,characterClass:pool.classId,subclass:pool.subclass,modifiers:pool.mods,resources,actions:[...existing,...additions]}
}
