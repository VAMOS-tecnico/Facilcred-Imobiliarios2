// Cliente FácilCred próprio (substitui window.arpoflow). Mesma forma de uso:
// data.list/create/update/remove, auth.*, forms.submit, reservations.slots/book.
async function req(path: string, init: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(init.headers || {}) }, ...init });
  const data: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error || 'Pedido falhou. Tente novamente.');
  return data;
}
const post = (path: string, body: any) => req(path, { method: 'POST', body: JSON.stringify(body) });
export const fc = {
  auth: {
    session: () => req('/api/auth/session'),
    login: (email: string, password: string) => post('/api/auth/login', { email, password }),
    register: (email: string, password: string, name?: string) => post('/api/auth/register', { email, password, name }),
    logout: () => post('/api/auth/logout', {}),
    forgot: (email: string) => post('/api/auth/forgot', { email }),
    reset: (email: string, code: string, password: string) => post('/api/auth/reset', { email, code, password }),
  },
  data: {
    list: (name: string, o: any = {}) => req(`/api/data/${encodeURIComponent(name)}?limit=${o.limit ?? 50}&offset=${o.offset ?? 0}`),
    create: (name: string, data: any) => post(`/api/data/${encodeURIComponent(name)}`, { data }),
    update: (name: string, id: string, data: any, o: any = {}) => req(`/api/data/${encodeURIComponent(name)}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ data, expectedRevision: o.expectedRevision }) }),
    remove: (name: string, id: string, revision?: number) => req(`/api/data/${encodeURIComponent(name)}/${encodeURIComponent(id)}${revision != null ? `?revision=${revision}` : ''}`, { method: 'DELETE' }),
  },
  events: { track: (collection: string, recordId: string, type: string, titulo?: string) => post('/api/events', { collection, recordId, type, titulo }) },
  me: { apagarGestao: (id: string, revision?: number) => req(`/api/data/gestao/${encodeURIComponent(id)}${revision != null ? `?revision=${revision}` : ''}`, { method: 'DELETE' }), imoveis: () => req('/api/me/imoveis'), favoritos: () => req('/api/me/favoritos'), guardarFavoritos: (favoritos: any[]) => req('/api/me/favoritos', { method: 'PUT', body: JSON.stringify({ favoritos }) }) },
  videos: { upload: async (file: File, title: string, extra?: { local?: string; preco?: string }) => { const f = new FormData(); f.append('video', file); f.append('title', title); if (extra?.local) f.append('local', extra.local); if (extra?.preco) f.append('preco', extra.preco); const r = await fetch('/api/videos/upload', { method: 'POST', credentials: 'same-origin', body: f }); const d: any = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d?.error || 'Falha no envio do vídeo.'); return d; } },
  payments: { checkout: (plan: string, method: string) => post('/api/payments/checkout', { plan, method }), mine: () => req('/api/me/pagamentos'), faturaUrl: (id: string) => `/api/me/pagamentos/${encodeURIComponent(id)}/fatura` },
  notifications: { mine: () => req('/api/me/notificacoes'), markRead: () => post('/api/me/notificacoes', {}) },
  forms: { submit: (name: string, values: any) => post(`/api/forms/${encodeURIComponent(name)}`, values) },
  reservations: {
    slots: (name: string) => req(`/api/reservations/${encodeURIComponent(name)}/slots`),
    book: (name: string, slotId: string) => post(`/api/reservations/${encodeURIComponent(name)}/book`, { slotId }),
  },
  files: {
    // Fotos via link/caminho da biblioteca; upload direto não é usado nestes projetos.
    upload: async (_name: string, _file: File) => { throw new Error('Use o link da foto ou um caminho da biblioteca.'); },
    list: async () => ({ files: [] }),
  },
};
export default fc;
