import {useEffect,useRef,useState} from 'react'
import {MessageCircle,X,Send,Sparkles} from 'lucide-react'
type Msg={role:'user'|'assistant';content:string}
export function Assistente({mode='public',endpoint='/api/assistente'}:{mode?:'public'|'admin';endpoint?:string}){
 const admin=mode==='admin'
 const welcome=admin
  ?'Olá! Sou o assistente da FácilCred. Posso resumir propostas, visitas e pedidos pendentes e ajudar a priorizar o seu trabalho no Painel. O que quer saber?'
  :'Olá! Sou o assistente da FácilCred Imobiliários. Diga-me o que procura — por exemplo: “casa para arrendar em Chimoio até 30 000 MT” ou “terreno à venda na Matola” — e eu mostro-lhe os anúncios reais que temos.'
 const suggestions=admin
  ?['O que está pendente hoje?','Quantas propostas e visitas tenho?','Resuma os pedidos mais recentes']
  :['Casa para arrendar até 30 000 MT','Apartamento para comprar na Beira','Terreno à venda na Matola','Imóveis em Chimoio']
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[input,setInput]=useState('')
 const [msgs,setMsgs]=useState<Msg[]>([{role:'assistant',content:welcome}])
 const listRef=useRef<HTMLDivElement>(null),inputRef=useRef<HTMLInputElement>(null)
 useEffect(()=>{if(open)setTimeout(()=>inputRef.current?.focus(),60)},[open])
 useEffect(()=>{const el=listRef.current;if(el)el.scrollTop=el.scrollHeight},[msgs,busy,open])
 async function send(text?:string){
  const q=(text??input).trim();if(!q||busy)return
  const next=[...msgs,{role:'user' as const,content:q}];setMsgs(next);setInput('');setBusy(true)
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({mode,messages:next.slice(-10)})})
   const d:any=await r.json().catch(()=>({}))
   if(!r.ok)throw Error(d?.error||'Não foi possível contactar o assistente.')
   setMsgs(m=>[...m,{role:'assistant',content:String(d.reply||'Sem resposta de momento.')}])
  }catch(e:any){setMsgs(m=>[...m,{role:'assistant',content:e?.message||'Não foi possível contactar o assistente. Tente novamente.'}])}
  finally{setBusy(false)}
 }
 return <div className={'fc-assist'+(admin?' fc-assist-admin':'')}>
  {open&&<section className="fc-assist-panel" aria-label={admin?'Assistente do Painel Admin':'Assistente FácilCred'}>
   <header><span><Sparkles size={18}/><b>{admin?'Assistente do Painel':'Assistente FácilCred'}</b></span><button type="button" aria-label="Fechar assistente" onClick={()=>setOpen(false)}><X size={18}/></button></header>
   <div className="fc-assist-msgs" ref={listRef}>
    {msgs.map((m,i)=><p key={i} className={'fc-msg '+m.role}>{m.content}</p>)}
    {busy&&<p className="fc-msg assistant fc-typing">A pensar…</p>}
   </div>
   <div className="fc-assist-sug">{suggestions.map(s=><button type="button" key={s} disabled={busy} onClick={()=>send(s)}>{s}</button>)}</div>
   <form onSubmit={e=>{e.preventDefault();send()}}>
    <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} maxLength={1000} placeholder={admin?'Pergunte sobre propostas, visitas, pedidos…':'Ex.: casa em Maputo até 5 000 000 MT'} aria-label="Mensagem para o assistente"/>
    <button type="submit" disabled={busy||!input.trim()} aria-label="Enviar"><Send size={17}/></button>
   </form>
   <small>{admin?'Só leitura: resume e sugere — não altera anúncios nem propostas.':'Responde apenas com anúncios reais publicados. Confirme sempre os detalhes com o anunciante.'}</small>
  </section>}
  <button type="button" className="fc-assist-btn" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?<X size={22}/>:<MessageCircle size={22}/>}<span>{admin?'Assistente':'Procurar com IA'}</span></button>
 </div>
}
