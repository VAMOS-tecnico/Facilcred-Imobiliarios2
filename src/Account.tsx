import {useState,useRef,useEffect} from 'react'
import {House,LayoutDashboard,Building2,CalendarDays,CreditCard,Bell,ChevronDown,Plus,Eye,MousePointerClick,Phone,MapPin,Ellipsis,ArrowRight,ArrowUpRight,X} from 'lucide-react'
import {fc} from './fc-api'
import {PhotoPicker} from './PhotoPicker'
import {Clapperboard} from 'lucide-react'
const tabs=['Visão geral','Anúncios','Agenda','Pagamentos']
const icons=[LayoutDashboard,Building2,CalendarDays,CreditCard]
const ADMIN_FEED='https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/public/imoveis'
const ABEL_NAME='Abel Silva Francisco'
const ABEL_EMAIL='agenciaabelastbusiness@gmail.com'
type Ad={id?:string,origin?:string,col?:string,revision?:number,title:string,place:string,price:string,rent:boolean,status:string,views:number,clicks:number,favorites:number,contacts:number,img:string,video?:string,interessados?:any[]}
const fmt=(n:number)=>n.toLocaleString('en-US').replaceAll(',',' ')
const chartColors=['#ef671e','#347ce6','#8854dc','#0a9977']
const chartLines=['0,32 14,32 23,23 44,23 54,15 75,15 88,5 104,5','0,34 12,27 20,30 36,16 49,23 61,12 74,16 92,3 104,7','0,34 14,25 28,30 43,17 55,22 70,8 84,15 104,3','0,34 12,29 24,31 40,18 52,23 65,17 77,20 92,7 104,3']
const statIcons=[House,Eye,MousePointerClick,Phone]
const statLabels=['Meus anúncios','Visualizações','Cliques','Contactos']
const isRent=(m:any)=>/alug|arrend/i.test(String(m||''))
const ytId=(v:any)=>{const t=String(v||'').trim();if(!t)return '';const m=t.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)||t.match(/^([\w-]{11})$/);if(m)return m[1];return /^[\w-]{6,20}$/.test(t)?t:''}
const statusOf=(e:any)=>!e||e==='Disponível'||e==='Activo'?'Activo':/paus/i.test(e)?'Pausado':'Em revisão'
function fromPublic(x:any):Ad{return{id:String(x.id),origin:'publico',title:x.nome||'Imóvel',place:x.local||'',price:x.preco!=null?fmt(Number(x.preco)):'—',rent:isRent(x.modo),status:'Activo',views:0,clicks:0,favorites:0,contacts:0,img:x.foto||'',video:x.video||''}}
function fromMine(r:any):Ad{const d=r.data||{},s=r.stats||{};return{id:String(r.id),origin:'me',col:r.collection||'',revision:r.revision,title:d.titulo||d.nome||'Imóvel',place:d.local||'',price:(d.preco??d.valor)!=null?fmt(Number(d.preco??d.valor)):'—',rent:isRent(d.modo||d.finalidade),status:statusOf(d.estado),views:Number(s.view||0),clicks:Number(s.click||0),favorites:Number(s.favorite||0),contacts:Number(s.contact||0),img:d.foto||'',video:d.video||'',interessados:r.interessados||[]}}

// Música própria de cada anúncio: gerada por código (sem ficheiros nem direitos de autor),
// variando tom, ordem de acordes, melodia, ritmo e timbre a partir dos dados do anúncio.
// Determinística: o mesmo anúncio produz sempre a mesma música; anúncios diferentes produzem músicas diferentes.
function musicaDoAnuncio(seedText:string){
 const txt=String(seedText||'').trim()||('anuncio-'+Date.now())
 let h=2166136261
 for(let i=0;i<txt.length;i++){h^=txt.charCodeAt(i);h=Math.imul(h,16777619)}
 let a=(h>>>0)||1234567
 const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 const pick=(arr:any[])=>arr[Math.floor(rnd()*arr.length)%arr.length]
 const transpose=pick([-5,-2,0,0,2,4,7]); const f=Math.pow(2,transpose/12)
 const baseChords=[[261.63,329.63,392,523.25],[220,261.63,329.63,440],[174.61,220,261.63,349.23],[196,246.94,293.66,392]]
 const rot=Math.floor(rnd()*4)
 const chords=baseChords.map((_:any,i:number)=>baseChords[(i+rot)%4].map((fr:number)=>Math.round(fr*f*100)/100))
 const melPatterns=[
  [0,4,7,4,2,6,9,6,5,9,12,9,7,11,14,11],
  [7,4,0,4,9,7,4,2,5,9,7,5,4,2,0,2],
  [0,2,4,7,9,7,4,2,4,5,7,9,12,9,7,4],
  [12,9,7,9,5,7,9,12,11,9,7,6,7,4,2,0],
  [4,7,9,12,9,7,4,7,2,4,5,9,7,5,4,0],
 ]
 const pat=pick(melPatterns)
 const oct=pick([1,1,1,0.5])
 const mel=pat.map((semi:number)=>Math.round(523.25*Math.pow(2,semi/12)*f*oct*100)/100)
 const melStep=pick([.3,.375,.375,.45,.5])
 const chordDur=pick([1.2,1.5,1.5,1.8,2])
 const melWave=pick(['sine','sine','triangle'])
 const chordWave=pick(['triangle','triangle','sine'])
 return {chords,mel,melStep,chordDur,melWave,chordWave}
}
export function Account({close}:{close:()=>void,visit?:string,offer?:string,intent?:string}){
 const [tab,setTab]=useState(0),[ads,setAds]=useState<Ad[]>([]),[modal,setModal]=useState(''),[sel,setSel]=useState(-1),[filter,setFilter]=useState('Todos'),[seen,setSeen]=useState(false)
 const [name,setName]=useState(ABEL_NAME),[email,setEmail]=useState(ABEL_EMAIL),[payments,setPayments]=useState<any[]>([]),[loaded,setLoaded]=useState(false)
 const [notifs,setNotifs]=useState<any[]>([]),[notifNaoLidas,setNotifNaoLidas]=useState(0)
 const [photo,setPhoto]=useState(''),[video,setVideo]=useState('')
 const [videoFile,setVideoFile]=useState<File|null>(null),[videoBusy,setVideoBusy]=useState(false),[videoMsg,setVideoMsg]=useState(''),[bgMusic,setBgMusic]=useState(true)
 const [eqMusic,setEqMusic]=useState(50),[eqOrig,setEqOrig]=useState(35),[eqBass,setEqBass]=useState(0),[eqMid,setEqMid]=useState(0),[eqTreble,setEqTreble]=useState(0),[eqShow,setEqShow]=useState(false)
 const videoRef=useRef<HTMLInputElement>(null)
 const videoIdRef=useRef('')
 const dlg=useRef<HTMLDialogElement>(null)
 const ad=ads[sel]
 useEffect(()=>{const prev=document.body.style.overflow;document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden';return()=>{document.body.style.overflow=prev;document.documentElement.style.overflow=''}},[])
 useEffect(()=>{let vivo=true;(async()=>{
  let mine:Ad[]=[],visitor:any=null
  try{const s=await fc.auth.session();visitor=s?.visitor||null;if(visitor){if(visitor.name)setName(visitor.name);if(visitor.email)setEmail(visitor.email)}}catch{}
  if(visitor){try{const r=await fc.me.imoveis();mine=((r as any).records||[]).map(fromMine)}catch{}
   try{const p=await fc.payments.mine();if(vivo)setPayments((p as any).pagamentos||[])}catch{}}
  if(visitor){try{const n=await fc.notifications.mine();if(vivo){setNotifs((n as any).notificacoes||[]);setNotifNaoLidas(Number((n as any).naoLidas||0))}}catch{}}
  let list=mine
  if(!list.length||visitor?.email===ABEL_EMAIL){try{const r=await fetch(ADMIN_FEED,{headers:{accept:'application/json'}});const payload=await r.json();if(Array.isArray(payload.items)){const pub=payload.items.map(fromPublic).map((a:any)=>visitor?.email===ABEL_EMAIL?{...a,origin:'me',col:'gestao'}:a);const ids=new Set(list.map(a=>String(a.id)));list=[...list,...pub.filter((a:any)=>!ids.has(String(a.id)))]}}catch{}}
  if(!list.length&&visitor?.email===ABEL_EMAIL){try{const r=await fetch('/api/public/imoveis',{headers:{accept:'application/json'}});const payload=await r.json();if(Array.isArray(payload.items)){const pub=payload.items.map(fromPublic).map((a:any)=>({...a,origin:'me',col:'gestao'}));const ids=new Set(list.map(a=>String(a.id)));list=[...list,...pub.filter((a:any)=>!ids.has(String(a.id)))]}}catch{}}
  if(!vivo)return
  setAds(list);setLoaded(true)
 })();return()=>{vivo=false}},[])
 function open(m:string,i=-1){setSel(i);setModal(m)}
 function openForm(i=-1){setSel(i);setPhoto(i>=0?(ads[i]?.img||''):'');setVideo(i>=0?(ads[i]?.video||''):'');videoIdRef.current='';setBgMusic(true);setEqMusic(50);setEqOrig(35);setEqBass(0);setEqMid(0);setEqTreble(0);setEqShow(false);setModal(i>=0?'Editar imóvel':'Adicionar imóvel')}
 function shut(){setModal('');setSel(-1);setPhoto('');setVideo('');setVideoFile(null);setVideoMsg('');videoIdRef.current=''}
 async function gerarSlideshow(title:string,extra?:{local?:string;preco?:string}):Promise<File|null>{
   // Gera um vídeo temporário (só em memória) a partir da foto do anúncio: não grava ficheiros no servidor nem no dispositivo.
   const url=(photo||'').trim(); if(!url) return null
   const fail=(m:string)=>{throw new Error(m)}
   try{
     const img=await new Promise<HTMLImageElement>((res,rej)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>rej(new Error('nao foi possivel carregar a foto (ligacao ou permissao da imagem)'));im.src=url})
     const W=1280,H=720,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');if(!ctx){fail('o navegador nao conseguiu preparar a imagem');return null}
     const draw=()=>{ctx.fillStyle='#0b1b2e';ctx.fillRect(0,0,W,H);const sc=Math.max(W/img.naturalWidth,H/img.naturalHeight);const w=img.naturalWidth*sc,h=img.naturalHeight*sc;ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);ctx.fillStyle='rgba(8,22,40,.72)';ctx.fillRect(0,H-150,W,150);ctx.fillStyle='#fff';ctx.font='bold 44px sans-serif';ctx.fillText(title||'Imóvel',36,H-92);ctx.font='30px sans-serif';const sub=[extra?.local||'',extra?.preco?String(extra.preco).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' MT':''].filter(Boolean).join(' · ');if(sub)ctx.fillText(sub,36,H-48)}
     draw()
     const stream=(cv as any).captureStream(30) as MediaStream
     const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm;codecs=vp9','video/webm','video/mp4'].find(m=>{try{return (window as any).MediaRecorder?.isTypeSupported?.(m)}catch{return false}})||''
     let actx:any=null; const anodes:any[]=[]
     try{const AC=(window as any).AudioContext||(window as any).webkitAudioContext; if(AC){actx=new AC(); const dest=actx.createMediaStreamDestination(); const master=actx.createGain(); master.gain.value=.55; const filt=actx.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=1900; master.connect(filt); filt.connect(dest); try{await actx.resume()}catch{}; const t0=actx.currentTime+.05; const mus=musicaDoAnuncio(`${title||''}|${extra?.local||''}|${extra?.preco||''}`); mus.chords.forEach((ch:any,ci:number)=>{const st=t0+ci*mus.chordDur; ch.forEach((fr:number,fi:number)=>{const o=actx.createOscillator(); o.type=fi===3?'sine':mus.chordWave; o.frequency.value=fr; const g=actx.createGain(); const pk=fi===3?.1:.07; g.gain.setValueAtTime(0,st); g.gain.linearRampToValueAtTime(pk,st+.25); g.gain.setValueAtTime(pk,st+Math.max(.3,mus.chordDur-.4)); g.gain.linearRampToValueAtTime(0,st+mus.chordDur); o.connect(g); g.connect(master); o.start(st); o.stop(st+mus.chordDur+.05); anodes.push(o)})}); mus.mel.forEach((fr:number,i:number)=>{const st=t0+i*mus.melStep; const o=actx.createOscillator(); o.type=mus.melWave; o.frequency.value=fr; const g=actx.createGain(); g.gain.setValueAtTime(0,st); g.gain.linearRampToValueAtTime(.06,st+.03); g.gain.exponentialRampToValueAtTime(.001,st+mus.melStep-.02); o.connect(g); g.connect(master); o.start(st); o.stop(st+mus.melStep+.03); anodes.push(o)}); dest.stream.getAudioTracks().forEach((tr:any)=>stream.addTrack(tr))}}catch{actx=null}
     const MR=(window as any).MediaRecorder; if(!MR||!stream)fail('este navegador nao suporta gravar video automaticamente; cole o link de um video do YouTube ou escolha um ficheiro de video')
     const rec=new MR(stream,mime?{mimeType:mime,videoBitsPerSecond:2500000}:undefined);const chunks:any[]=[]
     rec.ondataavailable=(e:any)=>{if(e.data&&e.data.size)chunks.push(e.data)}
     const done=new Promise<Blob|null>(r=>{rec.onstop=()=>r(new Blob(chunks,{type:mime||'video/webm'}))})
     rec.start(200);const iv=setInterval(draw,500);await new Promise(r=>setTimeout(r,6000));clearInterval(iv);draw();rec.stop(); try{anodes.forEach((o:any)=>{try{o.stop()}catch{}}); if(actx)actx.close()}catch{}
     const blob0=await done; if(!blob0||!blob0.size){fail('o video automatico ficou vazio neste navegador');return null} const blob:Blob=blob0
     const ext=(mime||blob.type).includes('mp4')?'mp4':'webm'
     return new File([blob],`slideshow-${Date.now()}.${ext}`,{type:(blob.type||'video/webm').split(';')[0]})
   }catch(e:any){if(e?.message)throw e;throw new Error('falha ao gerar o video automatico a partir da foto')}
  }
 async function adicionarMusicaVideo(file:File,seedText?:string):Promise<File>{
   // Mistura música de fundo sintetizada por cima do som original do vídeo, só em memória no navegador (não ocupa espaço no servidor nem no dispositivo).
   const fail=(m:string)=>{throw new Error(m)}
   const url=URL.createObjectURL(file)
   const vid=document.createElement('video');vid.src=url;vid.playsInline=true;vid.preload='auto';vid.volume=.2
   let actx:any=null;const anodes:any[]=[];let iv:any=null
   try{
     await new Promise<void>((res,rej)=>{vid.onloadedmetadata=()=>res();vid.onerror=()=>rej(new Error('não foi possível ler o vídeo'))})
     const dur=vid.duration;if(!dur||!isFinite(dur))fail('não foi possível ler a duração do vídeo')
     const vw=vid.videoWidth||1280,vh=vid.videoHeight||720;const sc=Math.min(1,1280/Math.max(1,vw));const W=Math.max(2,Math.round(vw*sc/2)*2),H=Math.max(2,Math.round(vh*sc/2)*2)
     const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');if(!ctx)fail('o navegador nao conseguiu preparar o video')
     const ctx2:CanvasRenderingContext2D=ctx as CanvasRenderingContext2D
     const draw=()=>{try{ctx2.drawImage(vid,0,0,W,H)}catch{}}
     draw()
     if(!(cv as any).captureStream)fail('este navegador nao suporta preparar o video com musica')
     const stream=(cv as any).captureStream(30) as MediaStream
     let dest:any=null
     try{const AC=(window as any).AudioContext||(window as any).webkitAudioContext;if(AC){actx=new AC();dest=actx.createMediaStreamDestination();try{await actx.resume()}catch{}
      // equalizador: 3 bandas (graves/médios/agudos) + compressor, aplicado ao som original e à música
      const eq=(input:any,out:any)=>{const b=actx.createBiquadFilter();b.type='lowshelf';b.frequency.value=200;b.gain.value=eqBass;const m=actx.createBiquadFilter();m.type='peaking';m.frequency.value=1000;m.Q.value=.9;m.gain.value=eqMid;const t=actx.createBiquadFilter();t.type='highshelf';t.frequency.value=4000;t.gain.value=eqTreble;const c=actx.createDynamicsCompressor();c.threshold.value=-18;c.ratio.value=4;c.attack.value=.01;c.release.value=.25;input.connect(b);b.connect(m);m.connect(t);t.connect(c);c.connect(out)}
      // som original do vídeo entra no stream gravado (sem sair nas colunas)
      try{const src=actx.createMediaElementSource(vid);const g0=actx.createGain();g0.gain.value=eqOrig/100;eq(src,g0)}catch{try{const vs=(vid as any).captureStream?(vid as any).captureStream():(vid as any).mozCaptureStream?.();vs?.getAudioTracks().forEach((tr:any)=>stream.addTrack(tr))}catch{}}
      // música de fundo suave por cima
      const master=actx.createGain();master.gain.value=eqMusic/100;const filt=actx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=1900;master.connect(filt);eq(filt,dest)
       const t0=actx.currentTime+.05;const mus=musicaDoAnuncio(seedText||'');let ci=0
       for(let st=t0;st<t0+dur;st+=mus.chordDur,ci++){const ch=mus.chords[ci%mus.chords.length];ch.forEach((fr:number,fi:number)=>{const o=actx.createOscillator();o.type=fi===3?'sine':mus.chordWave;o.frequency.value=fr;const g=actx.createGain();const pk=fi===3?.1:.07;g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(pk,st+.25);g.gain.setValueAtTime(pk,st+Math.max(.3,mus.chordDur-.4));g.gain.linearRampToValueAtTime(0,st+mus.chordDur);o.connect(g);g.connect(master);o.start(st);o.stop(st+mus.chordDur+.05);anodes.push(o)})}
       let mi=0
       for(let st=t0;st<t0+dur;st+=mus.melStep,mi++){const o=actx.createOscillator();o.type=mus.melWave;o.frequency.value=mus.mel[mi%mus.mel.length];const g=actx.createGain();g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.06,st+.03);g.gain.exponentialRampToValueAtTime(.001,st+mus.melStep-.02);o.connect(g);g.connect(master);o.start(st);o.stop(st+mus.melStep+.03);anodes.push(o)}
       dest.stream.getAudioTracks().forEach((tr:any)=>stream.addTrack(tr))
     }}catch{actx=null;dest=null}
     if(!actx){try{const vs=(vid as any).captureStream?(vid as any).captureStream():(vid as any).mozCaptureStream?.();vs?.getAudioTracks().forEach((tr:any)=>stream.addTrack(tr))}catch{}}
     if(!stream.getAudioTracks().length)fail('nao foi possivel preparar a musica neste navegador')
     const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm;codecs=vp9','video/webm','video/mp4'].find(m=>{try{return (window as any).MediaRecorder?.isTypeSupported?.(m)}catch{return false}})||''
     const MR=(window as any).MediaRecorder;if(!MR)fail('este navegador nao suporta gravar o video com musica')
     const rec=new MR(stream,mime?{mimeType:mime,videoBitsPerSecond:2500000}:undefined);const chunks:any[]=[]
     rec.ondataavailable=(e:any)=>{if(e.data&&e.data.size)chunks.push(e.data)}
     const done=new Promise<Blob|null>(r=>{rec.onstop=()=>r(new Blob(chunks,{type:mime||'video/webm'}))})
     rec.start(200);iv=setInterval(draw,33);draw()
     await vid.play()
     await new Promise(r=>{vid.onended=()=>r(null);setTimeout(()=>r(null),dur*1000+2000)})
     clearInterval(iv);iv=null;draw();try{vid.pause()}catch{};try{rec.stop()}catch{}
     try{anodes.forEach((o:any)=>{try{o.stop()}catch{}});if(actx)actx.close()}catch{}
     const blob0=await done;if(!blob0||!blob0.size)fail('o video com musica ficou vazio neste navegador');const blob:Blob=blob0 as Blob
     const ext=(mime||blob.type).includes('mp4')?'mp4':'webm'
     return new File([blob],`video-com-musica-${Date.now()}.${ext}`,{type:(blob.type||'video/webm').split(';')[0]})
   }finally{if(iv)clearInterval(iv);try{vid.pause();vid.removeAttribute('src');vid.load()}catch{};try{URL.revokeObjectURL(url)}catch{}}
  }
 async function uploadVideo(title:string,extra?:{local?:string;preco?:string}){
   if(!videoFile)return true
   setVideoBusy(true);let fileToSend:File=videoFile
   if(bgMusic){setVideoMsg('A preparar o vídeo com música de fundo… isto demora o tempo do vídeo. Mantenha esta página aberta.');try{fileToSend=await adicionarMusicaVideo(videoFile,`${title||''}|${extra?.local||''}|${extra?.preco||''}`)}catch{fileToSend=videoFile}}
   setVideoMsg('A enviar o vídeo para o YouTube… pode demorar alguns minutos.')
   try{const r=await fc.videos.upload(fileToSend,title||'Anúncio FácilCred',extra);videoIdRef.current=r.id;setVideo(r.id);setVideoFile(null);setVideoMsg('Vídeo publicado no YouTube.');return true}
   catch(e:any){setVideoMsg(e?.message||'Falha no envio do vídeo.');return false}
   finally{setVideoBusy(false)}
  }
 const list=ads.map((a,i)=>({...a,i})).filter(a=>filter==='Todos'||a.status===filter)
 const totalViews=ads.reduce((s,a)=>s+a.views,0),totalClicks=ads.reduce((s,a)=>s+a.clicks,0),totalFavs=ads.reduce((s,a)=>s+a.favorites,0),totalContacts=ads.reduce((s,a)=>s+a.contacts,0)
 const taxa=totalViews?Math.round(totalContacts/totalViews*1000)/10:0
 const statsValues:[string|number,string][]=[
  [ads.length,ads.filter(a=>a.status==='Activo').length+' activos'],
  [fmt(totalViews),totalClicks+' cliques'],[totalClicks,totalFavs+' favoritos'],[totalContacts,totalViews?taxa.toString().replace('.',',')+'% de contactos':'sem visualizações registadas'],
 ]
 const initials=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]?.toUpperCase()).join('')||'AS'
 const firstName=name.trim().split(/\s+/)[0]||'Abel'
 const allInteressados=ads.flatMap(a=>(a.interessados||[]).map((it:any)=>({...it,imovel:a.title})))
 const payLabel=(k:string)=>({proprietario:'Proprietário',agente:'Agente',imobiliaria:'Imobiliária',premium:'Premium',destaque7:'Destaque 7 dias',destaque30:'Destaque 30 dias',gratuito:'Gratuito'} as any)[k]||k
 const payStatus=(s:string)=>s==='paid'||s==='active'?'Confirmado':s==='failed'?'Falhou':'Pendente'
 const payDate=(p:any)=>{const d=new Date(p.paid_at||p.created_at);return isNaN(d.getTime())?'':d.toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'})}
 async function removeAd(){if(!ad)return;const id=ad.id,origin=ad.origin,col=(ad as any).col||'';setAds(ads.filter((_,i)=>i!==sel));shut();if(origin==='me'&&id){try{if(col==='gestao')await fc.me.apagarGestao(id,(ad as any).revision);else if(col)await fc.data.remove(col,id,(ad as any).revision);else await fc.data.remove('imoveis',id)}catch{try{await fc.data.remove('propostas',id)}catch{try{await fc.me.apagarGestao(id)}catch{}}}}} 
 return <div className="panel-exact" role="dialog" aria-modal="true" aria-label="Minha conta">
  <button type="button" className="panel-exact-close" aria-label="Fechar" onClick={close}><X/></button>
  <header><div className="bar">
   <button type="button" className="brand" onClick={()=>setTab(0)}><House size={39} strokeWidth={2.5}/><span>Fácilcred<small>Imobiliários</small></span></button>
   <nav>{icons.map((Icon,i)=><button key={i} type="button" className={tab===i?'on':''} onClick={()=>setTab(i)}><Icon/>{tabs[i]}</button>)}</nav>
   <div className="account">
    <button type="button" aria-label="Notificações" className={seen&&!notifNaoLidas?'':'dot'} onClick={async()=>{setSeen(true);open('Notificações');if(notifNaoLidas){setNotifNaoLidas(0);setNotifs(ns=>ns.map(n=>({...n,read_at:new Date().toISOString()})));try{await fc.notifications.markRead()}catch{}}}}><Bell size={21}/>{notifNaoLidas>0&&<b>{notifNaoLidas}</b>}</button>
    <button type="button" aria-label="Minha conta" onClick={()=>open('Minha conta')}><b>{initials}</b><span>{name}<small>Plano gratuito</small></span><ChevronDown size={16}/></button>
   </div>
  </div></header>
  <main>
   {tab===0?<>
    <section><h1>Olá, {firstName}!</h1><p>Acompanhe o desempenho dos seus anúncios.</p><button type="button" className="primary" onClick={()=>openForm()}><Plus/>Adicionar imóvel</button></section>
    <div className="stats">{statIcons.map((Icon,i)=>{const c=chartColors[i];return <article key={i}><div><i style={{background:c+'17',color:c}}><Icon size={20}/></i>{statLabels[i]}</div><strong>{statsValues[i][0]}</strong><small>{i>0&&<><ArrowUpRight size={15}/>{statsValues[i][1]} </>}{i===0&&statsValues[0][1]}</small><svg className="chart" viewBox="0 0 105 44" aria-hidden="true"><defs><linearGradient id={'c'+i} x2="0" y2="1"><stop stopColor={c} stopOpacity=".24"/><stop offset="1" stopColor={c} stopOpacity="0"/></linearGradient></defs><polygon points={'0,44 '+chartLines[i]+' 104,44'} fill={'url(#c'+i+')'}/><polyline points={chartLines[i]} stroke={c} strokeWidth="2.3" strokeLinejoin="round" fill="none"/></svg></article>})}</div>
   </>:<div className="heading"><h1>{tabs[tab]}</h1>{tab===1&&<button type="button" className="primary" onClick={()=>openForm()}><Plus/>Adicionar imóvel</button>}</div>}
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
     {!loaded&&<p className="entry">A carregar os seus anúncios…</p>}
     {loaded&&!list.length&&<p className="entry">Nenhum anúncio neste estado.</p>}
    </>:tab===2?<>
     <h2 className="top">Próximas visitas</h2>
     {allInteressados.length?allInteressados.slice(0,10).map((it:any,i:number)=><div className="entry" key={i}><CalendarDays/>{it.quando?new Date(it.quando).toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'}):''} · {it.nome||'Interessado'}<b>{it.imovel}</b></div>):<p className="entry">Sem visitas agendadas.</p>}
    </>:<>
     <h2 className="top">Histórico de pagamentos</h2>
     {payments.length?payments.map((p:any,i:number)=>{const s=payStatus(p.status);return <div className="entry" key={p.id||i}><span>{payDate(p)} </span><b>{payLabel(p.plan_key)} · {fmt(Number(p.amount||0))} MT</b><span className={'badge '+(s==='Confirmado'?'green':s==='Falhou'?'red':'')}>{s}</span>{s==='Confirmado'&&p.id&&<a className="secondary fc-fatura-btn" href={fc.payments.faturaUrl(p.id)} download>Baixar fatura proforma (PDF)</a>}</div>}):<p className="entry">Sem pagamentos registados.</p>}
    </>}
   </div>
   <footer>Meus anúncios no site público{tab===0?' · Todos os anúncios publicados são seus':''}</footer>
  </main>
  {modal&&<div className="panel-exact-backdrop" onClick={shut}><dialog ref={dlg} open onClick={e=>e.stopPropagation()}>
   <div className="heading"><h2>{modal}</h2><button type="button" aria-label="Fechar" onClick={shut}><X/></button></div>
   {modal==='Minha conta'?<p>{name} · Plano gratuito<br/>{email}</p>
   :modal==='Notificações'?<div>{notifs.length?notifs.map((n:any,i:number)=><p key={n.id||i}><b>{n.title}</b>{n.body?<> — {n.body}</>:null}<br/><small>{n.created_at?new Date(n.created_at).toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'}):''}</small></p>):<p>Sem notificações.</p>}{allInteressados.length?<p>Novo interessado: {allInteressados[0].nome||''} — {allInteressados[0].imovel}</p>:null}</div>
   :modal==='Gerir anúncio'&&ad?<>
    <h3>{ad.title}</h3><p>{ad.place} · {ad.status}{ad.interessados?.length?` · ${ad.interessados.length} interessados`:''}</p>
    <button type="button" className="primary" onClick={()=>openForm(sel)}>Editar imóvel</button>
    {ad.status!=='Em revisão'&&<button type="button" className="secondary" onClick={async ()=>{const novoStatus=ad.status==='Activo'?'Pausado':'Activo';setAds(ads.map((a,i)=>i===sel?{...a,status:novoStatus}:a));shut();const c=(ad as any).col||'';if(ad.origin==='me'&&ad.id){try{let cur:any=null;try{cur=JSON.parse(JSON.stringify(ad))}catch{};if(c==='gestao'){await fc.data.update('gestao',ad.id,{tipo:'Imóveis',nome:ad.title,detalhes:ad.place,valor:Number(String(ad.price).replace(/[^0-9]/g,''))||0,estado:novoStatus==='Pausado'?'Pausado':'Disponível',foto:ad.img||'',video:ad.video||''})}else if(c)await fc.data.update(c,ad.id,{estado:novoStatus==='Pausado'?'Pausado':'Disponível'});else await fc.data.update('imoveis',ad.id,{estado:novoStatus==='Pausado'?'Pausado':'Disponível'})}catch{}}}}>{ad.status==='Activo'?'Pausar anúncio':'Reativar anúncio'}</button>}
    <button type="button" className="secondary" onClick={removeAd}>Apagar anúncio</button>
   </>:<form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const n:Ad={id:ad?.id,origin:ad?.origin,views:ad?.views??0,clicks:ad?.clicks??0,favorites:ad?.favorites??0,contacts:ad?.contacts??0,img:photo||ad?.img||'',video:(videoIdRef.current||video.trim()),title:String(f.get('title')).trim(),place:String(f.get('place')).trim(),price:fmt(Number(f.get('price'))),rent:f.get('type')==='Arrendamento',status:'Em revisão',interessados:ad?.interessados};if(!ad){try{await fc.data.create('propostas',{titulo:n.title,local:n.place,preco:Number(f.get('price')),modo:n.rent?'Aluguel':'Venda',estado:'pendente',foto:n.img||undefined,video:ytId(n.video)||undefined})}catch{}}else if(ad.origin==='me'&&ad.id){try{const c=(ad as any).col||'';if(c==='gestao')await fc.data.update('gestao',ad.id,{tipo:'Imóveis',nome:n.title,detalhes:n.place,valor:Number(f.get('price')),estado:ad.status==='Pausado'?'Pausado':'Disponível',foto:n.img||undefined,video:ytId(n.video)||undefined});else if(c)await fc.data.update(c,ad.id,{titulo:n.title,local:n.place,preco:Number(f.get('price')),modo:n.rent?'Aluguel':'Venda',foto:n.img||undefined,video:ytId(n.video)||undefined});else await fc.data.update('imoveis',ad.id,{titulo:n.title,local:n.place,preco:Number(f.get('price')),modo:n.rent?'Aluguel':'Venda',foto:n.img||undefined,video:ytId(n.video)||undefined})}catch{}}setAds(ad?ads.map((a,i)=>i===sel?n:a):[n,...ads]);setFilter('Todos');setTab(1);shut()}}>
    <label>Título<input required pattern=".*\S.*" name="title" defaultValue={ad?.title}/></label>
    <label>Localização<input required pattern=".*\S.*" name="place" defaultValue={ad?.place}/></label>
    <label>Preço em MT<input required min="1" type="number" name="price" defaultValue={ad?.price.replaceAll(' ','')}/></label>
    <label>Finalidade<select name="type" defaultValue={ad?.rent?'Arrendamento':'Venda'}><option>Venda</option><option>Arrendamento</option></select></label>
    <PhotoPicker label="Foto do imóvel" value={photo} onChange={setPhoto}/>
    <label>Vídeo do anúncio (opcional)
     <button type="button" className="secondary" disabled={videoBusy} onClick={()=>videoRef.current?.click()}><Clapperboard size={18}/> {videoFile?videoFile.name:'Escolher vídeo do dispositivo'}</button>
     <input ref={videoRef} type="file" accept="video/*" hidden onChange={e=>{const f=e.target.files?.[0]||null;setVideoFile(f);setVideoMsg(f?'Vídeo pronto: será enviado para o YouTube ao guardar.':'');e.target.value=''}}/>
     <small style={{display:'flex',gap:8,alignItems:'flex-start',cursor:'pointer'}} onClick={e=>{e.preventDefault();setBgMusic(v=>!v)}}><input type="checkbox" checked={bgMusic} onChange={e=>setBgMusic(e.target.checked)} style={{marginTop:2}}/>Adicionar música de fundo ao vídeo (música própria de cada anúncio, gerada pelo sistema; o som original continua por baixo)</small>
     {bgMusic&&<div style={{display:'flex',flexDirection:'column',gap:2,padding:'2px 0 4px'}}>
      <small role="button" style={{cursor:'pointer',fontWeight:600}} onClick={e=>{e.preventDefault();setEqShow(v=>!v)}}>{eqShow?'▾':'▸'} Equalizador da música {eqShow?'':'— ajustar volumes e graves/médios/agudos'}</small>
      {eqShow&&<>
       <small style={{display:'flex',alignItems:'center',gap:8}}><span style={{minWidth:118}}>Música de fundo</span><input type="range" min="0" max="100" value={eqMusic} onChange={e=>setEqMusic(Number(e.target.value))} style={{flex:1}}/><b>{eqMusic}%</b></small>
       <small style={{display:'flex',alignItems:'center',gap:8}}><span style={{minWidth:118}}>Som original</span><input type="range" min="0" max="100" value={eqOrig} onChange={e=>setEqOrig(Number(e.target.value))} style={{flex:1}}/><b>{eqOrig}%</b></small>
       <small style={{display:'flex',alignItems:'center',gap:8}}><span style={{minWidth:118}}>Graves</span><input type="range" min="-12" max="12" value={eqBass} onChange={e=>setEqBass(Number(e.target.value))} style={{flex:1}}/><b>{eqBass>0?'+':''}{eqBass} dB</b></small>
       <small style={{display:'flex',alignItems:'center',gap:8}}><span style={{minWidth:118}}>Médios</span><input type="range" min="-12" max="12" value={eqMid} onChange={e=>setEqMid(Number(e.target.value))} style={{flex:1}}/><b>{eqMid>0?'+':''}{eqMid} dB</b></small>
       <small style={{display:'flex',alignItems:'center',gap:8}}><span style={{minWidth:118}}>Agudos</span><input type="range" min="-12" max="12" value={eqTreble} onChange={e=>setEqTreble(Number(e.target.value))} style={{flex:1}}/><b>{eqTreble>0?'+':''}{eqTreble} dB</b></small>
       <small style={{display:'flex',gap:8,alignItems:'center'}}><span>Pré-definições:</span><button type="button" className="secondary" onClick={e=>{e.preventDefault();setEqMusic(50);setEqOrig(35);setEqBass(0);setEqMid(0);setEqTreble(0)}}>Equilibrado</button><button type="button" className="secondary" onClick={e=>{e.preventDefault();setEqMusic(65);setEqOrig(15);setEqBass(2);setEqMid(0);setEqTreble(-2)}}>Só música</button><button type="button" className="secondary" onClick={e=>{e.preventDefault();setEqMusic(25);setEqOrig(60);setEqBass(0);setEqMid(2);setEqTreble(0)}}>Voz original</button><button type="button" className="secondary" onClick={e=>{e.preventDefault();setEqMusic(50);setEqOrig(0);setEqBass(0);setEqMid(0);setEqTreble(0)}}>Sem som original</button></small>
      </>}
     </div>}
     {videoMsg&&<small role="status">{videoMsg}</small>}
     <small>Ou cole o link de um vídeo já publicado no YouTube:</small>
     <input type="url" inputMode="url" name="video" placeholder="https://youtube.com/watch?v=…" value={video} onChange={e=>setVideo(e.target.value)}/>
     <small>O vídeo fica alojado no YouTube e aparece no anúncio, sem ocupar espaço no site. Se não escolher vídeo mas tiver foto, o sistema gera automaticamente um vídeo slideshow com música a partir da foto e publica-o no YouTube ao guardar (sem ocupar espaço no servidor). Se enviar um vídeo do dispositivo com a caixa de música marcada, o sistema mistura a música de fundo no vídeo antes de o publicar (demora o tempo do vídeo; não ocupa espaço no servidor).</small>
    </label>
    <button type="button" className="primary" disabled={videoBusy} onClick={async e=>{const form=(e.currentTarget as HTMLElement).closest('form');if(!form)return;const fd=new FormData(form);const titulo=String(fd.get('title')||''),extra={local:String(fd.get('place')||''),preco:String(fd.get('price')||'')};let ok=true;if(!videoFile&&!video.trim()&&(photo||'').trim()){setVideoBusy(true);setVideoMsg('Sem vídeo: a gerar vídeo automático a partir da foto e a enviar para o YouTube… pode demorar alguns segundos.');try{const sl=await gerarSlideshow(titulo,extra);if(!sl)throw new Error('sem foto valida para gerar o video');const r=await fc.videos.upload(sl,titulo||'Anúncio FácilCred',extra);videoIdRef.current=r.id;setVideo(r.id);setVideoMsg('Vídeo automático (slideshow da foto) publicado no YouTube.')}catch(e:any){ok=false;setVideoMsg('Não foi possível publicar o vídeo automático: '+((e as any)?.message||'erro desconhecido')+'. Verifique a foto/ligação e tente novamente, ou cole o link de um vídeo do YouTube.')}finally{setVideoBusy(false)}}else{ok=await uploadVideo(titulo,extra)}if(ok)form.requestSubmit()}}>{videoBusy?'A enviar vídeo…':ad?'Guardar alterações':'Enviar para revisão'}</button>
   </form>}
   <footer>{name} · {email}</footer>
  </dialog></div>}
 </div>
}
