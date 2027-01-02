import handler from '@tanstack/react-start/server-entry';

// Backend próprio FácilCred (D1). Substitui o runtime ArpoFlow (window.arpoflow / binding ARPOFLOW),
// que só existia na plataforma ArpoFlow e não no workers.dev direto.
// Rotas /api/* servidas aqui; todo o resto vai para o TanStack Start.
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 60000, hash: 'SHA-256' }, key, 256);
  return b64(bits);
}
const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const err = (m, s = 400) => json({ error: m }, s);
// ---- Fatura proforma (PDF gerado no servidor, sem bibliotecas) ----
const FC_EMPRESA = 'FACILCRED IMOBILIARIOS, SU, LDA';
const FC_MORADA = 'Bairro da Liberdade, Chimoio, Provincia de Manica, Mocambique';
const FC_EMAIL = 'facilcred.servicosimobiliarios@gmail.com';
const FC_NUIT = '401947639';
const fcMetodo = (m) => ({ mpesa: 'M-Pesa', emola: 'e-Mola', mkesh: 'mKesh' }[String(m || '').toLowerCase()] || String(m || '-'));
function pdfBytes(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
function pdfEsc(s) { return String(s ?? '').replace(/—/g, '-').replace(/·/g, '.').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').split('').map((c) => c.charCodeAt(0) > 255 ? '?' : c).join(''); }
function faturaProformaPdf(pag, clienteNome) {
  const numero = 'FP-' + String(pag.reference || pag.id || '').toUpperCase();
  const dataEmissao = new Date(pag.paid_at || pag.created_at || Date.now());
  const validade = new Date(dataEmissao.getTime() + 30 * 864e5);
  const fmtData = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const valor = `${Number(pag.amount || 0).toLocaleString('en-US').replaceAll(',', ' ')} MT`;
  const linhas = [
    [22, FC_EMPRESA, 1], [16, FC_MORADA, 0], [16, 'NUIT: ' + FC_NUIT, 0], [16, 'Email: ' + FC_EMAIL, 0], [16, 'Site: app-arpoflow.accurate-breath.workers.dev', 0],
    [26, 'FATURA PROFORMA', 1], [16, 'Documento proforma - nao substitui fatura fiscal/recibo.', 0],
    [16, 'Numero: ' + numero, 0], [16, 'Data de emissao: ' + fmtData(dataEmissao), 0], [16, 'Validade: ' + fmtData(validade), 0],
    [26, 'Cliente', 1], [16, 'Nome: ' + (clienteNome || pag.email || '-'), 0], [16, 'Email: ' + (pag.email || '-'), 0],
    [26, 'Servico', 1], [16, 'Plano: ' + (pag.plan_label || pag.plan_key || '-'), 0], [16, 'Metodo de pagamento: ' + fcMetodo(pag.method), 0],
    [16, 'Referencia: ' + (pag.reference || '-'), 0], [16, 'Referencia PaySuite: ' + (pag.paysuite_id || '-'), 0],
    [26, 'Valor total: ' + valor, 1], [16, 'Estado: Pago (' + fmtData(dataEmissao) + ')', 0],
    [26, 'Notas', 1],
    [16, 'Esta fatura proforma confirma o pagamento do plano acima.', 0],
    [16, 'O plano e ativado automaticamente apos a confirmacao do pagamento.', 0],
    [16, 'Guarde este documento como comprovativo da sua compra.', 0],
  ];
  let y = 800; let content = '';
  for (const [sz, texto, bold] of linhas) { y -= sz === 26 ? 34 : 24; content += `BT /${bold ? 'F2' : 'F1'} ${sz} Tf 50 ${y} Td (${pdfEsc(texto)}) Tj ET\n`; }
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((obj, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdfBytes(pdf);
}
function b64Bytes(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }
async function fcNotificar(env, email, type, title, body, link) {
  try { await env.DB.prepare(`INSERT INTO fc_notifications (id,email,type,title,body,link,created_at) VALUES (?,?,?,?,?,?,?)`).bind(crypto.randomUUID(), email, type, title, body || '', link || null, new Date().toISOString()).run(); } catch {}
}
async function ensure(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_users (email TEXT PRIMARY KEY, pass TEXT NOT NULL, salt TEXT NOT NULL, name TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_sessions (token TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_records (collection TEXT NOT NULL, id TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL, owner_email TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (collection, id))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_resets (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_events (id TEXT PRIMARY KEY, collection TEXT NOT NULL, record_id TEXT NOT NULL, type TEXT NOT NULL, actor_email TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS fc_events_idx ON fc_events (collection, record_id, created_at)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_hits (ip TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (ip, kind, ts))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_favorites (email TEXT NOT NULL, record_id TEXT NOT NULL, titulo TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, PRIMARY KEY (email, record_id))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_payments (id TEXT PRIMARY KEY, email TEXT NOT NULL, plan_key TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT NOT NULL DEFAULT 'mpesa', status TEXT NOT NULL DEFAULT 'pending', paysuite_id TEXT, reference TEXT NOT NULL UNIQUE, checkout_url TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, paid_at TEXT)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS fc_payments_email_idx ON fc_payments (email, created_at)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_subscriptions (email TEXT PRIMARY KEY, plan_key TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', current_period_end TEXT, updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fc_notifications (id TEXT PRIMARY KEY, email TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'info', title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', link TEXT, read_at TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS fc_notifications_email_idx ON fc_notifications (email, created_at)`),
  ]);
}
function cookieToken(req) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(/fc_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
async function currentUser(req, env) {
  const t = cookieToken(req);
  if (!t || !env.DB) return null;
  const s = await env.DB.prepare(`SELECT email FROM fc_sessions WHERE token=? AND expires_at>?`).bind(t, Date.now()).first();
  if (!s) return null;
  const u = await env.DB.prepare(`SELECT email, name FROM fc_users WHERE email=?`).bind(s.email).first();
  return u ? { id: u.email, email: u.email, name: u.name || u.email.split('@')[0] } : null;
}
const sessionCookie = (t) => `fc_session=${encodeURIComponent(t)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`;
async function newSession(env, email) {
  const t = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO fc_sessions (token,email,expires_at) VALUES (?,?,?)`).bind(t, email, Date.now() + 30 * 864e5).run();
  return t;
}
const isAdmin = (env, user) => !!user && !!env.ADMIN_EMAIL && user.email.toLowerCase() === String(env.ADMIN_EMAIL).toLowerCase();
const row2rec = (r) => ({ id: r.id, revision: r.revision, data: JSON.parse(r.data), createdAt: r.created_at, updatedAt: r.updated_at });
// Chave estável do imóvel para contadores: prefere o id do registo do cliente (proposta/imovel
// com o mesmo título); senão usa o título, que é a ligação com os imóveis publicados pelo Painel.
const eventKey = (recordId, titulo) => titulo ? 'titulo:' + titulo : recordId;
async function logEvent(env, collection, recordId, type, actor) {
  try { await env.DB.prepare(`INSERT INTO fc_events (id,collection,record_id,type,actor_email,created_at) VALUES (?,?,?,?,?,?)`).bind(crypto.randomUUID(), collection, recordId, type, actor || null, new Date().toISOString()).run(); } catch {}
}
// ---- Anti-spam (servidor, sem chaves externas) ----
// Limite por IP/janela + honeypot + tempo mínimo de preenchimento.
// O honeypot (campo "empresa_hp") só é preenchido por robôs; o tempo mínimo apanha envios instantâneos.
function clientIp(req) {
  const h = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '';
  return String(h).split(',')[0].trim().slice(0, 64) || 'desconhecido';
}
async function rateLimit(env, req, kind, max, windowMs) {
  try {
    const ip = clientIp(req), now = Date.now();
    await env.DB.prepare(`DELETE FROM fc_hits WHERE ts<?`).bind(now - windowMs).run();
    const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM fc_hits WHERE ip=? AND kind=? AND ts>?`).bind(ip, kind, now - windowMs).first();
    if ((row?.n || 0) >= max) return false;
    await env.DB.prepare(`INSERT INTO fc_hits (ip,kind,ts) VALUES (?,?,?)`).bind(ip, kind, now).run();
    return true;
  } catch { return true; } // se a tabela falhar, não bloqueia o utilizador legítimo
}
function isSpam(body) {
  if (body.empresa_hp) return true; // honeypot preenchido = robô
  const t = Number(body.tempo_ms || 0);
  if (t && t < 1500) return true; // enviado em menos de 1,5s = robô
  return false;
}
async function canRead(env, user, col) {
  if (col === 'imoveis' || col === 'anuncios') return true; // catálogo público + serviços públicos
  if (isAdmin(env, user)) return true;
  if (col === 'propostas' || col === 'visitas' || col === 'candidaturas') return !!user;
  return false;
}
async function canWrite(env, user, col) {
  if (isAdmin(env, user)) return true;
  if ((col === 'propostas' || col === 'anuncios' || col === 'candidaturas' || col === 'gestao' || col === 'imoveis') && user) return true;
  return false;
}

const PAINEL_URL = 'https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev';
const ABEL_EMAIL = 'agenciaabelastbusiness@gmail.com';
async function painelGestao(env, acao, payload) {
  // Encaminha apagar/atualizar de um anúncio do Abel para o Painel (onde vivem os de demonstração).
  // Autenticação: SYNC_KEY se existir; senão login admin do servidor (ADMIN_EMAIL/SYNC_PASS).
  try {
    const hdrs = { 'content-type': 'application/json', ...(env.SYNC_KEY ? { 'x-fc-sync-key': env.SYNC_KEY } : {}) };
    let rr = await fetch(`${PAINEL_URL}/api/public/${acao}`, { method: 'POST', headers: hdrs, body: JSON.stringify(payload) });
    if (!rr.ok && env.ADMIN_EMAIL && env.SYNC_PASS) {
      const lr = await fetch(`${PAINEL_URL}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.SYNC_PASS }) });
      const sc = lr.headers.get('set-cookie') || '';
      const mm = sc.match(/fc_session=[^;]+/);
      if (mm) rr = await fetch(`${PAINEL_URL}/api/public/${acao}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: mm[0] }, body: JSON.stringify(payload) });
    }
    return rr.ok;
  } catch { return false; }
}
async function api(req, env, url) {
  if (!env.DB) return err('Base de dados não configurada (binding DB em falta).', 503);
  await ensure(env.DB);
  const p = url.pathname;
  const method = req.method;
  // CORS para o feed público lido pelo marketplace
  if (method === 'OPTIONS' && p.startsWith('/api/public/'))
    return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,OPTIONS', 'access-control-allow-headers': 'content-type' } });
  if (p === '/api/health') return json({ ok: true, db: true });
  const user = await currentUser(req, env);
  // ---- Upload de vídeo do cliente -> YouTube (canal FácilCred) ----
  // O ficheiro nunca fica guardado no nosso servidor: é reencaminhado para o
  // YouTube com o token do canal e só o ID do vídeo é devolvido/guardado.
  if (p === '/api/videos/upload' && method === 'POST') {
    if (!user) return err('Entre na sua conta para publicar vídeos.', 401);
    const ctype = req.headers.get('content-type') || '';
    if (!ctype.includes('multipart/form-data')) return err('Formato inválido. Escolha o ficheiro de vídeo no formulário.', 400);
    let form;
    try { form = await req.formData(); } catch { return err('Não foi possível ler o ficheiro de vídeo.', 400); }
    const file = form.get('video');
    if (!file || typeof file === 'string') return err('Nenhum vídeo selecionado.', 400);
    if (!String(file.type || '').startsWith('video/')) return err('O ficheiro escolhido não é um vídeo.', 400);
    if (Number(file.size || 0) > 200 * 1024 * 1024) return err('Vídeo demasiado grande (máx. 200 MB).', 413);
    if (!env.YOUTUBE_CHANNEL_ID || (!env.YOUTUBE_ACCESS_TOKEN && !(env.YOUTUBE_CLIENT_ID && env.YOUTUBE_CLIENT_SECRET && env.YOUTUBE_REFRESH_TOKEN))) return err('O canal de YouTube ainda não está ligado. Publique o vídeo no YouTube e cole o link no campo abaixo.', 503);
    const title = String(form.get('title') || 'Anúncio FácilCred').slice(0, 100);
    const local = String(form.get('local') || '').slice(0, 120);
    const preco = String(form.get('preco') || '').slice(0, 40);
    const descParts = ['Vídeo de anúncio publicado na FácilCred Imobiliários.'];
    if (local) descParts.push('Local: ' + local);
    if (preco) descParts.push('Preço: ' + preco + ' MT');
    descParts.push('Veja o anúncio completo, fotos e contactos em: https://app-arpoflow.accurate-breath.workers.dev/');
    descParts.push('Imóveis para comprar e arrendar em Moçambique: casas, apartamentos e terrenos em Maputo, Matola, Beira, Nampula, Tete e Pemba.');
    const metadata = { snippet: { title, description: descParts.join('\n'), categoryId: '26', tags: ['FácilCred Imobiliários', 'imóveis Moçambique', 'comprar casa', 'arrendar', 'Maputo', local].filter(Boolean) }, status: { privacyStatus: 'public', selfDeclaredMadeForKids: false } };
    let accessToken = env.YOUTUBE_ACCESS_TOKEN || '';
    if (env.YOUTUBE_CLIENT_ID && env.YOUTUBE_CLIENT_SECRET && env.YOUTUBE_REFRESH_TOKEN) {
      try {
        const tok = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.YOUTUBE_CLIENT_ID, client_secret: env.YOUTUBE_CLIENT_SECRET, refresh_token: env.YOUTUBE_REFRESH_TOKEN, grant_type: 'refresh_token' }) });
        const tj = await tok.json().catch(() => ({}));
        if (tj.access_token) accessToken = tj.access_token;
      } catch {}
    }
    if (!accessToken) return err('O canal de YouTube ainda não está ligado. Publique o vídeo no YouTube e cole o link no campo abaixo.', 503);
    const ytMsg = (o) => String(o?.error?.message || o?.error?.errors?.[0]?.message || '').slice(0, 160);
    const upType = (String(file.type || 'video/mp4').split(';')[0].trim() || 'video/mp4');
    let init;
    try { init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST', headers: { Authorization: 'Bearer ' + accessToken, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': upType, 'x-upload-content-length': String(file.size || 0) }, body: JSON.stringify(metadata) }); }
    catch { return err('Falha de ligação ao YouTube. Tente novamente.', 502); }
    const uploadUrl = init.headers.get('location') || '';
    if (!init.ok || !uploadUrl) { const eo = await init.json().catch(() => ({})); return err('O YouTube não aceitou o vídeo' + (ytMsg(eo) ? ': ' + ytMsg(eo) : ' (HTTP ' + init.status + '). Verifique o ficheiro e tente novamente.'), 502); }
    let res;
    try { res = await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': upType }, body: file }); }
    catch { return err('Falha de ligação ao YouTube. Tente novamente.', 502); }
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.id) return err('O YouTube não aceitou o vídeo' + (ytMsg(out) ? ': ' + ytMsg(out) : ' (HTTP ' + res.status + '). Verifique o ficheiro e tente novamente.'), 502);
    return json({ id: out.id, url: 'https://youtu.be/' + out.id });
  }
  const rawBody = method === 'POST' || method === 'PUT' ? await req.text().catch(() => '') : '';
  let body = {}; try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { body = {}; }
  // ---- Auth própria: e-mail + palavra-passe ----
  if (p === '/api/auth/register') {
    if (isSpam(body)) return err('Pedido recusado.', 400);
    if (!(await rateLimit(env, req, 'register', 10, 60 * 60 * 1000))) return err('Demasiadas tentativas. Aguarde e tente novamente.', 429);
    const email = String(body.email || '').trim().toLowerCase(), pass = String(body.password || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('E-mail inválido.');
    if (pass.length < 6) return err('A palavra-passe precisa de pelo menos 6 caracteres.');
    const ex = await env.DB.prepare(`SELECT email FROM fc_users WHERE email=?`).bind(email).first();
    if (ex) return err('Já existe uma conta com este e-mail. Faça login.', 409);
    const salt = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO fc_users (email,pass,salt,name,created_at) VALUES (?,?,?,?,?)`)
      .bind(email, await hashPass(pass, salt), salt, String(body.name || email.split('@')[0]), new Date().toISOString()).run();
    const t = await newSession(env, email);
    return json({ visitor: { id: email, email, name: body.name || email.split('@')[0] } }, 200, { 'set-cookie': sessionCookie(t) });
  }
  if (p === '/api/auth/login') {
    if (!(await rateLimit(env, req, 'login', 30, 10 * 60 * 1000))) return err('Demasiadas tentativas. Aguarde alguns minutos e tente novamente.', 429);
    const email = String(body.email || '').trim().toLowerCase(), pass = String(body.password || '');
    const u = await env.DB.prepare(`SELECT * FROM fc_users WHERE email=?`).bind(email).first();
    if (!u || (await hashPass(pass, u.salt)) !== u.pass) return err('E-mail ou palavra-passe incorretos.', 401);
    const t = await newSession(env, email);
    return json({ visitor: { id: email, email, name: u.name } }, 200, { 'set-cookie': sessionCookie(t) });
  }
  if (p === '/api/auth/logout') {
    const t = cookieToken(req);
    if (t) await env.DB.prepare(`DELETE FROM fc_sessions WHERE token=?`).bind(t).run();
    return json({ revoked: true }, 200, { 'set-cookie': 'fc_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
  }
  if (p === '/api/auth/session') return json({ visitor: user ? { id: user.id, email: user.email, name: user.name } : null });
  // ---- Recuperação de palavra-passe (código de 6 dígitos, 15 min) ----
  // Envio genérico de e-mail via Resend (avisos). Nunca lança: devolve true/false.
  const sendMail = async (to, subject, text, attachments) => {
    const key = env.RESEND_API_KEY || '';
    if (!key || !to) return false;
    try {
      const from = env.MAIL_FROM || 'FácilCred <onboarding@resend.dev>';
      const payload = { from, to: Array.isArray(to) ? to : [to], subject, text };
      if (Array.isArray(attachments) && attachments.length) payload.attachments = attachments;
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      return r.ok;
    } catch { return false; }
  };
  const sendResetMail = async (email, code) => {
    const key = env.RESEND_API_KEY || '';
    if (!key) return false; // sem chave de e-mail: o código fica guardado na base (entregue ao dono pelo admin)
    try {
      const from = env.MAIL_FROM || 'FácilCred <onboarding@resend.dev>';
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [email], subject: 'Código para redefinir a sua palavra-passe — FácilCred', text: `Olá,\n\nRecebemos um pedido para redefinir a palavra-passe da sua conta FácilCred (${email}).\n\nO seu código é: ${code}\n\nO código é válido durante 15 minutos. Se não foi você que pediu, ignore este e-mail — a sua palavra-passe não será alterada.\n\nFácilCred Imobiliários` }) });
      return r.ok;
    } catch { return false; }
  };
  if (p === '/api/auth/forgot') {
    if (isSpam(body)) return json({ ok: true, sent: true });
    if (!(await rateLimit(env, req, 'forgot', 5, 15 * 60 * 1000))) return json({ ok: true, sent: true });
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('E-mail inválido.');
    const u = await env.DB.prepare(`SELECT email FROM fc_users WHERE email=?`).bind(email).first();
    // Resposta sempre igual (não revela se a conta existe)
    if (!u) return json({ ok: true, sent: true });
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await hashPass(code, 'fc-reset:' + email);
    await env.DB.prepare(`INSERT INTO fc_resets (email,code_hash,expires_at,attempts) VALUES (?,?,?,0) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0`).bind(email, codeHash, Date.now() + 15 * 60 * 1000).run();
    const sent = await sendResetMail(email, code);
    return json({ ok: true, sent });
  }
  if (p === '/api/auth/reset') {
    const email = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim(), pass = String(body.password || '');
    if (pass.length < 6) return err('A nova palavra-passe precisa de pelo menos 6 caracteres.');
    if (!/^\d{6}$/.test(code)) return err('Código inválido.');
    const row = await env.DB.prepare(`SELECT * FROM fc_resets WHERE email=?`).bind(email).first();
    if (!row || row.expires_at < Date.now()) return err('Código expirado. Peça um novo código.', 400);
    if (row.attempts >= 5) return err('Demasiadas tentativas. Peça um novo código.', 429);
    if ((await hashPass(code, 'fc-reset:' + email)) !== row.code_hash) {
      await env.DB.prepare(`UPDATE fc_resets SET attempts=attempts+1 WHERE email=?`).bind(email).run();
      return err('Código incorreto.', 401);
    }
    const salt = crypto.randomUUID();
    await env.DB.prepare(`UPDATE fc_users SET pass=?, salt=? WHERE email=?`).bind(await hashPass(pass, salt), salt, email).run();
    await env.DB.prepare(`DELETE FROM fc_resets WHERE email=?`).bind(email).run();
    await env.DB.prepare(`DELETE FROM fc_sessions WHERE email=?`).bind(email).run(); // revoga sessões antigas
    const t = await newSession(env, email);
    const u = await env.DB.prepare(`SELECT name FROM fc_users WHERE email=?`).bind(email).first();
    return json({ visitor: { id: email, email, name: u?.name || email.split('@')[0] } }, 200, { 'set-cookie': sessionCookie(t) });
  }
  // ---- Recuperação assistida pelo proprietário (só admin; código visto uma vez) ----
  if (p === '/api/internal/admin/assist-reset' && method === 'POST') {
    if (!isAdmin(env, user)) return err('Não autorizado.', 401);
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('E-mail inválido.');
    const u = await env.DB.prepare(`SELECT email FROM fc_users WHERE email=?`).bind(email).first();
    if (!u) return err('Não existe conta com este e-mail.', 404);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await hashPass(code, 'fc-reset:' + email);
    await env.DB.prepare(`INSERT INTO fc_resets (email,code_hash,expires_at,attempts) VALUES (?,?,?,0) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0`).bind(email, codeHash, Date.now() + 15 * 60 * 1000).run();
    return json({ ok: true, email, code, expiresInMinutes: 15 });
  }
  // ---- Sincronização interna Painel -> Marketplace (Serviços) ----
  // Protegida por chave secreta do servidor (env.SYNC_KEY). O Painel aprova/apaga
  // anúncios de serviços e este endpoint replica a decisão na base pública.
  if (p === '/api/internal/servicos/sync' && method === 'POST') {
    const key = req.headers.get('x-fc-sync-key') || '';
    if (!((env.SYNC_KEY && key === env.SYNC_KEY) || isAdmin(env, user))) return err('Não autorizado.', 401);
    const id = String(body.id || '').trim();
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return err('Identificador inválido.');
    const now = new Date().toISOString();
    if (body.action === 'remove') {
      await env.DB.prepare(`DELETE FROM fc_records WHERE collection='anuncios' AND id=?`).bind(id).run();
      return json({ ok: true, action: 'remove', id });
    }
    if (body.action !== 'create' && body.action !== 'update') return err('Ação inválida.');
    const data = body.data || {};
    const cur = await env.DB.prepare(`SELECT revision, data FROM fc_records WHERE collection='anuncios' AND id=?`).bind(id).first();
    if (cur) {
      // Merge seguro: um update parcial (ex.: só {estado}) nunca apaga título/foto/categoria.
      let merged = data;
      try { const prev = JSON.parse(cur.data); merged = { ...prev, ...data }; } catch {}
      await env.DB.prepare(`UPDATE fc_records SET data=?, revision=revision+1, updated_at=? WHERE collection='anuncios' AND id=?`)
        .bind(JSON.stringify(merged), now, id).run();
      return json({ ok: true, action: 'update', id, revision: cur.revision + 1 });
    }
    await env.DB.prepare(`INSERT INTO fc_records (collection,id,revision,data,owner_email,created_at,updated_at) VALUES ('anuncios',?,1,?,?,?,?)`)
      .bind(id, JSON.stringify(data), String(body.owner_email || '').toLowerCase() || null, now, now).run();
    return json({ ok: true, action: 'create', id, revision: 1 });
  }
  if (p === '/api/internal/servicos/candidaturas' && method === 'GET') {
    const key = req.headers.get('x-fc-sync-key') || '';
    if (!((env.SYNC_KEY && key === env.SYNC_KEY) || isAdmin(env, user))) return err('Não autorizado.', 401);
    const rows = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='candidaturas' ORDER BY created_at DESC LIMIT 500`).all();
    return json({ records: (rows.results || []).map(row2rec) });
  }
  if (p === '/api/internal/servicos/anuncios' && method === 'GET') {
    const key = req.headers.get('x-fc-sync-key') || '';
    if (!((env.SYNC_KEY && key === env.SYNC_KEY) || isAdmin(env, user))) return err('Não autorizado.', 401);
    const rows = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='anuncios' ORDER BY created_at DESC LIMIT 500`).all();
    return json({ records: (rows.results || []).map(row2rec) });
  }
  // ---- Registos reais do Marketplace geridos pelo Painel (Propostas, Contatos, Visitas) ----
  // Mesmo padrão dos Serviços: protegido por chave secreta do servidor (env.SYNC_KEY) ou admin.
  // O Painel lê e faz sync (create/update com merge seguro / remove) nestas coleções.
  const REG_COLS = ['propostas', 'pedidos', 'visitas', 'gestao'];
  if (p === '/api/internal/registos' && method === 'GET') {
    const key = req.headers.get('x-fc-sync-key') || '';
    if (!((env.SYNC_KEY && key === env.SYNC_KEY) || isAdmin(env, user))) return err('Não autorizado.', 401);
    const col = String(url.searchParams.get('colecao') || '');
    if (!REG_COLS.includes(col)) return err('Coleção inválida.');
    const rows = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection=? ORDER BY created_at DESC LIMIT 500`).bind(col).all();
    return json({ records: (rows.results || []).map((r) => ({ ...row2rec(r), ownerEmail: r.owner_email || '' })) });
  }
  if (p === '/api/internal/registos/sync' && method === 'POST') {
    const key = req.headers.get('x-fc-sync-key') || '';
    if (!((env.SYNC_KEY && key === env.SYNC_KEY) || isAdmin(env, user))) return err('Não autorizado.', 401);
    const col = String(body.collection || '');
    if (!REG_COLS.includes(col)) return err('Coleção inválida.');
    const id = String(body.id || '').trim();
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return err('Identificador inválido.');
    const now = new Date().toISOString();
    if (body.action === 'remove') {
      await env.DB.prepare(`DELETE FROM fc_records WHERE collection=? AND id=?`).bind(col, id).run();
      return json({ ok: true, action: 'remove', id, collection: col });
    }
    if (body.action !== 'create' && body.action !== 'update') return err('Ação inválida.');
    const data = body.data || {};
    const cur = await env.DB.prepare(`SELECT revision, data, owner_email FROM fc_records WHERE collection=? AND id=?`).bind(col, id).first();
    if (cur) {
      let merged = data;
      try { const prev = JSON.parse(cur.data); merged = { ...prev, ...data }; } catch {}
      await env.DB.prepare(`UPDATE fc_records SET data=?, revision=revision+1, updated_at=? WHERE collection=? AND id=?`)
        .bind(JSON.stringify(merged), now, col, id).run();
      return json({ ok: true, action: 'update', id, collection: col, revision: cur.revision + 1 });
    }
    await env.DB.prepare(`INSERT INTO fc_records (collection,id,revision,data,owner_email,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`)
      .bind(col, id, 1, JSON.stringify(data), String(body.owner_email || '').toLowerCase() || null, now, now).run();
    return json({ ok: true, action: 'create', id, collection: col, revision: 1 });
  }
  // ---- Fila única do Painel: tudo o que precisa da atenção do proprietário ----
  // Propostas de imóveis pendentes + anúncios de Serviços pendentes + interessados novos
  // + candidaturas recentes. Só admin (ou chave interna do servidor do Painel).
  if (p === '/api/internal/fila' && method === 'GET') {
    const key = req.headers.get('x-fc-sync-key') || '';
    if (!((env.SYNC_KEY && key === env.SYNC_KEY) || isAdmin(env, user))) return err('Não autorizado.', 401);
    const props = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='propostas' ORDER BY created_at DESC LIMIT 200`).all();
    const serv = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='anuncios' AND data LIKE '%"estado":"pendente"%' ORDER BY created_at DESC LIMIT 200`).all();
    const pedidos = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='pedidos' ORDER BY created_at DESC LIMIT 200`).all();
    const cands = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='candidaturas' ORDER BY created_at DESC LIMIT 50`).all();
    const vis = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='visitas' ORDER BY created_at DESC LIMIT 200`).all();
    const recs = (rows) => (rows.results || []).map(row2rec);
    const propostas = recs(props).filter((r) => !r.data?.estado || r.data.estado === 'pendente' || r.data.estado === 'Em análise' || r.data.estado === 'Disponível');
    const interessados = recs(pedidos).filter((r) => r.data?.imovelId || r.data?.imovelTitulo);
    const hoje = new Date().toISOString().slice(0, 10);
    const novosHoje = [...propostas, ...recs(serv), ...interessados, ...recs(cands), ...recs(vis)].filter((r) => String(r.createdAt || '').slice(0, 10) === hoje).length;
    return json({
      geradoEm: new Date().toISOString(),
      contadores: { propostasPendentes: propostas.length, servicosPendentes: recs(serv).length, interessados: interessados.length, candidaturasRecentes: recs(cands).length, visitas: recs(vis).length, novosHoje },
      propostas, servicosPendentes: recs(serv), interessados, candidaturasRecentes: recs(cands), visitas: recs(vis),
    });
  }
  // ---- Feed público (marketplace lê do Painel) ----
  if (p === '/api/public/imoveis') {
    const cors = { 'access-control-allow-origin': '*' };
    let rows = [];
    const g = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='gestao' ORDER BY created_at DESC LIMIT 500`).all();
    rows = (g.results || []).filter((r) => { let d={}; try{d=JSON.parse(r.data)}catch{return false} return d.tipo === 'Imóveis' && d.estado === 'Disponível'; })
      .map((r) => { let d={}; try{d=JSON.parse(r.data)}catch{} const parts = String(d.nome || '').split('·').map((s) => s.trim());
        return { id: r.id, nome: d.nome, tipo: parts[0] || '', modo: /alug|arrend/i.test(d.detalhes || '') ? 'Aluguel' : 'Venda', local: parts[1] || d.anunciante || '', preco: d.valor ?? null, descricao: d.detalhes || '', foto: d.foto || '', video: d.video || '' }; });
    // Propostas reais aprovadas no Painel (estado Disponível/Aceita) também são públicas.
    try {
      const pr = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='propostas' ORDER BY created_at DESC LIMIT 500`).all();
      const aprovadas = (pr.results || []).filter((r) => { let d={}; try{d=JSON.parse(r.data)}catch{return false} return d.estado === 'Disponível' || d.estado === 'Aceita'; })
        .map((r) => { let d={}; try{d=JSON.parse(r.data)}catch{} return { id: r.id, nome: d.titulo || d.nome || '', tipo: '', modo: d.modo || 'Venda', local: d.local || '', preco: d.preco ?? d.valor ?? null, descricao: d.descricao || d.detalhes || '', foto: d.foto || '', video: d.video || '' }; });
      const seen = new Set(rows.map((x) => String(x.id)));
      for (const a of aprovadas) if (!seen.has(String(a.id))) { rows.push(a); seen.add(String(a.id)); }
    } catch {}
    if (!rows.length) {
      const im = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection='imoveis' ORDER BY created_at DESC LIMIT 500`).all();
      rows = (im.results || []).map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
    }
    return json({ items: rows }, 200, cors);
  }
  // ---- Assistente IA (Groq) ----
  // Público: ajuda visitantes a procurar imóveis reais publicados.
  // Admin (só proprietário): resume propostas/visitas/pedidos — só leitura, nunca altera nada.
  // A chave fica só no servidor (secret GROQ_API_KEY do Worker); o browser nunca a vê.
  if (p === '/api/assistente' && method === 'POST') {
    const mode = body.mode === 'admin' ? 'admin' : 'public';
    if (mode === 'admin' && !isAdmin(env, user)) return err('Apenas o proprietário pode usar o assistente do Painel.', 401);
    if (!(await rateLimit(env, req, mode === 'admin' ? 'assistente-admin' : 'assistente', mode === 'admin' ? 60 : 30, 60 * 60 * 1000))) return err('Limite de mensagens atingido. Aguarde alguns minutos e tente novamente.', 429);
    const hist = (Array.isArray(body.messages) ? body.messages : []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && String(m.content || '').trim()).slice(-10).map((m) => ({ role: m.role, content: String(m.content).slice(0, 1000) }));
    if (!hist.length || hist[hist.length - 1].role !== 'user') return err('Escreva uma mensagem.');
    if (!env.GROQ_API_KEY) return err('O assistente ainda não está ligado. Use a pesquisa normal do site para encontrar imóveis.', 503);
    const linhasImovel = (d, id) => {
      const nome = d.nome || d.titulo || '';
      if (!nome) return null;
      const partes = String(nome).split('·').map((x) => x.trim());
      const tipo = d.tipo || partes[0] || '';
      const modo = d.modo || (/alug|arrend/i.test(d.detalhes || nome) ? 'Aluguel' : 'Venda');
      const local = d.local || partes[1] || '';
      const preco = d.preco ?? d.valor ?? null;
      const extra = [d.quartos != null ? d.quartos + ' quartos' : '', d.area != null ? d.area + ' m²' : '', d.vagas != null ? d.vagas + ' vagas' : ''].filter(Boolean).join(', ');
      return `- [${id}] ${nome} | ${tipo} | ${modo} | ${local} | ${preco != null ? Number(preco).toLocaleString('pt-MZ') + ' MT' : 'Preço sob consulta'}${extra ? ' | ' + extra : ''}`;
    };
    let contexto = '';
    try {
      if (mode === 'admin') {
        const q = async (sql, ...bind) => { try { const r = await env.DB.prepare(sql).bind(...bind).all(); return r.results || []; } catch { return []; } };
        const props = await q(`SELECT data, created_at FROM fc_records WHERE collection='propostas' ORDER BY created_at DESC LIMIT 25`);
        const vis = await q(`SELECT data, created_at FROM fc_records WHERE collection='visitas' ORDER BY created_at DESC LIMIT 15`);
        const ped = await q(`SELECT data, created_at FROM fc_records WHERE collection='pedidos' ORDER BY created_at DESC LIMIT 15`);
        const gest = await q(`SELECT data FROM fc_records WHERE collection='gestao' LIMIT 500`);
        const svcRec = await q(`SELECT data, created_at FROM fc_records WHERE collection='anuncios' ORDER BY created_at DESC LIMIT 25`);
        const jd = (r) => { try { return JSON.parse(r.data); } catch { return {}; } };
        const porEstado = {};
        for (const r of gest) { const e = jd(r).estado || '(sem estado)'; porEstado[e] = (porEstado[e] || 0) + 1; }
        const porCategoriaSvc = {};
        for (const r of svcRec) { const c = jd(r).categoria || 'Serviços'; porCategoriaSvc[c] = (porCategoriaSvc[c] || 0) + 1; }
        const fmt = (arr, fn) => arr.map((r) => fn(jd(r), r)).filter(Boolean).join('\n') || '(nenhum)';
        contexto = [
          `CONTAGEM GESTÃO DE IMÓVEIS POR ESTADO: ${JSON.stringify(porEstado)}`,
          `PROPOSTAS RECENTES (mais recentes primeiro):\n${fmt(props, (d, r) => `- ${String(r.created_at).slice(0, 10)} | ${d.titulo || d.nome || '(sem título)'} | estado: ${d.estado || '(sem estado)'} | ${d.local || ''} | ${d.preco ?? d.valor ?? 'sem preço'} MT`)}`,
          `VISITAS RECENTES:\n${fmt(vis, (d, r) => `- ${String(r.created_at).slice(0, 10)} | imóvel: ${d.imovelTitulo || d.titulo || d.slot_id || '(sem título)'} | estado: ${d.status || d.estado || ''} | ${d.email || ''}`)}`,
          `PEDIDOS/CONTATOS RECENTES:\n${fmt(ped, (d, r) => `- ${String(r.created_at).slice(0, 10)} | ${d.nome || ''} | assunto: ${d.assunto || ''} | imóvel: ${d.imovelTitulo || ''} | etapa: ${d.etapa || ''}`)}`,
          `SERVICOS RECENTES (coleção anuncios, página /servicos; por categoria nos 25 recentes: ${JSON.stringify(porCategoriaSvc)}):\n${fmt(svcRec, (d, r) => `- ${String(r.created_at).slice(0, 10)} | ${d.titulo || '(sem título)'} | categoria: ${d.categoria || 'Serviços'} | estado: ${d.estado || '(sem estado)'} | ${[d.cidade, d.provincia].filter(Boolean).join(', ')}`)}`,
        ].join('\n\n');
      } else {
        const linhas = [];
        const g = await env.DB.prepare(`SELECT id, data FROM fc_records WHERE collection='gestao' ORDER BY created_at DESC LIMIT 500`).all().catch(() => ({ results: [] }));
        for (const r of (g.results || [])) { let d = {}; try { d = JSON.parse(r.data); } catch { continue; } if (d.tipo === 'Imóveis' && d.estado === 'Disponível') { const l = linhasImovel(d, r.id); if (l) linhas.push(l); } }
        const pr = await env.DB.prepare(`SELECT id, data FROM fc_records WHERE collection='propostas' ORDER BY created_at DESC LIMIT 500`).all().catch(() => ({ results: [] }));
        for (const r of (pr.results || [])) { let d = {}; try { d = JSON.parse(r.data); } catch { continue; } if (d.estado === 'Disponível' || d.estado === 'Aceita') { const l = linhasImovel(d, r.id); if (l) linhas.push(l); } }
        const svc = await env.DB.prepare(`SELECT id, data FROM fc_records WHERE collection='anuncios' ORDER BY created_at DESC LIMIT 500`).all().catch(() => ({ results: [] }));
        const linhasSvc = [];
        for (const r of (svc.results || [])) { let d = {}; try { d = JSON.parse(r.data); } catch { continue; } const st = String(d.estado || '').toLowerCase(); if (st && st !== 'aprovado') continue; const tel = String(d.telefone || '').replace(/\D/g, ''); const telTxt = tel.length >= 9 ? ' | WhatsApp +258 ' + tel.slice(-9) : ''; linhasSvc.push(`- [${r.id}] ${d.titulo || '(sem título)'} | categoria: ${d.categoria || 'Serviços'} | ${[d.cidade, d.distrito, d.provincia].filter(Boolean).join(', ')}${d.preco != null ? ' | ' + d.preco + ' MT' : ''}${d.descricao ? ' | ' + String(d.descricao).slice(0, 120) : ''}${telTxt}`); }
        const blocoImoveis = linhas.length ? `IMOVEIS PUBLICADOS (${linhas.length} no total, a mostrar ate 60):\n` + linhas.slice(0, 60).join('\n') : 'Não há imóveis publicados de momento.';
        const blocoSvc = linhasSvc.length ? `SERVICOS PUBLICADOS (pagina /servicos; ${linhasSvc.length} no total, a mostrar ate 40):\n` + linhasSvc.slice(0, 40).join('\n') : 'Não há anúncios de Serviços publicados de momento (página /servicos).';
        contexto = blocoImoveis + '\n\n' + blocoSvc;
      }
    } catch { contexto = '(contexto indisponível de momento)'; }
    const system = mode === 'admin'
      ? 'És o assistente do Painel Admin da FácilCred Imobiliários (Moçambique). Respondes em português (PT-MZ), de forma breve e útil, para ajudar o proprietário na gestão. Usa APENAS os dados fornecidos abaixo; nunca inventes valores, nomes ou estados. És só de leitura: nunca digas que alteraste, apagaste ou aprovaste algo — sugere ações para o proprietário confirmar no Painel. Se a pergunta não puder ser respondida com os dados, diz isso claramente.\n\n' + contexto
      : 'És o assistente da FácilCred Imobiliários (Moçambique). Respondes em português (PT-MZ), de forma breve e acolhedora, para ajudar visitantes a encontrar imóveis E serviços (pedreiros, viaturas, eletricistas, canalização, pintores, arquitetores e vagas de emprego, na página /servicos). Usa APENAS os anúncios reais fornecidos abaixo; nunca inventes imóveis, serviços, preços, locais ou contactos. Quando houver correspondências, lista-as com título, local e preço exatos como estão nos dados; para serviços indica também a categoria e o WhatsApp quando existir nos dados. Se não houver correspondência, diz que não encontrámos e sugere ajustar a pesquisa (outro local, preço ou tipo). Não prometas disponibilidade nem condições que não estejam nos dados.\n\n' + contexto;
    let gr;
    try {
      gr = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.GROQ_API_KEY },
        body: JSON.stringify({ model: env.GROQ_MODEL || 'openai/gpt-oss-20b', temperature: 0.3, max_tokens: 700, messages: [{ role: 'system', content: system }, ...hist] }),
      });
    } catch { return err('Não foi possível contactar o assistente. Tente novamente.', 502); }
    const gj = await gr.json().catch(() => ({}));
    if (!gr.ok) {
      if (gr.status === 429) return err('O assistente atingiu o limite do momento. Tente novamente daqui a pouco ou use a pesquisa normal.', 429);
      return err('O assistente não respondeu agora. Tente novamente.', 502);
    }
    const reply = String(gj?.choices?.[0]?.message?.content || '').trim();
    if (!reply) return err('O assistente não respondeu agora. Tente novamente.', 502);
    return json({ reply });
  }
  // ---- Formulários públicos (contacto) -> entram como pedidos ----
  if (p.startsWith('/api/forms/')) {
    if (isSpam(body) || !(await rateLimit(env, req, 'form', 20, 60 * 60 * 1000))) return json({ submitted: true, id: crypto.randomUUID(), replayed: false, successMessage: 'Recebido.' });
    const name = decodeURIComponent(p.split('/')[3] || 'contato');
    const col = name === 'contato' ? 'pedidos' : name;
    const id = crypto.randomUUID(), now = new Date().toISOString();
    const data = { nome: body.nome || '', email: body.email || '', pedido: body.pedido || '', etapa: 'Novo', assunto: body.assunto || '', telefone: body.telefone || '', mensagem: body.mensagem || '', imovelId: body.imovelId || '', imovelTitulo: body.imovelTitulo || '' };
    await env.DB.prepare(`INSERT INTO fc_records (collection,id,revision,data,owner_email,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`)
      .bind(col, id, 1, JSON.stringify(data), String(body.email || '').toLowerCase() || null, now, now).run();
    // Formulário "Tenho interesse" enviado = contacto contado no painel do dono.
    if (data.imovelId || data.imovelTitulo) {
      let key = data.imovelId;
      let donoEmail = '';
      if (data.imovelTitulo) {
        const own = await env.DB.prepare(`SELECT id, owner_email FROM fc_records WHERE collection IN ('propostas','imoveis') AND (data LIKE ? OR id=?) LIMIT 1`).bind('%"titulo":"' + data.imovelTitulo.replace(/"/g, '\\"') + '"%', data.imovelId).first().catch(() => null);
        key = own ? own.id : (data.imovelId || 'titulo:' + data.imovelTitulo);
        donoEmail = String(own?.owner_email || '').toLowerCase();
      }
      if (!donoEmail && data.imovelId) {
        const own2 = await env.DB.prepare(`SELECT owner_email FROM fc_records WHERE collection IN ('propostas','imoveis') AND id=? LIMIT 1`).bind(data.imovelId).first().catch(() => null);
        donoEmail = String(own2?.owner_email || '').toLowerCase();
      }
      if (key) await logEvent(env, 'imoveis', key, 'contact', String(body.email || '').toLowerCase() || null);
      // Aviso por e-mail ao dono do imóvel (e cópia para o admin FácilCred). Nunca bloqueia o formulário.
      const destinos = [...new Set([donoEmail, String(env.ADMIN_EMAIL || '').toLowerCase()].filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
      const interessadoEmail = String(body.email || '').toLowerCase();
      const para = destinos.filter((e) => e !== interessadoEmail);
      if (para.length) {
        const tituloImovel = data.imovelTitulo || 'um imóvel';
        const linhas = [
          `Recebeu um novo interessado no seu imóvel "${tituloImovel}" na FácilCred.`,
          ``,
          `Assunto: ${data.assunto || 'Interesse'}`,
          `Nome: ${data.nome || '—'}`,
          `E-mail: ${data.email || '—'}`,
          `Telefone: ${data.telefone ? '+258 ' + data.telefone : '—'}`,
          `Mensagem: ${data.mensagem || '—'}`,
          ``,
          `Pode ver este e outros interessados, visualizações e cliques no seu painel, em Minha conta → Meus imóveis.`,
        ];
        await sendMail(para, `Novo interessado: ${tituloImovel} — FácilCred`, linhas.join('\n'));
      }
    }
    return json({ submitted: true, id, replayed: false, successMessage: 'Recebido.' });
  }
  // ---- Reservas de visitas ----
  const slotMatch = p.match(/^\/api\/reservations\/([^/]+)\/slots$/);
  if (slotMatch && method === 'GET') {
    const slots = [];
    const now = Date.now();
    for (let d = 1; d <= 6; d++) for (const h of [9, 10, 11, 14, 15, 16]) {
      const t = new Date(now + d * 864e5); t.setUTCHours(h, 0, 0, 0);
      slots.push({ id: String(t.getTime()), name: 'visitas', starts_at: t.toISOString(), startsAt: t.toISOString(), capacity: 1, remaining: 1, bookedByMe: false, status: 'open' });
    }
    return json({ slots });
  }
  const bookMatch = p.match(/^\/api\/reservations\/([^/]+)\/book$/);
  if (bookMatch && method === 'POST') {
    if (!user) return err('Faça login para reservar uma visita.', 401);
    const id = crypto.randomUUID(), now = new Date().toISOString();
    const data = { slot_id: String(body.slotId || ''), email: user.email, status: 'confirmed', starts_at: body.slotId && /^\d+$/.test(String(body.slotId)) ? new Date(+body.slotId).toISOString() : '' };
    await env.DB.prepare(`INSERT INTO fc_records (collection,id,revision,data,owner_email,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`)
      .bind('visitas', id, 1, JSON.stringify(data), user.email, now, now).run();
    return json({ booking: { id, slot_id: data.slot_id, status: 'confirmed', created_at: now }, replayed: false });
  }
  // ---- Eventos públicos: visualização / clique / favorito ----
  if (p === '/api/events' && method === 'POST') {
    const col = String(body.collection || ''), rid = String(body.recordId || '').slice(0, 200), type = String(body.type || ''), titulo = String(body.titulo || '').trim().slice(0, 200);
    if (!['imoveis', 'anuncios', 'propostas'].includes(col) || !rid || !['view', 'click', 'favorite', 'contact'].includes(type)) return err('Evento inválido.');
    // Um evento = uma linha. Se há título, resolve a chave para o registo do cliente com esse
    // título (proposta/imovel) quando existir; assim os contadores batem certo no painel do cliente.
    let key = eventKey(rid, titulo);
    if (titulo) {
      const own = await env.DB.prepare(`SELECT id FROM fc_records WHERE collection IN ('propostas','imoveis') AND (data LIKE ? OR id=?) LIMIT 1`).bind('%"titulo":"' + titulo.replace(/"/g, '\\"') + '"%', rid).first().catch(() => null);
      if (own) key = own.id;
    }
    await logEvent(env, col, key, type, user?.email || null);
    return json({ ok: true });
  }
  // ---- Painel do cliente: os MEUS imóveis publicados + desempenho ----
  if (p === '/api/me/imoveis' && method === 'GET') {
    if (!user) return err('Entre na sua conta para ver os seus imóveis.', 401);
    const rows = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection IN ('propostas','imoveis','gestao') AND owner_email=? ORDER BY created_at DESC LIMIT 500`).bind(user.email).all();
    const recs = (rows.results || []).map(row2rec);
    const out = [];
    const seenTitulo = new Set();
    for (const r of recs) {
      const titulo = r.data?.titulo || r.data?.nome || '';
      // Conta a chave do registo (eventos resolvidos para ele) e, por compatibilidade com
      // eventos antigos, também a chave por título — sem duplicar quando são a mesma.
      const keys = [...new Set([r.id, titulo ? 'titulo:' + titulo : ''].filter(Boolean))];
      const c = { view: 0, click: 0, favorite: 0, contact: 0 };
      const detalhe = { ultimos7: { view: 0, click: 0, favorite: 0, contact: 0 }, ultimos30: { view: 0, click: 0, favorite: 0, contact: 0 }, ultimoContacto: null };
      const desde7 = new Date(Date.now() - 7 * 864e5).toISOString();
      const desde30 = new Date(Date.now() - 30 * 864e5).toISOString();
      for (const k of keys) {
        const ev = await env.DB.prepare(`SELECT type, COUNT(*) AS n FROM fc_events WHERE record_id=? GROUP BY type`).bind(k).all();
        for (const e of (ev.results || [])) if (e.type in c) c[e.type] += Number(e.n) || 0;
        const ev7 = await env.DB.prepare(`SELECT type, COUNT(*) AS n FROM fc_events WHERE record_id=? AND created_at>=? GROUP BY type`).bind(k, desde7).all();
        for (const e of (ev7.results || [])) if (e.type in detalhe.ultimos7) detalhe.ultimos7[e.type] += Number(e.n) || 0;
        const ev30 = await env.DB.prepare(`SELECT type, COUNT(*) AS n FROM fc_events WHERE record_id=? AND created_at>=? GROUP BY type`).bind(k, desde30).all();
        for (const e of (ev30.results || [])) if (e.type in detalhe.ultimos30) detalhe.ultimos30[e.type] += Number(e.n) || 0;
        const uc = await env.DB.prepare(`SELECT created_at FROM fc_events WHERE record_id=? AND type='contact' ORDER BY created_at DESC LIMIT 1`).bind(k).first();
        if (uc?.created_at && (!detalhe.ultimoContacto || uc.created_at > detalhe.ultimoContacto)) detalhe.ultimoContacto = uc.created_at;
      }
      detalhe.taxaContacto = c.view ? Math.round((c.contact / c.view) * 1000) / 10 : 0;
      const dup = titulo && seenTitulo.has(titulo);
      if (titulo) seenTitulo.add(titulo);
      out.push({ ...r, stats: c, statsDetalhe: detalhe, duplicateOfTitle: dup });
    }
    // Interessados: quem preencheu o formulário "Tenho interesse" nos meus imóveis.
    const intRows = await env.DB.prepare(`SELECT data, created_at FROM fc_records WHERE collection='pedidos' AND data LIKE '%"imovelId":"%' ORDER BY created_at DESC LIMIT 500`).all().catch(() => ({ results: [] }));
    for (const row of (intRows.results || [])) {
      let d = {}; try { d = JSON.parse(row.data); } catch { continue; }
      const alvo = out.find((r) => r.id === d.imovelId) || out.find((r) => (r.data?.titulo || r.data?.nome || '') === d.imovelTitulo);
      if (alvo) (alvo.interessados = alvo.interessados || []).push({ nome: d.nome || '', email: d.email || '', telefone: d.telefone || '', mensagem: d.mensagem || '', assunto: d.assunto || 'Interesse', quando: row.created_at });
    }
    return json({ records: out, total: out.length });
  }
  // ---- Favoritos sincronizados com a conta do cliente ----
  if (p === '/api/me/favoritos' && method === 'GET') {
    if (!user) return err('Entre na sua conta para ver os seus favoritos.', 401);
    const rows = await env.DB.prepare(`SELECT record_id, titulo, created_at FROM fc_favorites WHERE email=? ORDER BY created_at ASC LIMIT 1000`).bind(user.email).all();
    return json({ favoritos: (rows.results || []).map((r) => ({ id: r.record_id, titulo: r.titulo || '', criadoEm: r.created_at })) });
  }
  if (p === '/api/me/favoritos' && method === 'PUT') {
    if (!user) return err('Entre na sua conta para guardar favoritos.', 401);
    const lista = Array.isArray(body.favoritos) ? body.favoritos.slice(0, 1000) : null;
    if (!lista) return err('Lista de favoritos inválida.');
    const now = new Date().toISOString();
    const stmts = [env.DB.prepare(`DELETE FROM fc_favorites WHERE email=?`).bind(user.email)];
    for (const f of lista) {
      const id = String(f?.id || '').slice(0, 200);
      if (!id) continue;
      stmts.push(env.DB.prepare(`INSERT INTO fc_favorites (email,record_id,titulo,created_at) VALUES (?,?,?,?)`).bind(user.email, id, String(f?.titulo || '').slice(0, 200), now));
    }
    await env.DB.batch(stmts);
    return json({ ok: true, total: lista.length });
  }
  // ---- Pagamentos PaySuite: planos e destaques (valores fixos no servidor) ----
  const PLAN_PRICES = { proprietario: 250, agente: 750, imobiliaria: 1500, premium: 3000, destaque7: 150, destaque30: 500 };
  const PLAN_LABELS = { proprietario: 'Plano Proprietário FácilCred', agente: 'Plano Agente FácilCred', imobiliaria: 'Plano Imobiliária FácilCred', premium: 'Plano Premium FácilCred', destaque7: 'Destaque 7 dias FácilCred', destaque30: 'Destaque 30 dias FácilCred' };
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  async function verifyPaysuiteSignature(req, raw, secret) {
    const sig = String(req.headers.get('x-signature') || req.headers.get('x-paysuite-signature') || '').trim().toLowerCase();
    if (!sig || !secret) return false;
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, enc.encode(raw));
    return hex(mac) === sig;
  }
  async function activatePaidPayment(env, payment) {
    const now = new Date();
    const isDestaque = payment.plan_key.startsWith('destaque');
    const days = payment.plan_key === 'destaque30' ? 30 : payment.plan_key === 'destaque7' ? 7 : 30;
    const end = new Date(now.getTime() + days * 864e5).toISOString();
    if (isDestaque) {
      await env.DB.prepare(`UPDATE fc_subscriptions SET plan_key=CASE WHEN plan_key='gratuito' OR plan_key='' THEN 'gratuito' ELSE plan_key END, status='active', current_period_end=?, updated_at=? WHERE email=?`).bind(end, now.toISOString(), payment.email).run();
    } else {
      await env.DB.prepare(`INSERT INTO fc_subscriptions (email,plan_key,status,current_period_end,updated_at) VALUES (?,?, 'active', ?, ?) ON CONFLICT(email) DO UPDATE SET plan_key=excluded.plan_key,status='active',current_period_end=excluded.current_period_end,updated_at=excluded.updated_at`).bind(payment.email, payment.plan_key, end, now.toISOString()).run();
    }
    await env.DB.prepare(`UPDATE fc_payments SET status='paid', paid_at=?, updated_at=? WHERE id=? AND status!='paid'`).bind(now.toISOString(), now.toISOString(), payment.id).run();
    // Notificacao na conta + email com a fatura proforma em anexo (so na 1a confirmacao)
    if (payment.status !== 'paid') {
      const pago = { ...payment, paid_at: now.toISOString(), plan_label: PLAN_LABELS[payment.plan_key] || payment.plan_key };
      const cliente = await env.DB.prepare(`SELECT name FROM fc_users WHERE email=?`).bind(payment.email).first().catch(() => null);
      const nomeCliente = cliente?.name || payment.email;
      const numero = 'FP-' + String(payment.reference || payment.id || '').toUpperCase();
      await fcNotificar(env, payment.email, 'pagamento', 'Pagamento confirmado - fatura proforma disponivel', `${PLAN_LABELS[payment.plan_key] || payment.plan_key} - ${Number(payment.amount || 0)} MT. Fatura ${numero} disponivel em Minha conta > Pagamentos.`, '/conta?tab=pagamentos');
      try {
        const pdf = faturaProformaPdf(pago, nomeCliente);
        const valorTxt = `${Number(payment.amount || 0).toLocaleString('en-US').replaceAll(',', ' ')} MT`;
        await sendMail(payment.email, `Pagamento confirmado - Fatura proforma ${numero} - FacilCred`, `Ola ${nomeCliente},\n\nO seu pagamento foi confirmado e o seu plano ja esta ativo.\n\nPlano: ${PLAN_LABELS[payment.plan_key] || payment.plan_key}\nValor: ${valorTxt}\nMetodo: ${fcMetodo(payment.method)}\nReferencia: ${payment.reference}\n\nA fatura proforma ${numero} segue em anexo (PDF) e tambem pode ser baixada em Minha conta > Pagamentos no site.\n\nObrigado pela confianca.\nFacilCred Imobiliarios\n${FC_MORADA}\n${FC_EMAIL}`, [{ filename: `fatura-proforma-${numero}.pdf`, content: b64Bytes(pdf) }]);
      } catch {}
    }
  }
  if (p === '/api/payments/plans' && method === 'GET') {
    return json({ plans: Object.entries(PLAN_PRICES).map(([key, amount]) => ({ key, label: PLAN_LABELS[key], amount })) });
  }
  if (p === '/api/payments/checkout' && method === 'POST') {
    if (!user) return err('Entre na sua conta para pagar um plano.', 401);
    if (!(await rateLimit(env, req, 'checkout', 10, 60 * 60 * 1000))) return err('Demasiadas tentativas. Aguarde e tente novamente.', 429);
    const planKey = String(body.plan || '').trim();
    const method = String(body.method || 'mpesa').trim().toLowerCase();
    if (!PLAN_PRICES[planKey]) return err('Plano inválido.');
    if (!['mpesa', 'emola', 'mkesh'].includes(method)) return err('Método de pagamento inválido.');
    if (!env.PAYSUITE_TOKEN) return err('Pagamentos ainda não estão configurados.', 503);
    const amount = PLAN_PRICES[planKey];
    const id = crypto.randomUUID();
    const reference = ('FC' + Date.now().toString(36).toUpperCase() + crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()).slice(0, 50);
    const now = new Date().toISOString();
    await env.DB.prepare(`INSERT INTO fc_payments (id,email,plan_key,amount,method,status,reference,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`).bind(id, user.email, planKey, amount, method, 'pending', reference, now, now).run();
    const origin = new URL(req.url).origin;
    let resp;
    try {
      resp = await fetch('https://paysuite.tech/api/v1/payments', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.PAYSUITE_TOKEN}`, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ amount: amount.toFixed(2), method, reference, description: (PLAN_LABELS[planKey] + ' - ' + amount + ' MT').slice(0, 125), return_url: origin + '/?pagamento=pendente', webhook_url: origin + '/api/payments/webhook' }),
      });
    } catch {
      await env.DB.prepare(`UPDATE fc_payments SET status='failed', updated_at=? WHERE id=?`).bind(new Date().toISOString(), id).run();
      return err('Não foi possível iniciar o pagamento. Tente novamente.', 502);
    }
    const data = await resp.json().catch(() => ({}));
    const checkoutUrl = data?.data?.checkout_url || data?.checkout_url || '';
    const paysuiteId = data?.data?.id || data?.id || null;
    if (!resp.ok || !checkoutUrl) {
      await env.DB.prepare(`UPDATE fc_payments SET status='failed', paysuite_id=?, updated_at=? WHERE id=?`).bind(paysuiteId, new Date().toISOString(), id).run();
      return err('Não foi possível iniciar o pagamento. Verifique o método escolhido e tente novamente.', 502);
    }
    await env.DB.prepare(`UPDATE fc_payments SET paysuite_id=?, checkout_url=?, updated_at=? WHERE id=?`).bind(paysuiteId, checkoutUrl, new Date().toISOString(), id).run();
    return json({ id, reference, checkoutUrl, amount, plan: planKey, method }, 201);
  }
  if (p === '/api/payments/webhook' && method === 'POST') {
    const raw = rawBody;
    if (!(await verifyPaysuiteSignature(req, raw, env.PAYSUITE_WEBHOOK_SECRET || ''))) return err('Assinatura inválida.', 401);
    let evt = {}; try { evt = JSON.parse(raw); } catch { return err('Payload inválido.', 400); }
    const data = evt.data || {};
    const reference = String(data.reference || evt.reference || '').trim();
    if (!reference) return err('Referência em falta.', 400);
    const payment = await env.DB.prepare(`SELECT * FROM fc_payments WHERE reference=?`).bind(reference).first();
    if (!payment) return err('Pagamento não encontrado.', 404);
    const amount = Number(data.amount ?? evt.amount ?? 0);
    if (amount && Math.round(amount) !== Number(payment.amount)) return err('Valor não corresponde.', 400);
    if (evt.event === 'payment.success' || data.status === 'completed' || data.status === 'paid' || data.status === 'success') {
      if (payment.status !== 'paid') await activatePaidPayment(env, payment);
    } else if (evt.event === 'payment.failed' || data.status === 'failed') {
      if (payment.status === 'pending') await env.DB.prepare(`UPDATE fc_payments SET status='failed', updated_at=? WHERE id=?`).bind(new Date().toISOString(), payment.id).run();
    }
    return json({ ok: true });
  }
  if (p === '/api/me/pagamentos' && method === 'GET') {
    if (!user) return err('Entre na sua conta para ver os seus pagamentos.', 401);
    const pays = await env.DB.prepare(`SELECT id,plan_key,amount,method,status,reference,created_at,paid_at FROM fc_payments WHERE email=? ORDER BY created_at DESC LIMIT 50`).bind(user.email).all();
    const sub = await env.DB.prepare(`SELECT plan_key,status,current_period_end,updated_at FROM fc_subscriptions WHERE email=?`).bind(user.email).first();
    return json({ pagamentos: pays.results || [], plano: sub || { plan_key: 'gratuito', status: 'active', current_period_end: null } });
  }
  // ---- Fatura proforma (PDF) + notificacoes da conta ----
  const mFat = p.match(/^\/api\/me\/pagamentos\/([^/]+)\/fatura$/);
  if (mFat && method === 'GET') {
    if (!user) return err('Entre na sua conta para baixar a fatura.', 401);
    const pag = await env.DB.prepare(`SELECT * FROM fc_payments WHERE id=? AND email=?`).bind(decodeURIComponent(mFat[1]), user.email).first();
    if (!pag) return err('Pagamento nao encontrado.', 404);
    if (pag.status !== 'paid') return err('A fatura proforma so esta disponivel apos a confirmacao do pagamento.', 403);
    const cliente = await env.DB.prepare(`SELECT name FROM fc_users WHERE email=?`).bind(user.email).first().catch(() => null);
    const pdf = faturaProformaPdf({ ...pag, plan_label: PLAN_LABELS[pag.plan_key] || pag.plan_key }, cliente?.name || user.email);
    const numero = 'FP-' + String(pag.reference || pag.id || '').toUpperCase();
    return new Response(pdf, { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="fatura-proforma-${numero}.pdf"`, 'cache-control': 'private, no-store' } });
  }
  if (p === '/api/me/notificacoes' && method === 'GET') {
    if (!user) return err('Entre na sua conta para ver as notificacoes.', 401);
    const rows = await env.DB.prepare(`SELECT id,type,title,body,link,read_at,created_at FROM fc_notifications WHERE email=? ORDER BY created_at DESC LIMIT 50`).bind(user.email).all();
    const lista = rows.results || [];
    return json({ notificacoes: lista, naoLidas: lista.filter((n) => !n.read_at).length });
  }
  if (p === '/api/me/notificacoes' && method === 'POST') {
    if (!user) return err('Entre na sua conta.', 401);
    await env.DB.prepare(`UPDATE fc_notifications SET read_at=? WHERE email=? AND read_at IS NULL`).bind(new Date().toISOString(), user.email).run();
    return json({ ok: true });
  }
  // ---- Dados genéricos (list/create/update/remove) ----
  const m = p.match(/^\/api\/data\/([a-z0-9_]+)(?:\/([^/]+))?$/i);
  if (m) {
    const col = m[1], id = m[2] ? decodeURIComponent(m[2]) : null;
    const limit = Math.min(500, Math.max(1, parseInt(url.searchParams.get('limit') || '50')));
    const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0'));
    if (method === 'GET' && !id) {
      if (!(await canRead(env, user, col))) return err('Sem permissão para ler esta coleção.', 403);
      let q = `SELECT * FROM fc_records WHERE collection=?`;
      const binds = [col];
      if ((col === 'propostas' || col === 'candidaturas') && !isAdmin(env, user)) { q += ` AND owner_email=?`; binds.push(user.email); }
      if (col === 'visitas' && !isAdmin(env, user)) { q += ` AND owner_email=?`; binds.push(user.email); }
      const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM fc_records WHERE collection=?${col === 'propostas' && !isAdmin(env, user) ? ' AND owner_email=?' : ''}${col === 'visitas' && !isAdmin(env, user) ? ' AND owner_email=?' : ''}`).bind(...binds).first();
      const rows = await env.DB.prepare(q + ` ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...binds, limit, offset).all();
      let recs = (rows.results || []).map(row2rec);
      // Serviços: público só vê aprovados (ou sem estado, compatibilidade) e os seus próprios.
      if (col === 'anuncios' && !isAdmin(env, user)) {
        recs = recs.filter((r, i) => { const st = r.data?.estado; const owner = (rows.results[i] || {}).owner_email; return !st || st === 'aprovado' || (!!user && owner === user.email); });
      }
      return json({ records: recs, total: total?.n ?? 0 });
    }
    if (method === 'POST' && !id) {
      if (!(await canWrite(env, user, col))) return err('Sem permissão para criar nesta coleção.', 403);
      const rid = crypto.randomUUID(), now = new Date().toISOString();
      const data = body.data || {};
      await env.DB.prepare(`INSERT INTO fc_records (collection,id,revision,data,owner_email,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`)
        .bind(col, rid, 1, JSON.stringify(data), user.email, now, now).run();
      return json({ record: { id: rid, revision: 1, data, createdAt: now, updatedAt: now } }, 201);
    }
    if (method === 'PUT' && id) {
      if (!(await canWrite(env, user, col))) return err('Sem permissão para editar esta coleção.', 403);
      const cur = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection=? AND id=?`).bind(col, id).first();
      if (!cur) {
        if (col === 'gestao' && user && user.email.toLowerCase() === ABEL_EMAIL) { const okp = await painelGestao(env, 'atualizar-gestao', { id, data: body.data || {} }); if (okp) return json({ record: { id, revision: 0, data: body.data || {}, createdAt: null, updatedAt: new Date().toISOString() } }); }
        return err('Registo não encontrado.', 404);
      }
      if ((col === 'propostas' || col === 'anuncios' || col === 'candidaturas' || col === 'gestao' || col === 'imoveis') && !isAdmin(env, user) && cur.owner_email !== user.email) return err('Sem permissão.', 403);
      const exp = body.expectedRevision;
      if (exp != null && Number(exp) !== cur.revision) return err('Registo alterado por outro utilizador. Atualize e tente de novo.', 409);
      const now = new Date().toISOString(), data = body.data || JSON.parse(cur.data);
      await env.DB.prepare(`UPDATE fc_records SET data=?, revision=revision+1, updated_at=? WHERE collection=? AND id=?`)
        .bind(JSON.stringify(data), now, col, id).run();
      if (col === 'gestao' && !isAdmin(env, user) && cur.owner_email === user.email) { try { const hdrs = { 'content-type': 'application/json', ...(env.SYNC_KEY ? { 'x-fc-sync-key': env.SYNC_KEY } : {}) }; let rr = await fetch('https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/public/atualizar-gestao', { method: 'POST', headers: hdrs, body: JSON.stringify({ id, data }) }); if (!rr.ok && env.ADMIN_EMAIL && env.SYNC_PASS) { const lr = await fetch('https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.SYNC_PASS }) }); const sc = lr.headers.get('set-cookie') || ''; const mm = sc.match(/fc_session=[^;]+/); if (mm) await fetch('https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/public/atualizar-gestao', { method: 'POST', headers: { 'content-type': 'application/json', cookie: mm[0] }, body: JSON.stringify({ id, data }) }); } } catch {} }
      return json({ record: { id, revision: cur.revision + 1, data, createdAt: cur.created_at, updatedAt: now } });
    }
    if (method === 'DELETE' && id) {
      if (!(await canWrite(env, user, col))) return err('Sem permissão para apagar nesta coleção.', 403);
      const cur = await env.DB.prepare(`SELECT * FROM fc_records WHERE collection=? AND id=?`).bind(col, id).first();
      if (!cur) {
        if (col === 'gestao' && user && user.email.toLowerCase() === ABEL_EMAIL) { const okp = await painelGestao(env, 'apagar-gestao', { id }); if (okp) return json({ id, deleted: true }); }
        return err('Registo não encontrado.', 404);
      }
      if ((col === 'propostas' || col === 'anuncios' || col === 'candidaturas' || col === 'gestao' || col === 'imoveis') && !isAdmin(env, user) && cur.owner_email !== user.email) return err('Sem permissão.', 403);
      const exp = url.searchParams.get('revision');
      if (exp != null && Number(exp) !== cur.revision) return err('Registo alterado. Atualize e tente de novo.', 409);
      await env.DB.prepare(`DELETE FROM fc_records WHERE collection=? AND id=?`).bind(col, id).run();
      if (col === 'gestao' && !isAdmin(env, user) && cur.owner_email === user.email) { try { const hdrs = { 'content-type': 'application/json', ...(env.SYNC_KEY ? { 'x-fc-sync-key': env.SYNC_KEY } : {}) }; let rr = await fetch('https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/public/apagar-gestao', { method: 'POST', headers: hdrs, body: JSON.stringify({ id }) }); if (!rr.ok && env.ADMIN_EMAIL && env.SYNC_PASS) { const lr = await fetch('https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.SYNC_PASS }) }); const sc = lr.headers.get('set-cookie') || ''; const mm = sc.match(/fc_session=[^;]+/); if (mm) await fetch('https://facilcred-painel-imobiliario.contacto-negobotmoz.workers.dev/api/public/apagar-gestao', { method: 'POST', headers: { 'content-type': 'application/json', cookie: mm[0] }, body: JSON.stringify({ id }) }); } } catch {} }
      if (col === 'propostas' && !isAdmin(env, user)) {
        // Se esta proposta já foi publicada (mesmo id ou mesmo título), retirar também do catálogo público.
        const titulo = (() => { try { return JSON.parse(cur.data)?.titulo || ''; } catch { return ''; } })();
        const pub = await env.DB.prepare(`SELECT id FROM fc_records WHERE collection='imoveis' AND owner_email=?`).bind(user.email).all();
        for (const pr of (pub.results || [])) {
          let pt = ''; try { pt = JSON.parse(pr.data)?.nome || JSON.parse(pr.data)?.titulo || ''; } catch {}
          if (pr.id === id || (titulo && pt === titulo)) await env.DB.prepare(`DELETE FROM fc_records WHERE collection='imoveis' AND id=?`).bind(pr.id).run();
        }
      }
      return json({ id, deleted: true });
    }
  }
  return err('Rota não encontrada.', 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(request, env, url); }
      catch (e) { console.error('[fc-api]', e); return err('Erro no servidor. Tente novamente.', 500); }
    }
    const arpoflow = ctx?.props?.arpoflow ?? env?.ARPOFLOW;
    return handler.fetch(request, { context: { arpoflow, appData: null } });
  },
};
