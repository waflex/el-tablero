import {useState,useRef} from 'react'
import Portrait from './Portrait'
import {generateTokenFromFile,tokenKey} from './tokens'
export default function TokenGenerator({creature,tokenImages,onSet,onReset,variant='creature'}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const input=useRef(null)
 const key=tokenKey(creature)
 async function select(e){const file=e.target.files?.[0];if(!file)return;setBusy(true);setError('');try{const url=await generateTokenFromFile(file);onSet(key,url)}catch(err){setError(err.message)}finally{setBusy(false);e.target.value=''}}
 return <div className="token-generator"><p className="eyebrow">GENERADOR DE TOKEN</p><div className="token-generator-row"><Portrait creature={creature} variant={variant} tokenImages={tokenImages}/><div><strong>{tokenImages[key]?'Retrato personalizado':creature?.img_url?'Retrato de fuente':creature?.slug?'Retrato automático (mirror o SVG)':'Token SVG automático'}</strong><small>La misma ficha se usa en el mapa.</small></div></div><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={select}/><div className="flex-actions"><button className="button" disabled={busy} onClick={()=>input.current?.click()}>{busy?'Preparando…':'Cargar retrato'}</button>{tokenImages[key]&&<button className="button" onClick={()=>onReset(key)}>Restablecer</button>}</div>{error&&<p className="error" role="alert">{error}</p>}<p className="subtle small">Recorta automáticamente al centro y guarda el token en este navegador. Usa imágenes propias o autorizadas.</p></div>
}
