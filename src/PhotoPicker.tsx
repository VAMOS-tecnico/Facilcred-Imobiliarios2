import {useRef,useState} from 'react'
import {Camera,FolderOpen,Link2,X,RotateCcw} from 'lucide-react'

// Seletor de foto com 3 vias: link (URL), ficheiros do dispositivo ou câmara.
// A foto escolhida é reduzida no browser e guardada como data URL (JPEG ~1200px),
// para poder ser guardada na base e mostrada no site público sem servidor de ficheiros.
const FALLBACK = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=70'

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const max = 1200
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Não foi possível processar a foto.')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      } catch (e) { URL.revokeObjectURL(url); reject(e) }
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler esta foto.')) }
    img.src = url
  })
}

export function PhotoPicker({label, value, onChange}: {label: string, value: string, onChange: (v: string) => void}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const camRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [busy, setBusy] = useState(false)

  async function pick(file?: File) {
    if (!file) return
    setBusy(true)
    try { onChange(await fileToDataUrl(file)) }
    catch { alert('Não foi possível usar esta foto. Tente outra imagem (JPG/PNG).') }
    finally { setBusy(false) }
  }
  async function openCamera() {
    setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}, audio: false})
      streamRef.current = stream
      setCameraOpen(true)
      requestAnimationFrame(() => { if (videoRef.current) videoRef.current.srcObject = stream })
    } catch {
      // Sem permissão/câmara: no telemóvel o input capture abre a câmara do sistema.
      setCameraError('Não foi possível abrir a câmara aqui. Use “Tirar foto” ou escolha dos ficheiros.')
      camRef.current?.click()
    }
  }
  function closeCamera() {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCameraOpen(false)
  }
  function shoot() {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth; canvas.height = v.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(v, 0, 0)
    onChange(canvas.toDataURL('image/jpeg', 0.85))
    closeCamera()
  }

  const preview = value && value !== FALLBACK ? value : ''

  return <fieldset className="photo-picker">
    <legend>{label}</legend>
    {preview
      ? <div className="photo-preview">
          <img src={preview} alt={'Pré-visualização de ' + label} />
          <div className="rowtools">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy}><RotateCcw size={16}/> Trocar foto</button>
            <button type="button" onClick={() => onChange('')} disabled={busy}><X size={16}/> Remover</button>
          </div>
        </div>
      : <div className="photo-actions">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy}><FolderOpen size={18}/> Escolher dos ficheiros</button>
          <button type="button" onClick={openCamera} disabled={busy}><Camera size={18}/> Tirar foto</button>
        </div>}
    <label className="photo-link"><Link2 size={16}/> Ou colar link da foto
      <input type="url" inputMode="url" placeholder="https://… (opcional)" value={preview.startsWith('data:') ? '' : preview} onChange={e => onChange(e.target.value.trim())} />
    </label>
    {cameraError && <small role="alert">{cameraError}</small>}
    {busy && <small>A processar foto…</small>}
    <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} />
    <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} />
    {cameraOpen && <div className="camera-box" role="dialog" aria-label="Tirar foto">
      <video ref={videoRef} autoPlay playsInline muted />
      <div className="rowtools">
        <button type="button" className="primary" onClick={shoot}><Camera size={18}/> Tirar foto</button>
        <button type="button" onClick={closeCamera}><X size={16}/> Cancelar</button>
      </div>
    </div>}
  </fieldset>
}
