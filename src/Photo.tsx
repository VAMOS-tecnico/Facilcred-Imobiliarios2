import {useState,useRef,useEffect} from 'react'

export function Photo({src,alt}:{src:string,alt:string}){
  return <Picture key={src} src={src} alt={alt}/>
}
function Picture({src,alt}:{src:string,alt:string}){
  const [attempt,set]=useState(0)
  const ref=useRef<HTMLImageElement>(null)
  const retry=()=>set(attempt+1)
  useEffect(()=>{
    const el=ref.current
    if(el?.complete&&!el.naturalWidth)set(attempt+1)
  },[attempt])
  const props={width:1200,height:780,alt,ref,onError:retry}
  if(!attempt){
    if(src.includes('ref-url-e2aa5eb59107'))return <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9" {...props}/>
    if(src.includes('ref-url-56c1e5e89418'))return <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0" {...props}/>
    if(src.includes('ref-url-d49f67014ff0'))return <img src="https://images.unsplash.com/photo-1613490493576-7fde63acd811" {...props}/>
    if(src.includes('ref-url-2d1c909dbb61'))return <img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c" {...props}/>
    // Link antigo da Moradia deixou de existir (404 no Unsplash): usar foto válida equivalente.
    if(src.includes('photo-1512917774080-9991f1c3324e'))return <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=70" {...props}/>
  }
  if(attempt<2)return <img key="local" src={src} {...props}/>
  return <span className="photo-error" role="img" aria-label={alt+' — fotografia indisponível'}>Fotografia indisponível</span>
}
