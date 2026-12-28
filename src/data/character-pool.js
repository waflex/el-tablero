// Simulation templates inspired by SRD 5.2.1. They model the supported subset,
// not a legal character sheet or automatic grant of every class feature.
// Attribution: https://www.dndbeyond.com/srd (CC BY 4.0).
export const MAX_ACTIONS=48
export const POOL_VERSION=2
const healingDefaults={cleric:70,paladin:50,ranger:30,druid:50,bard:50,artificer:40,monk:35,fighter:35,warlock:45}
export const defaultHealingThreshold=classId=>healingDefaults[classId]??30
export const CLASS_OPTIONS=[
 {id:'artificer',label:'Artífice',subclasses:['Alquimista','Armero','Artillero','Herrero de Batalla','Cartógrafo'],primary:'int'},
 {id:'barbarian',label:'Bárbaro',subclasses:['Senda del Berserker','Senda del Corazón Salvaje','Senda del Árbol del Mundo','Senda del Fanático'],primary:'str'},
 {id:'bard',label:'Bardo',subclasses:['Colegio del Saber','Colegio del Valor','Colegio de la Danza','Colegio del Glamour'],primary:'cha'},
 {id:'cleric',label:'Clérigo',subclasses:['Dominio de la Vida','Dominio del Engaño','Dominio de la Luz','Dominio de la Guerra','Dominio del Conocimiento (2014)','Dominio de la Naturaleza (2014)','Dominio de la Tempestad (2014)','Dominio de la Forja (2014)','Dominio de la Tumba (2014)','Dominio del Orden (2014)','Dominio de la Paz (2014)','Dominio del Crepúsculo (2014)'],primary:'wis'},
 {id:'druid',label:'Druida',subclasses:['Círculo de la Tierra','Círculo de la Luna','Círculo de las Estrellas','Círculo del Mar','Círculo de las Esporas (2014)','Círculo del Pastor (2014)','Círculo de los Sueños (2014)','Círculo del Fuego Salvaje (2014)'],primary:'wis'},
 {id:'fighter',label:'Guerrero',subclasses:['Campeón','Maestro de Batalla','Caballero Arcano','Guerrero Psiónico','Caballero Rúnico (2014)','Samurái (2014)','Caballero (2014)','Arquero Arcano (2014)','Caballero del Eco (2014)'],primary:'str'},
 {id:'monk',label:'Monje',subclasses:['Mano Abierta','Sombra','Elementos','Misericordia'],primary:'dex'},
 {id:'paladin',label:'Paladín',subclasses:['Juramento de Devoción','Juramento de los Ancestros','Juramento de Venganza','Juramento de Gloria'],primary:'cha'},
 {id:'ranger',label:'Explorador',subclasses:['Cazador','Acechador Sombrío','Maestro de Bestias','Viajero Feérico'],primary:'wis'},
 {id:'rogue',label:'Pícaro',subclasses:['Ladrón','Embaucador Arcano','Asesino','Espada del Alma','Duelista (2014)','Inquisitivo (2014)','Explorador (2014)','Mente Maestra (2014)','Fantasma (2014)'],primary:'dex'},
 {id:'sorcerer',label:'Hechicero',subclasses:['Hechicería Dracónica','Magia Salvaje','Mente Aberrante','Alma Mecánica'],primary:'cha'},
 {id:'warlock',label:'Brujo',subclasses:['Infernal','Archifata','Celestial','Gran Antiguo'],primary:'cha'},
 {id:'wizard',label:'Mago',subclasses:['Evocador','Adivinador','Abjurador','Ilusionista','Conjuración (2014)'],primary:'int'},
]
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function inferClass(role){
 const key=normalize(role),aliases={artificer:'artificer',artificiera:'artificer',ranger:'ranger',warrior:'fighter',mage:'wizard',maga:'wizard',cleric:'cleric',cleriga:'cleric',paladina:'paladin',picara:'rogue',bruja:'warlock',hechicera:'sorcerer',druida:'druid',barbara:'barbarian',guerrera:'fighter',monja:'monk',exploradora:'ranger',rogue:'rogue'}
 return CLASS_OPTIONS.find(c=>normalize(c.label)===key||c.id===key)?.id??aliases[key]??''
}
export const proficiency=level=>2+Math.floor((Math.max(1,Math.min(20,Number(level)||1))-1)/4)
export const cantripDice=level=>level>=17?4:level>=11?3:level>=5?2:1
const fullCasters=new Set(['bard','cleric','druid','sorcerer','wizard'])
const halfCasters=new Set(['paladin','ranger','artificer'])
const slotTable=[
 [2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]
]
function slots(level,klass,subclass){
 const third=(klass==='fighter'&&subclass==='Caballero Arcano')||(klass==='rogue'&&subclass==='Embaucador Arcano')
 const effective=fullCasters.has(klass)?level:halfCasters.has(klass)?Math.ceil(level/2):third&&level>=3?Math.ceil(level/3):0
 if(klass==='warlock')return {pact:{label:'Espacios de pacto',max:level>=17?4:level>=11?3:level>=2?2:1,level:Math.min(5,Math.ceil(level/2))}}
 if(!effective)return {}
 return Object.fromEntries(slotTable[effective-1].map((max,i)=>['slot'+(i+1),{label:'Espacios de nivel '+(i+1),max,level:i+1}]))
}
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const addMod=(dice,mod)=>dice+(mod>0?'+'+mod:mod<0?String(mod):'')
function weaponStrikes(klass,level){return klass==='fighter'?(level>=20?4:level>=11?3:level>=5?2:1):['barbarian','monk','paladin','ranger'].includes(klass)&&level>=5?2:1}
export function defaultModifiers(klass){const primary=CLASS_OPTIONS.find(c=>c.id===klass)?.primary;return Object.fromEntries(['str','dex','con','int','wis','cha'].map(k=>[k,k===primary?3:['str','dex','con'].includes(k)?2:0]))}
export function buildCharacterPool({classId,subclass='',level=1,modifiers={}}){
 const cls=CLASS_OPTIONS.find(c=>c.id===classId);level=bounded(Math.trunc(Number(level)||1),1,20)
 const mods={...defaultModifiers(classId),...Object.fromEntries(Object.entries(modifiers).map(([k,v])=>[k,bounded(Math.trunc(Number(v)||0),-5,10)]))}
 const pb=proficiency(level),tier=cantripDice(level),primary=mods[((classId==='fighter'&&subclass==='Caballero Arcano')||(classId==='rogue'&&subclass==='Embaucador Arcano'))?'int':cls?.primary??'str'],dc=8+pb+primary,spellBonus=pb+primary,resources=slots(level,classId,subclass),actions=[],notes=[]
 const common=(id,name,kind,data={})=>actions.push({templateId:id,name,kind,uses:0,...data})
 const atk=(id,name,die,type,range,ability='str',extra={})=>common(id,name,'attack',{dice:addMod(die,mods[ability]),damageType:type,range,bonus:pb+mods[ability],strikes:weaponStrikes(classId,level),weapon:true,...extra})
 const cantrip=(id,name,die,type,range,save=null)=>common(id,name,save?'save':'attack',{dice:tier+'d'+die,damageType:type,range,bonus:spellBonus,dc,save:save??'dex',half:false,spell:true})
 const spell=(id,name,kind,die,type,range,save='dex',slotLevel=1,extra={})=>{
  let resource=classId==='warlock'?'pact':'slot'+slotLevel
  if(!resources[resource]||classId==='warlock'&&resources.pact.level<slotLevel)return
  common(id,name,kind,{dice:die,damageType:type,range,save,dc,bonus:spellBonus,half:false,resource,resourceCost:1,spell:true,slotLevel,...extra})
 }
 const cure=()=>spell('cure-wounds','Curar heridas (Cure Wounds)','heal',addMod('2d8',primary),'',5,'dex',1,{description:'Curación de nivel 1; toque.'})
 const word=()=>spell('healing-word','Palabra de curación (Healing Word)','heal',addMod('2d4',primary),'',60,'dex',1,{economy:'bonus',description:'Curación rápida.'})
 const control=(id,name,save,range,resource,effect='restrained')=>common(id,name,'control',{range,dc,save,effect,resource,resourceCost:1,description:'Efecto simplificado sobre un objetivo durante su próximo turno.'})
 const guard=()=>common('dodge','Esquivar (Dodge)','guard',{range:0,selfOnly:true,description:'Defensa hasta que comienza tu próximo turno.'})
 guard()
 switch(classId){
  case 'artificer':atk('light-crossbow','Ballesta ligera','1d8','piercing',80,'dex');cantrip('fire-bolt','Descarga de fuego',10,'fire',120);cure();spell('acid-arrow','Proyectil ácido (perfil sugerido)','attack','4d4','acid',90,'dex',2,{description:'Plantilla orientativa; daño posterior manual.'});notes.push('Artífice: arquetipo de simulación de medio lanzador; infusiones, objetos, mascotas y rasgos específicos manuales.');break
  case 'barbarian': atk('greataxe','Hacha a dos manos','1d12','slashing',5);atk('javelin','Jabalina','1d6','piercing',30);notes.push('Furia y ataque temerario: efectos y recursos de adjudicación manual.');break
  case 'bard':atk('rapier','Estoque','1d8','piercing',5,'dex');cantrip('vicious-mockery','Burla cruel (Vicious Mockery)',6,'psychic',60,'wis');cure();word();spell('dissonant-whispers','Susurros disonantes','save','3d6','psychic',60,'wis',1,{half:true,description:'El desplazamiento reactivo se aplica manualmente.'});break
  case 'cleric':atk('mace','Maza','1d6','bludgeoning',5);cantrip('sacred-flame','Llama sagrada',8,'radiant',60,'dex');spell('guiding-bolt','Rayo guía','attack','4d6','radiant',120,'dex',1,{description:'Ventaja posterior manual.'});cure();word();break
  case 'druid':atk('quarterstaff','Bastón','1d6','bludgeoning',5);cantrip('produce-flame','Producir llama',8,'fire',60);cantrip('thorn-whip','Látigo de espinas',6,'piercing',30);cure();word();if(resources.slot1)control('entangle','Enmarañar (objetivo único)','str',90,'slot1');break
  case 'fighter':atk('longsword','Espada larga','1d8','slashing',5);atk('longbow','Arco largo','1d8','piercing',150,'dex');resources.wind={label:'Segundo aliento',max:level>=10?4:level>=4?3:2};common('second-wind','Segundo aliento','heal',{dice:'1d10+'+level,range:0,selfOnly:true,resource:'wind',resourceCost:1,economy:'bonus',description:'Autocuración.'});break
  case 'monk':{const die=level>=17?12:level>=11?10:level>=5?8:6;atk('unarmed','Golpe desarmado','1d'+die,'bludgeoning',5,'dex');atk('dart','Dardo','1d4','piercing',20,'dex');if(level>=2)resources.focus={label:'Puntos de concentración',max:level};if(level>=5)control('stunning-strike','Golpe aturdidor (simplificado)','con',5,'focus','stunned');notes.push('Ráfaga de golpes y acción adicional requieren todavía adjudicación manual.');break}
  case 'paladin':atk('longsword','Espada larga','1d8','slashing',5);atk('javelin','Jabalina','1d6','piercing',30);resources.lay={label:'Imposición de manos (PV)',max:level*5};common('lay-on-hands','Imposición de manos · 5 PV','heal',{dice:'5',range:5,resource:'lay',resourceCost:5,economy:'bonus',description:'Consume 5 puntos del recurso.'});cure();spell('smite-profile','Castigo divino (ataque aproximado)','attack',addMod('2d8',mods.str),'radiant',5,'dex',1,{bonus:pb+mods.str,description:'Ataque con gasto previo; no reproduce el smite tras impacto.'});notes.push('Los smites condicionados al impacto quedan manuales.');break
  case 'ranger':atk('longbow','Arco largo','1d8','piercing',150,'dex');atk('shortsword','Espada corta','1d6','piercing',5,'dex');cure();if(resources.slot1)control('entangle','Enmarañar (objetivo único)','str',90,'slot1');notes.push('Marca del cazador y concentración requieren ajuste manual.');break
  case 'rogue':atk('rapier','Estoque','1d8','piercing',5,'dex');atk('shortbow','Arco corto','1d6','piercing',80,'dex');atk('dagger','Daga','1d4','piercing',20,'dex');notes.push('Ataque furtivo: añadido si existe ventaja o aliado adyacente, sin desventaja. Acción astuta manual.');break
  case 'sorcerer':cantrip('fire-bolt','Descarga de fuego',10,'fire',120);cantrip('ray-of-frost','Rayo de escarcha',8,'cold',60);cantrip('shocking-grasp','Toque electrizante',8,'lightning',5);spell('chromatic-orb','Orbe cromático (fuego)','attack','3d8','fire',90);break
  case 'warlock':common('eldritch-blast','Descarga sobrenatural','attack',{dice:'1d10',damageType:'force',range:120,bonus:spellBonus,strikes:tier,spell:true});cantrip('chill-touch','Toque helado',10,'necrotic',5);atk('dagger','Daga','1d4','piercing',20,'dex');if(resources.pact)spell('witch-bolt','Descarga de bruja (impacto inicial)','attack',Math.max(2,resources.pact.level+1)+'d12','lightning',60);notes.push('Invocaciones, concentración y efectos persistentes requieren al DM.');break
  case 'wizard':cantrip('fire-bolt','Descarga de fuego',10,'fire',120);cantrip('ray-of-frost','Rayo de escarcha',8,'cold',60);cantrip('shocking-grasp','Toque electrizante',8,'lightning',5);spell('chromatic-orb','Orbe cromático (fuego)','attack','3d8','fire',90);break
  default:atk('basic','Ataque básico','1d8','slashing',5);notes.push('Selecciona una clase para ampliar las opciones.')
 }
 // Curated combat-ready suggestions rather than reproducing full class spell lists.
 const school=classId==='fighter'&&subclass==='Caballero Arcano'||classId==='rogue'&&subclass==='Embaucador Arcano'?'wizard':classId
 const cast=(id,name,kind,dice,type,range,save,sl,extra={})=>spell(id,name,kind,dice,type,range,save,sl,extra)
 const saveSpell=(id,name,dice,type,range,save,sl,extra={})=>cast(id,name,'save',dice,type,range,save,sl,{half:true,...extra})
 const heals=(id,name,dice,range,sl,extra={})=>cast(id,name,'heal',dice,'',range,'dex',sl,extra)
 // AoE uses a simplified square-grid radius centred on the selected target.
 const aoe=(radius)=>({areaRadius:radius,description:'Área radial aproximada; puede alcanzar aliados.'})
 if(school==='wizard'&&classId!=='wizard'&&level>=3){cantrip('fire-bolt','Descarga de fuego',10,'fire',120);cast('chromatic-orb','Orbe cromático (fuego)','attack','3d8','fire',90,'dex',1)}
 if(['wizard','sorcerer'].includes(school)){
  cast('scorching-ray','Rayo abrasador','attack','2d6','fire',120,'dex',2,{strikes:3})
  saveSpell('fireball','Bola de fuego','8d6','fire',150,'dex',3,aoe(20))
  saveSpell('ice-storm','Tormenta de hielo','4d6','cold',180,'dex',4,{...aoe(20),extraDamage:[{dice:'2d8',type:'bludgeoning'}]})
  saveSpell('cone-of-cold','Cono de frío (objetivo único)','8d8','cold',60,'con',5,{description:'Cono no modelado; solo objetivo seleccionado.'})
  saveSpell('disintegrate','Desintegrar','10d6+40','force',60,'dex',6,{half:false})
  saveSpell('finger-of-death','Dedo de muerte','7d8+30','necrotic',60,'con',7)
  saveSpell('sunburst','Estallido solar','12d6','radiant',150,'con',8,aoe(30))
  saveSpell('meteor-swarm','Enjambre de meteoros (una zona)','20d6','fire',600,'dex',9,{...aoe(40),extraDamage:[{dice:'20d6',type:'bludgeoning'}],description:'Una zona de impacto aproximada, no cuatro.'})
 }
 if(['cleric','druid','bard'].includes(school)){
  heals('cure-wounds-2','Curar heridas · nivel 2',addMod('4d8',primary),5,2)
  if(school==='cleric')cast('aid-heal','Ayuda (curación provisional)','heal','5','',30,'dex',2,{description:'Solo curación, no aumento de máximo.'})
  if(school!=='druid')heals('mass-healing-word','Palabra de curación en masa (un aliado)',addMod('2d4',primary),60,3,{economy:'bonus',description:'Solo un aliado; versión simplificada.'})
  heals('cure-wounds-4','Curar heridas · nivel 4',addMod('8d8',primary),5,4)
  heals('mass-cure-wounds','Curar heridas en masa (un aliado)',addMod('5d8',primary),60,5,{description:'Solo un aliado; versión simplificada.'})
  if(school!=='bard'){heals('heal','Sanar','70',60,6);heals('cure-wounds-7','Curar heridas · nivel 7',addMod('14d8',primary),5,7);heals('cure-wounds-8','Curar heridas · nivel 8',addMod('16d8',primary),5,8);heals('cure-wounds-9','Curar heridas · nivel 9',addMod('18d8',primary),5,9)}
 }
 if(school==='cleric'){
  saveSpell('sacred-weapon','Llama radiante (perfil de simulación)','3d8','radiant',60,'dex',2,{half:false})
  saveSpell('flame-strike','Columna de llamas','5d6','fire',60,'dex',5,{...aoe(10),extraDamage:[{dice:'5d6',type:'radiant'}]})
  saveSpell('harm','Dañar','14d6','necrotic',60,'con',6)
  saveSpell('fire-storm','Tormenta de fuego (objetivo único)','7d10','fire',150,'dex',7)
 }
 if(school==='druid'){
  saveSpell('moonbeam','Rayo lunar (primer impacto)','2d10','radiant',120,'con',2)
  saveSpell('call-lightning','Invocar relámpagos (primer impacto)','3d10','lightning',120,'dex',3,aoe(5))
  saveSpell('ice-storm','Tormenta de hielo','4d6','cold',180,'dex',4,{...aoe(20),extraDamage:[{dice:'2d8',type:'bludgeoning'}]})
  saveSpell('cone-of-cold','Cono de frío (objetivo único)','8d8','cold',60,'con',5)
  saveSpell('sunburst','Estallido solar','12d6','radiant',150,'con',8,aoe(30))
 }
 if(school==='bard'){
  if(resources.slot2)control('hold-person','Inmovilizar persona (1 turno)','wis',60,'slot2','restrained')
  saveSpell('shatter','Estallido','3d8','thunder',60,'con',2,aoe(10))
  if(resources.slot3)control('hypnotic-pattern','Patrón hipnótico (1 objetivo)','wis',120,'slot3','stunned')
  saveSpell('psychic-lance','Lanza psíquica (perfil sugerido)','7d6','psychic',120,'int',4)
  saveSpell('synaptic-static','Estática sináptica','8d6','psychic',120,'int',5,aoe(20))
  if(resources.slot6)control('mass-suggestion','Sugestión en masa (1 objetivo)','wis',60,'slot6','slowed')
  heals('regenerate','Regenerar (curación inicial)','4d8+15',5,7)
  if(resources.slot8)control('power-word-stun','Palabra de poder: aturdir (aproximación)','con',60,'slot8','stunned')
  heals('power-word-heal','Palabra de poder: sanar (aproximación)','999',60,9)
 }
 if(['paladin','ranger','artificer'].includes(school)){
  heals('cure-wounds-2','Curar heridas · nivel 2',addMod('4d8',primary),5,2)
  heals('cure-wounds-3','Curar heridas · nivel 3',addMod('6d8',primary),5,3)
  heals('cure-wounds-4','Curar heridas · nivel 4',addMod('8d8',primary),5,4)
  heals('cure-wounds-5','Curar heridas · nivel 5',addMod('10d8',primary),5,5)
  if(school==='artificer'&&subclass==='Artillero'){
   saveSpell('shatter-artificer','Estallido · perfil técnico','3d8','thunder',60,'con',2,aoe(10))
   saveSpell('lightning-bolt-artificer','Relámpago · perfil de artillero','8d6','lightning',100,'dex',3,{description:'Perfil de daño; línea simplificada a un objetivo.'})
  }
  if(school==='ranger')saveSpell('lightning-arrow','Flecha de relámpago (impacto principal)','4d8','lightning',120,'dex',3)
 }
 if(classId==='warlock'){
  cast('shatter-warlock','Estallido (pacto)','save',Math.max(3,(resources.pact?.level??2)+1)+'d8','thunder',60,'con',2,{half:true,...aoe(10)})
  if(resources.pact?.level>=3)control('fear-warlock','Miedo (objetivo único)','wis',30,'pact','slowed')
  if(resources.pact?.level>=4)cast('blight','Marchitar (pacto)','save',Math.max(8,(resources.pact?.level??4)+4)+'d8','necrotic',30,'con',4,{half:true})
  if(resources.pact?.level>=5)cast('synaptic-warlock','Estática sináptica','save','8d6','psychic',120,'int',5,{half:true,...aoe(20)})
  for(const [lev,n,dice,type,save] of [[11,6,'10d6','necrotic','con'],[13,7,'7d8+30','necrotic','con'],[15,8,'12d6','psychic','wis'],[17,9,'16d6','psychic','wis']])if(level>=lev){
   resources['arcanum'+n]={label:'Arcanum · nivel '+n,max:1,level:n}
   common('arcanum-'+n,'Arcanum '+n+' (perfil de daño)','save',{dice,damageType:type,range:60,dc,save,half:true,resource:'arcanum'+n,resourceCost:1,spell:true})
  }
 }
 // Martial baseline scaling: an approximate Sneak Attack once per action,
 // subject to the usual advantage/adjacent ally requirement in the engine.
 if(classId==='rogue'){
  const sneakDice=Math.ceil(level/2)+'d6'
  for(const a of actions)if(a.weapon){a.sneakDice=sneakDice;a.description='Ataque furtivo +'+sneakDice+' una vez por turno si hay ventaja efectiva o un aliado junto al enemigo, sin desventaja efectiva.'}
  if(level>=5){
   const weapon=actions.find(a=>a.templateId==='rapier')
   for(const [id,name,effect] of [['cunning-trip','Golpe astuto: derribo','prone'],['cunning-poison','Golpe astuto: veneno (1 turno)','poisoned']])common(id,name,'attack',{...weapon,templateId:id,name,sneakCost:1,maneuverEffect:effect,maneuverDC:8+pb+mods.dex,maneuverSave:effect==='prone'?'dex':'con',maneuverSize:effect==='prone',description:'Sacrifica 1d6 del ataque furtivo, solo cuando se cumplen sus condiciones.'})
  }
 }
 if(classId==='fighter'&&level>=2){
  resources.surge={label:'Oleada de acción',max:level>=17?2:1}
  for(const a of actions.filter(a=>a.weapon))common('surge-'+a.templateId,'Oleada de acción · '+a.name,'attack',{...a,templateId:'surge-'+a.templateId,name:'Oleada de acción · '+a.name,strikes:a.strikes*2,resource:'surge',resourceCost:1,description:'Aproximación: dos acciones de Ataque consecutivas, sin magia.'})
 }
 if(classId==='fighter'&&level>=3&&subclass==='Maestro de Batalla'){
  resources.superiority={label:'Dados de superioridad',max:level>=15?6:level>=7?5:4}
  const die=level>=18?'1d12':level>=10?'1d10':'1d8'
  const base=actions.find(a=>a.templateId==='longsword')
  const maneuverDC=8+pb+Math.max(mods.str,mods.dex)
  for(const [id,name,effect,save] of [['trip','Ataque de derribo','prone','str'],['push','Ataque de empuje','push','str'],['menace','Ataque amenazador','frightened','wis'],['goad','Ataque provocador','goaded','wis']]){
   common('maneuver-'+id,name,'attack',{...base,templateId:'maneuver-'+id,name,maneuverDice:die,maneuverEffect:effect,maneuverSave:save,maneuverDC,maneuverSize:['prone','push'].includes(effect),resource:'superiority',resourceCost:1,description:'Usa un dado de superioridad al primer impacto; '+(effect==='push'?'empuja hasta 15 pies si la salvación falla.':'aplica el efecto si la salvación falla.')})
  }
 }
 if(classId==='fighter'&&level>=3&&subclass==='Guerrero Psiónico'){resources.psi={label:'Dados psiónicos',max:pb*2};const base=actions.find(a=>a.templateId==='longsword');common('psi-strike','Golpe psiónico','attack',{...base,templateId:'psi-strike',name:'Golpe psiónico',maneuverDice:level>=11?'1d10':level>=5?'1d8':'1d6',maneuverType:'force',resource:'psi',resourceCost:1,description:'Daño psiónico adicional al primer impacto.'})}
 if(classId==='cleric'&&level>=2){
  resources.channel={label:'Canalizar divinidad',max:level>=18?4:level>=6?3:2}
  const spark=addMod((level>=18?4:level>=13?3:level>=7?2:1)+'d8',primary)
  common('divine-spark-heal','Chispa divina · curación','heal',{dice:spark,range:30,resource:'channel',resourceCost:1})
  common('divine-spark-harm','Chispa divina · daño radiante','save',{dice:spark,damageType:'radiant',range:30,save:'con',dc,half:true,resource:'channel',resourceCost:1})
  common('turn-undead','Ahuyentar muertos vivientes (1 turno)','control',{range:30,save:'wis',dc,effect:'frightened',targetType:'undead',resource:'channel',resourceCost:1,description:'Solo no-muertos, control simplificado de un turno.'})
 }
 if(classId==='cleric'){
  cantrip('toll-dead','Tañido de difuntos (Toll the Dead)',8,'necrotic',60,'wis')
  const toll=actions.find(a=>a.templateId==='toll-dead');toll.injuredDice=tier+'d12'
  saveSpell('inflict-wounds','Infligir heridas','2d10','necrotic',5,'con',1)
  cast('spiritual-weapon','Arma espiritual (un ataque)','attack',addMod('1d8',primary),'force',60,'dex',2,{economy:'bonus',description:'Un ataque; concentración y persistencia no simuladas.'})
  if(resources.slot2)common('cleric-hold','Inmovilizar persona (1 turno)','control',{range:60,save:'wis',dc,effect:'stunned',targetType:'humanoid',resource:'slot2',resourceCost:1,spell:true,description:'Humanoide, control simplificado de un turno.'})
  saveSpell('spirit-guardians','Guardianes espirituales (pulso inicial)','3d8','radiant',0,'wis',3,{areaRadius:15,areaSelf:true,enemiesOnly:true,description:'Un pulso alrededor del clérigo; concentración y daño persistente manuales.'})
  saveSpell('banishment','Destierro (control breve)','0','force',60,'cha',4,{half:false,description:'No se modela el traslado planar; usar control simplificado.',manualEffect:true})
  // A non-damaging control is the relevant approximation, not a fake damage roll.
  const banish=actions.find(a=>a.templateId==='banishment');if(banish){banish.kind='control';banish.effect='stunned'}
  saveSpell('insect-plague','Plaga de insectos (pulso inicial)','4d10','piercing',120,'con',5,aoe(20))
 }
 if(classId==='cleric'&&level>=3&&subclass==='Dominio de la Luz')common('radiance-dawn','Resplandor del alba','save',{dice:'2d10+'+level,damageType:'radiant',range:0,save:'con',dc,half:true,areaRadius:30,areaSelf:true,enemiesOnly:true,resource:'channel',resourceCost:1})
 if(classId==='cleric'&&level>=3&&subclass==='Dominio del Engaño'){cantrip('trickery-illusion','Distracción (perfil táctico)',6,'psychic',60,'wis');if(resources.slot3)control('trickery-hypnotic','Control ilusorio (perfil de simulación)','wis',60,'slot3','stunned')}
 if(classId==='druid'&&level>=2){
  resources.shape={label:'Usos de forma salvaje',max:level>=17?4:level>=6?3:2}
  if(level>=3&&subclass==='Círculo de la Luna'){
   common('moon-shape','Forma salvaje lunar (perfil de combate)','guard',{selfOnly:true,range:0,economy:'bonus',resource:'shape',resourceCost:1,activateForm:'moon',tempHP:3*level,formAC:13+mods.wis,description:'Perfil de bestia simplificado; PV temporales y CA lunar.'})
   common('moon-claw','Ataque de bestia lunar','attack',{range:5,bonus:pb+Math.max(3,mods.str),dice:addMod(level>=9?'2d8':'1d8',Math.max(3,mods.str)),damageType:'slashing',strikes:level>=5?2:1,requiresForm:'moon',description:'Ataque de forma estimada, no ficha exacta de una bestia.'})
   spell('moon-moonbeam','Rayo lunar · Luna (pulso inicial)','save','2d10','radiant',120,'con',2,{half:true,formAllowed:true})
  }else if(level>=3&&subclass==='Círculo de las Estrellas'){
   common('starry-form','Forma estrellada · Arquero','guard',{selfOnly:true,range:0,economy:'bonus',activateForm:'stars',resource:'shape',resourceCost:1,description:'Activa la forma de arquero; persistencia simplificada.'})
   common('star-arrow','Flecha estelar','attack',{range:60,bonus:spellBonus,dice:addMod(level>=10?'2d8':'1d8',primary),damageType:'radiant',economy:'bonus',requiresForm:'stars'})
   spell('stars-guiding','Rayo guía · Estrellas','attack','4d6','radiant',120,'dex',1)
  }else if(level>=3&&subclass==='Círculo del Mar'){
   common('sea-form','Forma marina · oleaje','guard',{selfOnly:true,range:0,economy:'bonus',activateForm:'sea',resource:'shape',resourceCost:1})
   common('sea-wave','Oleaje del mar (un objetivo)','save',{range:level>=10?10:5,dc,save:'con',half:false,dice:Math.max(1,primary)+'d6',damageType:'cold',economy:'bonus',requiresForm:'sea',description:'Daño de oleaje; empuje y duración exactos simplificados.'})
   saveSpell('sea-shatter','Estallido · Mar','3d8','thunder',60,'con',2,aoe(10))
  }else if(level>=3&&subclass==='Círculo de las Esporas (2014)'){
   common('spore-shape','Entidad simbiótica (perfil 2014)','guard',{selfOnly:true,range:0,activateForm:'spores',tempHP:4*level,resource:'shape',resourceCost:1})
   common('spores-strike','Golpe simbiótico','attack',{range:5,bonus:pb+mods.str,dice:addMod('1d6',mods.str),damageType:'bludgeoning',extraDamage:[{dice:'1d6',type:'necrotic'}],requiresForm:'spores'})
  }else if(level>=3&&subclass==='Círculo de los Sueños (2014)'){
   resources.balm={label:'Dados de bálsamo feérico',max:level};common('dream-balm','Bálsamo de la Corte de Verano','heal',{range:120,dice:'1d6',economy:'bonus',resource:'balm',resourceCost:1})
  }else if(level>=3&&subclass==='Círculo del Fuego Salvaje (2014)'){spell('wildfire-burning','Manos ardientes · Fuego Salvaje (objetivo único)','save','3d6','fire',15,'dex',1,{half:true});notes.push('El espíritu invocado requiere adjudicación manual.')}
 }
 if(['wizard','sorcerer','warlock'].includes(classId)||classId==='fighter'&&subclass==='Caballero Arcano'||classId==='rogue'&&subclass==='Embaucador Arcano'){
  const resource=classId==='warlock'?'pact':'slot3'
  if(resources[resource]&&(classId!=='warlock'||resources.pact.level>=3))common('counterspell','Contrahechizo (Counterspell)','reaction',{range:60,dc,resource,resourceCost:1,spell:true,slotLevel:3,description:'Reacción automática solo ante un conjuro identificado. TS CON del lanzador; no anula ataques mágicos genéricos.'})
 }
 if(classId==='artificer'&&level>=5&&['Armero','Herrero de Batalla'].includes(subclass))for(const a of actions)if(a.weapon)a.strikes=2
 if(classId==='artificer'&&level>=3&&subclass==='Alquimista'){word();saveSpell('alchemist-cloud','Nube tóxica (perfil sugerido)','3d8','poison',60,'con',3)}
 if(classId==='artificer'&&level>=3&&subclass==='Artillero'){resources.cannon={label:'Cañón · activaciones estimadas',max:Math.max(1,level)};common('cannon','Cañón de fuerza (perfil sugerido)','attack',{dice:level>=9?'3d8':'2d8',damageType:'force',range:120,bonus:spellBonus,resource:'cannon',resourceCost:1,economy:'bonus'})}
 if(level>=3&&classId==='cleric'&&subclass==='Dominio de la Luz'){
  saveSpell('light-fireball','Bola de fuego · Luz','8d6','fire',150,'dex',3,aoe(20))
  saveSpell('light-burning-hands','Manos ardientes (un objetivo)','3d6','fire',15,'dex',1)
 }
 if(level>=3&&classId==='cleric'&&subclass==='Dominio de la Guerra')cast('war-weapon','Arma espiritual (un ataque)','attack','1d8+'+Math.max(0,primary),'force',60,'dex',2,{economy:'bonus',description:'Un ataque; concentración/efecto sostenido manual.'})
 if(level>=3&&classId==='warlock'&&subclass==='Infernal')saveSpell('fiend-fireball','Bola de fuego · Infernal',Math.max(8,(resources.pact?.level??3)+5)+'d6','fire',150,'dex',3,aoe(20))
 if(level>=3&&classId==='warlock'&&subclass==='Celestial')saveSpell('celestial-flame','Columna de llamas · Celestial','5d6','fire',60,'dex',5,{...aoe(10),extraDamage:[{dice:'5d6',type:'radiant'}]})
 if(level>=3&&subclass===cls?.subclasses[0]){
  switch(classId){
   case 'cleric':common('preserve-life','Preservar vida (objetivo único)','heal',{dice:String(5*level),range:30,resource:'channel',resourceCost:1,maxHealFraction:.5,description:'Distribución entre varios objetivos e inmunidades especiales se resuelven manualmente.'});break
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
  common('healing-light','Luz sanadora · 1 dado','heal',{dice:'1d6',range:60,resource:'light',resourceCost:1,economy:'bonus',description:'Curación de un dado.'})
 }else if(level>=3&&subclass==='Misericordia'&&classId==='monk'&&resources.focus){
  const die=level>=17?12:level>=11?10:level>=5?8:6
  common('healing-hand','Mano sanadora','heal',{dice:addMod('1d'+die,mods.wis),range:5,resource:'focus',resourceCost:1,description:'Curación de un objetivo al toque.'})
 }else if(subclass&&!['Maestro de Batalla','Guerrero Psiónico','Círculo de la Luna','Círculo de las Estrellas','Círculo del Mar','Círculo de las Esporas (2014)','Círculo de los Sueños (2014)','Círculo del Fuego Salvaje (2014)','Dominio de la Luz','Dominio de la Guerra'].includes(subclass))notes.push(level<3?'El SRD 2024 incorpora subclase desde nivel 3.':'Subclase personalizada: agrega habilidades propias al perfil.')
 if(Object.keys(resources).some(k=>k.startsWith('slot')||k==='pact'))notes.push('Conjuros y perfiles sugeridos: no equivalen a una lista legal completa. Comparten espacios; concentración y efectos persistentes requieren al DM.')
 return {classId,subclass,level,mods,pb,resources,actions,notes}
}
export function mergePool(profile,pool,ids=pool.actions.map(a=>a.templateId)){
 const existing=Array.isArray(profile?.actions)?profile.actions:[]
 const seen=new Set(existing.flatMap(a=>[a.templateId,a.name,a.name==='Esquivar'?'dodge':null]).filter(Boolean))
 const additions=pool.actions.filter(a=>ids.includes(a.templateId)&&!seen.has(a.templateId)&&!seen.has(a.name)).slice(0,Math.max(0,MAX_ACTIONS-existing.length))
 const resources={...pool.resources,...(profile?.resources??{})}
 return {...profile,characterClass:pool.classId,subclass:pool.subclass,modifiers:pool.mods,resources,actions:[...existing,...additions],poolLevel:pool.level,poolClass:pool.classId,poolVersion:POOL_VERSION,healThreshold:profile?.characterClass===pool.classId?(profile?.healThreshold??defaultHealingThreshold(pool.classId)):defaultHealingThreshold(pool.classId)}
}

// Refresh auto-generated actions when the level/class changes. Preserve homebrew
// and explicit edits to template actions whenever the template still exists.
export function refreshPool(profile,pool,previous=null){
 const old=profile?.actions??[],oldById=new Map(old.filter(a=>a.templateId).map(a=>[a.templateId,a]))
 const previousById=new Map((previous?.actions??[]).map(a=>[a.templateId,a]))
 const oldGenerated=new Set(previousById.keys())
 const custom=old.filter(a=>!a.templateId&&a.name!=='Ataque básico (ejemplo)'&&a.name!=='Esquivar')
 const generated=pool.actions.map(a=>{
  const saved=oldById.get(a.templateId),before=previousById.get(a.templateId)
  if(!saved||!before)return a
  const edits=Object.fromEntries(Object.entries(saved).filter(([k,v])=>k!=='templateId'&&JSON.stringify(v)!==JSON.stringify(before[k])))
  return {...a,...edits,resource:a.resource,resourceCost:a.resourceCost}
 })
 const extras=old.filter(a=>a.templateId&&!oldGenerated.has(a.templateId)&&!generated.some(b=>b.templateId===a.templateId))
 const resources={...Object.fromEntries(Object.entries(profile?.resources??{}).filter(([k])=>!previous?.resources?.[k]&&!pool.resources[k])),...pool.resources}
 // Explicit custom caps are respected if the class and level haven't changed.
 if(profile?.poolLevel===pool.level&&profile?.poolClass===pool.classId)for(const [key,r] of Object.entries(profile.resources??{}))if(resources[key]&&previous?.resources?.[key]&&r.max!==previous.resources[key].max)resources[key]={...resources[key],max:r.max}
 return {...profile,speed:profile?.speed??30,characterClass:pool.classId,subclass:pool.subclass,modifiers:pool.mods,saves:profile?.saves??pool.mods,resources,actions:[...custom,...generated,...extras].slice(0,MAX_ACTIONS),poolLevel:pool.level,poolClass:pool.classId,poolVersion:POOL_VERSION,healThreshold:profile?.characterClass===pool.classId?(profile?.healThreshold??defaultHealingThreshold(pool.classId)):defaultHealingThreshold(pool.classId)}
}
