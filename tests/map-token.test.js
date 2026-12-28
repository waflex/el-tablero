import test from 'node:test'
import assert from 'node:assert/strict'
import {isFloor,canPlace,placeCombatants,floorCells,MAP_COLS,MAP_ROWS} from '../src/ui/map.js'
import {tokenDescriptor,tokenKey,getTokenImage,getTokenImages} from '../src/ui/tokens.js'
import {normalizeCreature} from '../src/ui/bestiary.js'
test('map placement cannot overlap or go outside floors',()=>{
 const allies=Array.from({length:12},(_,i)=>({id:'a'+i})),enemies=Array.from({length:30},(_,i)=>({id:'e'+i}))
 const tokens=placeCombatants(allies,enemies);assert.equal(tokens.length,42)
 assert.equal(new Set(tokens.map(t=>t.x+','+t.y)).size,42)
 assert(tokens.every(t=>isFloor(t.x,t.y)))
 assert.equal(canPlace(tokens,tokens[0].id,0,0),false)
 assert.equal(canPlace(tokens,tokens[0].id,tokens[1].x,tokens[1].y),false)
 assert.equal(isFloor(MAP_COLS,MAP_ROWS),false)
 const empty=floorCells.find(p=>!tokens.some(t=>t.x===p.x&&t.y===p.y));assert(canPlace(tokens,tokens[0].id,empty.x,empty.y))
})
test('same creature has stable token identity across map and bestiary',()=>{
 const creature={slug:'srd-2024_hydra',nombre:'Hydra',tipo:'Monstruosidad'}
 assert.equal(tokenDescriptor(creature).kind,'hydra');assert.deepEqual(tokenDescriptor(creature),tokenDescriptor({...creature,id:'instance_1'}))
 assert.equal(tokenDescriptor({nombre:'Cloaker',slug:'cloaker'}).kind,'wing')
 assert.equal(tokenDescriptor({nombre:'Archelon',slug:'archelon'}).kind,'turtle')
 assert.equal(tokenDescriptor({nombre:'Chain Devil',slug:'devil'}).kind,'fiend')
 assert.equal(tokenDescriptor({nombre:'Hezrou',slug:'hezrou'}).kind,'toad')
})
test('Open5e images retain absolute and relative URLs; custom image wins',()=>{
 let raw={key:'test',name:'Test',alignment:'neutral',illustration:{file_url:'/media/image.webp'}}
 assert.equal(normalizeCreature(raw).img_url,'https://api.open5e.com/media/image.webp')
 raw.illustration.file_url='https://example.com/art.png'
 const c=normalizeCreature(raw);assert.equal(c.img_url,'https://example.com/art.png')
 assert.equal(getTokenImage(c,{[tokenKey(c)]:'data:image/webp;base64,abc'}),'data:image/webp;base64,abc')
 assert.equal(getTokenImage(c,{[tokenKey(c)]:'javascript:malicious'}),c.img_url)
})

test('2024 mirror candidates follow Open5e and prefer XMM with legacy aliases',()=>{
 const creature=normalizeCreature({key:'srd-2024_animated-rug-of-smothering',name:'Animated Rug of Smothering',document:{display_name:'5e 2024 Rules'},illustration:null})
 const urls=getTokenImages(creature)
 assert.equal(urls.length,3)
 assert(urls[0].endsWith('/XMM/Animated%20Rug%20of%20Smothering.webp'))
 assert(urls[1].endsWith('/MM/Animated%20Rug%20of%20Smothering.webp'))
 assert(urls[2].endsWith('/MM/Rug%20of%20Smothering.webp'))
 const restored={...creature,img_url:'https://example.com/open5e.png'}
 assert.equal(getTokenImages(restored)[0],restored.img_url)
 assert.equal(getTokenImages(restored,{[tokenKey(restored)]:'data:image/webp;base64,abc'})[1],restored.img_url)
 assert.deepEqual(getTokenImages({id:'party-1',name:'Private character'}),[])
})
test('2014 mirror uses main legacy folder and does not duplicate URLs',()=>{
 const creature={slug:'srd_ghoul',nombre:'Ghoul',source:'5e 2014 Rules'}
 const urls=getTokenImages(creature)
 assert(urls[0].endsWith('/MM/Ghoul.webp'))
 assert(urls[1].endsWith('/XMM/Ghoul.webp'))
 assert.equal(getTokenImages({...creature,img_url:urls[0]}).length,2)
})
