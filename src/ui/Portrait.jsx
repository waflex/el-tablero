import {useId,useState} from 'react'
import {getTokenImages,tokenDescriptor,tokenKey} from './tokens'
export default function Portrait({creature,variant='creature',className='',tokenImages={}}) {
 const urls=getTokenImages(creature,tokenImages)
 return <span className={'portrait '+variant+' '+className}><PortraitImage key={tokenKey(creature)+'-'+JSON.stringify(urls)} urls={urls} creature={creature} variant={variant}/></span>
}
function PortraitImage({urls,creature,variant}) {
 const [index,setIndex]=useState(0)
 const url=urls[index]
 if(url)return <img key={url} src={url} alt={creature?.nombre??creature?.name??'Retrato'} draggable={false} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setIndex(i=>i+1)}/>
 return <GeneratedToken creature={creature} variant={variant}/>
}
// Original vector art, with different silhouettes per family and stable
// palette/sigil per individual creature. Reused in cards and on the board.
function GeneratedToken({creature,variant}){
 const {kind,bg,skin,light,hash,initials}=tokenDescriptor(creature,variant)
 const id=useId().replace(/:/g,'')
 const eyes=<g fill="#151c18"><path d="M29 36l8 2-2 4-6-3zM51 36l-8 2 2 4 6-3z"/><path d="M36 49h8" stroke="#151c18" strokeWidth="2" strokeLinecap="round"/></g>
 const kinds={
  hydra:<g fill={skin} stroke={light} strokeWidth=".6">{[[-20,5,-25,-19],[-10,4,-14,-25],[0,2,0,-30],[10,4,16,-25],[20,5,25,-19]].map(([x,y,hx,hy],i)=><g key={i}><path d={`M40 61 Q${40+x} 46 ${40+hx} ${40+hy+11} L${40+hx-4} ${40+hy+4} Q${40+hx} ${40+hy-5} ${40+hx+6} ${40+hy+3} L${40+hx+4} ${40+hy+11} Q${40+x+5} 46 47 62Z`}/><circle cx={40+hx+2} cy={40+hy+4} r="1.5" fill={bg}/></g>) }<ellipse cx="40" cy="63" rx="19" ry="7"/></g>,
  wing:<g fill={skin} stroke={light} strokeWidth="1"><path d="M40 25 8 14 6 35 14 52 26 43 40 67 54 43 66 52 74 35 72 14z"/><path d="M40 25 40 65M8 14 26 43 40 35 54 43 72 14" fill="none" stroke={bg}/><path d="M29 35l8 4-3 3zM51 35l-8 4 3 3z" fill={bg}/></g>,
  turtle:<g><ellipse cx="40" cy="43" rx="22" ry="17" fill={skin} stroke={light}/><path d="M18 39 7 24 10 48 20 51M62 39l11-15-3 24-10 3M23 52 12 62 32 62M57 52l11 10-20 0" fill={skin} stroke={light}/><ellipse cx="40" cy="21" rx="9" ry="12" fill={skin}/><path d="M40 26l8 10 11 4-7 9-12 8-12-8-7-9 11-4z" fill={bg} stroke={light}/><circle cx="44" cy="18" r="1.5" fill={bg}/></g>,
  toad:<g><path d="M15 55 18 30Q21 16 34 23l6 3 7-3Q59 16 63 30l3 25-15 12H29z" fill={skin}/><circle cx="27" cy="32" r="10" fill={light}/><circle cx="53" cy="32" r="10" fill={light}/><path d="M23 31h8m18 0h8" stroke={bg} strokeWidth="3"/><path d="M23 49q17 15 34 0" fill="none" stroke={bg} strokeWidth="4"/></g>,
  dragon:<g><path d="M35 52 13 20l16 3 11 12 11-12 16-3-10 26-7 10 9 11H21z" fill={skin} stroke={light}/><path d="m26 32 5-20 8 19 8-19 7 20-2 18-12 10-12-10z" fill={light}/>{eyes}<path d="M40 44v13" stroke={bg} strokeWidth="2"/></g>,
  fiend:<g><path d="M27 32 13 10l20 8 7 3 7-3 20-8-14 22 6 22-19 14-19-14z" fill={skin} stroke={light}/><path d="M33 16 40 28 47 16M10 55q8-12 17-10M70 55q-8-12-17-10" fill="none" stroke={light} strokeWidth="3"/>{eyes}<path d="M35 48 38 57 40 51 43 57 46 48" fill={light}/></g>,
  undead:<g><path d="M18 32q1-17 22-17t22 17l-7 17-5 4-1 12H31l-1-12-5-4z" fill={light}/><ellipse cx="31" cy="37" rx="7" ry="8" fill={bg}/><ellipse cx="49" cy="37" rx="7" ry="8" fill={bg}/><path d="m40 42-4 8h8z" fill={bg}/><path d="M31 57h18m-13-4v10m8-10v10" stroke={bg} strokeWidth="2"/></g>,
  elemental:<g fill={skin} stroke={light}><path d="M18 60Q2 39 22 29l-2-16 16 11L42 8l12 19 10-7q0 16 9 23-9 25-33 26z"/><path d="M22 55q-6-17 15-21 15-5 16 12-3 10-13 4" fill="none" stroke={bg} strokeWidth="3"/></g>,
  spider:<g stroke={skin} strokeWidth="4" fill="none">{[-1,1].map(sign=><path key={sign} d={`M40 34 ${40+sign*17} 20 ${40+sign*26} 11 M40 41 ${40+sign*22} 31 ${40+sign*33} 25 M40 47 ${40+sign*25} 48 ${40+sign*33} 56 M40 51 ${40+sign*16} 64 ${40+sign*23} 71`}/>)}<ellipse cx="40" cy="43" rx="15" ry="24" fill={skin}/><circle cx="40" cy="26" r="10" fill={light}/><path d="M34 24h12" stroke={bg}/></g>,
  beast:<g><path d="m17 17 19 12 8-1 19-11-3 41-20 12-20-12z" fill={skin}/><path d="m17 17 8 25 10-13m28-12-8 25-10-13" fill={light}/><path d="M30 46 40 63 50 46 40 41z" fill={bg}/>{eyes}</g>,
  aberration:<g fill={skin} stroke={light}><path d="M17 49q0-29 23-29t23 29q-5 19-23 19T17 49Z"/>{[-2,-1,0,1,2].map((n)=><path key={n} d={`M40 56q${n*16} -5 ${n*12} 16`} stroke={skin} strokeWidth="6" fill="none"/>)}<ellipse cx="40" cy="43" rx="15" ry="10" fill={light}/><circle cx="40" cy="43" r="6" fill={bg}/></g>,
  giant:<g><path d="M9 61 16 36 26 30 22 16 40 23 58 16 54 30 64 36 71 61 55 69H25z" fill={skin}/><path d="M23 36q17-14 34 0l-5 23-12 6-12-6z" fill={light}/>{eyes}<path d="M31 53l3-7 3 8m12-1-3-7-3 8" fill={bg}/></g>,
  hero:<g><path d="M12 66 23 48 22 28 40 10 58 28 57 48 68 66 40 72z" fill={skin}/><path d="M29 31 40 22l11 9 2 17-13 12-13-12z" fill={light}/>{eyes}<path d="M28 21 40 10 52 21M19 61l10-15m32 15L51 46" stroke={light} strokeWidth="2" fill="none"/></g>,
  humanoid:<g><path d="M11 64 24 48 27 25 40 19 53 25 56 48 69 64 40 72z" fill={skin}/><path d="M27 31 40 23l13 8-3 22-10 8-10-8z" fill={light}/>{eyes}<path d="M22 31 12 21l15 4M58 31l10-10-15 4" fill={skin}/></g>
 }
 return <svg viewBox="0 0 80 80" aria-hidden="true" className="fallback-portrait" style={{color:light}}><defs><radialGradient id={id+'bg'}><stop stopColor={bg}/><stop offset="1" stopColor="#101a15"/></radialGradient></defs><circle cx="40" cy="40" r="40" fill={`url(#${id}bg)`}/><circle cx="40" cy="40" r="35" fill="none" stroke={light} strokeOpacity=".45"/>{Array.from({length:5},(_,i)=>{let a=(hash%360+i*72)*Math.PI/180;return <circle key={i} cx={40+Math.cos(a)*31} cy={40+Math.sin(a)*31} r="1.3" fill={light} opacity=".65"/>})}{kinds[kind]??kinds.humanoid}<path d="M23 68H57L52 78H28Z" fill={bg} stroke={light} strokeWidth=".7"/><text x="40" y="75" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="8" fill={light}>{initials}</text></svg>
}
