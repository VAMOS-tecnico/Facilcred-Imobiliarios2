import {useState,useEffect,useRef} from 'react'
import {X,CalendarDays,Eye,MousePointerClick,Heart,Phone,Trash2,Pencil,Share2,BarChart3,Home,LogOut,Plus,Search,LayoutDashboard,Building2,CreditCard,Bell,ChevronDown,ChevronRight,UserRound,Clock3,MapPin,Ellipsis,ArrowRight,ArrowUpRight} from 'lucide-react'
import {fc} from './fc-api'
import {PhotoPicker} from './PhotoPicker'
const sdk=()=> fc as any
const dates=(s:any)=>new Date(s.starts_at??s.startsAt)
const photos=['foto','segunda','terceira']
const money=(n:any)=>n!=null&&n!==''?Number(n).toLocaleString('pt-MZ')+' MT':'Preço sob consulta'
const tabs=['Visão geral','Meus anúncios','Agenda','Pagamentos']
export function Account({close,visit,offer,intent}:{close:()=>void,visit:string,offer:string,intent?:string}){
const ref=useRef<HTMLDialogElement>(null),[user,U]=useState<any>(),[email,E]=useState(''),[pass,P]=useState(''),[name,N]=useState(''),[mode,SetMode]=useState<'login'|'register'>('login'),[msg,M]=useState(''),[busy,B]=useState(false),[rows,R]=useState<any[]>([]),[mine,SetMine]=useState<any[]>([]),[edit,D]=useState<any>(null),[slots,L]=useState<any[]>([]),[tab,SetTab]=useState(visit?2:0),[pics,SetPics]=useState<Record<string,string>>({}),[rec,SetRec]=useState(false),[code,C]=useState(''),[step,SetStep]=useState(1),[note,SetNote]=useState(''),[confirmDel,SetConfirmDel]=useState<string|null>(null),[statsId,SetStatsId]=useState<string|null>(null),[payInfo,SetPayInfo]=useState<any>(null),[query,SetQuery]=useState(''),[filter,SetFilter]=useState('Todos'),[manage,SetManage]=useState<any>(null),[showProfile,SetShowProfile]=useState(false),[showNotif,SetShowNotif]=useState(false)
async function run(fn:()=>Promise<void>){B(true);M('');try{await fn()}catch(e:any){M(e?.message||'Não foi possível confirmar a operação. Verifique os dados e tente novamente.')}finally{B(false)}}
async function loadMine(){try{const r=await sdk().me.imoveis();SetMine(r.records||[])}catch{SetMine([])}}
async function refresh(){const v=(await sdk().auth.session()).visitor;U(v||null);R([]);L([]);SetConfirmDel(null);SetManage(null);if(intent==='anunciar'&&v){openEdit({data:{detalhes:offer}})}else D(null);if(!v)return;const r=await sdk().data.list('propostas',{limit:50});R(r.records??r.items??r);await loadMine();try{SetPayInfo(await sdk().payments.mine())}catch{SetPayInfo(null)}const a=await sdk().reservations.slots('visitas');L((a.slots||[]).filter((s:any)=>dates(s).getTime()>Date.now()))}
function openEdit(x:any){SetPics({foto:x.data.foto||'',segunda:x.data.segunda||'',terceira:x.data.terceira||''});D(x)}
useEffect(()=>{ref.current?.showModal();run(refresh);window.addEventListener('pagehide',close);return()=>window.removeEventListener('pagehide',close)},[])
useEffect(()=>{if(!user)return;let active=true;async function check(){try{if((await sdk().auth.session()).visitor?.id===user.id)return}catch{}if(active)close()}window.addEventListener('focus',check);const timer=setInterval(check,60000);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',check)}},[user])
async function guard(){if(!user?.id||(await sdk().auth.session()).visitor?.id!==user.id){close();throw Error()}}
async function save(f:FormData){await guard();const data:any={...edit.data,titulo:f.get('titulo'),estado:f.get('estado'),detalhes:f.get('detalhes')};for(const k of photos){const v=(pics[k]||'').trim();if(v)data[k]=v;else delete data[k]}
await guard();const r=edit.id?await sdk().data.update('propostas',edit.id,data,{expectedRevision:edit.revision}):await sdk().data.create('propostas',data);if(!r||r.error)throw Error();await refresh();M('Proposta guardada para análise. Depois de publicada, aparece em “Meus anúncios” abaixo, com o desempenho.')}
async function apagar(x:any){await guard();await sdk().data.remove('propostas',x.id,x.revision);SetConfirmDel(null);SetManage(null);await refresh();M('Imóvel apagado. Se já estava publicado, foi também retirado do site público.')}
async function auth(e:any){e.preventDefault();run(async()=>{const r=mode==='login'?await sdk().auth.login(email,pass):await sdk().auth.register(email,pass,name||undefined);U(r.visitor);await refresh()})}
async function forgot(e:any){e.preventDefault();run(async()=>{const r=await sdk().auth.forgot(email);SetNote(r?.sent?'Código enviado para o seu e-mail. Tem 15 minutos para o usar.':'Pedido registado. Se a conta existir, o código válido por 15 minutos fica guardado no sistema — peça-o ao proprietário da FácilCred.');SetStep(2)})}
async function resetPass(e:any){e.preventDefault();run(async()=>{const r=await sdk().auth.reset(email,code,pass);U(r.visitor);SetRec(false);SetStep(1);SetNote('');C('');P('');await refresh();M('Palavra-passe redefinida. Já está com sessão iniciada.')})}
const tituloDe=(x:any)=>x.data?.titulo||x.data?.nome||'Imóvel'
const estadoDe=(x:any)=>x.data?.estado||x.data?.modo||''
const detalheDe=(x:any)=>x.data?.detalhes||x.data?.descricao||''
const iniciais=(n?:string)=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?'
const planoNome=(k?:string)=>({gratuito:'Gratuito',proprietario:'Proprietário',agente:'Agente',imobiliaria:'Imobiliária',premium:'Premium'} as any)[k||'gratuito']||'Gratuito'
const fmtData=(v?:string)=>v?new Date(v).toLocaleDateString('pt-MZ',{day:'2-digit',month:'short',year:'numeric'}):''
const fmtN=(n:number)=>Number(n||0).toLocaleString('pt-MZ')
const tot=mine.reduce((a:any,x:any)=>{const st=x.stats||{};a.view+=st.view||0;a.click+=st.click||0;a.favorite+=st.favorites||st.favorite||0;a.contact+=st.contact||0;return a},{view:0,click:0,favorite:0,contact:0})
const sum30=(k:string)=>mine.reduce((a,x:any)=>a+(x.statsDetalhe?.ultimos30?.[k]||0),0)
const booked=slots.filter((s:any)=>s.bookedByMe)
const interessadosTotal=mine.reduce((a,x:any)=>a+(x.interessados?.length||0),0)
function navigate(i:number){SetQuery('');SetFilter('Todos');SetTab(i)}
const unified:any[]=[
 ...mine.map((x:any)=>({key:'m-'+x.id,source:'mine',rec:x,id:x.id,revision:x.revision,title:tituloDe(x),place:[x.data?.local,x.data?.modo].filter(Boolean).join(' · '),price:x.data?.preco,mode:x.data?.modo||'',status:estadoDe(x)||'Publicado',published:true,stats:x.stats||{view:0,click:0,favorites:0,favorite:0,contact:0},statsDetalhe:x.statsDetalhe,interessados:x.interessados||[],foto:x.data?.foto||''})),
 ...rows.map((x:any)=>({key:'p-'+x.id,source:'proposta',rec:x,id:x.id,revision:x.revision,title:tituloDe(x),place:x.data?.local||'',price:x.data?.preco,mode:x.data?.modo||'',status:estadoDe(x)||'Em revisão',published:false,stats:{view:0,click:0,favorites:0,favorite:0,contact:0},statsDetalhe:null,interessados:[],foto:x.data?.foto||''})),
]
const matchQ=(u:any)=>{const q=query.trim().toLowerCase();return !q||(u.title+' '+u.place+' '+u.status).toLowerCase().includes(q)}
const matchF=(u:any)=>filter==='Todos'||u.status===filter||(filter==='Publicado'&&u.published)
const visItems=unified.filter(u=>matchQ(u)&&matchF(u))
const statusCls=(u:any)=>u.published&&!/vendido|arrendado|retirar/i.test(u.status)?'green':/revisão|análise/i.test(u.status)?'':'red'
const shareTxt=(u:any)=>(u.title||'Imóvel')+' — '+location.origin+'/?imovel='+encodeURIComponent(u.id)
async function copiar(btn:HTMLButtonElement,txt:string){try{await navigator.clipboard.writeText(txt);const old=btn.textContent;btn.textContent='Link copiado';setTimeout(()=>{btn.textContent=old},1600)}catch{btn.textContent='Copie: '+txt}}
function verPlanos(){close();setTimeout(()=>{(document.getElementById('plans-link') as HTMLButtonElement|null)?.click()},60)}
const spark=(color:string,line:string,i:number)=><svg className="panel-chart" viewBox="0 0 105 44" aria-hidden="true"><defs><linearGradient id={'pc'+i} x2="0" y2="1"><stop stopColor={color} stopOpacity=".24"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs><polygon points={'0,44 '+line+' 104,44'} fill={'url(#pc'+i+')'}/><polyline points={line} stroke={color} strokeWidth="2.3" strokeLinejoin="round" fill="none"/></svg>
const statsCards=[
 {icon:Home,label:'Meus anúncios',value:fmtN(unified.length),sub:mine.length+' publicados · '+rows.length+' em análise',color:'#ef671e',line:'0,32 14,32 23,23 44,23 54,15 75,15 88,5 104,5'},
 {icon:Eye,label:'Visualizações',value:fmtN(tot.view),sub:'últimos 30 dias: '+fmtN(sum30('view')),color:'#347ce6',line:'0,34 12,27 20,30 36,16 49,23 61,12 74,16 92,3 104,7'},
 {icon:MousePointerClick,label:'Cliques',value:fmtN(tot.click),sub:'últimos 30 dias: '+fmtN(sum30('click')),color:'#8854dc',line:'0,34 14,25 28,30 43,17 55,22 70,8 84,15 104,3'},
 {icon:Phone,label:'Contactos',value:fmtN(tot.contact),sub:'últimos 30 dias: '+fmtN(sum30('contact')),color:'#0a9977',line:'0,34 12,29 24,31 40,18 52,23 65,17 77,20 92,7 104,3'},
]
const card=(u:any)=><div key={u.key} className="panel-card">
 <div className="panel-cover">{u.foto?<img src={u.foto} alt="" loading="lazy"/>:<Home className="panel-cover-icon"/>}<span className={'panel-badge '+statusCls(u)}>{u.status}</span>{u.mode&&<span className="panel-mode">{/alug|arrend/i.test(u.mode)?'Arrendamento':'Venda'}</span>}</div>
 <div className="panel-card-body">
  <button type="button" className="panel-title" disabled={busy} onClick={()=>SetManage(u)}>{u.title}</button>
  <small className="panel-place"><MapPin size={14}/>{u.place||'Localização por definir'}</small>
  <div className="panel-price">{money(u.price)}</div>
  <div className="panel-counts"><span><Eye/>{fmtN(u.stats.view)}</span><span><MousePointerClick/>{fmtN(u.stats.click)}</span><span><Heart/>{fmtN(u.stats.favorites||u.stats.favorite||0)}</span><span><Phone/>{fmtN(u.stats.contact)}</span><button type="button" className="panel-more" aria-label={'Gerir '+u.title} disabled={busy} onClick={()=>SetManage(u)}><Ellipsis/></button></div>
 </div></div>
const interessadosBloco=(u:any)=><div className="my-int"><b>Interessados ({(u.interessados||[]).length})</b>{!(u.interessados||[]).length&&<p>Ainda ninguém preencheu o formulário de interesse neste imóvel.</p>}{(u.interessados||[]).map((i:any,k:number)=><div key={k} className="my-int-item"><b>{i.nome||'Sem nome'} · {i.assunto}</b><span>{i.email}{i.telefone?' · +258 '+i.telefone:''}</span>{i.mensagem&&<p>“{i.mensagem}”</p>}<span>{i.quando?new Date(i.quando).toLocaleString('pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'short',timeStyle:'short'}):''}</span>{i.telefone&&/^8\d{8}$/.test(String(i.telefone).replace(/\D/g,''))&&<a target="_blank" rel="noopener noreferrer" href={'https://wa.me/258'+String(i.telefone).replace(/\D/g,'')+'?text='+encodeURIComponent('Olá '+i.nome+', recebemos o seu interesse no imóvel '+u.title+'.')}>Responder no WhatsApp</a>}</div>)}</div>

return <dialog ref={ref} aria-labelledby="accountTitle" onCancel={e=>{e.preventDefault();if(!busy)close()}} className="account-dialog"><button className="close" disabled={busy} aria-label="Fechar conta" onClick={close}><X/></button>
{!user?<><h2 id="accountTitle" className="acc-login-title">{rec?'Recuperar a conta':edit?'Dados do imóvel':'Minha conta'}</h2>
{rec?step===1?<form onSubmit={forgot}><p>Indique o e-mail da conta. Enviamos um código de 6 dígitos, válido durante 15 minutos.</p><label>E-mail<input type="email" required value={email} onChange={e=>E(e.target.value)} placeholder="voce@email.com"/></label><button className="primary" disabled={busy}>{busy?'A enviar…':'Enviar código'}</button><button type="button" onClick={()=>{SetRec(false);SetStep(1);SetNote('');M('')}}>Voltar ao login</button>{note&&<p role="status">{note}</p>}</form>:<form onSubmit={resetPass}><p>{note}</p><label>E-mail<input type="email" required value={email} onChange={e=>E(e.target.value)} placeholder="voce@email.com"/></label><label>Código de 6 dígitos<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>C(e.target.value.replace(/\D/g,''))} placeholder="123456"/></label><label>Nova palavra-passe<input type="password" required minLength={6} value={pass} onChange={e=>P(e.target.value)} placeholder="Mínimo 6 caracteres"/></label><button className="primary" disabled={busy}>{busy?'A guardar…':'Redefinir palavra-passe'}</button><button type="button" onClick={()=>{SetStep(1);SetNote('')}}>Pedir novo código</button></form>:<form onSubmit={auth}><p>{intent==='anunciar'?'Para anunciar um imóvel, primeiro entre ou crie a sua conta gratuita. Depois poderá adicionar fotos do dispositivo ou da câmara.':intent==='servicos'?'Para anunciar um serviço ou vaga, primeiro entre ou crie a sua conta gratuita. Depois poderá adicionar fotos do dispositivo ou da câmara.':'Entre ou crie uma conta para gerir anúncios e marcar visitas.'}</p>{mode==='register'&&<label>Nome<input required value={name} onChange={e=>N(e.target.value)} placeholder="O seu nome"/></label>}<label>E-mail<input type="email" required value={email} onChange={e=>E(e.target.value)} placeholder="voce@email.com"/></label><label>Palavra-passe<input type="password" required minLength={6} value={pass} onChange={e=>P(e.target.value)} placeholder="Mínimo 6 caracteres"/></label><button className="primary" disabled={busy}>{busy?'A processar…':mode==='login'?'Entrar':'Criar conta'}</button><button type="button" onClick={()=>{SetMode(mode==='login'?'register':'login');M('')}}>{mode==='login'?'Ainda não tem conta? Criar conta':'Já tem conta? Entrar'}</button>{mode==='login'&&<button type="button" onClick={()=>{SetRec(true);SetStep(1);SetNote('');M('')}}>Esqueci a minha palavra-passe</button>}</form>}
</>:edit?<><h2 id="accountTitle">Dados do imóvel</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>save(f))}}><label>Tipo e localização<input name="titulo" required maxLength={120} placeholder="Apartamento T2, Polana, Maputo" defaultValue={edit.data.titulo}/></label><label>Finalidade, preço em MT, área, características e contacto<textarea name="detalhes" required maxLength={2000} defaultValue={edit.data.detalhes??offer}/></label><label>Disponibilidade<select name="estado" defaultValue={edit.data.estado}>{['Disponível','Vendido','Arrendado','Retirar'].map(x=><option key={x}>{x}</option>)}</select></label><p>Adicione fotos: escolha dos ficheiros do seu telemóvel/computador, tire foto com a câmara, ou cole um link. Sem documentos nem dados pessoais.</p>{photos.map((k,i)=><PhotoPicker key={k} label={['Capa','Interior','Exterior'][i]} value={pics[k]||''} onChange={v=>SetPics(p=>({...p,[k]:v}))}/>)}<button className="primary" disabled={busy}>Enviar para análise</button><button type="button" disabled={busy} onClick={()=>D(null)}>Voltar à lista</button></form></>:<div className="panel-app">
<aside className="panel-side">
 <button type="button" className="panel-brand" onClick={()=>navigate(0)}><svg width="40" height="42" viewBox="0 0 40 42" fill="#ff813c" aria-hidden="true"><path d="M1 37V15L21 2v35h-6V13l-8 5v19z"/><path fill="white" d="M25 9l14 9v19h-6V21l-3-2v18h-5z"/></svg><span>Fácilcred<small>Imobiliários</small></span></button>
 <nav className="panel-nav" aria-label="Painel do anunciante"><em>Menu principal</em>
 {[LayoutDashboard,Building2,CalendarDays,CreditCard].map((Icon,i)=><button key={i} type="button" className={tab===i?'on':''} disabled={busy} onClick={()=>navigate(i)}><Icon/>{tabs[i]}{i===2&&booked.length>0&&<u>{booked.length}</u>}</button>)}
 <em>Conta</em><button type="button" className="panel-profile-link" disabled={busy} onClick={()=>SetShowProfile(true)}><UserRound/>Meu perfil</button>
 </nav>
 <svg className="panel-city" viewBox="0 0 240 250" fill="none" stroke="currentColor" strokeWidth=".75" aria-hidden="true">{[[155,15,64],[52,74,70],[-15,134,48],[115,160,47]].map(([x,y,w],gi)=><g key={gi} transform={'translate('+x+' '+y+')'} fill="#102743"><path d={`M${-w} 260V30L0 0l${w} 30v230Z`}/><path d="M0 0V260"/>{Array.from({length:22},(_,j)=><path key={j} d={`M${-w} ${40+j*11}l${w} -30 ${w} 30`}/>)}{[-.75,-.5,-.25,.25,.5,.75].map(v=><path key={v} d={`M${w*v} ${30*Math.abs(v)}V260`}/>)}</g>)}</svg>
</aside>
<div className="panel-main">
 <header className="panel-top">
  <div className="panel-crumb">Painel do anunciante <ChevronRight size={15}/><b>{tabs[tab]}</b></div>
  <div className="panel-account">
   <button type="button" aria-label="Notificações" className={interessadosTotal||booked.length?'panel-dot':''} disabled={busy} onClick={()=>SetShowNotif(true)}><Bell size={21}/></button>
   <button type="button" aria-label="Minha conta" disabled={busy} onClick={()=>SetShowProfile(true)}><b>{iniciais(user.name||user.email)}</b><span>{user.name||'Cliente FácilCred'}<small>Plano {planoNome(payInfo?.plano?.plan_key)}</small></span><ChevronDown size={16}/></button>
  </div>
 </header>
 <main className="panel-body">
 {tab===0&&<><div className="panel-headrow"><div><h1 id="accountTitle">Visão geral</h1><p>Desempenho dos seus anúncios</p></div><button type="button" className="primary" disabled={busy} onClick={()=>openEdit({data:{}})}><Plus/>Adicionar imóvel</button></div>
 <div className="panel-stats">{statsCards.map((c,i)=>{const Icon=c.icon;return <article key={i} className="panel-stat"><div className="panel-stat-top"><i style={{background:c.color+'17',color:c.color}}><Icon size={20}/></i>{c.label}</div><strong>{c.value}</strong><small><ArrowUpRight size={15}/>{c.sub}</small>{spark(c.color,c.line,i)}</article>})}</div></>}
 {tab===1&&<div className="panel-headrow"><h1 id="accountTitle">Meus anúncios</h1><button type="button" className="primary" disabled={busy} onClick={()=>openEdit({data:{}})}><Plus/>Adicionar imóvel</button></div>}
 {tab===2&&<h1 id="accountTitle">Agenda</h1>}
 {tab===3&&<h1 id="accountTitle">Pagamentos</h1>}
 {tab<2&&<><div className="panel-listhead">{tab===0?<><h2>Meus anúncios</h2><button type="button" disabled={busy} onClick={()=>navigate(1)}>Ver todos <ArrowRight size={17}/></button></>:<><label className="panel-search"><Search size={17}/><input type="search" placeholder="Pesquisar imóvel ou bairro" aria-label="Pesquisar imóvel ou bairro" value={query} onChange={e=>SetQuery(e.target.value)}/></label><select aria-label="Estado" value={filter} onChange={e=>SetFilter(e.target.value)}>{['Todos','Publicado','Em revisão'].map(t=><option key={t}>{t}</option>)}</select></>}</div>
 <div className="panel-grid">{visItems.slice(0,tab?undefined:3).map(card)}</div>
 {!visItems.length&&<p className="panel-empty">{unified.length?'Nenhum anúncio corresponde à pesquisa.':'Ainda não tem anúncios. Toque em “Adicionar imóvel” para criar o primeiro.'}</p>}
 {tab===0&&<><div className="panel-listhead"><h2>Próximas visitas</h2><button type="button" disabled={busy} onClick={()=>navigate(2)}>Ver agenda <ArrowRight size={17}/></button></div>
 <div className="panel-box">{booked.length?booked.slice(0,2).map((s:any)=><button key={s.id} type="button" className="panel-visit" disabled={busy} onClick={()=>navigate(2)}><b>{dates(s).toLocaleDateString('pt-MZ',{day:'2-digit',month:'short'})}</b><Clock3 size={16}/>{dates(s).toLocaleTimeString('pt-MZ',{timeZone:'Africa/Maputo',hour:'2-digit',minute:'2-digit'})}<span>{s.title||s.imovelTitulo||'Visita agendada'}</span><ChevronRight size={17}/></button>):<p className="panel-empty">Sem visitas marcadas. Quando um cliente reservar uma visita, aparece aqui.</p>}</div></>}
 </>}
 {tab===2&&<><p className="panel-sub">Atendimento de 30 minutos para combinar uma visita. Hora de Maputo. A deslocação depende da confirmação do anunciante.</p>{visit&&<p className="panel-sub">Indique a referência {visit} no atendimento.</p>}
 <h2 className="panel-listhead">As minhas visitas</h2>
 <div className="panel-box">{booked.length?booked.map((s:any)=><div key={s.id} className="panel-entry"><CalendarDays/>{dates(s).toLocaleString('pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'medium',timeStyle:'short'})}<b>{s.title||s.imovelTitulo||'Visita'}</b><span className="panel-badge green">Reservado</span></div>):<p className="panel-empty">Ainda não tem visitas reservadas.</p>}</div>
 <h2 className="panel-listhead">Horários disponíveis</h2>
 <div className="panel-box">{slots.filter((s:any)=>!s.bookedByMe).length?slots.filter((s:any)=>!s.bookedByMe).map((s:any)=><button key={s.id} type="button" className="panel-entry panel-entry-btn" disabled={busy||s.remaining===0} onClick={()=>run(async()=>{await guard();const r=await sdk().reservations.book('visitas',s.id);if(r.booking?.status!=='confirmed')throw Error();await refresh();M('Atendimento confirmado.')})}><CalendarDays/>{dates(s).toLocaleString('pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'medium',timeStyle:'short'})}<b>{s.remaining===0?'Completo':'Reservar'}</b></button>):<p className="panel-empty">Sem horários disponíveis. Pode pedir uma visita na ficha do imóvel.</p>}</div></>}
 {tab===3&&<><h2 className="panel-listhead">Histórico de pagamentos</h2>
 <div className="panel-box">{(payInfo?.pagamentos||[]).length?(payInfo.pagamentos as any[]).map((x:any)=><div key={x.id} className="panel-entry"><span>{fmtData(x.paid_at||x.created_at)}</span><b>{planoNome(x.plan_key)} · {x.amount} MT</b><span className={'panel-badge '+(x.status==='paid'?'green':x.status==='failed'?'red':'')}>{x.status==='paid'?'Confirmado':x.status==='failed'?'Falhou':'Pendente'}</span></div>):<p className="panel-empty">Ainda sem pagamentos. Os planos pagos aparecem aqui depois da confirmação M-Pesa, e-Mola ou mKesh.</p>}</div>
 <button type="button" className="primary panel-plans-btn" disabled={busy} onClick={verPlanos}><CreditCard/>Ver planos</button></>}
 <footer className="panel-foot">Os seus dados estão ligados à sua conta — cada cliente vê apenas os seus anúncios.</footer>
 </main>
</div>
{manage&&<div className="panel-modal" role="dialog" aria-modal="true" aria-label="Gerir anúncio"><div className="panel-modal-card">
 <div className="panel-modal-head"><h2>Gerir anúncio</h2><button type="button" aria-label="Fechar" disabled={busy} onClick={()=>SetManage(null)}><X/></button></div>
 {manage.foto&&<img className="panel-modal-cover" src={manage.foto} alt="" loading="lazy"/>}
 <h3>{manage.title}</h3><p className="panel-sub">{manage.place||'—'} · {manage.status} · {money(manage.price)}</p>
 <div className="panel-counts panel-modal-counts"><span><Eye/>{fmtN(manage.stats.view)} visualizações</span><span><MousePointerClick/>{fmtN(manage.stats.click)} cliques</span><span><Heart/>{fmtN(manage.stats.favorites||manage.stats.favorite||0)} gostaram</span><span><Phone/>{fmtN(manage.stats.contact)} contactos</span></div>
 <button type="button" className="panel-stats-toggle" disabled={busy} onClick={()=>SetStatsId(statsId===manage.id?null:manage.id)}><BarChart3/> {statsId===manage.id?'Esconder detalhe':'Ver estatísticas detalhadas e interessados'}</button>
 {statsId===manage.id&&<>{manage.statsDetalhe&&<div className="my-int"><b>Detalhe de cliques e contactos</b><span>Últimos 7 dias: {manage.statsDetalhe.ultimos7.view} visualizações · {manage.statsDetalhe.ultimos7.click} cliques · {manage.statsDetalhe.ultimos7.favorite} favoritos · {manage.statsDetalhe.ultimos7.contact} contactos</span><span>Últimos 30 dias: {manage.statsDetalhe.ultimos30.view} visualizações · {manage.statsDetalhe.ultimos30.click} cliques · {manage.statsDetalhe.ultimos30.favorite} favoritos · {manage.statsDetalhe.ultimos30.contact} contactos</span><span>Taxa de contacto: {manage.statsDetalhe.taxaContacto}% das visualizações{manage.statsDetalhe.ultimoContacto?` · Último contacto: ${new Date(manage.statsDetalhe.ultimoContacto).toLocaleString('pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'short',timeStyle:'short'})}`:' · Ainda sem contactos registados'}</span></div>}{interessadosBloco(manage)}</>}
 <div className="panel-modal-actions">
  <button type="button" className="primary" disabled={busy} onClick={()=>{SetManage(null);openEdit(manage.rec)}}><Pencil/> Editar imóvel</button>
  <button type="button" disabled={busy} onClick={e=>copiar(e.currentTarget,shareTxt(manage))}><Share2/> Copiar link</button>
  <a target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent(shareTxt(manage))}>Partilhar no WhatsApp</a>
  {confirmDel===manage.id?<><button type="button" className="danger" disabled={busy} onClick={()=>run(()=>apagar(manage.rec))}>Confirmar: apagar imóvel</button><button type="button" disabled={busy} onClick={()=>SetConfirmDel(null)}>Cancelar</button></>:<button type="button" className="danger-ghost" disabled={busy} onClick={()=>SetConfirmDel(manage.id)}><Trash2/> Apagar</button>}
 </div>
</div></div>}
{showProfile&&<div className="panel-modal" role="dialog" aria-modal="true" aria-label="Meu perfil"><div className="panel-modal-card panel-profile-card">
 <div className="panel-modal-head"><h2>Meu perfil</h2><button type="button" aria-label="Fechar" disabled={busy} onClick={()=>SetShowProfile(false)}><X/></button></div>
 <div className="acc-head panel-profile-head"><div className="acc-avatar" aria-hidden="true">{iniciais(user.name||user.email)}</div><div className="acc-user"><b>{user.name||'Cliente FácilCred'}</b><span>{user.email}</span><small>Plano {planoNome(payInfo?.plano?.plan_key)}{payInfo?.plano?.current_period_end?` · até ${fmtData(payInfo.plano.current_period_end)}`:''}</small></div></div>
 {(payInfo?.pagamentos||[]).length>0&&<div className="my-plan"><b>Pagamentos confirmados</b>{payInfo.pagamentos.map((x:any)=><span key={x.id}>{planoNome(x.plan_key)} · {x.amount} MT · {x.status==='paid'?'pago':x.status}{x.paid_at?` · ${fmtData(x.paid_at)}`:''}</span>)}</div>}
 <div className="panel-modal-actions"><button type="button" className="primary" disabled={busy} onClick={()=>SetShowProfile(false)}>Voltar ao painel</button><button type="button" disabled={busy} aria-label="Sair da conta" onClick={()=>run(async()=>{U(null);R([]);L([]);D(null);SetShowProfile(false);await sdk().auth.logout();close()})}><LogOut/> Sair da conta</button></div>
</div></div>}
{showNotif&&<div className="panel-modal" role="dialog" aria-modal="true" aria-label="Notificações"><div className="panel-modal-card">
 <div className="panel-modal-head"><h2>Notificações</h2><button type="button" aria-label="Fechar" disabled={busy} onClick={()=>SetShowNotif(false)}><X/></button></div>
 {!interessadosTotal&&!booked.length&&<p className="panel-empty">Sem notificações. Novos interessados e visitas reservadas aparecem aqui.</p>}
 {mine.flatMap((x:any)=>(x.interessados||[]).map((i:any,k:number)=><div key={x.id+'-'+k} className="panel-entry"><Phone/><span><b>{i.nome||'Novo interessado'}</b> em {tituloDe(x)}{i.quando?` · ${new Date(i.quando).toLocaleString('pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'short',timeStyle:'short'})}`:''}</span></div>))}
 {booked.map((s:any)=><div key={s.id} className="panel-entry"><CalendarDays/><span><b>Visita reservada</b> · {dates(s).toLocaleString('pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'medium',timeStyle:'short'})}</span></div>)}
</div></div>}
</div>}
<p role="status" className="acc-status">{busy?'A processar…':msg}</p></dialog>}
