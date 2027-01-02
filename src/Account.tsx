import {useState,useRef,useEffect} from 'react'
import {House,LayoutDashboard,Building2,CalendarDays,CreditCard,Bell,ChevronDown,Plus,Eye,MousePointerClick,Phone,MapPin,Ellipsis,ArrowRight,ArrowUpRight,X} from 'lucide-react'
const tabs=['Visão geral','Anúncios','Agenda','Pagamentos']
const icons=[LayoutDashboard,Building2,CalendarDays,CreditCard]
type Ad={title:string,place:string,price:string,rent:boolean,status:string,views:number,contacts:number,img:string}
const initial:Ad[]=[
 {title:'Moradia T4 com piscina',place:'Costa do Sol, Maputo',price:'18 500 000',rent:false,status:'Activo',views:1248,contacts:24,img:'/assets/ref-url-d49f67014ff0e47c76bda112f683cc663f7aac9a175157077f38ba2054804080.webp'},
 {title:'Apartamento T3 moderno',place:'Polana Cimento, Maputo',price:'85 000',rent:true,status:'Activo',views:986,contacts:17,img:'/assets/ref-url-56c1e5e89418982f9e0ab844a60848f55f051a2dadd5c298cb1cc68d7ed9c8e9.webp'},
 {title:'Vivenda T5 de luxo',place:'Sommerschield, Maputo',price:'26 000 000',rent:false,status:'Em revisão',views:0,contacts:0,img:'/assets/ref-url-e2aa5eb59107e99c074364ab3ca1eede7981e8979b2c572e193ae506757d16bb.webp'},
]
const fmt=(n:number)=>n.toLocaleString('en-US').replaceAll(',',' ')
const chartColors=['#ef671e','#347ce6','#8854dc','#0a9977']
const chartLines=['0,32 14,32 23,23 44,23 54,15 75,15 88,5 104,5','0,34 12,27 20,30 36,16 49,23 61,12 74,16 92,3 104,7','0,34 14,25 28,30 43,17 55,22 70,8 84,15 104,3','0,34 12,29 24,31 40,18 52,23 65,17 77,20 92,7 104,3']
const statIcons=[House,Eye,MousePointerClick,Phone]
const statLabels=['Meus anúncios','Visualizações','Cliques','Contactos']
export function Account({close}:{close:()=>void,visit?:string,offer?:string,intent?:string}){
 const [tab,setTab]=useState(0),[ads,setAds]=useState<Ad[]>(initial),[modal,setModal]=useState(''),[sel,setSel]=useState(-1),[filter,setFilter]=useState('Todos'),[seen,setSeen]=useState(false)
 const dlg=useRef<HTMLDialogElement>(null)
 const ad=ads[sel]
 useEffect(()=>{const prev=document.body.style.overflow;document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden';return()=>{document.body.style.overflow=prev;document.documentElement.style.overflow=''}},[])
 function open(m:string,i=-1){setSel(i);setModal(m)}
 function shut(){setModal('');setSel(-1)}
 const list=ads.map((a,i)=>({...a,i})).filter(a=>filter==='Todos'||a.status===filter)
 const statsValues:[string|number,string][]=[
  [ads.length,ads.filter(a=>a.status==='Activo').length+' activos'],
  ['2 234','18,6%'],[318,'12,4%'],[41,'7,9%'],
 ]
 return <div className="panel-exact" role="dialog" aria-modal="true" aria-label="Minha conta">
  <button type="button" className="panel-exact-close" aria-label="Fechar" onClick={close}><X/></button>
  <header><div className="bar">
   <button type="button" className="brand" onClick={()=>setTab(0)}><House size={39} strokeWidth={2.5}/><span>Fácilcred<small>Imobiliários</small></span></button>
   <nav>{icons.map((Icon,i)=><button key={i} type="button" className={tab===i?'on':''} onClick={()=>setTab(i)}><Icon/>{tabs[i]}</button>)}</nav>
   <div className="account">
    <button type="button" aria-label="Notificações" className={seen?'':'dot'} onClick={()=>{setSeen(true);open('Notificações')}}><Bell size={21}/></button>
    <button type="button" aria-label="Minha conta" onClick={()=>open('Minha conta')}><b>MC</b><span>Mariana Costa<small>Plano gratuito</small></span><ChevronDown size={16}/></button>
   </div>
  </div></header>
  <main>
   {tab===0?<>
    <section><h1>Olá, Mariana!</h1><p>Acompanhe o desempenho dos seus anúncios.</p><button type="button" className="primary" onClick={()=>open('Adicionar imóvel')}><Plus/>Adicionar imóvel</button></section>
    <div className="stats">{statIcons.map((Icon,i)=>{const c=chartColors[i];return <article key={i}><div><i style={{background:c+'17',color:c}}><Icon size={20}/></i>{statLabels[i]}</div><strong>{statsValues[i][0]}</strong><small>{i>0&&<><ArrowUpRight size={15}/>{statsValues[i][1]} </>}{i===0&&statsValues[0][1]}</small><svg className="chart" viewBox="0 0 105 44" aria-hidden="true"><defs><linearGradient id={'c'+i} x2="0" y2="1"><stop stopColor={c} stopOpacity=".24"/><stop offset="1" stopColor={c} stopOpacity="0"/></linearGradient></defs><polygon points={'0,44 '+chartLines[i]+' 104,44'} fill={'url(#c'+i+')'}/><polyline points={chartLines[i]} stroke={c} strokeWidth="2.3" strokeLinejoin="round" fill="none"/></svg></article>})}</div>
   </>:<div className="heading"><h1>{tabs[tab]}</h1>{tab===1&&<button type="button" className="primary" onClick={()=>open('Adicionar imóvel')}><Plus/>Adicionar imóvel</button>}</div>}
   <div className="panel">
    {tab<2?<>
     <div className="top"><h2>Meus anúncios</h2>{tab===1?<select aria-label="Estado" value={filter} onChange={e=>setFilter(e.target.value)}>{['Todos','Activo','Em revisão','Pausado'].map(s=><option key={s}>{s}</option>)}</select>:<button type="button" onClick={()=>{setFilter('Todos');setTab(1)}}>Ver todos <ArrowRight/></button>}</div>
     <div className="row labels"><span>Imóvel</span><span>Preço</span><span>Estado</span><span>Visualizações</span><span>Contactos</span><span>Acções</span></div>
     {list.slice(0,tab?undefined:3).map(a=><div className="row" key={a.i}>
      <div className="property">{a.img?<img src={a.img} alt=""/>:<House/>}<div><button type="button" onClick={()=>open('Gerir anúncio',a.i)}>{a.title}</button><small><MapPin size={14}/>{a.place}</small></div></div>
      <div className="price">{a.price} MT<small>{a.rent?'Arrendamento mensal':'Venda'}</small></div>
      <span className={'badge '+(a.status==='Activo'?'green':'')}>{a.status}</span>
      <span className="count"><Eye/>{fmt(a.views)}</span>
      <span className="count"><Phone/>{a.contacts}</span>
      <button type="button" className="more" aria-label={'Gerir '+a.title} onClick={()=>open('Gerir anúncio',a.i)}><Ellipsis/></button>
     </div>)}
     {!list.length&&<p className="entry">Nenhum anúncio neste estado.</p>}
    </>:tab===2?<>
     <h2 className="top">Próximas visitas</h2>
     {['04 Jan 2027 · 10h00','06 Jan 2027 · 14h30'].map((d,i)=><div className="entry" key={d}><CalendarDays/>{d}<b>{initial[i].title}</b></div>)}
    </>:<>
     <h2 className="top">Histórico de pagamentos</h2>
     {['Confirmado','Pendente','Falhou'].map((s,i)=><div className="entry" key={s}><span>{[28,26,20][i]} Dez 2026 </span><b>Destaque · 250 MT</b><span className={'badge '+(['green','','red'][i])}>{s}</span></div>)}
    </>}
   </div>
   <footer>Demonstração com dados fictícios {tab===0?'· Variações dos últimos 30 dias face aos 30 dias anteriores':''}</footer>
  </main>
  {modal&&<div className="panel-exact-backdrop" onClick={shut}><dialog ref={dlg} open onClick={e=>e.stopPropagation()}>
   <div className="heading"><h2>{modal}</h2><button type="button" aria-label="Fechar" onClick={shut}><X/></button></div>
   {modal==='Minha conta'?<p>Mariana Costa · Plano gratuito</p>
   :modal==='Notificações'?<p>Visita agendada para 04 Jan às 10h00 na moradia T4 com piscina.</p>
   :modal==='Gerir anúncio'&&ad?<>
    <h3>{ad.title}</h3><p>{ad.place} · {ad.status}</p>
    <button type="button" className="primary" onClick={()=>setModal('Editar imóvel')}>Editar imóvel</button>
    {ad.status!=='Em revisão'&&<button type="button" className="secondary" onClick={()=>{setAds(ads.map((a,i)=>i===sel?{...a,status:a.status==='Activo'?'Pausado':'Em revisão'}:a));shut()}}>{ad.status==='Activo'?'Pausar anúncio':'Enviar para revisão'}</button>}
   </>:<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const n:Ad={views:ad?.views??0,contacts:ad?.contacts??0,img:ad?.img??'',title:String(f.get('title')).trim(),place:String(f.get('place')).trim(),price:fmt(Number(f.get('price'))),rent:f.get('type')==='Arrendamento',status:'Em revisão'};setAds(ad?ads.map((a,i)=>i===sel?n:a):[n,...ads]);setFilter('Todos');setTab(1);shut()}}>
    <label>Título<input required pattern=".*\S.*" name="title" defaultValue={ad?.title}/></label>
    <label>Localização<input required pattern=".*\S.*" name="place" defaultValue={ad?.place}/></label>
    <label>Preço em MT<input required min="1" type="number" name="price" defaultValue={ad?.price.replaceAll(' ','')}/></label>
    <label>Finalidade<select name="type" defaultValue={ad?.rent?'Arrendamento':'Venda'}><option>Venda</option><option>Arrendamento</option></select></label>
    <button type="button" className="primary">Simular envio para revisão</button>
   </form>}
   <footer>Simulação local · As alterações desaparecem ao recarregar.</footer>
  </dialog></div>}
 </div>
}
