import {useEffect,useRef,useState} from 'react'
import {House,Heart,Plus,X,Search,MapPin,HardHat,Truck,BriefcaseBusiness,ArrowLeft,ArrowRight,ChevronDown,Building2,Map,Boxes,PaintRoller,BrickWall,Phone,MessageCircle,Link2,Share2,Menu} from 'lucide-react'
import {fc} from './fc-api'
import {PhotoPicker} from './PhotoPicker'
import {Account} from './Account'
import {Photo} from './Photo'

const photos:string[]=[
'/assets/servicos/pedreira-hero.webp',
'/assets/servicos/pedreiro-1.webp',
'/assets/servicos/pedreiro-2.webp',
'/assets/servicos/viatura-1.webp',
'/assets/servicos/viatura-2.webp',
'/assets/servicos/pedreiro-3.webp',
'/assets/servicos/vaga-tetos.webp']
const provinces=['Cabo Delgado','Gaza','Inhambane','Manica','Maputo','Maputo Cidade','Nampula','Niassa','Sofala','Tete','Zambézia']
const types=['Pedreiros','Viaturas','Vagas']
const icons=[HardHat,Truck,BriefcaseBusiness]
const services:string[]=['Construção de casas','Reformas','Mudanças','Transporte de materiais','Montagem de tetos','Reboco','Construção de apartamentos']
const picIdx:number[]=[1,2,3,4,6,0,5]
const norm=(s:string)=>String(s||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const blank={categoria:'',provincia:'',cidade:'',distrito:'',service:'',fav:false}
const safeSrc=(s:any):string=>{
  const url=typeof s==='string'?s:(s?.url||'')
  if(!url) return ''
  if(url.startsWith('data:image/')) return url
  if(url.startsWith('/assets/servicos/')) return url
  if(/^https:\/\/\S+$/i.test(url)) return url
  return ''
}
const tel9=(s:any)=>String(s||'').replace(/\D/g,'').replace(/^258/,'').slice(-9)

export function Servicos(){
 const [rows,setRows]=useState<any[]>([]),[status,setStatus]=useState(''),[favorites,save]=useState<string[]>([]),[filters,set]=useState(blank),[query,search]=useState(blank),[slide,move]=useState(0),[menu,toggle]=useState(false),[modal,show]=useState(''),[item,pick]=useState<any>(null),[type,choose]=useState(0),[busy,wait]=useState(false),[error,report]=useState(''),[message,compose]=useState(''),[me,setMe]=useState<any>(null),[account,showAccount]=useState(false),[pics,SetPics]=useState<Record<string,string>>({foto:'',obra:'',extra:''}),[candMsg,setCandMsg]=useState(''),[sec,setSec]=useState('Serviços')
 const dialog=useRef<HTMLDialogElement>(null)
 async function load(){
  try{
   const all:any[]=[]
   for(let offset=0;offset<5000;){
    const r:any=await fc.data.list('anuncios',{limit:50,offset})
    const page=r.records??r.items??r
    if(!Array.isArray(page)) throw Error()
    all.push(...page.map((v:any)=>({...v.data,id:String(v.id)})))
    if(page.length<50||all.length>=(r.total??all.length)) break
    offset+=page.length
   }
   setRows(all);setStatus('')
  }catch{setStatus('Não foi possível carregar os anúncios.')}
 }
 async function refreshSession(){
  try{const r:any=await fc.auth.session();setMe(r.visitor||null)}catch{setMe(null)}
 }
 useEffect(()=>{load();refreshSession();try{save(JSON.parse(localStorage.getItem('fc-favs')||'[]'))}catch{}},[])
 useEffect(()=>{report('');compose('');setCandMsg('');toggle(false);if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal])
 useEffect(()=>{const id=new URLSearchParams(location.search).get('servico');if(id&&rows.length){const found=rows.find(x=>x.id===id);if(found){pick(found);show('detail')}}},[rows])
 function run(q=blank){set(q);search(q);toggle(false);setTimeout(()=>document.getElementById('results')?.scrollIntoView(),20)}
 const secInfo:Record<string,{titulo:string,desc:string,img:number,idx:number}>={'Serviços':{titulo:'Serviços em Moçambique',desc:'Pedreiros, viaturas para mudanças e transporte, e vagas de emprego — tudo para a sua obra, perto de si.',img:0,idx:0},'Pedreiros':{titulo:'Pedreiros',desc:'Construção de casas e apartamentos, reformas, montagem de tetos e reboco. Escolha pelo telefone, cidade, província e experiência.',img:1,idx:0},'Viaturas':{titulo:'Viaturas',desc:'Aluguer para mudanças de casa (com ajuda a carregar e descarregar), areia, pedrinhas, materiais e equipamentos de construção.',img:4,idx:1},'Vagas':{titulo:'Vagas de emprego',desc:'Oportunidades para pedreiros e ajudantes. Veja os requisitos e candidate-se com a sua foto, habilidades e experiência.',img:6,idx:2}}
 function goSec(cat:string){setSec(cat);const q=cat==='Serviços'?blank:{...blank,categoria:cat};set(q);search(q);toggle(false);setTimeout(()=>document.getElementById('secview')?.scrollIntoView({behavior:'smooth'}),30)}
 function fav(id:string){const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];save(next);try{localStorage.setItem('fc-favs',JSON.stringify(next))}catch{}}
 const results=rows.filter(x=>
  (!query.fav||favorites.includes(x.id))&&(!query.categoria||x.categoria===query.categoria)&&(!query.provincia||query.provincia===x.provincia)&&norm(x.cidade).includes(norm(query.cidade))&&norm(x.distrito).includes(norm(query.distrito))&&(!query.service||x.categoria!==types[2]&&norm(x.descricao).includes(norm(query.service))))
 function advertise(t=0){
  choose(t);SetPics({foto:'',obra:'',extra:''})
  if(!me){show('');showAccount(true)}else show('form')
 }
 async function register(e:any){
  e.preventDefault();wait(true);report('')
  const f=new FormData(e.currentTarget),data:any={categoria:types[type],estado:'pendente'}
  for(const k of ['titulo','telefone','provincia','cidade','distrito'])data[k]=String(f.get(k)).trim()
  data.descricao=[...f.getAll('jobs'),f.get('experience')&&f.get('experience')+' anos de experiência',f.get('size')&&'Carroçaria de '+f.get('size'),f.get('capacity')&&f.get('capacity')+' kg',f.get('details')].filter(Boolean).join(' · ')
  for(const k of ['foto','obra','extra']){const v=(pics[k]||'').trim();if(v)data[k]=v}
  if(type===0&&!data.foto){report('Adicione a foto de perfil (ficheiros, câmara ou link).');wait(false);return}
  if(type===1&&!data.foto){report('Adicione a foto da viatura (ficheiros, câmara ou link).');wait(false);return}
  try{
   await fc.data.create('anuncios',data)
   show('success');await load();set(blank);search(blank)
  }catch{report('Não foi possível confirmar o registo. Verifique os dados e tente novamente.')}finally{wait(false)}
 }
 async function candidatar(e:any){
  e.preventDefault();wait(true);setCandMsg('')
  const f=new FormData(e.currentTarget)
  const data:any={vagaId:item.id,tituloVaga:item.titulo,nome:String(f.get('nome')||'').trim(),cidade:String(f.get('cidade')||'').trim(),provincia:String(f.get('provincia')||'').trim(),experiencia:String(f.get('experiencia')||'').trim(),habilidades:String(f.get('habilidades')||'').trim(),telefone:String(f.get('telefone')||'').trim(),mensagem:message.trim()}
  if(pics.foto)data.foto=pics.foto
  if(pics.obra)data.obra=pics.obra
  try{
   if(me) await fc.data.create('candidaturas',data)
   setCandMsg(me?'Candidatura guardada. Pode também enviar os dados e fotos no WhatsApp do empregador.':'Candidatura pronta para enviar no WhatsApp. Entre na sua conta para guardar também no sistema.')
  }catch{setCandMsg('Não foi possível guardar a candidatura. Use o WhatsApp abaixo.')}
  finally{wait(false)}
 }
 const tel='258'+tel9(item?.telefone)
 const whatsapp=encodeURIComponent((item?.categoria==='Vagas'?'Olá, quero candidatar-me à vaga ':'Olá, gostaria de pedir um orçamento para ')+item?.titulo+'. '+message)
 const shareLink=item?location.origin+location.pathname+'?servico='+encodeURIComponent(item.id):''
 const detailPhotos=item?[item.foto,item.obra,item.extra].map(safeSrc).filter(Boolean):[]
 return <>
 {account&&<Account visit="" close={()=>{showAccount(false);refreshSession()}} offer="" intent="servicos"/>}
 <header><div className="wrap bar svc-bar"><button className="brand" onClick={()=>{set(blank);search(blank);setSec('');toggle(false);window.scrollTo(0,0)}}><House size={41} strokeWidth={2.5}/><span>Fácilcred<small>Imobiliários</small></span></button>
 <nav className={menu?'open':''}><button className={sec==='Serviços'?'current':''} onClick={()=>goSec('Serviços')}>Serviços</button>{types.map(t=><button key={t} className={sec===t?'current':''} onClick={()=>goSec(t)}>{t==='Vagas'?'Vagas de emprego':t}</button>)}<a href="/" style={{display:'flex',alignItems:'center',minHeight:44,textDecoration:'none',color:'inherit'}}>Imóveis</a></nav>
 <button className="fav" aria-label="Favoritos" onClick={()=>run({...blank,fav:true})}><Heart fill="#ff7939"/><span>Favoritos</span>{favorites.length||''}</button>
 <button className="dark" onClick={()=>advertise(0)}><Plus/> Anunciar</button><button className="mobile" aria-label="Menu" onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>
 <main><section className="hero svc-hero"><Photo src={photos[0]} alt="Pedreira com capacete amarelo a trabalhar"/><div className="wrap intro"><div className="eyebrow">Serviços em Moçambique</div><h1>Encontre pedreiros<br/>e viaturas<b>.</b></h1><p>Da construção à mudança, encontre ajuda perto de si.</p></div></section>
 <form className="wrap finder" onSubmit={e=>{e.preventDefault();run({...filters,service:'',fav:false})}}>
 {([['categoria','Serviço',HardHat,'Todos os serviços'],['provincia','Província',Map,'Todas as províncias'],['cidade','Cidade',Building2,'Qualquer cidade'],['distrito','Distrito',MapPin,'Qualquer distrito']] as const).map(([k,label,Icon,hint],i)=><label key={k}><Icon/><span>{label}{i<2?<><select value={(filters as any)[k]} onChange={e=>set({...filters,[k]:e.target.value})}><option value="">{hint}</option>{(i?provinces:types).map(x=><option key={x}>{x}</option>)}</select><ChevronDown size={16}/></>:<input list={k} value={(filters as any)[k]} placeholder={hint} onChange={e=>set({...filters,[k]:e.target.value})}/>}</span></label>)}
 <button className="orange"><Search/>Pesquisar</button></form>
 {(['cidade','distrito'] as const).map(k=><datalist id={k} key={k}>{Array.from(new Set(rows.filter(x=>!filters.provincia||x.provincia===filters.provincia).map(x=>x[k]))).map(x=><option key={x} value={x}/>)}</datalist>)}
 {sec&&secInfo[sec]&&<section className="wrap secview" id="secview"><Photo src={photos[secInfo[sec].img]} alt={secInfo[sec].titulo}/><div><div className="eyebrow2">Área selecionada</div><h2>{secInfo[sec].titulo}</h2><p>{secInfo[sec].desc}</p><p><b>{sec==='Serviços'?rows.length:rows.filter(x=>x.categoria===sec).length} anúncio(s) publicado(s)</b></p><div className="rowtools"><button className="orange" onClick={()=>document.getElementById('results')?.scrollIntoView({behavior:'smooth'})}>Ver anúncios desta área</button><button onClick={()=>advertise(secInfo[sec].idx)}>Anunciar nesta área</button></div></div></section>}
 <section className="wrap" id="areas"><div className="heading"><h2>Escolha a área</h2></div><div className="area-cards">{types.map(tp=><button key={tp} className="area-card" onClick={()=>goSec(tp)}><Photo src={photos[secInfo[tp].img]} alt={secInfo[tp].titulo}/><span><b>{tp==='Vagas'?'Vagas de emprego':tp}</b><small>{secInfo[tp].desc}</small><em>{rows.filter(x=>x.categoria===tp).length} anúncio(s) · Ver esta área →</em></span></button>)}</div></section>
 <section className="wrap" id="services"><div className="heading"><h2>Serviços populares</h2>{[-1,1].map(d=><button key={d} className="circle" aria-label={d<0?'Anterior':'Seguinte'} onClick={()=>move((slide+7+d)%7)}>{d<0?<ArrowLeft/>:<ArrowRight/>}</button>)}</div>
 <div className="tiles">{[0,1,2,3].map(n=>{const i:number=(slide+n)%7,Icon=([BrickWall,PaintRoller,Boxes,Truck,HardHat,BrickWall,Building2] as any[])[i];return <button key={i} onClick={()=>run({...blank,service:services[i]})}><Photo src={photos[picIdx[i]]} alt={services[i]}/><span><Icon/>{services[i]}</span></button>})}</div></section>
 <section id="results" className="wrap"><div className="heading"><h2>{query.fav?'Favoritos':query.service||query.categoria||'Anúncios recentes'}</h2><button onClick={()=>run()}>Ver todos</button></div>
 {status&&<button onClick={load}>{status} Tentar novamente</button>}
 {!rows.length&&<p>Ainda não há anúncios de Serviços publicados.</p>}
 <div className="cards">{results.map(x=><article key={x.id}><button onClick={()=>{pick(x);show('detail')}}>{safeSrc(x.foto)?<Photo key={safeSrc(x.foto)} src={safeSrc(x.foto)} alt={x.titulo}/>:<Photo src={photos[(x.categoria==='Viaturas'?4:1) as number]} alt={x.titulo}/>}<strong>{x.categoria}</strong><h3>{x.titulo}</h3><p>{x.cidade}, {x.provincia}</p><p>{x.descricao}</p><b>{x.categoria==='Vagas'?'Ver vaga':'Ver detalhes'} →</b></button><button className="circle" aria-label="Guardar favorito" aria-pressed={favorites.includes(x.id)} onClick={()=>fav(x.id)}><Heart fill={favorites.includes(x.id)?'#ff7939':'none'}/></button></article>)}</div>
 {!results.length&&<p>{query.fav?'Use o coração para guardar anúncios neste dispositivo.':'Nenhum anúncio encontrado. Experimente outra localização ou serviço.'}</p>}</section></main>
 <footer><div className="wrap bar"><span>Fácilcred Imobiliários</span><button className="orange" onClick={()=>advertise(0)}>Criar anúncio <Plus/></button></div></footer>
 <dialog ref={dialog} onCancel={()=>show('')}><button className="close circle" aria-label="Fechar" disabled={busy} onClick={()=>show('')}><X/></button>
 {modal==='add'&&<><h2>O que quer anunciar?</h2>{['Sou pedreiro','Alugo a minha viatura','Tenho uma vaga'].map((s,i)=>{const Icon=icons[i];return <button className="option" key={s} onClick={()=>advertise(i)}><Icon/>{s}<ArrowRight/></button>})}</>}
 {modal==='form'&&<form onSubmit={register}><h2>{['Inscrever pedreiro','Inscrever viatura','Anunciar vaga'][type]}</h2>
 <p>Está com conta criada. As fotos podem vir dos ficheiros do dispositivo, da câmara ou de um link.</p>
 <label>{['Nome profissional','Tipo e modelo da viatura','Título da vaga'][type]}<input required name="titulo" maxLength={90}/></label>
 <label>Província<select required name="provincia"><option value="">Escolha a província</option>{provinces.map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Cidade<input required name="cidade" maxLength={60}/></label><label>Distrito<input required name="distrito" maxLength={60}/></label>
 <label>Telefone com WhatsApp (+258)<input required name="telefone" type="tel" pattern="[0-9]{9}" placeholder="9 dígitos"/></label>
 {type!==2&&<fieldset><legend>Serviços prestados</legend>{(type?['Mudanças','Ajuda a carregar e descarregar','Transporte de materiais','Areia e pedrinhas','Ferramentas e equipamentos']:services.filter((_,i)=>i!==2&&i!==3)).map(s=><label key={s}><input type="checkbox" name="jobs" value={s}/>{s}</label>)}</fieldset>}
 {type===0&&<label>Anos de experiência<input required name="experience" type="number" min="0" max="90"/></label>}
 {type===1&&<><label>Dimensões da carroçaria (comprimento × largura × altura)<input required name="size" placeholder="3 × 2 × 1 m" maxLength={60}/></label><label>Carga máxima em kg<input required name="capacity" type="number" min="1" max="150000"/></label></>}
 <label>{['Habilidades e trabalhos realizados','Condições de aluguer e preços','Trabalho, requisitos e remuneração'][type]}<textarea required name="details" maxLength={1000}/></label>
 {type!==2&&<>{(type?[['foto','Foto da viatura']]:[['foto','Foto de perfil'],['obra','Foto a trabalhar'],['extra','Outra foto de trabalho (opcional)']]).map(([k,s])=><PhotoPicker key={k} label={s} value={pics[k]||''} onChange={v=>SetPics(p=>({...p,[k]:v}))}/>)}</>}
 <label><input required type="checkbox"/>Autorizo a divulgação pública dos dados, telefone e fotos deste anúncio e tenho autorização para os utilizar.</label>
 {error&&<p role="alert">{error}</p>}<button disabled={busy} className="orange">{busy?'A registar…':'Registar anúncio'}</button></form>}
 {modal==='success'&&<><h2>Anúncio registado</h2><p>O seu anúncio foi enviado para análise no Painel. Depois de aprovado pelo proprietário, aparece na lista pública de Serviços.</p><button className="dark" onClick={()=>{show('');run()}}>Ver anúncios</button></>}
 {modal==='detail'&&item&&<><h2>{item.titulo}</h2><p>{[item.cidade,item.provincia].filter(Boolean).join(' · ')}{item.distrito&&item.distrito!==item.cidade?' · '+item.distrito:''}</p>
 {detailPhotos.length?<div className="svc-detail-photos">{detailPhotos.map((p,i)=><Photo key={i} src={p} alt={'Foto '+(i+1)+' de '+item.titulo}/>)}</div>:<Photo src={photos[(item.categoria==='Viaturas'?4:1) as number]} alt={item.titulo}/>}
 <p>{item.descricao}</p>
  <div className="rowtools">
   {/^\d{9}$/.test(tel9(item.telefone))&&<a href={'tel:+'+tel}><Phone/>+{tel}</a>}
   <a target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent('Veja este serviço na FácilCred: '+item.titulo+' · '+shareLink)}><Share2/> Partilhar no WhatsApp</a>
   <button type="button" onClick={async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(shareLink);b.textContent='Link copiado'}catch{b.textContent='Copie: '+shareLink}}}><Link2/> Copiar link</button>
  </div>
  {item.categoria==='Vagas'?<>
   <h3>Candidatar-me</h3><p>Indique nome, cidade, província, experiência, habilidades e telefone. Anexe a foto de perfil e fotos do trabalho. {me?'Com a sua conta, a candidatura fica também guardada no sistema.':'Entre na conta para guardar a candidatura no sistema; pode também enviá-la já no WhatsApp.'}</p>
   <form onSubmit={candidatar}>
    <label>Nome<input name="nome" required maxLength={90}/></label>
    <label>Província<select name="provincia" required><option value="">Escolha a província</option>{provinces.map(p=><option key={p}>{p}</option>)}</select></label>
    <label>Cidade<input name="cidade" required maxLength={60}/></label>
    <label>Telefone com WhatsApp (+258)<input name="telefone" type="tel" pattern="[0-9]{9}" placeholder="9 dígitos"/></label>
    <label>Experiência<input name="experiencia" maxLength={120} placeholder="Ex.: 5 anos em reboco e tetos"/></label>
    <label>Habilidades<textarea name="habilidades" maxLength={1000} placeholder="O que sabe fazer, trabalhos realizados…"/></label>
    <PhotoPicker label="Foto de perfil" value={pics.foto||''} onChange={v=>SetPics(p=>({...p,foto:v}))}/>
    <PhotoPicker label="Foto a trabalhar (opcional)" value={pics.obra||''} onChange={v=>SetPics(p=>({...p,obra:v}))}/>
    <label>Mensagem para o empregador<textarea aria-label="Candidatura" value={message} onChange={e=>compose(e.target.value)} maxLength={600}/></label>
    <button disabled={busy} className="orange">{busy?'A enviar…':'Guardar candidatura'}</button>
    {candMsg&&<p role="status">{candMsg}</p>}
   </form>
  </>:<p>Combine preço e disponibilidade directamente com o anunciante.</p>}
  {(item.categoria!=='Vagas'||message.trim())&&/^\d{9}$/.test(tel9(item.telefone))&&<a className="orange" href={`https://wa.me/${tel}?text=${whatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle/>Continuar no WhatsApp</a>}
 </>}
 </dialog>
</>}
