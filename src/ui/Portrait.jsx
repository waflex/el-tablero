import {useState} from 'react'
import Icon from './Icon'
export default function Portrait({creature,variant='creature',className=''}) {
 const url=creature?.img_url
 return <span className={'portrait '+variant+' '+className}><PortraitImage key={url??'empty'} url={url} name={creature?.nombre??creature?.name??''} variant={variant}/></span>
}
function PortraitImage({url,name,variant}) {
 const [failed,setFailed]=useState(false)
 if(url&&!failed)return <img src={url} alt={name} loading="lazy" onError={()=>setFailed(true)}/>
 return <svg viewBox="0 0 80 80" aria-hidden="true" className="fallback-portrait"><circle cx="40" cy="40" r="37" fill="none" stroke="currentColor" strokeOpacity=".35"/><path d="M12 65 27 49 40 46 54 49 68 65" fill="currentColor" opacity=".5"/><path d={variant==='creature'?'M21 36 13 21l15 8 12-6 12 6 15-8-8 15-6 15-13 9-13-9Z':'M23 48 18 29 40 12 61 29 57 48 40 61Z'} fill="currentColor" opacity=".8"/><path d="m30 37 6 1m8 0 6-1M36 50l8-1" stroke="#16211c" strokeWidth="3" strokeLinecap="round"/><path d="M26 20 40 8 54 20" fill="none" stroke="currentColor" strokeOpacity=".65"/></svg>
}
